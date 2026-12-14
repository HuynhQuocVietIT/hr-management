function xacThuc(req, res, next) {
  if (!req.session.ID_TaiKhoan) {
    return res.status(401).json({
      message: "Bạn chưa đăng nhập",
    });
  }
  next();

  // phần 2 viết ở đây
}

module.exports = xacThuc;
