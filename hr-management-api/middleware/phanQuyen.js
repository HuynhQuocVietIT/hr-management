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
      
            // DEPT: phòng ban mình đang giữ chức vụ và mọi phòng ban con cháu
      req.dsPhongBan = [];
      if (!req.phamVi.includes("ALL") && req.phamVi.includes("DEPT")) {
        const [phongBan] = await db.query(
          `WITH RECURSIVE cay AS (
             SELECT cv.ID_PhongBan
             FROM TaiKhoan tk
             JOIN NhanVien_ChucVu nvcv ON nvcv.ID_NhanVien = tk.ID_NhanVien
             JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
             WHERE tk.ID_TaiKhoan = ? AND nvcv.Trang_Thai = 1
               AND nvcv.Ngay_BatDau <= CURDATE()
               AND (nvcv.Ngay_KetThuc IS NULL OR nvcv.Ngay_KetThuc >= CURDATE())
             UNION
             SELECT pb.ID_PhongBan
             FROM PhongBan pb
             JOIN cay ON pb.ID_PhongBanCha = cay.ID_PhongBan
           )
           SELECT ID_PhongBan FROM cay`,
          [req.session.ID_TaiKhoan],
        );
        req.dsPhongBan = phongBan.map((dong) => dong.ID_PhongBan);
      }

      // OWN: chính nhân viên của tài khoản này
      req.idNhanVien = null;
      if (!req.phamVi.includes("ALL") && req.phamVi.includes("OWN")) {
        const [tk] = await db.query(
          `SELECT ID_NhanVien FROM TaiKhoan WHERE ID_TaiKhoan = ?`,
          [req.session.ID_TaiKhoan],
        );
        req.idNhanVien = tk.length > 0 ? tk[0].ID_NhanVien : null;
      }

      // DEPT và OWN: công ty của phòng ban mình đang giữ chức vụ, chỉ dùng để XEM.
      // Không đưa vào dsCongTy, vì dsCongTy quyết định quyền GHI của COMPANY
      req.dsCongTyXem = [];
      if (
        !req.phamVi.includes("ALL") &&
        (req.phamVi.includes("DEPT") || req.phamVi.includes("OWN"))
      ) {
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
        req.dsCongTyXem = congTy.map((dong) => dong.ID_CongTy);
      }

      // OWN: phòng ban và chức vụ mình đang giữ, chỉ dùng để XEM.
      // Phòng ban ở đây KHÔNG gồm phòng ban con (khác dsPhongBan của DEPT)
      req.dsPhongBanXem = [];
      req.dsChucVuXem = [];
      if (!req.phamVi.includes("ALL") && req.phamVi.includes("OWN")) {
        const [cv] = await db.query(
          `SELECT DISTINCT cv.ID_ChucVu, cv.ID_PhongBan
           FROM TaiKhoan tk
           JOIN NhanVien_ChucVu nvcv ON nvcv.ID_NhanVien = tk.ID_NhanVien
           JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
           WHERE tk.ID_TaiKhoan = ? AND nvcv.Trang_Thai = 1
             AND nvcv.Ngay_BatDau <= CURDATE()
             AND (nvcv.Ngay_KetThuc IS NULL OR nvcv.Ngay_KetThuc >= CURDATE())`,
          [req.session.ID_TaiKhoan],
        );
        req.dsChucVuXem = [...new Set(cv.map((dong) => dong.ID_ChucVu))];
        req.dsPhongBanXem = [...new Set(cv.map((dong) => dong.ID_PhongBan))];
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
