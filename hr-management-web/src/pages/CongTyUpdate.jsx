import { useDebugValue } from "react";
import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
const CongTyUpdate = () => {
    const {id} = useParams();
    const [chiTiet, setChiTiet] = useState(null);
 const xemThongTinCongTy = async(id) => {
  await fetch("http://localhost:3000/CongTy/" + id)
    .then((res) => res.json())
    .then((res) => {
     setChiTiet(res);
    });
};
      useEffect(() => {
        xemThongTinCongTy(id);
      }, [id]);

  // Danh sách công ty cho ô chọn Công ty cha
  const navigate = useNavigate();
  const [congTy, setCongTy] = useState([]);
  useEffect(() => {
    fetch("http://localhost:3000/CongTy/")
      .then((res) => res.json())
      .then((res) => setCongTy(res));
  }, []);

  // Đổi ngày từ API ("1993-08-07T17:00:00.000Z") sang "1993-08-08" cho ô date
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  };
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

    fetch("http://localhost:3000/CongTy/" + id, {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_CongTy: Ten_CongTy,
        inputID_CongTyCha: ID_CongTyCha === "" ? "" : Number(ID_CongTyCha),
        inputDia_Diem: Dia_Diem,
        inputSDT_CongTy: SDT_CongTy,
        inputEmail_CongTy: Email_CongTy,
        inputNgay_ThanhLap: Ngay_ThanhLap,
      }),
    }).finally(() => {
      navigate("/");
    });
  }

if (chiTiet === null || congTy.length === 0) return <p>Đang tải...</p>;
  return (
    
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Cập nhật công ty</h4>
      <div className="row mb-1">
        <div className="col-2">ID công ty</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.ID_CongTy} disabled />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Mã công ty</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.Ma_CongTy} disabled />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Tên công ty</div>
        <div className="col-4">
          <input className="form-control" name="ten_CongTy" defaultValue={chiTiet.Ten_CongTy} required />
        </div>
      </div>
      <div className="row mb-1">
                <div className="col-2">Công ty cha</div>
                <div className="col-4">
            
                <select className="form-control" name="id_CongTyCha" defaultValue={chiTiet.ID_CongTyCha ?? ""}>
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
          <input className="form-control" name="dia_Diem" defaultValue={chiTiet.Dia_Diem} required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Số điện thoại</div>
        <div className="col-4">
          <input className="form-control" type="tel" name="sdt_CongTy" defaultValue={chiTiet.SDT_CongTy} required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input className="form-control" type="email" name="email_CongTy" defaultValue={chiTiet.Email_CongTy} required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày thành lập</div>
        <div className="col-4">
          <input className="form-control" type="date" name="ngay_ThanhLap" defaultValue={doiNgay(chiTiet.Ngay_ThanhLap)} />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"} disabled />
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-pencil-square me-1"></i>Cập nhật</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucCongTy")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default CongTyUpdate;
