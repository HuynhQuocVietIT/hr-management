import { useNavigate } from "react-router-dom";
import goiApi from "../api";

const Login = () => {
  const navigate = useNavigate();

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
      .then(({ ok, data }) => {
        if (!ok) {
          // 400 hoặc 401: hiện câu thông báo từ API
          alert(data.message);
          return;
        }
        // đăng nhập đúng: chuyển về trang chủ
        navigate("/");
      })
      .catch(() => {
        alert("Không kết nối được máy chủ");
      });
  }

  return (
    <div className="d-flex align-items-center justify-content-center min-vh-100 bg-light">
      <div className="card shadow border-0" style={{ width: "380px" }}>
        <div className="card-body p-4">
          {/* Tiêu đề */}
          <div className="text-center mb-4">
            <i className="bi bi-people-fill fs-1 text-primary"></i>
            <h4 className="mt-2 mb-1">HR MANAGEMENT</h4>
            <p className="text-muted mb-0">Đăng nhập vào hệ thống</p>
          </div>

          {/* Form đăng nhập: name dùng để đọc bằng FormData ở bước sau */}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="ten_DangNhap">
                Tên đăng nhập
              </label>
              <input
                type="text"
                className="form-control"
                id="ten_DangNhap"
                name="ten_DangNhap"
                autoComplete="username"
              />
            </div>

            <div className="mb-4">
              <label className="form-label" htmlFor="matKhau">
                Mật khẩu
              </label>
              <input
                type="password"
                className="form-control"
                id="matKhau"
                name="matKhau"
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 rounded-pill"
            >
              <i className="bi bi-box-arrow-in-right me-1"></i>
              Đăng nhập
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default Login;
