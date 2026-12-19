const express = require("express");
const db = require("../config/db");
const bcrypt = require("bcrypt");
const router = express.Router();

// Số vòng băm bcrypt: 10, giống các mật khẩu đã có trong DB (hash bắt đầu bằng $2b$10$)
const SO_VONG_BAM = 10;

// PUT /TaiKhoan/doi-mat-khau
// Đổi mật khẩu của CHÍNH tài khoản đang đăng nhập.
// ID tài khoản lấy từ session, KHÔNG nhận từ frontend nên không thể đổi mật khẩu người khác.
// Chỉ cần đăng nhập (xacThuc), không cần phanQuyen vì ai cũng được đổi mật khẩu của mình.
router.put("/doi-mat-khau", async (req, res) => {
  try {
    // Bước 1: kiểm tra body (không trim mật khẩu: khoảng trắng cũng là một phần mật khẩu)
    const { inputMatKhauCu, inputMatKhauMoi } = req.body || {};

    if (
      typeof inputMatKhauCu !== "string" ||
      typeof inputMatKhauMoi !== "string" ||
      inputMatKhauCu === "" ||
      inputMatKhauMoi === ""
    ) {
      return res.status(400).json({
        message: "Vui lòng nhập mật khẩu cũ và mật khẩu mới",
      });
    }

    // bcrypt chỉ dùng 72 byte đầu: dài hơn thì phần sau bị bỏ qua nên chặn luôn
    if (
      inputMatKhauMoi.length < 8 ||
      Buffer.byteLength(inputMatKhauMoi, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Mật khẩu mới phải từ 8 ký tự và không quá 72 byte",
      });
    }

    if (inputMatKhauMoi === inputMatKhauCu) {
      return res.status(400).json({
        message: "Mật khẩu mới không được trùng mật khẩu cũ",
      });
    }

    // Bước 2: mở giao dịch và KHÓA dòng tài khoản (FOR UPDATE) để nhiều yêu cầu đoán
    // mật khẩu cùng lúc phải xếp hàng, không đếm sót số lần sai.
    const idTaiKhoan = req.session.ID_TaiKhoan;
    const connection = await db.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query(
        `SELECT MatKhau_hash, Trang_Thai, SoLan_SaiMatKhauCu,
                KhoaDoiMatKhau_Den > NOW() AS Dang_Khoa,
                GREATEST(CEIL(TIMESTAMPDIFF(SECOND, NOW(), KhoaDoiMatKhau_Den) / 60), 1) AS Phut_Con
         FROM TaiKhoan
         WHERE ID_TaiKhoan = ?
         FOR UPDATE`,
        [idTaiKhoan],
      );

      // Session còn nhưng tài khoản đã bị xóa hoặc đang bị khóa: coi như chưa đăng nhập
      if (rows.length === 0 || rows[0].Trang_Thai !== 1) {
        await connection.rollback();
        return res.status(401).json({
          message: "Bạn chưa đăng nhập",
        });
      }
      const taiKhoan = rows[0];

      // Bước 3: đang bị khóa đổi mật khẩu thì từ chối, không so mật khẩu, không đếm thêm
      if (taiKhoan.Dang_Khoa === 1) {
        await connection.rollback();
        return res.status(429).json({
          message:
            "Bạn nhập sai mật khẩu cũ quá nhiều lần, vui lòng thử lại sau " +
            taiKhoan.Phut_Con +
            " phút",
        });
      }

      // Bước 4: so mật khẩu cũ với hash trong DB (bcrypt tự lấy salt từ hash)
      const matKhauCuDung = await bcrypt.compare(
        inputMatKhauCu,
        taiKhoan.MatKhau_hash,
      );

      if (!matKhauCuDung) {
        // Sai: tăng đếm. Cứ đủ bội số 5 thì khóa 1, 2, 4, 8... phút, tối đa 30 phút
        // (cùng luật với đăng nhập). Phải COMMIT để ghi nhận lần sai này.
        let soLanSai = taiKhoan.SoLan_SaiMatKhauCu + 1;
        const phutKhoa =
          soLanSai % 5 === 0 ? Math.min(2 ** (soLanSai / 5 - 1), 30) : 0;
        // Cột chỉ là TINYINT (tối đa 127): lùi về 95 (vẫn là bội số của 5) để không tràn
        if (soLanSai >= 100) soLanSai = 95;

        await connection.query(
          `UPDATE TaiKhoan
           SET SoLan_SaiMatKhauCu = ?,
               KhoaDoiMatKhau_Den = IF(? > 0, DATE_ADD(NOW(), INTERVAL ? MINUTE), KhoaDoiMatKhau_Den)
           WHERE ID_TaiKhoan = ?`,
          [soLanSai, phutKhoa, phutKhoa, idTaiKhoan],
        );
        await connection.commit();

        return res.status(400).json({
          message:
            phutKhoa > 0
              ? "Mật khẩu cũ không đúng. Chức năng đổi mật khẩu bị khóa " +
                phutKhoa +
                " phút"
              : "Mật khẩu cũ không đúng",
        });
      }

      // Bước 5: đúng thì băm mật khẩu mới, cập nhật và xóa bộ đếm sai/khóa
      const hashMoi = await bcrypt.hash(inputMatKhauMoi, SO_VONG_BAM);
      await connection.query(
        `UPDATE TaiKhoan
         SET MatKhau_hash = ?,
             SoLan_SaiMatKhauCu = 0,
             KhoaDoiMatKhau_Den = NULL
         WHERE ID_TaiKhoan = ?`,
        [hashMoi, idTaiKhoan],
      );
      await connection.commit();

      return res.status(200).json({
        message: "Đổi mật khẩu thành công",
      });
    } catch (loi) {
      await connection.rollback();
      throw loi;
    } finally {
      connection.release();
    }
  } catch (err) {
    // Không ghi mật khẩu hay hash vào log
    console.error("Lỗi đổi mật khẩu:", err.message);
    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});

module.exports = router;
