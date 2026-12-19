import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";
import "./ChiTietChucVu.css";
const ChiTietChucVu = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Nút Cập nhật chỉ hiện với người có quyền sửa chức vụ
  // Chỉ để ẩn/hiện giao diện, backend mới là nơi chặn thật
  const { quyen } = useOutletContext();
  const duocSua = coQuyen(quyen, "POS_UPDATE");
  const [chiTiet, setChiTiet] = useState(null);
  const [loi, setLoi] = useState("");
  const xemThongTinChucVu = async (id) => {
    await goiApi("/ChucVu/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          // 400, 403, 404: hiện thông báo của API thay vì vẽ trang trống
          setLoi(data.message);
          return;
        }
        setChiTiet(data);
      });
  };
  useEffect(() => {
    xemThongTinChucVu(id);
  }, [id]);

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
            onClick={() => navigate("/DanhMucChucVu")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
        </div>
      </div>
    );
  if (chiTiet === null) return <p>Đang tải...</p>;
  const hoatDong = chiTiet.Trang_Thai === 1;

  // Một trường dữ liệu: biểu tượng | nhãn | giá trị trên cùng một hàng
  const truong = (bieuTuong, nhan, giaTri, cot = "col-md-6") => (
    <div className={cot}>
      <div className="truong">
        <span className="truong-icon">
          <i className={"bi bi-" + bieuTuong}></i>
        </span>
        <label className="form-label">{nhan}</label>
        <div className="ct-giatri">{giaTri || "—"}</div>
      </div>
    </div>
  );

  return (
    <div className="ChiTietChucVu">
      {/* ===== TIÊU ĐỀ: mọi thứ trên một hàng ===== */}
      <div className="card border-0 shadow-sm mb-3 ct-dau">
        <div className="card-body">
          <span className="ct-logo">
            <i className="bi bi-award"></i>
          </span>
          <h4 className="ct-ten">{chiTiet.Ten_ChucVu}</h4>
          <span className="ct-ma">{chiTiet.Ma_ChucVu}</span>
          <span className="ct-diadiem">
            <i className="bi bi-diagram-3"></i>
            {chiTiet.Ten_PhongBan} · {chiTiet.Ten_CongTy}
          </span>
          <span
            className={"ct-trangthai " + (hoatDong ? "ct-tt-xanh" : "ct-tt-do")}
          >
            <i className="bi bi-circle-fill"></i>
            {hoatDong ? "Đang hoạt động" : "Ngừng hoạt động"}
          </span>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Thông tin chức vụ</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("award", "Tên chức vụ", chiTiet.Ten_ChucVu)}
            {truong("upc-scan", "Mã chức vụ", chiTiet.Ma_ChucVu)}
            {truong("card-text", "Mô tả", chiTiet.Mo_Ta, "col-12")}
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Đơn vị trực thuộc</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("building", "Công ty", chiTiet.Ten_CongTy)}
            {truong("diagram-3", "Phòng ban", chiTiet.Ten_PhongBan)}
          </div>
        </div>
      </div>

      {/* ===== NÚT THAO TÁC Ở CUỐI TRANG ===== */}
      <div className="ct-chan">
        <span className="ct-chan-ma">
          Mã định danh hệ thống: #{chiTiet.ID_ChucVu}
        </span>
        <div className="ct-nut">
          <button
            className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate("/DanhMucChucVu")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
          {duocSua && (
            <button
              className="btn rounded-pill text-nowrap btn-primary px-4"
              type="button"
              onClick={() => navigate("/ChucVuUpdate/" + id)}
            >
              <i className="bi bi-pencil-square me-1"></i>
              Cập nhật
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
export default ChiTietChucVu;
