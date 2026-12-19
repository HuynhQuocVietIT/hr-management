import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import goiApi from "../api";
import { chiPhamViHep } from "../quyen";
import "./PhongBanCreate.css";
// inputTen_PhongBan,
//     inputID_CongTy,
//     inputID_PhongBanCha,
//     inputEmail_PhongBan,
//     inputNgay_ThanhLap,
//     inputTrang_Thai
const PhongBanCreate = () => {
  const navigate = useNavigate();
  // Người chỉ có phạm vi DEPT chỉ được tạo phòng ban con trong nhánh của mình,
  // nên bắt buộc chọn phòng ban cha (chỉ là giao diện, backend mới chặn thật)
  const { quyen } = useOutletContext();
  const phaiCoCha = chiPhamViHep(quyen, "DEPT_CREATE");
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

    goiApi("/PhongBan", {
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
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucPhongBan");
    }).catch(() => {});
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm PhongBanCreate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-diagram-3 me-2"></i>
          Thêm phòng ban
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin phòng ban</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Tên phòng ban <span className="text-danger">*</span></label>
            <input className="form-control" name="ten_PhongBan" required />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Công ty <span className="text-danger">*</span></label>
            {/* Chọn công ty: lưu vào idCongTy, ô Phòng Ban Cha được lọc lại */}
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
          <div className="col-md-4">
            <label className="form-label fw-semibold">
              Phòng ban cha
              {phaiCoCha && <span className="text-danger"> *</span>}
            </label>
            {/* key={idCongTy}: đổi công ty thì ô này được tạo lại,
                phòng ban cha của công ty cũ bị xóa.
                disabled: chưa chọn công ty thì khóa ô. */}
            <select
              key={idCongTy}
              className="form-select"
              name="id_PhongBanCha"
              disabled={idCongTy === ""}
              required={phaiCoCha}
            >
              <option value="">
                {phaiCoCha
                  ? "-- Chọn phòng ban cha --"
                  : "-- Không có phòng ban cha --"}
              </option>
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
        <div className="muc-ten">Liên hệ và thời gian</div>
        <div className="row g-3">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Email</label>
            <input className="form-control" type="email" name="email_PhongBan" />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Ngày thành lập</label>
            <input className="form-control" type="date" name="ngay_ThanhLap" />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Trạng thái <span className="text-danger">*</span></label>
            <select className="form-select" name="trang_Thai" defaultValue="1" required>
              <option value="1">Hoạt động</option>
              <option value="0">Ngừng hoạt động</option>
            </select>
          </div>
        </div>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate("/DanhMucPhongBan")}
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
export default PhongBanCreate;
