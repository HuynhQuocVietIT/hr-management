import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext, useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";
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

  return (
    <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: 900 }}>
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-building me-2"></i>
          Chi tiết công ty
        </h5>
      </div>
      <div className="card-body p-4">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">ID công ty</label>
            <input className="form-control" value={chiTiet.ID_CongTy} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Mã công ty</label>
            <input className="form-control" value={chiTiet.Ma_CongTy} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Tên công ty</label>
            <input className="form-control" value={chiTiet.Ten_CongTy} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">ID công ty cha</label>
            <input
              className="form-control"
              value={chiTiet.ID_CongTyCha ?? "Không có công ty cha"}
              disabled
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Địa điểm</label>
            <input className="form-control" value={chiTiet.Dia_Diem ?? ""} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Số điện thoại</label>
            <input className="form-control" value={chiTiet.SDT_CongTy ?? ""} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Email</label>
            <input className="form-control" value={chiTiet.Email_CongTy ?? ""} disabled />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Ngày thành lập</label>
            <input
              className="form-control"
              value={doiNgay(chiTiet.Ngay_ThanhLap)}
              disabled
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Trạng thái</label>
            <input
              className="form-control"
              value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
              disabled
            />
          </div>
        </div>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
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
  );
};
export default ChiTietCongTy;
