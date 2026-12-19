import { useState } from "react";
import { useNavigate } from "react-router-dom";
import goiApi from "../api";
import { hienCanhBao } from "../thongBao";
import "./DoiMatKhau.css";

// Trang đổi mật khẩu của chính người đang đăng nhập.
// Không gửi ID tài khoản: API lấy từ session nên không thể đổi mật khẩu người khác.
const DoiMatKhau = () => {
  const navigate = useNavigate();

  const [matKhauCu, setMatKhauCu] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [nhapLai, setNhapLai] = useState("");
  // Ô nào đang hiện chữ thay vì dấu chấm
  const [hien, setHien] = useState({ cu: false, moi: false, lai: false });
  const [dangGui, setDangGui] = useState(false);

  const doiHien = (o) => setHien((cu) => ({ ...cu, [o]: !cu[o] }));

  // Kiểm tra nhanh ở trình duyệt cho người dùng đỡ chờ; backend mới là nơi kiểm tra thật
  const loiMatKhauMoi =
    matKhauMoi !== "" && matKhauMoi.length < 8
      ? "Mật khẩu mới phải từ 8 ký tự"
      : matKhauMoi !== "" && matKhauMoi === matKhauCu
        ? "Mật khẩu mới không được trùng mật khẩu cũ"
        : "";
  const loiNhapLai =
    nhapLai !== "" && nhapLai !== matKhauMoi
      ? "Mật khẩu nhập lại không khớp"
      : "";

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();
    if (loiMatKhauMoi !== "" || loiNhapLai !== "") return;
    if (matKhauMoi !== nhapLai) {
      hienCanhBao("Mật khẩu nhập lại không khớp");
      return;
    }

    setDangGui(true);
    goiApi("/TaiKhoan/doi-mat-khau", {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputMatKhauCu: matKhauCu,
        inputMatKhauMoi: matKhauMoi,
      }),
    })
      .then((res) => {
        // Thông báo của API (thành công hay lý do bị từ chối) đã hiện trên màn hình
        if (res.ok) {
          // Xóa mật khẩu khỏi bộ nhớ trang ngay sau khi đổi xong
          setMatKhauCu("");
          setMatKhauMoi("");
          setNhapLai("");
          navigate("/");
        } else {
          // Sai mật khẩu cũ: xóa ô đó để nhập lại, giữ các ô còn lại
          setMatKhauCu("");
        }
      })
      .catch(() => {})
      .finally(() => setDangGui(false));
  }

  // Một ô mật khẩu có nút hiện/ẩn
  const oMatKhau = (khoa, nhan, giaTri, setGiaTri, tuDongDien, loi) => (
    <div className="mb-3">
      <label className="form-label">
        {nhan} <span className="text-danger">*</span>
      </label>
      <div className="dmk-o">
        <i className="bi bi-lock dmk-o-icon"></i>
        <input
          className={"form-control" + (loi ? " is-invalid" : "")}
          type={hien[khoa] ? "text" : "password"}
          value={giaTri}
          onChange={(e) => setGiaTri(e.target.value)}
          autoComplete={tuDongDien}
          required
        />
        <button
          type="button"
          className="dmk-o-hien"
          tabIndex={-1}
          aria-label={hien[khoa] ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          onClick={() => doiHien(khoa)}
        >
          <i className={"bi " + (hien[khoa] ? "bi-eye-slash" : "bi-eye")}></i>
        </button>
      </div>
      {loi && <div className="dmk-loi">{loi}</div>}
    </div>
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm mx-auto DoiMatKhau"
      style={{ maxWidth: 520 }}
    >
      <div className="card-body">
        <div className="dmk-dau">
          <span className="dmk-dau-icon">
            <i className="bi bi-shield-lock"></i>
          </span>
          <div>
            <h5 className="dmk-dau-ten">Đổi mật khẩu</h5>
            <p className="dmk-dau-mota">
              Nhập mật khẩu hiện tại rồi chọn mật khẩu mới cho tài khoản của bạn
            </p>
          </div>
        </div>

        {oMatKhau("cu", "Mật khẩu hiện tại", matKhauCu, setMatKhauCu, "current-password", "")}
        {oMatKhau("moi", "Mật khẩu mới", matKhauMoi, setMatKhauMoi, "new-password", loiMatKhauMoi)}
        {oMatKhau("lai", "Nhập lại mật khẩu mới", nhapLai, setNhapLai, "new-password", loiNhapLai)}

        <ul className="dmk-luuy">
          <li>Mật khẩu mới dài từ 8 ký tự và khác mật khẩu hiện tại.</li>
          <li>Nhập sai mật khẩu hiện tại nhiều lần sẽ bị khóa tạm thời.</li>
        </ul>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate(-1)}
        >
          Hủy bỏ
        </button>
        <button
          className="btn rounded-pill text-nowrap btn-primary px-4"
          type="submit"
          disabled={dangGui}
        >
          <i className="bi bi-check-lg me-1"></i>
          {dangGui ? "Đang lưu..." : "Đổi mật khẩu"}
        </button>
      </div>
    </form>
  );
};
export default DoiMatKhau;
