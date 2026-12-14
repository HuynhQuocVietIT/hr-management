import { useNavigate } from "react-router-dom";
import goiApi from "../api";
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
    }).finally(() => {
      navigate("/DanhMucNhanVien");
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Thêm nhân viên</h4>
      <div className="row mb-1">
        <div className="col-2">Họ tên</div>
        <div className="col-4">
          <input className="form-control" name="ho_Ten" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Giới tính</div>
        <div className="col-4">
          <select className="form-control" name="gioi_Tinh" required>
            <option value="">-- Chọn giới tính --</option>
            <option value="1">Nam</option>
            <option value="0">Nữ</option>
          </select>
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày sinh</div>
        <div className="col-4">
          <input
            className="form-control"
            type="date"
            name="ngay_Sinh"
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Số điện thoại</div>
        <div className="col-4">
          <input className="form-control" name="sdt_NhanVien" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input
            className="form-control"
            type="email"
            name="email_NhanVien"
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Địa chỉ</div>
        <div className="col-4">
          <input className="form-control" name="dia_Chi" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày vào làm</div>
        <div className="col-4">
          <input
            className="form-control"
            type="date"
            name="ngay_VaoLam"
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <select
            className="form-control"
            name="trang_Thai"
            defaultValue="1"
            required
          >
            <option value="1">Đang làm</option>
            <option value="0">Nghỉ việc</option>
          </select>
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-plus-lg me-1"></i>Thêm</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucNhanVien")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default NhanVienCreate;
