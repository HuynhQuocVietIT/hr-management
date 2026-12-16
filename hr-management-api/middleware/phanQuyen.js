const db = require("../config/db");

function phanQuyen(maQuyen) {
  return async (req, res, next) => {
    // bước 2: hỏi database

    try {
      const [rows] = await db.query(
        `SELECT vq.Pham_Vi
         FROM TaiKhoan_VaiTro tv
         JOIN VaiTro v ON v.ID_VaiTro = tv.ID_VaiTro
         JOIN VaiTro_Quyen vq ON vq.ID_VaiTro = v.ID_VaiTro
         JOIN Quyen q ON q.ID_Quyen = vq.ID_Quyen
         WHERE tv.ID_TaiKhoan = ? AND q.Ma_Quyen = ? AND v.Trang_Thai = 1`,
        [req.session.ID_TaiKhoan, maQuyen],
      );
      if (rows.length === 0) {
        return res.status(403).json({
          message: "Bạn không có quyền thực hiện",
        });
      }

      req.phamVi = rows.map((dong) => dong.Pham_Vi);
      req.dsCongTy = [];

      if (!req.phamVi.includes("ALL") && req.phamVi.includes("COMPANY")) {
        const [congTy] = await db.query(
          `SELECT DISTINCT pb.ID_CongTy
           FROM TaiKhoan tk
           JOIN NhanVien_ChucVu nvcv ON nvcv.ID_NhanVien = tk.ID_NhanVien
           JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
           JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
           WHERE tk.ID_TaiKhoan = ? AND nvcv.Trang_Thai = 1
             AND nvcv.Ngay_BatDau <= CURDATE()
             AND (nvcv.Ngay_KetThuc IS NULL OR nvcv.Ngay_KetThuc >= CURDATE())`,
          [req.session.ID_TaiKhoan],
        );
        req.dsCongTy = congTy.map((dong) => dong.ID_CongTy);
        
      }
     
      next();
      // bước 3: cho qua hoặc chặn
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Lỗi máy chủ" });
    }
    // bước 3: cho qua hoặc chặn
  };
}

module.exports = phanQuyen;
