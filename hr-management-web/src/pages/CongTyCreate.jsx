import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
const CongTyCreate = () => {
  const navigate = useNavigate();
     const [congTy, setCongTy] = useState([]);
      const loadDanhMucCongTy = async () => {
        await fetch("http://localhost:3000/CongTy/")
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

    fetch("http://localhost:3000/CongTy", {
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
    }).finally(() => {
      navigate("/");
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Thêm công ty</h4>
      <div className="row mb-1">
        <div className="col-2">Tên công ty</div>
        <div className="col-4">
          <input className="form-control" name="ten_CongTy" required />
        </div>
      </div>
      <div className="row mb-1">
                <div className="col-2">Công ty cha</div>
                <div className="col-4">
            
                <select className="form-control" name="id_CongTyCha">
                    <option value="">-- Không có công ty cha --</option>
                    {congTy.map((itemcongty, index) => (
                        <option key={index}
                        value={itemcongty.ID_CongTy}>
                        {itemcongty.Ten_CongTy}
                        </option>
                    ))}
                    </select>
                </div>
            </div>
      <div className="row mb-1">
        <div className="col-2">Địa điểm</div>
        <div className="col-4">
          <input className="form-control" name="dia_Diem" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Số điện thoại</div>
        <div className="col-4">
          <input className="form-control" type="tel" name="sdt_CongTy" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input className="form-control" type="email" name="email_CongTy" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày thành lập</div>
        <div className="col-4">
          <input className="form-control" type="date" name="ngay_ThanhLap" />
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-plus-lg me-1"></i>Thêm</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucCongTy")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default CongTyCreate;
