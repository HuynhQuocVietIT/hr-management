import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import goiApi from "../api";
import "./CongTyCreate.css";
const CongTyCreate = () => {
  const navigate = useNavigate();
     const [congTy, setCongTy] = useState([]);
      const loadDanhMucCongTy = async () => {
        await goiApi("/CongTy/")
          .then((res) => res.json())
          .then((res) => {
            setCongTy(res);
          });
      };
      useEffect(() => {
        loadDanhMucCongTy();
      }, []);
  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ten_CongTy = formData.get("ten_CongTy");
    const ID_CongTyCha = formData.get("id_CongTyCha");
    const Dia_Diem = formData.get("dia_Diem");
    const SDT_CongTy = formData.get("sdt_CongTy");
    const Email_CongTy = formData.get("email_CongTy");
    const Ngay_ThanhLap = formData.get("ngay_ThanhLap");

    goiApi("/CongTy", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_CongTy: Ten_CongTy,
        inputID_CongTyCha: ID_CongTyCha === "" ? "" : Number(ID_CongTyCha),
        inputDia_Diem: Dia_Diem,
        inputSDT_CongTy: SDT_CongTy,
        inputEmail_CongTy: Email_CongTy,
        inputNgay_ThanhLap: Ngay_ThanhLap === "" ? "" : Ngay_ThanhLap,
      }),
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucCongTy");
    }).catch(() => {});
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm CongTyCreate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-building-add me-2"></i>
          Thêm công ty
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin doanh nghiệp</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Tên công ty <span className="text-danger">*</span></label>
            <input className="form-control" name="ten_CongTy" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Công ty cha</label>
            <select className="form-select" name="id_CongTyCha">
                <option value="">-- Không có công ty cha --</option>
                {congTy.map((itemcongty, index) => (
                    <option key={index}
                    value={itemcongty.ID_CongTy}>
                    {itemcongty.Ten_CongTy}
                    </option>
                ))}
                </select>
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Ngày thành lập</label>
            <input className="form-control" type="date" name="ngay_ThanhLap" />
          </div>
        </div>
        <div className="muc-ten">Thông tin liên hệ</div>
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Địa điểm <span className="text-danger">*</span></label>
            <input className="form-control" name="dia_Diem" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Số điện thoại <span className="text-danger">*</span></label>
            <input className="form-control" type="tel" name="sdt_CongTy" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Email <span className="text-danger">*</span></label>
            <input className="form-control" type="email" name="email_CongTy" required />
          </div>
        </div>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate("/DanhMucCongTy")}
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
  );
};
export default CongTyCreate;
