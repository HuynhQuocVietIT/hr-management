const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { randomBytes } = require("node:crypto");
const phanQuyen = require("../middleware/phanQuyen");

// Công ty này có nằm trong phạm vi của người đang đăng nhập không
// Dùng lại req.dsCongTy do phanQuyen đã tra sẵn, không hỏi DB thêm
async function trongPhamVi(req, idCongTy) {
  // ALL: công ty nào cũng được
  if (req.phamVi.includes("ALL")) return true;

  // COMPANY nhưng không tìm ra công ty nào của họ: không được làm gì
  if (req.dsCongTy.length === 0) return false;

  // Công ty phải nằm trong danh sách công ty của họ
  return req.dsCongTy.includes(idCongTy);
}

// Phòng ban này có XEM được không (chỉ dùng cho API xem)
// COMPANY: theo công ty. DEPT: phòng ban mình và con cháu. OWN: phòng ban mình đang giữ chức vụ
function xemDuocPhongBan(req, phongBan) {
  if (req.phamVi.includes("ALL")) return true;
  return (
    req.dsCongTy.includes(phongBan.ID_CongTy) ||
    req.dsPhongBan.includes(phongBan.ID_PhongBan) ||
    req.dsPhongBanXem.includes(phongBan.ID_PhongBan)
  );
}

//GET api Lấy danh sách phòng ban
router.get("/", phanQuyen("DEPT_VIEW"), async (req, res) => {
  try {
    let dieuKien = "";
    const thamSo = [];

    // Không phải ALL: gom điều kiện theo từng phạm vi, nối bằng OR
    if (!req.phamVi.includes("ALL")) {
      const cacDieuKien = [];
      if (req.dsCongTy.length > 0) {
        cacDieuKien.push("ID_CongTy IN (?)");
        thamSo.push(req.dsCongTy);
      }
      if (req.dsPhongBan.length > 0) {
        cacDieuKien.push("ID_PhongBan IN (?)");
        thamSo.push(req.dsPhongBan);
      }
      if (req.dsPhongBanXem.length > 0) {
        cacDieuKien.push("ID_PhongBan IN (?)");
        thamSo.push(req.dsPhongBanXem);
      }

      // Không phạm vi nào có gì để xem
      if (cacDieuKien.length === 0) {
        return res.status(200).json([]);
      }
      dieuKien = "WHERE " + cacDieuKien.join(" OR ");
    }

    const [rows] = await db.query(`SELECT * FROM PhongBan ${dieuKien}`, thamSo);

    return res.status(200).json(rows);

  } catch (err) {
    console.error("Lỗi lấy danh sách phòng ban:", err);

    return res.status(500).json({
      message: "Không thể lấy danh sách phòng ban",
    });
  }
});
//GET api Lấy danh sách phòng ban theo id 
router.get("/:id", phanQuyen("DEPT_VIEW"), async (req, res) => {
  try {
    const inputid = Number(req.params.id);

    // Kiểm tra ID phòng ban
    if (!Number.isSafeInteger(inputid) || inputid <= 0) {
      return res.status(400).json({
        message: "ID phòng ban không hợp lệ",
      });
    }

    const [rows] = await db.query(
      `SELECT *
       FROM PhongBan
       WHERE ID_PhongBan = ?`,
      [inputid]
    );

    // Không tìm thấy phòng ban
    if (rows.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy phòng ban",
      });
    }

    // Phòng ban ngoài phạm vi xem: trả 404 như không tồn tại
    if (!xemDuocPhongBan(req, rows[0])) {
      return res.status(404).json({
        message: "Không tìm thấy phòng ban",
      });
    }

    return res.status(200).json(rows[0]);

  } catch (err) {
    console.error("Lỗi lấy chi tiết phòng ban:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});
// POST api thêm phòng ban

router.post("/", phanQuyen("DEPT_CREATE"), async (req, res) => {
  const {
    inputTen_PhongBan,
    inputID_CongTy,
    inputID_PhongBanCha,
    inputTrang_Thai
  } = req.body ?? {};

  // let vì bên dưới sẽ đổi "" thành null (sau khi đã kiểm tra xong)
  let { inputEmail_PhongBan, inputNgay_ThanhLap } = req.body ?? {};

  // 1. Kiểm tra dữ liệu đầu vào
  if (
    typeof inputTen_PhongBan !== "string" ||
    !inputTen_PhongBan.trim() ||
    inputTen_PhongBan.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên phòng ban không hợp lệ"
    });
  }

  if (
    !Number.isSafeInteger(inputID_CongTy) ||
    inputID_CongTy <= 0
  ) {
    return res.status(400).json({
      message: "ID công ty không hợp lệ"
    });
  }

  // Phòng ban cha: "" = không có cha; khác "" thì phải là số nguyên dương
  if (
    inputID_PhongBanCha !== "" &&
    (!Number.isSafeInteger(inputID_PhongBanCha) || inputID_PhongBanCha <= 0)
  ) {
    return res.status(400).json({
      message: "ID phòng ban cha phải để trống hoặc là số nguyên dương"
    });
  }

  const idCha = inputID_PhongBanCha === "" ? null : inputID_PhongBanCha;

  // Email: "" = không nhập; khác "" thì phải là chuỗi, tối đa 100 ký tự
  if (
    inputEmail_PhongBan !== "" &&
    (
      typeof inputEmail_PhongBan !== "string" ||
      !inputEmail_PhongBan.trim() ||
      inputEmail_PhongBan.trim().length > 100
    )
  ) {
    return res.status(400).json({
      message: "Email phòng ban không hợp lệ"
    });
  }

  // Ngày thành lập: "" = không nhập; khác "" thì phải đúng YYYY-MM-DD
  if (inputNgay_ThanhLap !== "") {
    if (
      typeof inputNgay_ThanhLap !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_ThanhLap)
    ) {
      return res.status(400).json({
        message: "Ngày thành lập phải để trống hoặc đúng định dạng YYYY-MM-DD"
      });
    }

    const ngay = new Date(inputNgay_ThanhLap + "T00:00:00Z");

    if (
      Number.isNaN(ngay.getTime()) ||
      ngay.toISOString().slice(0, 10) !== inputNgay_ThanhLap
    ) {
      return res.status(400).json({
        message: "Ngày thành lập không hợp lệ"
      });
    }
  }

  // Trạng thái: trống (thiếu trường, null, "") thì trả lỗi
  if (
    inputTrang_Thai === undefined ||
    inputTrang_Thai === null ||
    inputTrang_Thai === ""
  ) {
    return res.status(400).json({
      message: "Trạng thái không được để trống"
    });
  }

  if (inputTrang_Thai !== 0 && inputTrang_Thai !== 1) {
    return res.status(400).json({
      message: "Trạng thái phải là 0 hoặc 1"
    });
  }

  const trangThai = inputTrang_Thai;

  // Kiểm tra xong mới đổi "" thành null (đổi trước sẽ bị coi là giá trị lạ)
  if (inputEmail_PhongBan === "") inputEmail_PhongBan = null;
  if (inputNgay_ThanhLap === "") inputNgay_ThanhLap = null;

  // Được tạo phòng ban khi thỏa MỘT trong hai:
  // - theo công ty: ALL, hoặc COMPANY và công ty đích nằm trong phạm vi
  // - theo phòng ban: DEPT, có phòng ban cha và cha nằm trong cây phòng ban của mình
  const theoCongTy = await trongPhamVi(req, inputID_CongTy);
  const theoPhongBan = idCha !== null && req.dsPhongBan.includes(idCha);

  if (!theoCongTy && !theoPhongBan) {
    return res.status(404).json({
      message:
        req.dsPhongBan.length > 0
          ? "Không tìm thấy phòng ban cha"
          : "Không tìm thấy công ty",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 2. Kiểm tra công ty
    const [congTy] = await connection.query(
      `SELECT ID_CongTy, Trang_Thai
       FROM CongTy
       WHERE ID_CongTy = ?
       FOR UPDATE`,
      [inputID_CongTy]
    );

    if (congTy.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Công ty không tồn tại"
      });
    }

    if (congTy[0].Trang_Thai !== 1) {
      await connection.rollback();
      return res.status(409).json({
        message: "Không thể thêm phòng ban vào công ty ngừng hoạt động"
      });
    }

    // 3. Kiểm tra phòng ban cha (nếu có)
    if (idCha !== null) {
      const [phongBanCha] = await connection.query(
        `SELECT ID_PhongBan, ID_CongTy, Trang_Thai
         FROM PhongBan
         WHERE ID_PhongBan = ?
         FOR UPDATE`,
        [idCha]
      );

      if (phongBanCha.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          message: "Phòng ban cha không tồn tại"
        });
      }

      // Cha phải thuộc cùng công ty
      if (phongBanCha[0].ID_CongTy !== inputID_CongTy) {
        await connection.rollback();
        return res.status(409).json({
          message: "Phòng ban cha phải thuộc cùng công ty"
        });
      }

      // Nếu phòng ban mới hoạt động, cha phải hoạt động
      if (
        trangThai === 1 &&
        phongBanCha[0].Trang_Thai !== 1
      ) {
        await connection.rollback();
        return res.status(409).json({
          message: "Phòng ban cha không hoạt động"
        });
      }
    }

    // 4. Thêm phòng ban, dùng mã tạm trước
    const maTam = `T${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

    const [result] = await connection.query(
      `INSERT INTO PhongBan
       (
         Ma_PhongBan,
         Ten_PhongBan,
         ID_CongTy,
         ID_PhongBanCha,
         Email_PhongBan,
         Ngay_ThanhLap,
         Trang_Thai
       )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        maTam,
        inputTen_PhongBan.trim(),
        inputID_CongTy,
        idCha,
        inputEmail_PhongBan === null
          ? null
          : inputEmail_PhongBan.trim(),
        inputNgay_ThanhLap,
        trangThai
      ]
    );

    // 5. Tạo mã chính thức từ ID tự tăng
    const maPhongBan = `PB${result.insertId}`;

    await connection.query(
      `UPDATE PhongBan
       SET Ma_PhongBan = ?
       WHERE ID_PhongBan = ?`,
      [maPhongBan, result.insertId]
    );

    await connection.commit();

    return res.status(201).json({
      message: "Thêm phòng ban thành công",
      ID_PhongBan: result.insertId,
      Ma_PhongBan: maPhongBan
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi thêm phòng ban:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


// PUT api update phòng ban theo id 

router.put("/:id", phanQuyen("DEPT_UPDATE"), async (req, res) => {
  const inputid = Number(req.params.id);

  const {
    inputTen_PhongBan,
    inputID_PhongBanCha
  } = req.body ?? {};

  // let vì bên dưới sẽ đổi "" thành null (sau khi đã kiểm tra xong)
  let { inputEmail_PhongBan, inputNgay_ThanhLap } = req.body ?? {};

  // 1. Kiểm tra ID phòng ban
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID phòng ban không hợp lệ"
    });
  }

  // 2. Kiểm tra tên phòng ban
  if (
    typeof inputTen_PhongBan !== "string" ||
    !inputTen_PhongBan.trim() ||
    inputTen_PhongBan.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên phòng ban không hợp lệ"
    });
  }

  // 3. Kiểm tra email
  // "" = không nhập; khác "" thì phải là chuỗi, tối đa 100 ký tự
  if (
    inputEmail_PhongBan !== "" &&
    (
      typeof inputEmail_PhongBan !== "string" ||
      !inputEmail_PhongBan.trim() ||
      inputEmail_PhongBan.trim().length > 100
    )
  ) {
    return res.status(400).json({
      message: "Email phòng ban không hợp lệ"
    });
  }

  // 4. Kiểm tra ngày thành lập
  // "" = không nhập; khác "" thì phải đúng YYYY-MM-DD và là ngày có thật
  if (inputNgay_ThanhLap !== "") {
    if (
      typeof inputNgay_ThanhLap !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_ThanhLap)
    ) {
      return res.status(400).json({
        message: "Ngày thành lập phải để trống hoặc đúng định dạng YYYY-MM-DD"
      });
    }

    const ngay = new Date(inputNgay_ThanhLap + "T00:00:00Z");

    if (
      Number.isNaN(ngay.getTime()) ||
      ngay.toISOString().slice(0, 10) !== inputNgay_ThanhLap
    ) {
      return res.status(400).json({
        message: "Ngày thành lập không hợp lệ"
      });
    }
  }

  // 5. Kiểm tra ID phòng ban cha
  // "" = không có cha; khác "" thì phải là số nguyên dương
  if (
    inputID_PhongBanCha !== "" &&
    (
      !Number.isSafeInteger(inputID_PhongBanCha) ||
      inputID_PhongBanCha <= 0
    )
  ) {
    return res.status(400).json({
      message: "ID phòng ban cha phải để trống hoặc là số nguyên dương"
    });
  }

  const idCha = inputID_PhongBanCha === "" ? null : inputID_PhongBanCha;

  // Kiểm tra xong mới đổi "" thành null (đổi trước sẽ bị coi là giá trị lạ)
  if (inputEmail_PhongBan === "") inputEmail_PhongBan = null;
  if (inputNgay_ThanhLap === "") inputNgay_ThanhLap = null;

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 6. Lấy và khóa phòng ban cần sửa
    const [phongBan] = await connection.query(
      `SELECT ID_PhongBan, ID_CongTy,
              ID_PhongBanCha, Trang_Thai
       FROM PhongBan
       WHERE ID_PhongBan = ?
       FOR UPDATE`,
      [inputid]
    );
    
    if (phongBan.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban"
      });
    }
    // Được sửa phòng ban khi thỏa MỘT trong hai:
    // - theo công ty: ALL, hoặc COMPANY và công ty của phòng ban nằm trong phạm vi
    // - theo phòng ban: DEPT, phòng ban đang sửa nằm trong cây phòng ban của mình
    const theoCongTy = await trongPhamVi(req, phongBan[0].ID_CongTy);
    const theoPhongBan = req.dsPhongBan.includes(inputid);

    // Ngoài phạm vi: trả 404 như không tồn tại
    if (!theoCongTy && !theoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban",
      });
    }

    // Chỉ có quyền theo phòng ban (DEPT): cha mới cũng phải nằm trong cây của mình
    // (cha rỗng cũng không được, vì phòng ban gốc không thuộc nhánh nào)
    if (
      !theoCongTy &&
      idCha !== phongBan[0].ID_PhongBanCha &&
      (idCha === null || !req.dsPhongBan.includes(idCha))
    ) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban cha",
      });
    }

    let idChaMoi = phongBan[0].ID_PhongBanCha;

    // 7. Chỉ kiểm tra cây khi yêu cầu đổi cha
    if (idCha !== idChaMoi) {
      idChaMoi = idCha;

      let idDangKiemTra = idChaMoi;
      const daDuyet = new Set();

      // Duyệt từ cha mới lên các cấp cha
      while (idDangKiemTra !== null) {

        // 7.1. Phát hiện chọn chính mình/con cháu
        if (idDangKiemTra === inputid) {
          await connection.rollback();

          return res.status(409).json({
            message: "Không được chọn chính mình hoặc phòng ban cấp dưới làm cha"
          });
        }

        // 7.2. Phát hiện vòng lặp có sẵn
        if (daDuyet.has(idDangKiemTra)) {
          await connection.rollback();

          return res.status(409).json({
            message: "Cấu trúc phân cấp phòng ban có vòng lặp"
          });
        }

        daDuyet.add(idDangKiemTra);

        // 7.3. Lấy thông tin phòng ban cha hiện tại
        const [rows] = await connection.query(
          `SELECT ID_PhongBan, ID_CongTy,
                  ID_PhongBanCha, Ten_PhongBan,
                  Trang_Thai
           FROM PhongBan
           WHERE ID_PhongBan = ?
           FOR UPDATE`,
          [idDangKiemTra]
        );

        if (rows.length === 0) {
          await connection.rollback();

          return res.status(404).json({
            message: "Không tìm thấy phòng ban cha"
          });
        }

        const cha = rows[0];

        // 7.4. Không cho gắn cha khác công ty
        if (cha.ID_CongTy !== phongBan[0].ID_CongTy) {
          await connection.rollback();

          return res.status(409).json({
            message: "Phòng ban cha phải thuộc cùng công ty"
          });
        }

        // 7.5. Phòng ban đang hoạt động
        // phải có toàn bộ cấp cha đang hoạt động
        if (
          phongBan[0].Trang_Thai === 1 &&
          cha.Trang_Thai !== 1
        ) {
          await connection.rollback();

          return res.status(409).json({
            message: `Không thể cập nhật vì phòng ban "${cha.Ten_PhongBan}" không hoạt động`
          });
        }

        // 7.6. Đi lên phòng ban cha cấp trên
        idDangKiemTra = cha.ID_PhongBanCha;
      }
    }

    // 8. Cập nhật phòng ban
    await connection.query(
      `UPDATE PhongBan
       SET Ten_PhongBan = ?,
           Email_PhongBan = ?,
           Ngay_ThanhLap = ?,
           ID_PhongBanCha = ?
       WHERE ID_PhongBan = ?`,
      [
        inputTen_PhongBan.trim(),
        inputEmail_PhongBan === null
          ? null
          : inputEmail_PhongBan.trim(),
        inputNgay_ThanhLap,
        idChaMoi,
        inputid
      ]
    );

    await connection.commit();

    return res.status(200).json({
      message: "Cập nhật phòng ban thành công"
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi cập nhật phòng ban:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// PATCH api Chuyển trạng thái phòng ban
router.patch("/:id/trang-thai", phanQuyen("DEPT_STATUS"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputTrang_Thai } = req.body ?? {};

  // 1. Kiểm tra ID phòng ban
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID phòng ban không hợp lệ",
    });
  }

  // 2. Kiểm tra trạng thái
  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({
      message: "Trạng thái không hợp lệ",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 3. Lấy thông tin phòng ban hiện tại
    const [phongBan] = await connection.query(
      `SELECT ID_PhongBan, ID_CongTy, ID_PhongBanCha, Trang_Thai
       FROM PhongBan
       WHERE ID_PhongBan = ?
       FOR UPDATE`,
      [inputid]
    );

    if (phongBan.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban",
      });
    }

    // Phòng ban thuộc công ty ngoài phạm vi: trả 404 như không tồn tại
    // hoặc phòng ban nằm ngoài danh sách phòng ban của người DEPT
    const theoCongTy = await trongPhamVi(req, phongBan[0].ID_CongTy);
    const theoPhongBan = req.dsPhongBan.includes(inputid);

    if (!theoCongTy && !theoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban",
      });
    }

    // 4. Kiểm tra trạng thái hiện tại
    if (phongBan[0].Trang_Thai === inputTrang_Thai) {
      await connection.commit();

      return res.status(200).json({
        message: "Phòng ban đã ở trạng thái này",
      });
    }

    // 5. Ngừng hoạt động phòng ban
    if (inputTrang_Thai === 0) {

      // Kiểm tra chức vụ đang hoạt động
      const [chucVu] = await connection.query(
        `SELECT ID_ChucVu
         FROM ChucVu
         WHERE ID_PhongBan = ?
           AND Trang_Thai = 1
         LIMIT 1`,
        [inputid]
      );

      if (chucVu.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message: "Không thể ngừng phòng ban vì còn chức vụ đang hoạt động",
        });
      }

      // Kiểm tra phòng ban con đang hoạt động
      const [phongBanCon] = await connection.query(
        `SELECT ID_PhongBan
         FROM PhongBan
         WHERE ID_PhongBanCha = ?
           AND Trang_Thai = 1
         LIMIT 1`,
        [inputid]
      );

      if (phongBanCon.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message: "Không thể ngừng phòng ban vì còn phòng ban con đang hoạt động",
        });
      }
    }

    // 6. Mở lại phòng ban
    if (inputTrang_Thai === 1) {

      // Kiểm tra công ty đang hoạt động
      const [congTy] = await connection.query(
        `SELECT ID_CongTy
         FROM CongTy
         WHERE ID_CongTy = ?
           AND Trang_Thai = 1
         FOR UPDATE`,
        [phongBan[0].ID_CongTy]
      );

      if (congTy.length === 0) {
        await connection.rollback();

        return res.status(409).json({
          message: "Không thể mở lại vì công ty chưa hoạt động",
        });
      }

      // Kiểm tra phòng ban cha (nếu có)
      if (phongBan[0].ID_PhongBanCha != null) {
        const [phongBanCha] = await connection.query(
          `SELECT ID_PhongBan
           FROM PhongBan
           WHERE ID_PhongBan = ?
             AND ID_CongTy = ?
             AND Trang_Thai = 1
           FOR UPDATE`,
          [
            phongBan[0].ID_PhongBanCha,
            phongBan[0].ID_CongTy
          ]
        );

        if (phongBanCha.length === 0) {
          await connection.rollback();

          return res.status(409).json({
            message: "Không thể mở lại vì phòng ban cha chưa hoạt động",
          });
        }
      }
    }

    // 7. Cập nhật trạng thái
    await connection.query(
      `UPDATE PhongBan
       SET Trang_Thai = ?
       WHERE ID_PhongBan = ?`,
      [inputTrang_Thai, inputid]
    );

    await connection.commit();

    return res.status(200).json({
      message: "Chuyển trạng thái phòng ban thành công",
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi chuyển trạng thái phòng ban:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});
module.exports = router;