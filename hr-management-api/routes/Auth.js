const express = require("express");
const db = require("../config/db");
const bcrypt = require("bcrypt");
// tạo router.
const router = express.Router();

// POST api đăng nhập
router.post("/dang-nhap", async (req, res) => {
  try {
    // Bước 1: kiểm tra body.
    // req.body có thể là undefined nếu frontend không gửi gì, nên thêm || {}
    const { inputTen_DangNhap, inputMatKhau } = req.body || {};

    // phải là chuỗi, và tên đăng nhập sau khi bỏ khoảng trắng đầu cuối không được rỗng
    if (
      typeof inputTen_DangNhap !== "string" ||
      typeof inputMatKhau !== "string" ||
      inputTen_DangNhap.trim() === "" ||
      inputMatKhau === ""
    ) {
      return res.status(400).json({
        message: "Vui lòng nhập tên đăng nhập và mật khẩu",
      });
    }

    const tenDangNhap = inputTen_DangNhap.trim();

    // Bước 2: tìm tài khoản theo tên đăng nhập, kèm trạng thái nhân viên.
    // Dang_Khoa = 1 nếu Khoa_Den còn lớn hơn giờ hiện tại của DB, ngược lại 0 hoặc NULL.
    const [rows] = await db.query(
      `SELECT tk.ID_TaiKhoan, tk.MatKhau_hash, tk.Trang_Thai AS TrangThai_TaiKhoan,
              tk.SoLan_NhapSai, tk.Khoa_Den, tk.Khoa_Den > NOW() AS Dang_Khoa,
              nv.Trang_Thai AS TrangThai_NhanVien,
              nv.ID_NhanVien, nv.Ma_NhanVien, nv.Ho_Ten
       FROM TaiKhoan tk
       JOIN NhanVien nv ON nv.ID_NhanVien = tk.ID_NhanVien
       WHERE tk.Ten_DangNhap = ?`,
      [tenDangNhap],
    );

    // không có tài khoản: trả câu chung, không nói là tên không tồn tại
    if (rows.length === 0) {
      return res.status(401).json({
        message: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    }

    const taiKhoan = rows[0];

    // Bước 3: đang trong thời gian khóa thì từ chối, không so mật khẩu, không đếm sai.
    // Dang_Khoa = 1 là đang khóa; 0 hoặc NULL là không khóa.
    if (taiKhoan.Dang_Khoa === 1) {
      return res.status(401).json({
        message: "Tài Khoản Bạn tạm thời bị khóa",
      });
    }
    // kiểm tra tài khoản và nhân viên còn hoạt động hay ko.
    if (
      taiKhoan.TrangThai_TaiKhoan !== 1 ||
      taiKhoan.TrangThai_NhanVien !== 1
    ) {
      return res.status(401).json({
        message: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    }
    // Bước 5: so mật khẩu vừa gõ với hash trong DB.
    // Dùng mật khẩu thô (không trim), bcrypt.compare tự lấy salt từ hash.
    const matKhauDung = await bcrypt.compare(
      inputMatKhau,
      taiKhoan.MatKhau_hash,
    );

    if (!matKhauDung) {
      // sai: tăng đếm ngay trong SQL. Cứ đủ bội số 5 thì đặt Khoa_Den:
      // lần khóa thứ k đợi 2^(k-1) phút, tối đa 30 phút.
      // Khoa_Den phải đứng TRƯỚC SoLan_NhapSai: MySQL gán từ trái sang phải,
      // nên khi tính Khoa_Den thì SoLan_NhapSai còn là giá trị cũ.
      await db.query(
        `UPDATE TaiKhoan
         SET Khoa_Den = 
         IF(
            (SoLan_NhapSai + 1) % 5 = 0,
            DATE_ADD(NOW(), INTERVAL LEAST(POW(2, (SoLan_NhapSai + 1) / 5 - 1), 30) MINUTE),
            Khoa_Den),
             SoLan_NhapSai = SoLan_NhapSai + 1
         WHERE ID_TaiKhoan = ?`,
        [taiKhoan.ID_TaiKhoan],
      );

      return res.status(401).json({
        message: "Tên đăng nhập hoặc mật khẩu không đúng",
      });
    }
    await db.query(
      `UPDATE TaiKhoan
            SET Khoa_Den = null,
            SoLan_NhapSai= 0,
            LanDangNhap_Cuoi= NOW()
            WHERE ID_TaiKhoan= ?`,
      [taiKhoan.ID_TaiKhoan],
    );

    // Đăng nhập thành công: trả thông tin nhân viên của tài khoản.
    // Đăng nhập thành công: cấp mã session mới
    req.session.regenerate((loiTao) => {
      if (loiTao) {
        console.error(loiTao);
        return res.status(500).json({ message: "Không thể đăng nhập" });
      }

      req.session.ID_TaiKhoan = taiKhoan.ID_TaiKhoan; // ← DÒNG GHI SỔ

      req.session.save((loiLuu) => {
        if (loiLuu) {
          console.error(loiLuu);
          return res.status(500).json({ message: "Không thể đăng nhập" });
        }

        res.json({
          message: "Đăng nhập thành công",
          nhanVien: {
            ID_NhanVien: taiKhoan.ID_NhanVien,
            Ma_NhanVien: taiKhoan.Ma_NhanVien,
            Ho_Ten: taiKhoan.Ho_Ten,
          },
        });
      });
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Không thể đăng nhập",
    });
  }
});
router.get("/me", async (req, res) => {
  try {
    if (!req.session.ID_TaiKhoan) {
      return res.status(401).json({ message: "bạn chưa đăng nhập" });
    }
    const [rows] = await db.query(
      `SELECT nv.ID_NhanVien, nv.Ma_NhanVien, nv.Ho_Ten, nv.Email_NhanVien, tk.Trang_Thai AS TrangThai_TaiKhoan, nv.Trang_Thai AS TrangThai_NhanVien 
      FROM TaiKhoan tk 
      JOIN NhanVien nv ON nv.ID_NhanVien = tk.ID_NhanVien
      WHERE ID_TaiKhoan = ?`,
      [req.session.ID_TaiKhoan],
    );
    const taiKhoan = rows[0];
    if ( !taiKhoan ||
      taiKhoan.TrangThai_NhanVien !== 1 ||
      taiKhoan.TrangThai_TaiKhoan !== 1
    ) {
      return res.status(401).json({ message: "không tìm thấy tài khoản" });
    }
    const [quyen] = await db.query(
      `SELECT DISTINCT q.Ma_Quyen, vq.Pham_Vi
       FROM TaiKhoan_VaiTro tv
       JOIN VaiTro v ON v.ID_VaiTro = tv.ID_VaiTro
       JOIN VaiTro_Quyen vq ON vq.ID_VaiTro = v.ID_VaiTro
       JOIN Quyen q ON q.ID_Quyen = vq.ID_Quyen
       WHERE tv.ID_TaiKhoan = ?
         AND v.Trang_Thai = 1`,
      [req.session.ID_TaiKhoan],
    );

    // Chức vụ chính đang đảm nhiệm (nếu có), chỉ để hiển thị trên thanh trên của giao diện
    const [chucVu] = await db.query(
      `SELECT cv.Ten_ChucVu, pb.Ten_PhongBan, ct.Ten_CongTy
       FROM NhanVien_ChucVu nvcv
       JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
       JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
       JOIN CongTy ct ON ct.ID_CongTy = pb.ID_CongTy
       WHERE nvcv.ID_NhanVien = ?
         AND nvcv.Trang_Thai = 1
         AND nvcv.Ngay_BatDau <= CURDATE()
         AND (nvcv.Ngay_KetThuc IS NULL OR nvcv.Ngay_KetThuc >= CURDATE())
       ORDER BY nvcv.La_Chinh DESC, nvcv.Ngay_BatDau DESC
       LIMIT 1`,
      [taiKhoan.ID_NhanVien],
    );

    res.json({
      nhanVien: {
        ID_NhanVien: taiKhoan.ID_NhanVien,
        Ma_NhanVien: taiKhoan.Ma_NhanVien,
        Ho_Ten: taiKhoan.Ho_Ten,
        Email_NhanVien: taiKhoan.Email_NhanVien,
        Ten_ChucVu: chucVu[0]?.Ten_ChucVu ?? null,
        Ten_PhongBan: chucVu[0]?.Ten_PhongBan ?? null,
        Ten_CongTy: chucVu[0]?.Ten_CongTy ?? null,
      },
      quyen,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Không thể lấy thông tin" });
  }
});
router.post("/dang-xuat", async(req, res) => {
  try{
    req.session.destroy((loihuy)=>{
      if(loihuy){
        console.error(loihuy);
        return res.status(500).json({
          message: "Không thể đăng xuất",
        })
      }
      res.clearCookie("hr_sid");
      res.json({
        message: "Đã đăng xuất",
      })
    })

  }catch(err){
    console.error(err);
    res.status(500).json({
      message: " Lỗi hệ thống",
    })
  }
})
module.exports = router;
