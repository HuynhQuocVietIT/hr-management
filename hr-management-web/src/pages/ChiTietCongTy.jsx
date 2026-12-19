import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";
import "./ChiTietCongTy.css";
const ChiTietCongTy = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Nút Cập nhật chỉ hiện với người có quyền sửa công ty (ALL hoặc COMPANY)
  // Chỉ để ẩn/hiện giao diện, backend mới là nơi chặn thật
  const { quyen } = useOutletContext();
  const duocSua = coQuyen(quyen, "COM_UPDATE");
  const [chiTiet, setChiTiet] = useState(null);
  const [loi, setLoi] = useState("");
  const xemThongTinCongTy = async (id) => {
    await goiApi("/CongTy/" + id)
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
    xemThongTinCongTy(id);
  }, [id]);

  // Tên công ty cha (API chi tiết chỉ trả ID nên tra trong danh sách công ty)
  const [dsCongTy, setDsCongTy] = useState([]);
  useEffect(() => {
    goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => setDsCongTy(Array.isArray(res) ? res : []))
      .catch(() => {});
  }, []);

  // "1993-08-07T17:00:00.000Z" -> "08/08/1993" (giờ Việt Nam)
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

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
            onClick={() => navigate("/DanhMucCongTy")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
        </div>
      </div>
    );
  if (chiTiet === null) return <p>Đang tải...</p>;

  const congTyCha = dsCongTy.find((ct) => ct.ID_CongTy === chiTiet.ID_CongTyCha);
  const hoatDong = chiTiet.Trang_Thai === 1;

  // Một trường dữ liệu: nhãn in hoa nhỏ phía trên, giá trị trong ô nền nhạt
  const truong = (bieuTuong, nhan, giaTri) => (
    <div className="col-md-6">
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
    <div className="ChiTietCongTy">
      {/* ===== TIÊU ĐỀ: logo, tên, mã, địa điểm và trạng thái trên cùng một hàng ===== */}
      <div className="card border-0 shadow-sm mb-3 ct-dau">
        <div className="card-body">
          <span className="ct-logo">
            <i className="bi bi-building"></i>
          </span>
          <h4 className="ct-ten">{chiTiet.Ten_CongTy}</h4>
          <span className="ct-ma">{chiTiet.Ma_CongTy}</span>
          {chiTiet.Dia_Diem && (
            <span className="ct-diadiem">
              <i className="bi bi-geo-alt"></i>
              {chiTiet.Dia_Diem}
            </span>
          )}
          <span
            className={"ct-trangthai " + (hoatDong ? "ct-tt-xanh" : "ct-tt-do")}
          >
            <i className="bi bi-circle-fill"></i>
            {hoatDong ? "Đang hoạt động" : "Ngừng hoạt động"}
          </span>
        </div>
      </div>

      {/* ===== CỤM 1: THÔNG TIN DOANH NGHIỆP ===== */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Thông tin doanh nghiệp</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("building", "Tên công ty", chiTiet.Ten_CongTy)}
            {truong("upc-scan", "Mã công ty", chiTiet.Ma_CongTy)}
            {truong(
              "diagram-2",
              "Công ty cha",
              chiTiet.ID_CongTyCha === null
                ? "Không có công ty cha"
                : (congTyCha?.Ten_CongTy ?? "Công ty #" + chiTiet.ID_CongTyCha),
            )}
            {truong("calendar-event", "Ngày thành lập", doiNgay(chiTiet.Ngay_ThanhLap))}
          </div>
        </div>
      </div>

      {/* ===== CỤM 2: THÔNG TIN LIÊN HỆ ===== */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Thông tin liên hệ</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("geo-alt", "Địa điểm", chiTiet.Dia_Diem)}
            {truong("telephone", "Số điện thoại", chiTiet.SDT_CongTy)}
            {truong("envelope", "Email", chiTiet.Email_CongTy)}
          </div>
        </div>
      </div>

      {/* ===== NÚT THAO TÁC Ở CUỐI TRANG ===== */}
      <div className="ct-chan">
        <span className="ct-chan-ma">
          Mã định danh hệ thống: #{chiTiet.ID_CongTy}
        </span>
        <div className="ct-nut">
          <button
            className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate("/DanhMucCongTy")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
          {duocSua && (
            <button
              className="btn rounded-pill text-nowrap btn-primary px-4"
              type="button"
              onClick={() => navigate("/CongTyUpdate/" + id)}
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
export default ChiTietCongTy;
