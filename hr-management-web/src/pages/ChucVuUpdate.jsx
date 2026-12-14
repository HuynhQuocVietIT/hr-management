import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
const ChucVuUpdate = () => {
  // inputTen_ChucVu,
  // inputMo_Ta,
  // inputID_CongTy,
  // inputID_PhongBan
  const { id } = useParams();
  const navigate = useNavigate();
  const [chiTiet, setChiTiet] = useState(null);
  // Công ty đang được chọn ("" = chưa chọn)
  const [idCongTy, setIdCongTy] = useState("");
  const xemThongTinChucVu = async (id) => {
    await fetch("http://localhost:3000/ChucVu/" + id)
      .then((res) => res.json())
      .then((res) => {
        setChiTiet(res);
        // Mở trang thì chọn sẵn công ty hiện tại của chức vụ
        setIdCongTy(String(res.ID_CongTy));
      });
  };
  useEffect(() => {
    xemThongTinChucVu(id);
  }, [id]);

  // Danh sách phòng ban cho ô chọn Phòng ban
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

  // ===== CHỌN CÔNG TY -> LỌC PHÒNG BAN =====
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
    const Ten_ChucVu = formData.get("ten_ChucVu");
    const Mo_Ta = formData.get("mo_Ta");
    const ID_CongTy = formData.get("id_CongTy");
    const ID_PhongBan = formData.get("id_PhongBan");

    fetch("http://localhost:3000/ChucVu/" + id, {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_ChucVu: Ten_ChucVu,
        inputMo_Ta: Mo_Ta,
        inputID_CongTy: Number(ID_CongTy),
        inputID_PhongBan: Number(ID_PhongBan),
      }),
    }).finally(() => {
      navigate("/DanhMucChucVu");
    });
  }

  if (chiTiet === null || phongBan.length === 0 || congTy.length === 0) return <p>Đang tải...</p>;
  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Cập nhật chức vụ</h4>
      <div className="row mb-1">
        <div className="col-2">ID chức vụ</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.ID_ChucVu} disabled />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Mã chức vụ</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.Ma_ChucVu} disabled />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Tên chức vụ</div>
        <div className="col-4">
          <input className="form-control" name="ten_ChucVu" defaultValue={chiTiet.Ten_ChucVu} required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Mô tả</div>
        <div className="col-4">
          <input className="form-control" name="mo_Ta" defaultValue={chiTiet.Mo_Ta ?? ""} required />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Công ty</div>
        <div className="col-4">
          {/* Đổi công ty: lưu vào idCongTy, ô Phòng ban được lọc lại */}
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
          {/* key={idCongTy}: đổi công ty thì ô này được tạo lại.
              Đang ở công ty gốc thì chọn sẵn phòng ban cũ,
              sang công ty khác thì bắt chọn lại. */}
          <select
            key={idCongTy}
            className="form-control"
            name="id_PhongBan"
            defaultValue={
              Number(idCongTy) === chiTiet.ID_CongTy ? chiTiet.ID_PhongBan : ""
            }
            disabled={idCongTy === ""}
            required
          >
            <option value="">-- Chọn phòng ban --</option>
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
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <input className="form-control" value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"} disabled />
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-pencil-square me-1"></i>Cập nhật</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucChucVu")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default ChucVuUpdate;
