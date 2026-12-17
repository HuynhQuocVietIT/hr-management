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
// Chức vụ này có XEM được không: thỏa MỘT trong ba đường (công ty, phòng ban, chính mình)
// Chỉ dùng cho GET; các API ghi vẫn dùng trongPhamVi
function xemDuocChucVu(req, chucVu) {
  if (req.phamVi.includes("ALL")) return true;

  return (
    req.dsCongTy.includes(chucVu.ID_CongTy) ||
    req.dsPhongBan.includes(chucVu.ID_PhongBan) ||
    req.dsChucVuXem.includes(chucVu.ID_ChucVu)
  );
}
// API 01: Lấy danh sách chức vụ
router.get("/",phanQuyen("POS_VIEW"), async (req, res) => {
  try {

    let dieuKien = "";
    const thamSo = [];

    // Không phải ALL: chỉ thấy chức vụ thỏa MỘT trong các điều kiện của mình
    if (!req.phamVi.includes("ALL")) {
      const cacDieuKien = [];

      // COMPANY: chức vụ thuộc công ty của mình
      if (req.dsCongTy.length > 0) {
        cacDieuKien.push("PB.ID_CongTy IN (?)");
        thamSo.push(req.dsCongTy);
      }
      // DEPT: chức vụ thuộc phòng ban trong cây của mình
      if (req.dsPhongBan.length > 0) {
        cacDieuKien.push("PB.ID_PhongBan IN (?)");
        thamSo.push(req.dsPhongBan);
      }
      // OWN: chức vụ chính mình đang giữ
      if (req.dsChucVuXem.length > 0) {
        cacDieuKien.push("CV.ID_ChucVu IN (?)");
        thamSo.push(req.dsChucVuXem);
      }

      // Không có điều kiện nào thì không có gì để xem
      if (cacDieuKien.length === 0) {
        return res.status(200).json([]);
      }
      dieuKien = "WHERE " + cacDieuKien.join(" OR ");
    }

    const [rows] = await db.query(
      `SELECT
          CV.*,
          PB.Ten_PhongBan,
          PB.ID_CongTy,
          CT.Ten_CongTy
       FROM ChucVu CV
       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan
       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy
       ${dieuKien}
       ORDER BY CV.ID_ChucVu DESC`,
      thamSo
    );

    return res.status(200).json(rows);

  } catch (err) {
    console.error("Lỗi lấy danh sách chức vụ:", err);

    return res.status(500).json({
      message: "Không thể lấy danh sách chức vụ"
    });
  }
});
// API 02: Lấy chi tiết chức vụ theo ID
router.get("/:id",phanQuyen("POS_VIEW"), async (req, res) => {
  try {
    const inputid = Number(req.params.id);

    // 1. Kiểm tra ID chức vụ
    if (!Number.isSafeInteger(inputid) || inputid <= 0) {
      return res.status(400).json({
        message: "ID chức vụ không hợp lệ",
      });
    }

    // 2. Truy vấn thông tin chức vụ
    const [rows] = await db.query(
      `SELECT
          CV.*,
          PB.Ten_PhongBan,
          PB.ID_CongTy,
          CT.Ten_CongTy
       FROM ChucVu CV
       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan
       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy
       WHERE CV.ID_ChucVu = ?`,
      [inputid]
    );

    // 3. Kiểm tra chức vụ tồn tại
    if (rows.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy chức vụ",
      });
    }

     // Chức vụ nằm ngoài công ty của người này: coi như không tồn tại
    if (!xemDuocChucVu(req, rows[0])) {
      return res.status(404).json({
        message: "Không tìm thấy chức vụ",
      });
    }

    // 4. Trả về một chức vụ
    return res.status(200).json(rows[0]);

  } catch (err) {
    console.error("Lỗi lấy chi tiết chức vụ:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});

// API 03: Cập nhật thông tin chức vụ
router.put("/:id",phanQuyen("POS_UPDATE"),async (req, res) => {
  const inputid = Number(req.params.id);

  const {
    inputTen_ChucVu,
    inputMo_Ta,
    inputID_CongTy,
    inputID_PhongBan
  } = req.body ?? {};

  // 1. Kiểm tra ID chức vụ
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID chức vụ không hợp lệ"
    });
  }

  // 2. Kiểm tra tên chức vụ
  if (
    typeof inputTen_ChucVu !== "string" ||
    !inputTen_ChucVu.trim() ||
    inputTen_ChucVu.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên chức vụ không hợp lệ"
    });
  }

  // 3. Kiểm tra mô tả
  if (
    typeof inputMo_Ta !== "string" ||
    !inputMo_Ta.trim() ||
    inputMo_Ta.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Mô tả chức vụ không hợp lệ"
    });
  }

  // 4. Kiểm tra ID công ty (bắt buộc, số nguyên dương)
  if (
    !Number.isSafeInteger(inputID_CongTy) ||
    inputID_CongTy <= 0
  ) {
    return res.status(400).json({
      message: "ID công ty không hợp lệ"
    });
  }

  // 4b. Kiểm tra ID phòng ban (bắt buộc, số nguyên dương)
  if (
    !Number.isSafeInteger(inputID_PhongBan) ||
    inputID_PhongBan <= 0
  ) {
    return res.status(400).json({
      message: "ID phòng ban không hợp lệ"
    });
  }
    // 4c. Công ty gửi lên nằm ngoài phạm vi của người này: coi như không tồn tại
  // Người DEPT không có công ty trong phạm vi: bỏ qua chốt sớm này,
  // đã có 5a (chức vụ đang sửa) và 6b2 (phòng ban đích) kiểm theo phòng ban
  if (!(await trongPhamVi(req, inputID_CongTy)) && req.dsPhongBan.length === 0) {
    return res.status(404).json({
      message: "Không tìm thấy công ty"
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 5. Lấy và khóa chức vụ (chặn bổ nhiệm chen vào khi đang chuyển)
  
    const [chucVu] = await connection.query(
      `SELECT CV.ID_ChucVu, CV.ID_PhongBan, CV.Trang_Thai, PB.ID_CongTy
       FROM ChucVu CV
       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan
       WHERE CV.ID_ChucVu = ?
       FOR UPDATE`,
      [inputid]
    );
    if (chucVu.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy chức vụ"
      });
    }
  // 5a. Chức vụ đang sửa phải thỏa MỘT trong hai: công ty của nó trong phạm vi,
    // hoặc phòng ban của nó nằm trong cây phòng ban của người DEPT. Không thỏa: coi như không tồn tại
    const chucVuTheoCongTy = await trongPhamVi(req, chucVu[0].ID_CongTy);
    const chucVuTheoPhongBan = req.dsPhongBan.includes(chucVu[0].ID_PhongBan);

    if (!chucVuTheoCongTy && !chucVuTheoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy chức vụ"
      });
    }
    
    // 5b. Chức vụ ngừng hoạt động thì không được cập nhật
    if (chucVu[0].Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Chức vụ đã ngừng hoạt động, không được cập nhật"
      });
    }

    // 6. Mỗi lần cập nhật: kiểm tra phòng ban và công ty tại thời điểm này
    const [phongBan] = await connection.query(
      `SELECT PB.ID_CongTy,
              PB.Trang_Thai AS Trang_Thai_PhongBan,
              CT.Trang_Thai AS Trang_Thai_CongTy
       FROM PhongBan PB
       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy
       WHERE PB.ID_PhongBan = ?
       FOR UPDATE`,
      [inputID_PhongBan]
    );

    // 6a. Phòng ban phải tồn tại
    if (phongBan.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Phòng ban không tồn tại"
      });
    }

    // 6b. Phòng ban phải thuộc đúng công ty đã chọn
    if (phongBan[0].ID_CongTy !== inputID_CongTy) {
      await connection.rollback();

      return res.status(422).json({
        message: "Phòng ban không thuộc công ty đã chọn. Vui lòng chọn lại."
      });
    }

    // 6b2. Phòng ban đích (đọc từ DB) cũng phải thỏa MỘT trong hai: công ty trong phạm vi,
    // hoặc phòng ban nằm trong cây của người DEPT (không kéo chức vụ sang nhánh người khác)
    const dichTheoCongTy = await trongPhamVi(req, phongBan[0].ID_CongTy);
    const dichTheoPhongBan = req.dsPhongBan.includes(inputID_PhongBan);

    if (!dichTheoCongTy && !dichTheoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy phòng ban"
      });
    }

    // 6c. Công ty phải đang hoạt động
    if (phongBan[0].Trang_Thai_CongTy !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Công ty đã ngừng hoạt động"
      });
    }

    // 6d. Phòng ban phải đang hoạt động
    if (phongBan[0].Trang_Thai_PhongBan !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Phòng ban đã ngừng hoạt động"
      });
    }

    // 6e. Đổi phòng ban thì không được còn nhân viên giữ hoặc chờ nhận chức
    if (chucVu[0].ID_PhongBan !== inputID_PhongBan) {

      // Tìm phân công còn hiệu lực hoặc sắp hiệu lực
      const [phanCong] = await connection.query(
        `SELECT
            NV.Ho_Ten,
            NVCV.Ngay_BatDau > CURDATE() AS Cho_HieuLuc
         FROM NhanVien_ChucVu NVCV
         JOIN NhanVien NV
           ON NVCV.ID_NhanVien = NV.ID_NhanVien
         WHERE NVCV.ID_ChucVu = ?
           AND NVCV.Trang_Thai = 1
           AND (
             NVCV.Ngay_KetThuc IS NULL
             OR NVCV.Ngay_KetThuc >= CURDATE()
           )
         ORDER BY Cho_HieuLuc
         LIMIT 1`,
        [inputid]
      );

      if (phanCong.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message: phanCong[0].Cho_HieuLuc
            ? "Không thể chuyển phòng ban vì có nhân viên đang chờ nhận chức"
            : "Không thể chuyển phòng ban vì còn nhân viên đang đảm nhiệm",
          nhanVien: phanCong[0].Ho_Ten
        });
      }
    }

    // 7. Cập nhật thông tin chức vụ
    await connection.query(
      `UPDATE ChucVu
       SET Ten_ChucVu = ?,
           Mo_Ta = ?,
           ID_PhongBan = ?
       WHERE ID_ChucVu = ?`,
      [
        inputTen_ChucVu.trim(),
        inputMo_Ta.trim(),
        inputID_PhongBan,
        inputid
      ]
    );

    await connection.commit();

    return res.status(200).json({
      message: "Cập nhật chức vụ thành công"
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi cập nhật chức vụ:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});


// API POST: Thêm chức vụ
router.post("/",phanQuyen("POS_CREATE"), async (req, res) => {
  const {
    inputTen_ChucVu,
    inputMo_Ta,
    inputTrang_Thai,
    inputID_CongTy,
    inputID_PhongBan
  } = req.body ?? {};

  // 1. Kiểm tra tên chức vụ
  if (
    typeof inputTen_ChucVu !== "string" ||
    !inputTen_ChucVu.trim() ||
    inputTen_ChucVu.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Tên chức vụ không hợp lệ"
    });
  }

  // 2. Kiểm tra mô tả
  if (
    typeof inputMo_Ta !== "string" ||
    !inputMo_Ta.trim() ||
    inputMo_Ta.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Mô tả chức vụ không hợp lệ"
    });
  }

  // 3. Kiểm tra trạng thái
  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({
      message: "Trạng thái không hợp lệ"
    });
  }

  // 4. Kiểm tra ID công ty
  if (
    !Number.isSafeInteger(inputID_CongTy) ||
    inputID_CongTy <= 0
  ) {
    return res.status(400).json({
      message: "ID công ty không hợp lệ"
    });
  }

  // 4b. Kiểm tra ID phòng ban
  if (
    !Number.isSafeInteger(inputID_PhongBan) ||
    inputID_PhongBan <= 0
  ) {
    return res.status(400).json({
      message: "ID phòng ban không hợp lệ"
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 5. Kiểm tra phòng ban và công ty đang hoạt động
    const [phongBan] = await connection.query(
      `SELECT PB.ID_PhongBan, PB.ID_CongTy
       FROM PhongBan PB
       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy
       WHERE PB.ID_PhongBan = ?
         AND PB.Trang_Thai = 1
         AND CT.Trang_Thai = 1
       FOR UPDATE`,
      [inputID_PhongBan]
    );

    if (phongBan.length === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Phòng ban không tồn tại hoặc chưa hoạt động"
      });
    }

    // 5b. Phòng ban phải thuộc đúng công ty đã chọn
    if (phongBan[0].ID_CongTy !== inputID_CongTy) {
      await connection.rollback();

      return res.status(422).json({
        message: "Phòng ban không thuộc công ty đã chọn. Vui lòng chọn lại."
      });
    }

    // 5c. Phải thỏa MỘT trong hai: công ty của phòng ban (đọc từ DB) nằm trong phạm vi,
    // hoặc phòng ban đó nằm trong cây phòng ban của người DEPT. Không thỏa: coi như không tồn tại
    const theoCongTy = await trongPhamVi(req, phongBan[0].ID_CongTy);
    const theoPhongBan = req.dsPhongBan.includes(phongBan[0].ID_PhongBan);

    if (!theoCongTy && !theoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: req.dsPhongBan.length > 0
          ? "Không tìm thấy phòng ban"
          : "Không tìm thấy công ty"
      });
    }

    // 6. Sinh mã tạm
    const maTam = "T" + randomBytes(9).toString("hex");

    // 7. Thêm chức vụ
    const [result] = await connection.query(
      `INSERT INTO ChucVu (
        Ma_ChucVu,
        Ten_ChucVu,
        Mo_Ta,
        Trang_Thai,
        ID_PhongBan
      )
      VALUES (?, ?, ?, ?, ?)`,
      [
        maTam,
        inputTen_ChucVu.trim(),
        inputMo_Ta.trim(),
        inputTrang_Thai,
        inputID_PhongBan
      ]
    );

    // 8. Lấy ID chức vụ vừa tạo
    const id = result.insertId;

    // 9. Sinh mã chính thức
    const maChucVu = "CV" + String(id).padStart(2, "0");

    if (maChucVu.length > 20) {
      throw new Error("Mã chức vụ vượt quá 20 ký tự");
    }

    // 10. Cập nhật mã chức vụ
    await connection.query(
      `UPDATE ChucVu
       SET Ma_ChucVu = ?
       WHERE ID_ChucVu = ?`,
      [maChucVu, id]
    );

    await connection.commit();

    return res.status(201).json({
      message: "Thêm chức vụ thành công",
      ID_ChucVu: id,
      Ma_ChucVu: maChucVu
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi thêm chức vụ:", err);

    return res.status(500).json({
      message: "Không thể thêm chức vụ"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});
// API PATCH: Chuyển trạng thái chức vụ

router.patch("/trang-thai/:id",phanQuyen("POS_STATUS"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputTrang_Thai } = req.body ?? {};

  // 1. Kiểm tra dữ liệu đầu vào
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID chức vụ không hợp lệ"
    });
  }

  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({
      message: "Trạng thái không hợp lệ"
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // 2. Kiểm tra và khóa chức vụ
    const [chucVu] = await connection.query(
      `SELECT CV.ID_ChucVu, CV.ID_PhongBan, CV.Trang_Thai, PB.ID_CongTy
       FROM ChucVu CV
       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan
       WHERE CV.ID_ChucVu = ?
       FOR UPDATE`,
      [inputid]
    );

    if (chucVu.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Chức vụ không tồn tại"
      });
    }
     // 2b. Phải thỏa MỘT trong hai: công ty của chức vụ trong phạm vi,
    // hoặc phòng ban của chức vụ (đọc từ DB) nằm trong cây của người DEPT.
    // Không thỏa: coi như không tồn tại
    const theoCongTy = await trongPhamVi(req, chucVu[0].ID_CongTy);
    const theoPhongBan = req.dsPhongBan.includes(chucVu[0].ID_PhongBan);

    if (!theoCongTy && !theoPhongBan) {
      await connection.rollback();

      return res.status(404).json({
        message: "Chức vụ không tồn tại"
      });
    }
    
    // 3. Kiểm tra trạng thái hiện tại
    if (chucVu[0].Trang_Thai === inputTrang_Thai) {
      await connection.rollback();

      return res.status(409).json({
        message: "Chức vụ đã ở trạng thái yêu cầu"
      });
    }

    // 4. NGỪNG HOẠT ĐỘNG: 1 → 0
    
if (inputTrang_Thai === 0) {

  // Kiểm tra nhân viên đang đảm nhiệm hoặc chờ nhận chức
  const [phanCong] = await connection.query(
    `SELECT
        NVCV.ID_NhanVien_ChucVu,
        NV.Ho_Ten,
        NVCV.La_Chinh,
        NVCV.Ngay_BatDau,
        NVCV.Ngay_KetThuc,

        CASE
          WHEN NVCV.Ngay_BatDau > CURDATE()
            THEN 'CHO_HIEU_LUC'
          ELSE 'DANG_DAM_NHIEM'
        END AS Tinh_Trang

     FROM NhanVien_ChucVu NVCV
     JOIN NhanVien NV
       ON NVCV.ID_NhanVien = NV.ID_NhanVien

     WHERE NVCV.ID_ChucVu = ?
       AND NVCV.Trang_Thai = 1
       AND (
         NVCV.Ngay_KetThuc IS NULL
         OR NVCV.Ngay_KetThuc >= CURDATE()
       )

     ORDER BY
       CASE
         WHEN NVCV.Ngay_BatDau <= CURDATE()
           THEN 0
         ELSE 1
       END

     LIMIT 1`,
    [inputid]
  );

  // Có nhân viên đang đảm nhiệm hoặc chờ nhận chức
  if (phanCong.length > 0) {
    await connection.rollback();

    const laChoHieuLuc =
      phanCong[0].Tinh_Trang === "CHO_HIEU_LUC";

    return res.status(409).json({
      message: laChoHieuLuc
        ? "Không thể ngừng chức vụ vì có nhân viên đang chờ nhận chức"
        : "Không thể ngừng chức vụ vì còn nhân viên đang đảm nhiệm",

      nhanVien: phanCong[0].Ho_Ten,

      loaiPhanCong:
        phanCong[0].La_Chinh === 1
          ? "Chính"
          : "Kiêm nhiệm",

      ngayBatDau: phanCong[0].Ngay_BatDau,
      ngayKetThuc: phanCong[0].Ngay_KetThuc
    });
  }
}

    // 5. KÍCH HOẠT: 0 → 1
    if (inputTrang_Thai === 1) {

      // Chỉ kiểm tra phòng ban trực tiếp quản lý chức vụ
      const [phongBan] = await connection.query(
        `SELECT ID_PhongBan, Trang_Thai
         FROM PhongBan
         WHERE ID_PhongBan = ?
         FOR UPDATE`,
        [chucVu[0].ID_PhongBan]
      );

      if (phongBan.length === 0) {
        await connection.rollback();

        return res.status(409).json({
          message: "Phòng ban quản lý chức vụ không tồn tại"
        });
      }

      if (phongBan[0].Trang_Thai !== 1) {
        await connection.rollback();

        return res.status(409).json({
          message: "Không thể kích hoạt vì phòng ban quản lý chưa hoạt động"
        });
      }
    }

    // 6. Cập nhật trạng thái chức vụ
    await connection.query(
      `UPDATE ChucVu
       SET Trang_Thai = ?
       WHERE ID_ChucVu = ?`,
      [inputTrang_Thai, inputid]
    );

    await connection.commit();

    return res.status(200).json({
      message: inputTrang_Thai === 1
        ? "Kích hoạt chức vụ thành công"
        : "Ngừng hoạt động chức vụ thành công"
    });

  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi thay đổi trạng thái chức vụ:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ"
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;