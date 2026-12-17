const express = require("express");
const db = require("../config/db");
const { randomBytes } = require("node:crypto");
const phanQuyen = require("../middleware/phanQuyen");
// tạo router.
const router = express.Router();
// viết các api backend
// Công ty này có nằm trong phạm vi của người đang đăng nhập không
// Dùng lại req.dsCongTy do phanQuyen đã tra sẵn, không hỏi DB thêm
async function trongPhamVi(req, idCongTy) {
  // ALL: công ty nào cũng được
  if (req.phamVi.includes("ALL")) return true;

  // COMPANY nhưng không tìm ra công ty nào của họ: không được xem gì
  if (req.dsCongTy.length === 0) return false;

  // Công ty đang xem phải nằm trong danh sách công ty của họ
  return req.dsCongTy.includes(idCongTy);
}

// Công ty này có XEM được không: công ty COMPANY quản lý, hoặc công ty của phòng ban mình (DEPT)
// Chỉ dùng cho API xem. API ghi vẫn dùng trongPhamVi ở trên
function xemDuocCongTy(req, idCongTy) {
  if (req.phamVi.includes("ALL")) return true;
  return [...req.dsCongTy, ...req.dsCongTyXem].includes(idCongTy);
}
//GET api lấy danh sách công ty.
router.get("/", phanQuyen("COM_VIEW"), async (req, res) => {
  try {
    let dieuKien = "";
    const thamSo = [];

    // Không phải ALL: chỉ được thấy công ty của mình
    if (!req.phamVi.includes("ALL")) {
      const dsXem = [...req.dsCongTy, ...req.dsCongTyXem];
      // Không tìm ra công ty nào thì không có gì để xem
      if (dsXem.length === 0) {
        return res.json([]);
      }
      dieuKien = "WHERE ID_CongTy IN (?)";
      thamSo.push(dsXem);
    }

    const [rows] = await db.query(`SELECT * FROM CongTy ${dieuKien}`, thamSo);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Không thể lấy danh sách công ty",
    });
  }
});
// GET api lấy thông tin công ty theo ID
router.get("/:id", phanQuyen("COM_VIEW"), async (req, res) => {
  try {
    const inputid = Number(req.params.id);

    if (!Number.isSafeInteger(inputid) || inputid <= 0) {
      return res.status(400).json({ message: "ID công ty không hợp lệ" });
    }

    if (!xemDuocCongTy(req, inputid)) {
      return res.status(404).json({ message: "Không có công ty trong data" });
    }

    const [rows] = await db.query("SELECT * FROM CongTy WHERE ID_CongTy = ?", [
      inputid,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ message: "Không có công ty trong data" });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});
//POST api thêm công ty
router.post("/", phanQuyen("COM_CREATE"), async (req, res) => {
  const {
    inputTen_CongTy,
    inputID_CongTyCha,
    inputDia_Diem,
    inputSDT_CongTy,
    inputEmail_CongTy,
  } = req.body ?? {};
  // let vì bên dưới sẽ đổi "" thành null (sau khi đã kiểm tra xong)
  let { inputNgay_ThanhLap } = req.body ?? {};
  if (!req.phamVi.includes("ALL")) {
    return res.status(403).json({
      message: "Chỉ cấp tập đoàn được tạo công ty",
    });
  }
  // 1. Kiểm tra tên công ty
  if (
    typeof inputTen_CongTy !== "string" ||
    !inputTen_CongTy.trim() ||
    inputTen_CongTy.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên công ty không hợp lệ",
    });
  }

  // 3. Kiểm tra công ty cha
  // "" = không có cha (công ty gốc); khác "" thì phải là số nguyên dương
  if (
    inputID_CongTyCha !== "" &&
    (!Number.isSafeInteger(inputID_CongTyCha) || inputID_CongTyCha <= 0)
  ) {
    return res.status(400).json({
      message: "ID công ty cha phải để trống hoặc là số nguyên dương",
    });
  }

  const idCha = inputID_CongTyCha === "" ? null : inputID_CongTyCha;

  // 4. Kiểm tra địa điểm
  if (
    typeof inputDia_Diem !== "string" ||
    !inputDia_Diem.trim() ||
    inputDia_Diem.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Địa điểm không hợp lệ",
    });
  }

  // 5. Kiểm tra số điện thoại
  // Chỉ nhận chữ số: bắt đầu bằng 0, tổng 10 hoặc 11 số (VD: 0900000001)
  if (
    typeof inputSDT_CongTy !== "string" ||
    !/^0\d{9,10}$/.test(inputSDT_CongTy.trim())
  ) {
    return res.status(400).json({
      message: "Số điện thoại phải gồm 10–11 chữ số và bắt đầu bằng 0",
    });
  }

  // 6. Kiểm tra email
  if (
    typeof inputEmail_CongTy !== "string" ||
    !inputEmail_CongTy.trim() ||
    inputEmail_CongTy.trim().length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_CongTy.trim())
  ) {
    return res.status(400).json({
      message: "Email công ty không hợp lệ",
    });
  }

  // 7. Kiểm tra ngày thành lập
  // "" = không nhập; khác "" thì phải đúng YYYY-MM-DD và là ngày có thật
  if (inputNgay_ThanhLap !== "") {
    // 7a. Kiểm tra định dạng
    if (
      typeof inputNgay_ThanhLap !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_ThanhLap)
    ) {
      return res.status(400).json({
        message: "Ngày thành lập phải để trống hoặc đúng định dạng YYYY-MM-DD",
      });
    }

    // 7b. Kiểm tra ngày có thực sự tồn tại
    const ngay = new Date(inputNgay_ThanhLap + "T00:00:00Z");

    if (
      Number.isNaN(ngay.getTime()) ||
      ngay.toISOString().slice(0, 10) !== inputNgay_ThanhLap
    ) {
      return res.status(400).json({
        message: "Ngày thành lập không hợp lệ",
      });
    }

    // 7c. Lấy ngày hiện tại theo múi giờ Việt Nam
    const homNay = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    // 7d. Không cho phép ngày thành lập ở tương lai
    if (inputNgay_ThanhLap > homNay) {
      return res.status(400).json({
        message: "Ngày thành lập không được lớn hơn ngày hiện tại",
      });
    }
  }

  // Kiểm tra xong mới đổi "" thành null (đổi trước sẽ bị coi là giá trị lạ)
  if (inputNgay_ThanhLap === "") inputNgay_ThanhLap = null;

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 8. Kiểm tra công ty cha (nếu có)
    if (idCha !== null) {
      const [congTyCha] = await connection.query(
        `SELECT ID_CongTy, Trang_Thai
         FROM CongTy
         WHERE ID_CongTy = ?
         FOR UPDATE`,
        [idCha],
      );

      if (congTyCha.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          message: "Công ty cha không tồn tại",
        });
      }

      if (congTyCha[0].Trang_Thai !== 1) {
        await connection.rollback();

        return res.status(409).json({
          message: "Công ty cha không hoạt động",
        });
      }
    }

    // 9. Thêm công ty với mã tạm
    const maTam = `T${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

    const [result] = await connection.query(
      `INSERT INTO CongTy
       (
         Ma_CongTy,
         Ten_CongTy,
         ID_CongTyCha,
         Dia_Diem,
         SDT_CongTy,
         Email_CongTy,
         Ngay_ThanhLap,
         Trang_Thai
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        maTam,
        inputTen_CongTy.trim(),
        idCha,
        inputDia_Diem.trim(),
        inputSDT_CongTy.trim(),
        inputEmail_CongTy.trim(),
        inputNgay_ThanhLap,
      ],
    );

    // 10. Sinh mã công ty chính thức
    const maCongTy = `CT${result.insertId}`;

    await connection.query(
      `UPDATE CongTy
       SET Ma_CongTy = ?
       WHERE ID_CongTy = ?`,
      [maCongTy, result.insertId],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Thêm công ty thành công",
      ID_CongTy: result.insertId,
      Ma_CongTy: maCongTy,
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi thêm công ty:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});
//PUT api cập nhật công ty theo id.

router.put("/:id", phanQuyen("COM_UPDATE"), async (req, res) => {
  const inputid = Number(req.params.id);

  const {
    inputTen_CongTy,
    inputID_CongTyCha,
    inputDia_Diem,
    inputSDT_CongTy,
    inputEmail_CongTy,
  } = req.body ?? {};

  // let vì bên dưới sẽ đổi "" thành null (sau khi đã kiểm tra xong)
  let { inputNgay_ThanhLap } = req.body ?? {};

  // 1. Kiểm tra ID công ty
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID công ty không hợp lệ",
    });
  }

  if (!(await trongPhamVi(req, inputid))) {
    return res.status(404).json({
      message: "Không tìm thấy công ty",
    });
  }
  // 2. Kiểm tra tên công ty
  if (
    typeof inputTen_CongTy !== "string" ||
    !inputTen_CongTy.trim() ||
    inputTen_CongTy.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên công ty không hợp lệ",
    });
  }

  // 4. Kiểm tra địa điểm
  if (
    typeof inputDia_Diem !== "string" ||
    !inputDia_Diem.trim() ||
    inputDia_Diem.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Địa điểm không hợp lệ",
    });
  }

  // 5. Kiểm tra số điện thoại
  // Chỉ nhận chữ số: bắt đầu bằng 0, tổng 10 hoặc 11 số (VD: 0900000001)
  if (
    typeof inputSDT_CongTy !== "string" ||
    !/^0\d{9,10}$/.test(inputSDT_CongTy.trim())
  ) {
    return res.status(400).json({
      message: "Số điện thoại phải gồm 10–11 chữ số và bắt đầu bằng 0",
    });
  }

  // 6. Kiểm tra email
  if (
    typeof inputEmail_CongTy !== "string" ||
    !inputEmail_CongTy.trim() ||
    inputEmail_CongTy.trim().length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_CongTy.trim())
  ) {
    return res.status(400).json({
      message: "Email công ty không hợp lệ",
    });
  }

  // 7. Kiểm tra ngày thành lập
  // "" = không nhập; khác "" thì phải đúng YYYY-MM-DD và là ngày có thật
  if (inputNgay_ThanhLap !== "") {
    // 7a. Kiểm tra định dạng
    if (
      typeof inputNgay_ThanhLap !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_ThanhLap)
    ) {
      return res.status(400).json({
        message: "Ngày thành lập phải để trống hoặc đúng định dạng YYYY-MM-DD",
      });
    }

    // 7b. Kiểm tra ngày có thực sự tồn tại
    const ngay = new Date(inputNgay_ThanhLap + "T00:00:00Z");

    if (
      Number.isNaN(ngay.getTime()) ||
      ngay.toISOString().slice(0, 10) !== inputNgay_ThanhLap
    ) {
      return res.status(400).json({
        message: "Ngày thành lập không hợp lệ",
      });
    }

    // 7c. Lấy ngày hiện tại theo múi giờ Việt Nam
    const homNay = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    // 7d. Không cho phép ngày thành lập ở tương lai
    if (inputNgay_ThanhLap > homNay) {
      return res.status(400).json({
        message: "Ngày thành lập không được lớn hơn ngày hiện tại",
      });
    }
  }

  // Kiểm tra xong mới đổi "" thành null (đổi trước sẽ bị coi là giá trị lạ)
  if (inputNgay_ThanhLap === "") inputNgay_ThanhLap = null;

  // 8. Kiểm tra công ty cha
  // "" = không có cha (công ty gốc); khác "" thì phải là số nguyên dương
  if (
    inputID_CongTyCha !== "" &&
    (!Number.isSafeInteger(inputID_CongTyCha) || inputID_CongTyCha <= 0)
  ) {
    return res.status(400).json({
      message: "ID công ty cha phải để trống hoặc là số nguyên dương",
    });
  }

  const idCha = inputID_CongTyCha === "" ? null : inputID_CongTyCha;

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 9. Lấy công ty hiện tại
    const [congTy] = await connection.query(
      `SELECT ID_CongTy, ID_CongTyCha, Trang_Thai
       FROM CongTy
       WHERE ID_CongTy = ?
       FOR UPDATE`,
      [inputid],
    );

    if (congTy.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy công ty",
      });
    }

    // 9b. Công ty ngừng hoạt động thì không được cập nhật
    if (congTy[0].Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Công ty đã ngừng hoạt động, không được cập nhật",
      });
    }
    if (!req.phamVi.includes("ALL") && idCha !== congTy[0].ID_CongTyCha) {
      await connection.rollback();

      return res.status(403).json({
        message: "Chỉ cấp tập đoàn được đổi công ty cha",
      });
    }
    // 10. Xác định công ty cha mới
    let idChaMoi = congTy[0].ID_CongTyCha;

    if (idCha !== idChaMoi) {
      idChaMoi = idCha;

      let idDangKiemTra = idChaMoi;
      const daDuyet = new Set();

      // Duyệt ngược từ cha mới lên công ty cấp cao nhất
      while (idDangKiemTra !== null) {
        // Không được chọn chính mình hoặc hậu duệ làm cha
        if (idDangKiemTra === inputid) {
          await connection.rollback();

          return res.status(409).json({
            message: "Không được chọn chính mình hoặc công ty cấp dưới làm cha",
          });
        }

        // Kiểm tra vòng lặp đã tồn tại
        if (daDuyet.has(idDangKiemTra)) {
          await connection.rollback();

          return res.status(409).json({
            message: "Cấu trúc phân cấp công ty có vòng lặp",
          });
        }

        daDuyet.add(idDangKiemTra);

        const [rows] = await connection.query(
          `SELECT ID_CongTyCha, Ten_CongTy, Trang_Thai
           FROM CongTy
           WHERE ID_CongTy = ?
           FOR UPDATE`,
          [idDangKiemTra],
        );

        if (rows.length === 0) {
          await connection.rollback();

          return res.status(404).json({
            message: "Công ty cha không tồn tại",
          });
        }

        const cha = rows[0];

        // Công ty đang hoạt động chỉ được có cha hoạt động
        if (congTy[0].Trang_Thai === 1 && cha.Trang_Thai !== 1) {
          await connection.rollback();

          return res.status(409).json({
            message: `Công ty "${cha.Ten_CongTy}" không hoạt động`,
          });
        }

        // Di chuyển lên công ty cha tiếp theo
        idDangKiemTra = cha.ID_CongTyCha;
      }
    }

    // 11. Cập nhật công ty
    await connection.query(
      `UPDATE CongTy
       SET Ten_CongTy = ?,
           ID_CongTyCha = ?,
           Dia_Diem = ?,
           SDT_CongTy = ?,
           Email_CongTy = ?,
           Ngay_ThanhLap = ?
       WHERE ID_CongTy = ?`,
      [
        inputTen_CongTy.trim(),
        idChaMoi,
        inputDia_Diem.trim(),
        inputSDT_CongTy.trim(),
        inputEmail_CongTy.trim(),
        inputNgay_ThanhLap,
        inputid,
      ],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Cập nhật công ty thành công",
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi cập nhật công ty:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

//PATCH api chuyển đổi trạng thái, 0 là ngừng hoạt đông, và 1 là đang hoạt động.
// PATCH /trang-thai/:id  (đổi trạng thái công ty)
// Ngừng từ dưới lên: không còn phòng ban và công ty con hoạt động.
// Mở lại từ trên xuống: công ty cha (nếu có) phải đang hoạt động.
router.patch("/trang-thai/:id", phanQuyen("COM_STATUS"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputTrang_Thai } = req.body ?? {};

  // 1. Kiểm tra ID công ty
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({ message: "ID công ty không hợp lệ" });
  }

  // 2. Kiểm tra trạng thái
  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({ message: "Trạng thái không hợp lệ" });
  }
  if (!req.phamVi.includes("ALL")) {
    return res.status(403).json({
      message: "Chỉ cấp tập đoàn được đổi trạng thái công ty",
    });
  }
  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 3. Khóa X dòng công ty đang sửa.
    // Chặn: người khác ngừng/sửa công ty này, hoặc tạo phòng ban,
    // mở công ty con dưới công ty này (những việc đó cần S trên dòng này).
    // Song song: công ty khác, và mọi SELECT thường.
    const [congTy] = await connection.query(
      `SELECT ID_CongTy, ID_CongTyCha, Trang_Thai
       FROM CongTy
       WHERE ID_CongTy = ?
       FOR UPDATE`,
      [inputid],
    );

    if (congTy.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Không tìm thấy công ty" });
    }

    const ct = congTy[0];

    // 4. Đã ở trạng thái này rồi
    if (ct.Trang_Thai === inputTrang_Thai) {
      await connection.commit();
      return res.status(200).json({ message: "Công ty đã ở trạng thái này" });
    }

    // 5. NGỪNG: nhìn xuống (đọc thường, không cần khóa thêm)
    // An toàn vì mọi API làm một phòng ban hoặc công ty con hoạt động
    // đều phải FOR SHARE dòng công ty này, mà ta đang giữ X.
    if (inputTrang_Thai === 0) {
      const [phongBan] = await connection.query(
        `SELECT ID_PhongBan
         FROM PhongBan
         WHERE ID_CongTy = ? AND Trang_Thai = 1
         LIMIT 1`,
        [inputid],
      );

      if (phongBan.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          message:
            "Không thể ngừng hoạt động vì công ty còn phòng ban đang hoạt động",
        });
      }

      const [congTyCon] = await connection.query(
        `SELECT ID_CongTy
         FROM CongTy
         WHERE ID_CongTyCha = ? AND Trang_Thai = 1
         LIMIT 1`,
        [inputid],
      );

      if (congTyCon.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          message:
            "Không thể ngừng hoạt động vì công ty còn công ty con đang hoạt động",
        });
      }
    }

    // 6. MỞ LẠI: nhìn lên. Công ty gốc (cha NULL) bỏ qua.
    // Khóa S dòng cha: giữ cha đứng yên đến COMMIT.
    // Chặn: người ngừng cha (cần X).
    // Song song: người khác cũng mở công ty con khác của cùng cha (S cùng S).
    if (inputTrang_Thai === 1 && ct.ID_CongTyCha !== null) {
      const [congTyCha] = await connection.query(
        `SELECT ID_CongTy, Trang_Thai
         FROM CongTy
         WHERE ID_CongTy = ?
         FOR SHARE`,
        [ct.ID_CongTyCha],
      );

      if (congTyCha.length === 0) {
        await connection.rollback();
        return res.status(409).json({ message: "Công ty cha không tồn tại" });
      }

      if (congTyCha[0].Trang_Thai !== 1) {
        await connection.rollback();
        return res.status(409).json({
          message:
            "Công ty cha đang ngừng hoạt động. Hãy mở công ty cha trước.",
        });
      }
    }

    // 7. Cập nhật trạng thái
    await connection.query(
      `UPDATE CongTy
       SET Trang_Thai = ?
       WHERE ID_CongTy = ?`,
      [inputTrang_Thai, inputid],
    );

    // 8. COMMIT: nhả toàn bộ khóa
    await connection.commit();

    return res.status(200).json({
      message: "Chuyển trạng thái công ty thành công",
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi chuyển trạng thái công ty:", err);

    if (
      err.code === "ER_LOCK_DEADLOCK" ||
      err.code === "ER_LOCK_WAIT_TIMEOUT"
    ) {
      return res.status(409).json({
        message: "Dữ liệu đang được cập nhật đồng thời. Vui lòng thử lại.",
      });
    }

    return res.status(500).json({ message: "Lỗi máy chủ" });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});
// xuất router
module.exports = router;
