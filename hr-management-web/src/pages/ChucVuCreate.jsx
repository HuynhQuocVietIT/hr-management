import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import goiApi from "../api";
import "./ChucVuCreate.css";
const ChucVuCreate = () => {
  // inputTen_ChucVu,
  // inputMo_Ta,
  // inputTrang_Thai,
  // inputID_CongTy,
  // inputID_PhongBan
  const navigate = useNavigate();
  const [phongBan, setPhongBan] = useState([]);
  const loadDanhMucPhongBan = async () => {
    await goiApi("/PhongBan/")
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
    await goiApi("/CongTy/")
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

    goiApi("/ChucVu", {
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
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucChucVu");
    }).catch(() => {});
  }
  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm ChucVuCreate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-briefcase me-2"></i>
          Thêm chức vụ
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin chức vụ</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Tên chức vụ <span className="text-danger">*</span></label>
            <input className="form-control" name="ten_ChucVu" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Mô tả <span className="text-danger">*</span></label>
            <input className="form-control" name="mo_Ta" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Trạng thái <span className="text-danger">*</span></label>
            <select
              className="form-select"
              name="trang_Thai"
              defaultValue="1"
              required
            >
              <option value="1">Hoạt động</option>
              <option value="0">Ngừng hoạt động</option>
            </select>
          </div>
        </div>
        <div className="muc-ten">Đơn vị trực thuộc</div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Công ty <span className="text-danger">*</span></label>
            {/* Khi chọn công ty: lưu vào idCongTy, React vẽ lại ô Phòng Ban */}
            <select
              className="form-select"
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
          <div className="col-md-6">
            <label className="form-label fw-semibold">Phòng ban <span className="text-danger">*</span></label>
            {/* key={idCongTy}: đổi công ty thì ô này được tạo lại,
                nên phòng ban đã chọn của công ty cũ bị xóa.
                disabled: chưa chọn công ty thì khóa ô. */}
            <select
              key={idCongTy}
              className="form-select"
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
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate("/DanhMucChucVu")}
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
export default ChucVuCreate;
