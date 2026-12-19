import { useState } from "react";
import { useNavigate } from "react-router-dom";
import goiApi from "../api";
import { hienThanhCong, hienLoi } from "../thongBao";
import "./NhanVienCreate.css";
// inputHo_Ten,
//     inputGioi_Tinh,
//     inputNgay_Sinh,
//     inputSDT_NhanVien,
//     inputEmail_NhanVien,
//     inputDia_Chi,
//     inputNgay_VaoLam,
//     inputTrang_Thai
const NhanVienCreate = () => {
  const navigate = useNavigate();
  // Tài khoản vừa được tạo cùng nhân viên (có mật khẩu tạm, chỉ hiện đúng một lần)
  const [taiKhoanMoi, setTaiKhoanMoi] = useState(null);

  // Chép mật khẩu tạm vào bộ nhớ tạm của máy để dán cho nhân viên
  function chepMatKhau() {
    navigator.clipboard
      .writeText(taiKhoanMoi.MatKhau_Tam)
      .then(() => hienThanhCong("Đã chép mật khẩu tạm"))
      .catch(() => hienLoi("Không chép được, hãy bôi đen và chép thủ công"));
  }

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ho_Ten = formData.get("ho_Ten");
    const Gioi_Tinh = formData.get("gioi_Tinh");
    const Ngay_Sinh = formData.get("ngay_Sinh");
    const SDT_NhanVien = formData.get("sdt_NhanVien");
    const Email_NhanVien = formData.get("email_NhanVien");
    const Dia_Chi = formData.get("dia_Chi");
    const Ngay_VaoLam = formData.get("ngay_VaoLam");
    const Trang_Thai = formData.get("trang_Thai");

    goiApi("/NhanVien", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputHo_Ten: Ho_Ten,
        inputGioi_Tinh: Number(Gioi_Tinh),
        inputNgay_Sinh: Ngay_Sinh,
        inputSDT_NhanVien: SDT_NhanVien,
        inputEmail_NhanVien: Email_NhanVien,
        inputDia_Chi: Dia_Chi,
        inputNgay_VaoLam: Ngay_VaoLam,
        inputTrang_Thai: Number(Trang_Thai),
      }),
    }).then(async (res) => {
      // Bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (!res.ok) return;
      const data = await res.json();
      // Có tài khoản mới: hiện mật khẩu tạm trước, người dùng xác nhận rồi mới về danh sách
      if (data.TaiKhoan) setTaiKhoanMoi(data.TaiKhoan);
      else navigate("/DanhMucNhanVien");
    }).catch(() => {});
  }

  return (
    <>
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm NhanVienCreate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-person-plus me-2"></i>
          Thêm nhân viên
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Hồ sơ cá nhân</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Họ tên <span className="text-danger">*</span></label>
            <input className="form-control" name="ho_Ten" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Giới tính <span className="text-danger">*</span></label>
            <select className="form-select" name="gioi_Tinh" required>
              <option value="">-- Chọn giới tính --</option>
              <option value="1">Nam</option>
              <option value="0">Nữ</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Ngày sinh <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="date"
              name="ngay_Sinh"
              required
            />
          </div>
        </div>
        <div className="muc-ten">Thông tin liên hệ</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Số điện thoại <span className="text-danger">*</span></label>
            <input className="form-control" name="sdt_NhanVien" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Email <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="email"
              name="email_NhanVien"
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Địa chỉ <span className="text-danger">*</span></label>
            <input className="form-control" name="dia_Chi" required />
          </div>
        </div>
        <div className="muc-ten">Thông tin công việc</div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Ngày vào làm <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="date"
              name="ngay_VaoLam"
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Trạng thái <span className="text-danger">*</span></label>
            <select
              className="form-select"
              name="trang_Thai"
              defaultValue="1"
              required
            >
              <option value="1">Đang làm</option>
              <option value="0">Nghỉ việc</option>
            </select>
          </div>
        </div>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate("/DanhMucNhanVien")}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Quay lại
        </button>
        <button className="btn rounded-pill text-nowrap btn-primary px-4" type="submit">
          <i className="bi bi-plus-lg me-1"></i>
          Thêm
        </button>
      </div>
    </form>

    {/* ===== TÀI KHOẢN VỪA TẠO: mật khẩu tạm chỉ hiện một lần ===== */}
    {taiKhoanMoi && (
      <div className="tk-nen" role="dialog" aria-modal="true">
        <div className="tk-hop">
          <div className="tk-icon">
            <i className="bi bi-person-check"></i>
          </div>
          <h5 className="tk-tieude">Đã tạo tài khoản đăng nhập</h5>
          <p className="tk-mota">
            Đưa thông tin này cho nhân viên. Mật khẩu tạm chỉ hiện một lần và
            không thể xem lại. Nhân viên nên tự đổi mật khẩu ở mục "Đổi mật khẩu" sau khi đăng nhập.
          </p>
          <div className="tk-dong">
            <span className="tk-nhan">Tên đăng nhập</span>
            <b>{taiKhoanMoi.Ten_DangNhap}</b>
          </div>
          <div className="tk-dong">
            <span className="tk-nhan">Mật khẩu tạm</span>
            <b className="tk-matkhau">{taiKhoanMoi.MatKhau_Tam}</b>
            <button
              type="button"
              className="btn btn-sm rounded-pill btn-outline-primary px-3"
              onClick={chepMatKhau}
            >
              <i className="bi bi-clipboard me-1"></i>
              Chép
            </button>
          </div>
          <div className="tk-dong">
            <span className="tk-nhan">Vai trò</span>
            <b>Nhân viên (chỉ xem và sửa hồ sơ của mình)</b>
          </div>
          <button
            type="button"
            className="btn rounded-pill btn-primary w-100 mt-3"
            onClick={() => navigate("/DanhMucNhanVien")}
          >
            <i className="bi bi-check-lg me-1"></i>
            Đã ghi lại, về danh sách
          </button>
        </div>
      </div>
    )}
    </>
  );
};
export default NhanVienCreate;
