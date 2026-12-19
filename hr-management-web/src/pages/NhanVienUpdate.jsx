import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import { coPhamViRong, duocSuaNhanVien } from "../quyen";
import "./NhanVienUpdate.css";
const NhanVienUpdate = () => {
  // inputHo_Ten,
  // inputGioi_Tinh,
  // inputNgay_Sinh,
  // inputSDT_NhanVien,
  // inputEmail_NhanVien,
  // inputDia_Chi,
  // inputNgay_VaoLam
  const { id } = useParams();
  const navigate = useNavigate();
  const { quyen, nguoiDung } = useOutletContext();
  // Người chỉ có phạm vi OWN: chỉ được sửa hồ sơ của chính mình, và không đổi ngày vào làm
  // (chỉ là giao diện, backend mới là nơi chặn thật)
  const chiSuaHoSoMinh = !coPhamViRong(quyen, "EMP_UPDATE");
  useEffect(() => {
    if (!duocSuaNhanVien(quyen, nguoiDung, Number(id))) {
      navigate("/DanhMucNhanVien");
    }
  }, [quyen, nguoiDung, id, navigate]);
  const [chiTiet, setChiTiet] = useState(null);
  const [loi, setLoi] = useState("");
  const xemThongTinNhanVien = async (id) => {
    await goiApi("/NhanVien/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          // 403, 404: hiện thông báo của API thay vì vẽ trang trống
          setLoi(data.message);
          return;
        }
        setChiTiet(data);
      });
  };
  useEffect(() => {
    xemThongTinNhanVien(id);
  }, [id]);

  // Ô type="date" chỉ nhận dạng YYYY-MM-DD (giờ Việt Nam)
  // "1991-08-07T17:00:00.000Z" -> "1991-08-08"
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("sv-SE", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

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

    goiApi("/NhanVien/" + id, {
      method: "PUT",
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
      }),
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucNhanVien");
    }).catch(() => {});
  }

  if (loi !== "")
    return (
      <div
        className="card border-0 shadow-sm mx-auto"
        style={{ maxWidth: 600 }}
      >
        <div className="card-body text-center p-4">
          <i className="bi bi-exclamation-triangle fs-1 text-warning"></i>
          <p className="mt-2 mb-3">{loi}</p>
          <button
            className="btn rounded-pill btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate("/DanhMucNhanVien")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
        </div>
      </div>
    );
  if (chiTiet === null) return <p>Đang tải...</p>;
  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm NhanVienUpdate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-person-gear me-2"></i>
          Cập nhật nhân viên
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin công việc</div>
        <div className="row g-3 mb-4">
          <div className="col-md-3">
            <label className="form-label fw-semibold">ID nhân viên</label>
            <input
              className="form-control"
              value={chiTiet.ID_NhanVien}
              disabled
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Mã nhân viên</label>
            <input
              className="form-control"
              value={chiTiet.Ma_NhanVien}
              disabled
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Ngày vào làm <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="date"
              name="ngay_VaoLam"
              defaultValue={doiNgay(chiTiet.Ngay_VaoLam)}
              required
              // readOnly (không dùng disabled): ô disabled không được gửi đi trong form
              readOnly={chiSuaHoSoMinh}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label fw-semibold">Trạng thái</label>
            <input
              className="form-control"
              value={chiTiet.Trang_Thai === 1 ? "Đang làm" : "Nghỉ việc"}
              disabled
            />
          </div>
        </div>
        <div className="muc-ten">Hồ sơ cá nhân</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Họ tên <span className="text-danger">*</span></label>
            <input
              className="form-control"
              name="ho_Ten"
              defaultValue={chiTiet.Ho_Ten}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Giới tính <span className="text-danger">*</span></label>
            <select
              className="form-select"
              name="gioi_Tinh"
              defaultValue={chiTiet.Gioi_Tinh}
              required
            >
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
              defaultValue={doiNgay(chiTiet.Ngay_Sinh)}
              required
            />
          </div>
        </div>
        <div className="muc-ten">Thông tin liên hệ</div>
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Số điện thoại <span className="text-danger">*</span></label>
            <input
              className="form-control"
              name="sdt_NhanVien"
              defaultValue={chiTiet.SDT_NhanVien}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Email <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="email"
              name="email_NhanVien"
              defaultValue={chiTiet.Email_NhanVien}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Địa chỉ <span className="text-danger">*</span></label>
            <input
              className="form-control"
              name="dia_Chi"
              defaultValue={chiTiet.Dia_Chi}
              required
            />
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
          <i className="bi bi-pencil-square me-1"></i>
          Cập nhật
        </button>
      </div>
    </form>
  );
};
export default NhanVienUpdate;
