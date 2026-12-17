const express = require("express");
const db = require("../config/db");
const phanQuyen = require("../middleware/phanQuyen");

// Công ty này có nằm trong phạm vi của người đang đăng nhập không
async function trongPhamVi(req, idCongTy) {
  if (req.phamVi.includes("ALL")) return true;
  if (req.dsCongTy.length === 0) return false;
  return req.dsCongTy.includes(idCongTy);
}

const router = express.Router();

// PATCH kết thúc chức vụ của nhân viên: ghi Ngay_KetThuc = hôm nay.
// Trang_Thai vẫn là 1 (0 chỉ dành cho phân công bị hủy).
// :id là ID_NhanVien_ChucVu (ID của phân công)
router.patch("/ket-thuc/:id", phanQuyen("ASN_END"), async (req, res) => {
  const inputid = Number(req.params.id);
  const {
    inputID_NhanVien,
    inputID_ChucVu,
    inputLa_Chinh,
    inputNgay_BatDau,
    inputTrang_Thai,
  } = req.body ?? {};

  // ===== 1. KIỂM TRA DỮ LIỆU ĐẦU VÀO =====

  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({ message: "ID phân công không hợp lệ" });
  }

  if (!Number.isSafeInteger(inputID_NhanVien) || inputID_NhanVien <= 0) {
    return res.status(400).json({ message: "ID nhân viên không hợp lệ" });
  }

  if (!Number.isSafeInteger(inputID_ChucVu) || inputID_ChucVu <= 0) {
    return res.status(400).json({ message: "ID chức vụ không hợp lệ" });
  }

  if (inputLa_Chinh !== 0 && inputLa_Chinh !== 1) {
    return res.status(400).json({ message: "La_Chinh phải bằng 0 hoặc 1" });
  }

  if (
    typeof inputNgay_BatDau !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_BatDau)
  ) {
    return res.status(400).json({
      message: "Ngày bắt đầu không hợp lệ. Yêu cầu YYYY-MM-DD",
    });
  }

  // Chỉ kết thúc được phân công đang có trạng thái 1
  if (inputTrang_Thai !== 1) {
    return res.status(400).json({ message: "Trạng thái phải là 1" });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Khóa nhân viên (cùng quy ước với API bổ nhiệm)
    await connection.query(
      `SELECT ID_NhanVien FROM NhanVien WHERE ID_NhanVien = ? FOR UPDATE`,
      [inputID_NhanVien],
    );

    // ===== 2. TÌM PHÂN CÔNG ĐANG CÓ TRẠNG THÁI 1 =====
    const [danhSach] = await connection.query(
      `SELECT
          ID_NhanVien_ChucVu,
          La_Chinh,
          Ngay_BatDau,
          Ngay_KetThuc,
          Ngay_BatDau < CURDATE() AS Da_BatDau,
          Ngay_KetThuc <= CURDATE() AS Da_KetThuc,
          (SELECT PB.ID_CongTy
           FROM ChucVu CV
           JOIN PhongBan PB ON PB.ID_PhongBan = CV.ID_PhongBan
           WHERE CV.ID_ChucVu = NhanVien_ChucVu.ID_ChucVu) AS ID_CongTy
       FROM NhanVien_ChucVu
       WHERE ID_NhanVien_ChucVu = ?
         AND ID_NhanVien = ?
         AND ID_ChucVu = ?
         AND La_Chinh = ?
         AND Ngay_BatDau = ?
         AND Trang_Thai = 1
       FOR UPDATE`,
      [
        inputid,
        inputID_NhanVien,
        inputID_ChucVu,
        inputLa_Chinh,
        inputNgay_BatDau,
      ],
    );

    if (danhSach.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message:
          "Không tìm thấy phân công đang hiệu lực khớp thông tin gửi lên",
      });
    }

    const phanCong = danhSach[0];

    // Phân công thuộc công ty ngoài phạm vi: coi như không tồn tại
    if (!(await trongPhamVi(req, phanCong.ID_CongTy))) {
      await connection.rollback();
      return res.status(404).json({
        message:
          "Không tìm thấy phân công đang hiệu lực khớp thông tin gửi lên",
      });
    }

    // ===== 3. CHỈ KẾT THÚC KHI NGÀY BẮT ĐẦU BÉ HƠN HÔM NAY =====
    if (phanCong.Da_BatDau !== 1) {
      await connection.rollback();
      return res.status(409).json({
        message: "Chỉ kết thúc được chức vụ có ngày bắt đầu trước hôm nay",
      });
    }

    // Đã có ngày kết thúc rồi thì không ghi đè (tránh kéo dài thêm)
    if (phanCong.Da_KetThuc === 1) {
      await connection.rollback();
      return res.status(409).json({ message: "Chức vụ này đã kết thúc rồi" });
    }

    // ===== 4. CHỨC VỤ CHÍNH: KIÊM NHIỆM PHẢI KẾT THÚC HẾT =====
    // Kiêm nhiệm thì không cần kiểm tra.
    if (phanCong.La_Chinh === 1) {
      // Kiêm nhiệm còn kéo dài qua hôm nay, thuộc thời gian của chức vụ chính này
      const [kiemNhiem] = await connection.query(
        `SELECT ID_NhanVien_ChucVu, ID_ChucVu
         FROM NhanVien_ChucVu
         WHERE ID_NhanVien = ?
           AND La_Chinh = 0
           AND Trang_Thai = 1
           AND (? IS NULL OR Ngay_BatDau <= ?)
           AND (Ngay_KetThuc IS NULL OR Ngay_KetThuc > CURDATE())
         FOR UPDATE`,
        [inputID_NhanVien, phanCong.Ngay_KetThuc, phanCong.Ngay_KetThuc],
      );

      if (kiemNhiem.length > 0) {
        await connection.rollback();
        return res.status(409).json({
          message:
            "Còn chức vụ kiêm nhiệm. Vui lòng kết thúc kiêm nhiệm trước rồi mới kết thúc chức vụ chính.",
          DanhSachKiemNhiem: kiemNhiem,
        });
      }
    }

    // ===== 5. GHI NGÀY KẾT THÚC =====
    await connection.query(
      `UPDATE NhanVien_ChucVu SET Ngay_KetThuc = CURDATE()
       WHERE ID_NhanVien_ChucVu = ?`,
      [phanCong.ID_NhanVien_ChucVu],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Kết thúc chức vụ thành công",
      ID_NhanVien_ChucVu: phanCong.ID_NhanVien_ChucVu,
    });
  } catch (err) {
    if (connection) await connection.rollback().catch(console.error);

    console.error("Lỗi kết thúc chức vụ:", err);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  } finally {
    if (connection) connection.release();
  }
});

// PATCH cập nhật riêng ngày kết thúc
// :id là ID_NhanVien_ChucVu. Body: { "inputNgay_KetThuc": "YYYY-MM-DD" }
router.patch("/ngay-ket-thuc/:id", phanQuyen("ASN_END"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputNgay_KetThuc } = req.body ?? {};

  // ===== 1. KIỂM TRA DỮ LIỆU ĐẦU VÀO =====
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({ message: "ID phân công không hợp lệ" });
  }

  if (inputNgay_KetThuc === "") {
    return res.status(400).json({ message: "Ngày kết thúc là bắt buộc." });
  }

  // Đúng YYYY-MM-DD và là ngày có thật (loại 2027-02-30)
  const ngay = new Date(`${inputNgay_KetThuc}T00:00:00Z`);

  if (
    typeof inputNgay_KetThuc !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(inputNgay_KetThuc) ||
    Number.isNaN(ngay.getTime()) ||
    ngay.toISOString().slice(0, 10) !== inputNgay_KetThuc
  ) {
    return res.status(400).json({
      message: "Ngày kết thúc không hợp lệ. Yêu cầu YYYY-MM-DD",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Khóa nhân viên trước (cùng quy ước với API bổ nhiệm)
    await connection.query(
      `SELECT NV.ID_NhanVien
       FROM NhanVien NV
       JOIN NhanVien_ChucVu NVCV ON NVCV.ID_NhanVien = NV.ID_NhanVien
       WHERE NVCV.ID_NhanVien_ChucVu = ?
       FOR UPDATE`,
      [inputid],
    );

    // ===== 2. TÌM PHÂN CÔNG =====
    const [danhSach] = await connection.query(
      `SELECT
          ID_NhanVien,
          La_Chinh,
          Trang_Thai,
          DATE_FORMAT(Ngay_BatDau, '%Y-%m-%d') AS Ngay_BatDau,
          Ngay_KetThuc,
          (SELECT PB.ID_CongTy
           FROM ChucVu CV
           JOIN PhongBan PB ON PB.ID_PhongBan = CV.ID_PhongBan
           WHERE CV.ID_ChucVu = NhanVien_ChucVu.ID_ChucVu) AS ID_CongTy
       FROM NhanVien_ChucVu
       WHERE ID_NhanVien_ChucVu = ?
       FOR UPDATE`,
      [inputid],
    );

    // Trả lỗi và bỏ transaction
    const tuChoi = async (status, message, them) => {
      await connection.rollback();
      return res.status(status).json({ message, ...them });
    };

    if (danhSach.length === 0) {
      return await tuChoi(404, "Không tìm thấy phân công");
    }

    const phanCong = danhSach[0];

    // Phân công thuộc công ty ngoài phạm vi: coi như không tồn tại
    if (!(await trongPhamVi(req, phanCong.ID_CongTy))) {
      return await tuChoi(404, "Không tìm thấy phân công");
    }

    if (phanCong.Trang_Thai !== 1) {
      return await tuChoi(409, "Phân công đã bị hủy");
    }

    // ===== 3. CHỈ CẬP NHẬT KHI NGÀY KẾT THÚC ĐANG TRỐNG =====
    if (phanCong.Ngay_KetThuc !== null) {
      return await tuChoi(409, "Phân công đã có ngày kết thúc, không được sửa");
    }

    // ===== 4. KẾT THÚC KHÔNG ĐƯỢC TRƯỚC BẮT ĐẦU =====
    if (inputNgay_KetThuc < phanCong.Ngay_BatDau) {
      return await tuChoi(400, "Ngày kết thúc không được trước ngày bắt đầu");
    }

    // ===== 5. CHỨC VỤ CHÍNH: KIÊM NHIỆM KẾT THÚC <= CHÍNH =====
    if (phanCong.La_Chinh === 1) {
      // Kiêm nhiệm vô thời hạn hoặc kết thúc sau ngày mới là vi phạm (bằng thì được)
      const [kiemNhiem] = await connection.query(
        `SELECT
            ID_NhanVien_ChucVu,
            DATE_FORMAT(Ngay_KetThuc, '%Y-%m-%d') AS Ngay_KetThuc
         FROM NhanVien_ChucVu
         WHERE ID_NhanVien = ?
           AND La_Chinh = 0
           AND Trang_Thai = 1
           AND (Ngay_KetThuc IS NULL OR Ngay_KetThuc > ?)
         FOR UPDATE`,
        [phanCong.ID_NhanVien, inputNgay_KetThuc],
      );

      if (kiemNhiem.length > 0) {
        return await tuChoi(
          409,
          "Ngày kết thúc không được trước ngày kết thúc của chức vụ kiêm nhiệm",
          { DanhSachKiemNhiem: kiemNhiem },
        );
      }
    }

    // ===== 6. CẬP NHẬT =====
    await connection.query(
      `UPDATE NhanVien_ChucVu SET Ngay_KetThuc = ?
       WHERE ID_NhanVien_ChucVu = ?`,
      [inputNgay_KetThuc, inputid],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Cập nhật ngày kết thúc thành công",
      ID_NhanVien_ChucVu: inputid,
      Ngay_KetThuc: inputNgay_KetThuc,
    });
  } catch (err) {
    if (connection) await connection.rollback().catch(console.error);

    console.error("Lỗi cập nhật ngày kết thúc:", err);
    return res.status(500).json({ message: "Lỗi máy chủ" });
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;
