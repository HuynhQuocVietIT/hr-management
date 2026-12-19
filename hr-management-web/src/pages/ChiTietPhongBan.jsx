import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";
import "./ChiTietPhongBan.css";
const ChiTietPhongBan = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Nút Cập nhật chỉ hiện với người có quyền sửa phòng ban
  // Chỉ để ẩn/hiện giao diện, backend mới là nơi chặn thật
  const { quyen } = useOutletContext();
  const duocSua = coQuyen(quyen, "DEPT_UPDATE");
  const [chiTiet, setChiTiet] = useState(null);
  const [loi, setLoi] = useState("");
  const xemThongTinPhongBan = async (id) => {
    await goiApi("/PhongBan/" + id)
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
    xemThongTinPhongBan(id);
  }, [id]);

  // Tên công ty và phòng ban cha (API chi tiết chỉ trả ID nên tra trong danh sách)
  const [dsCongTy, setDsCongTy] = useState([]);
  const [dsPhongBan, setDsPhongBan] = useState([]);
  useEffect(() => {
    goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => setDsCongTy(Array.isArray(res) ? res : []))
      .catch(() => {});
    goiApi("/PhongBan/")
      .then((res) => res.json())
      .then((res) => setDsPhongBan(Array.isArray(res) ? res : []))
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
            onClick={() => navigate("/DanhMucPhongBan")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
        </div>
      </div>
    );
  if (chiTiet === null) return <p>Đang tải...</p>;

  const congTy = dsCongTy.find((ct) => ct.ID_CongTy === chiTiet.ID_CongTy);
  const phongBanCha = dsPhongBan.find(
    (pb) => pb.ID_PhongBan === chiTiet.ID_PhongBanCha,
  );
  const hoatDong = chiTiet.Trang_Thai === 1;
  const tenCongTy = congTy?.Ten_CongTy ?? "Công ty #" + chiTiet.ID_CongTy;

  // Một trường dữ liệu: biểu tượng | nhãn | giá trị trên cùng một hàng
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
    <div className="ChiTietPhongBan">
      {/* ===== TIÊU ĐỀ: mọi thứ trên một hàng ===== */}
      <div className="card border-0 shadow-sm mb-3 ct-dau">
        <div className="card-body">
          <span className="ct-logo">
            <i className="bi bi-diagram-3"></i>
          </span>
          <h4 className="ct-ten">{chiTiet.Ten_PhongBan}</h4>
          <span className="ct-ma">{chiTiet.Ma_PhongBan}</span>
          <span className="ct-diadiem">
            <i className="bi bi-building"></i>
            {tenCongTy}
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
          <b>Thông tin phòng ban</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("diagram-3", "Tên phòng ban", chiTiet.Ten_PhongBan)}
            {truong("upc-scan", "Mã phòng ban", chiTiet.Ma_PhongBan)}
            {truong("building", "Công ty", tenCongTy)}
            {truong(
              "diagram-2",
              "Phòng ban cha",
              chiTiet.ID_PhongBanCha === null
                ? "Không có phòng ban cha"
                : (phongBanCha?.Ten_PhongBan ?? "Phòng ban #" + chiTiet.ID_PhongBanCha),
            )}
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Liên hệ và thời gian</b>
        </div>
        <div className="card-body">
          <div className="row g-3">
            {truong("envelope", "Email", chiTiet.Email_PhongBan)}
            {truong("calendar-event", "Ngày thành lập", doiNgay(chiTiet.Ngay_ThanhLap))}
          </div>
        </div>
      </div>

      {/* ===== NÚT THAO TÁC Ở CUỐI TRANG ===== */}
      <div className="ct-chan">
        <span className="ct-chan-ma">
          Mã định danh hệ thống: #{chiTiet.ID_PhongBan}
        </span>
        <div className="ct-nut">
          <button
            className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate("/DanhMucPhongBan")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
          {duocSua && (
            <button
              className="btn rounded-pill text-nowrap btn-primary px-4"
              type="button"
              onClick={() => navigate("/PhongBanUpdate/" + id)}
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
export default ChiTietPhongBan;
