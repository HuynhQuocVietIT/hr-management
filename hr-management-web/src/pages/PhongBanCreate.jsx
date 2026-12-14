import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
// inputTen_PhongBan,
//     inputID_CongTy,
//     inputID_PhongBanCha,
//     inputEmail_PhongBan,
//     inputNgay_ThanhLap,
//     inputTrang_Thai
const PhongBanCreate = () => {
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
     const [phongBan, setPhongBan] = useState([]);
      const loadDanhMucPhongBan = async () => {
        await fetch("http://localhost:3000/PhongBan/")
          .then((res) => res.json())
          .then((res) => {
            setPhongBan(res);
          });
      };
      useEffect(() => {
        loadDanhMucPhongBan();
      }, []);
  // ===== CHỌN CÔNG TY -> LỌC PHÒNG BAN CHA =====
  // Công ty đang được chọn ("" = chưa chọn)
  const [idCongTy, setIdCongTy] = useState("");
  // filter: chỉ giữ phòng ban thuộc công ty đang chọn.
  // idCongTy là chuỗi nên đổi sang số để so sánh.
  const phongBanTheoCongTy = phongBan.filter(
    (pb) => pb.ID_CongTy === Number(idCongTy),
  );

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ten_PhongBan = formData.get("ten_PhongBan");
    const ID_CongTy = formData.get("id_CongTy");
    const ID_PhongBanCha = formData.get("id_PhongBanCha");
    const Email_PhongBan = formData.get("email_PhongBan");
    const Ngay_ThanhLap = formData.get("ngay_ThanhLap");
    const Trang_Thai = formData.get("trang_Thai");

    fetch("http://localhost:3000/PhongBan", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_PhongBan: Ten_PhongBan,
        inputID_CongTy: Number(ID_CongTy),
        inputID_PhongBanCha: ID_PhongBanCha === "" ? "" : Number(ID_PhongBanCha),
        inputEmail_PhongBan: Email_PhongBan,
        inputNgay_ThanhLap: Ngay_ThanhLap,
        inputTrang_Thai: Number(Trang_Thai),
      }),
    }).finally(() => {
      navigate("/DanhMucPhongBan");
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Thêm phòng ban</h4>
      <div className="row mb-1">
        <div className="col-2">Tên phòng ban</div>
        <div className="col-4">
          <input className="form-control" name="ten_PhongBan" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Công ty</div>
        <div className="col-4">
          {/* Chọn công ty: lưu vào idCongTy, ô Phòng Ban Cha được lọc lại */}
          <select
            className="form-control"
            name="id_CongTy"
            value={idCongTy}
            onChange={(e) => setIdCongTy(e.target.value)}
            required
          >
            <option value="">-- Chọn công ty --</option>
            {congTy.map((itemcongty) => (
              <option key={itemcongty.ID_CongTy} value={itemcongty.ID_CongTy}>
                {itemcongty.Ten_CongTy}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Phòng ban cha</div>
        <div className="col-4">
          {/* key={idCongTy}: đổi công ty thì ô này được tạo lại,
              phòng ban cha của công ty cũ bị xóa.
              disabled: chưa chọn công ty thì khóa ô. */}
          <select
            key={idCongTy}
            className="form-control"
            name="id_PhongBanCha"
            disabled={idCongTy === ""}
          >
            <option value="">-- Không có phòng ban cha --</option>
            {/* Chỉ render phòng ban đã lọc */}
            {phongBanTheoCongTy.map((itemphongban) => (
              <option
                key={itemphongban.ID_PhongBan}
                value={itemphongban.ID_PhongBan}
              >
                {itemphongban.Ten_PhongBan}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input className="form-control" type="email" name="email_PhongBan" />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày thành lập</div>
        <div className="col-4">
          <input className="form-control" type="date" name="ngay_ThanhLap" />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <select className="form-control" name="trang_Thai" defaultValue="1" required>
            <option value="1">Hoạt động</option>
            <option value="0">Ngừng hoạt động</option>
          </select>
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-plus-lg me-1"></i>Thêm</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucPhongBan")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default PhongBanCreate;
