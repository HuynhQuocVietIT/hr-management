import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import "./ChucVuUpdate.css";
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
    await goiApi("/ChucVu/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        // Server trả lỗi (404 chức vụ ngoài phạm vi, 400 ID sai...)
        // thì quay về danh sách chức vụ, không hiện form trống
        if (!ok) {
          navigate("/DanhMucChucVu");
          return;
        }
        setChiTiet(data);
        // Mở trang thì chọn sẵn công ty hiện tại của chức vụ
        setIdCongTy(String(data.ID_CongTy));
      });
  };
  useEffect(() => {
    xemThongTinChucVu(id);
  }, [id]);

  // Danh sách phòng ban cho ô chọn Phòng ban
  const [phongBan, setPhongBan] = useState([]);
  const loadDanhMucPhongBan = async () => {
    await goiApi("/PhongBan/")
      .then((res) => res.json())
      .then((res) => {
        // API từ chối trả về object, không phải mảng: coi như danh sách rỗng
        setPhongBan(Array.isArray(res) ? res : []);
      });
  };
  useEffect(() => {
    loadDanhMucPhongBan();
  }, []);

  // ===== CHỌN CÔNG TY -> LỌC PHÒNG BAN =====
  // Danh sách công ty cho ô chọn Công ty
  const [congTy, setCongTy] = useState([]);
  const loadDanhMucCongTy = async () => {
    await goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => {
        // API từ chối trả về object, không phải mảng: coi như danh sách rỗng
        setCongTy(Array.isArray(res) ? res : []);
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

    goiApi("/ChucVu/" + id, {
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
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucChucVu");
    }).catch(() => {});
  }

  if (chiTiet === null || phongBan.length === 0 || congTy.length === 0) return <p>Đang tải...</p>;
  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm ChucVuUpdate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-briefcase me-2"></i>
          Cập nhật chức vụ
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin định danh</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">ID chức vụ</label>
            <input className="form-control" value={chiTiet.ID_ChucVu} disabled />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Mã chức vụ</label>
            <input className="form-control" value={chiTiet.Ma_ChucVu} disabled />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Trạng thái</label>
            <input className="form-control" value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"} disabled />
          </div>
        </div>
        <div className="muc-ten">Thông tin chức vụ</div>
        <div className="row g-3 mb-4">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Tên chức vụ <span className="text-danger">*</span></label>
            <input className="form-control" name="ten_ChucVu" defaultValue={chiTiet.Ten_ChucVu} required />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Mô tả <span className="text-danger">*</span></label>
            <input className="form-control" name="mo_Ta" defaultValue={chiTiet.Mo_Ta ?? ""} required />
          </div>
        </div>
        <div className="muc-ten">Đơn vị trực thuộc</div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Công ty <span className="text-danger">*</span></label>
            {/* Đổi công ty: lưu vào idCongTy, ô Phòng ban được lọc lại */}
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
            {/* key={idCongTy}: đổi công ty thì ô này được tạo lại.
                Đang ở công ty gốc thì chọn sẵn phòng ban cũ,
                sang công ty khác thì bắt chọn lại. */}
            <select
              key={idCongTy}
              className="form-select"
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
          <i className="bi bi-pencil-square me-1"></i>
          Cập nhật
        </button>
      </div>
    </form>
  );
};
export default ChucVuUpdate;
