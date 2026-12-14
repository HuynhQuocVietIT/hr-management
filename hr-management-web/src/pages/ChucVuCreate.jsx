import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
const ChucVuCreate = () => {
  // inputTen_ChucVu,
  // inputMo_Ta,
  // inputTrang_Thai,
  // inputID_CongTy,
  // inputID_PhongBan
  const navigate = useNavigate();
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

  // ===== CHỌN CÔNG TY -> HIỆN PHÒNG BAN =====
  // Danh sách công ty cho ô chọn Công ty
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
  // Công ty đang được chọn ("" = chưa chọn)
  const [idCongTy, setIdCongTy] = useState("");
  // Chỉ giữ lại các phòng ban thuộc công ty đang chọn.
  // idCongTy là chuỗi (lấy từ select) nên phải đổi sang số để so sánh.
  const phongBanTheoCongTy = phongBan.filter(
    (pb) => pb.ID_CongTy === Number(idCongTy),
  );

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ten_ChucVu = formData.get("ten_ChucVu");
    const Mo_Ta = formData.get("mo_Ta");
    const Trang_Thai = formData.get("trang_Thai");
    const ID_CongTy = formData.get("id_CongTy");
    const ID_PhongBan = formData.get("id_PhongBan");

    fetch("http://localhost:3000/ChucVu", {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_ChucVu: Ten_ChucVu,
        inputMo_Ta: Mo_Ta,
        inputTrang_Thai: Number(Trang_Thai),
        inputID_CongTy: Number(ID_CongTy),
        inputID_PhongBan: ID_PhongBan === "" ? "" : Number(ID_PhongBan),
      }),
    }).finally(() => {
      navigate("/DanhMucChucVu");
    });
  }
  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Thêm chức vụ</h4>
      <div className="row mb-1">
        <div className="col-2">Tên chức vụ</div>
        <div className="col-4">
          <input className="form-control" name="ten_ChucVu" required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Mô tả</div>
        <div className="col-4">
          <input className="form-control" name="mo_Ta" required />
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
            <option value="1">Hoạt động</option>
            <option value="0">Ngừng hoạt động</option>
          </select>
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Công ty</div>
        <div className="col-4">
          {/* Khi chọn công ty: lưu vào idCongTy, React vẽ lại ô Phòng Ban */}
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
        <div className="col-2">Phòng ban</div>
        <div className="col-4">
          {/* key={idCongTy}: đổi công ty thì ô này được tạo lại,
              nên phòng ban đã chọn của công ty cũ bị xóa.
              disabled: chưa chọn công ty thì khóa ô. */}
          <select
            key={idCongTy}
            className="form-control"
            name="id_PhongBan"
            disabled={idCongTy === ""}
            required
          >
            <option value="">-- Chọn phòng ban --</option>
            {/* Chỉ render phòng ban của công ty đã chọn */}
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
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-plus-lg me-1"></i>Thêm</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucChucVu")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default ChucVuCreate;
