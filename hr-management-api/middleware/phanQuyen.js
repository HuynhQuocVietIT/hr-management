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
