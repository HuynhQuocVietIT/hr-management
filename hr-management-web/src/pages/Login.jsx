import { useState } from "react";
import { useNavigate } from "react-router-dom";
import goiApi from "../api";

import "./Login.css";
const Login = () => {
  const navigate = useNavigate();
  // Hiện / ẩn mật khẩu đang gõ (chỉ là giao diện)
  const [hienMatKhau, setHienMatKhau] = useState(false);

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ten_DangNhap = formData.get("ten_DangNhap");
    const MatKhau = formData.get("matKhau");

    goiApi("/Auth/dang-nhap", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_DangNhap: Ten_DangNhap,
        inputMatKhau: MatKhau,
      }),
    })
      .then((res) =>
        // gói luôn res.ok (có thành công không) cùng nội dung trả về
        res.json().then((data) => ({ ok: res.ok, data })),
      )
      .then(({ ok }) => {
        if (!ok) {
          // 400 hoặc 401: goiApi đã hiện thông báo lỗi trên màn hình
          return;
        }
        // đăng nhập đúng: chuyển về trang chủ
        navigate("/");
      })
      .catch(() => {
        // goiApi đã hiện thông báo mất kết nối
      });
  }

  return (
    <div className="Login">
      {/* Họa tiết nền: các vòng tròn mờ */}
      <span className="lg-vong lg-vong-1"></span>
      <span className="lg-vong lg-vong-2"></span>
      <span className="lg-vong lg-vong-3"></span>

      <div className="lg-the">
        {/* ===== LOGO + TIÊU ĐỀ ===== */}
        <div className="lg-dau">
          <span className="lg-logo">
            <i className="bi bi-people-fill"></i>
          </span>
          <h1 className="lg-ten">HR Management</h1>
          <p className="lg-mota">Đăng nhập để tiếp tục</p>
        </div>

        {/* Form đăng nhập: name dùng để đọc bằng FormData */}
        <form onSubmit={handleSubmit}>
          <div className="lg-o">
            <i className="bi bi-person lg-o-icon"></i>
            <input
              type="text"
              className="form-control"
              id="ten_DangNhap"
              name="ten_DangNhap"
              autoComplete="username"
              placeholder="Tên đăng nhập"
              aria-label="Tên đăng nhập"
              autoFocus
            />
          </div>

          <div className="lg-o">
            <i className="bi bi-lock lg-o-icon"></i>
            <input
              type={hienMatKhau ? "text" : "password"}
              className="form-control"
              id="matKhau"
              name="matKhau"
              autoComplete="current-password"
              placeholder="Mật khẩu"
              aria-label="Mật khẩu"
            />
            <button
              type="button"
              className="lg-o-hien"
              title={hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setHienMatKhau(!hienMatKhau)}
            >
              <i className={hienMatKhau ? "bi bi-eye-slash" : "bi bi-eye"}></i>
            </button>
          </div>

          <button type="submit" className="btn btn-primary lg-nut">
            Đăng nhập
            <i className="bi bi-arrow-right ms-2"></i>
          </button>
        </form>
      </div>

      <small className="lg-chan">© HR Management</small>
    </div>
  );
};
export default Login;
