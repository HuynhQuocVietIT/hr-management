import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import { chiPhamViHep } from "../quyen";
import "./PhongBanUpdate.css";
const PhongBanUpdate = () => {
  // inputTen_PhongBan,
  // inputID_PhongBanCha
  // inputEmail_PhongBan,
  // inputNgay_ThanhLap,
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
  const { id } = useParams();
  const navigate = useNavigate();
  // Người chỉ có phạm vi DEPT không được đưa phòng ban lên làm gốc, và chỉ chọn cha trong nhánh
  // của mình (chỉ là giao diện, backend mới chặn thật)
  const { quyen } = useOutletContext();
  const chiTrongNhanh = chiPhamViHep(quyen, "DEPT_UPDATE");
  const [chiTiet, setChiTiet] = useState(null);
  const xemThongTinPhongBan = async (id) => {
    await goiApi("/PhongBan/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        // Server trả lỗi (404 phòng ban ngoài phạm vi, 400 ID sai...)
        // thì quay về danh sách phòng ban, không hiện form trống
        if (!ok) {
          navigate("/DanhMucPhongBan");
          return;
        }
        setChiTiet(data);
      });
  };
  useEffect(() => {
    xemThongTinPhongBan(id);
  }, [id]);
  // Danh sách phòng ban cho ô chọn Phòng ban cha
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

  // Đổi ngày từ API ("1993-08-07T17:00:00.000Z") sang "1993-08-08" cho ô date
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };
  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ten_PhongBan = formData.get("ten_PhongBan");
    const ID_PhongBanCha = formData.get("id_PhongBanCha");
    const Email_PhongBan = formData.get("email_PhongBan");
    const Ngay_ThanhLap = formData.get("ngay_ThanhLap");

    goiApi("/PhongBan/" + id, {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_PhongBan: Ten_PhongBan,
        inputID_PhongBanCha:
          ID_PhongBanCha === "" ? "" : Number(ID_PhongBanCha),
        inputEmail_PhongBan: Email_PhongBan,
        inputNgay_ThanhLap: Ngay_ThanhLap,
      }),
    }).then((res) => {
      // Thành công mới chuyển trang, bị từ chối thì ở lại biểu mẫu (lỗi đã hiện trên màn hình)
      if (res.ok) navigate("/DanhMucPhongBan");
    }).catch(() => {});
  }

  if (chiTiet === null || phongBan.length === 0 || congTy.length === 0)
    return <p>Đang tải...</p>;
  return (

    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm PhongBanUpdate"
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-diagram-3 me-2"></i>
          Cập nhật phòng ban
        </h5>
      </div>
      <div className="card-body">
        <div className="muc-ten">Thông tin định danh</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">ID phòng ban</label>
            <input
              className="form-control"
              value={chiTiet.ID_PhongBan}
              disabled
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Mã phòng ban</label>
            <input
              className="form-control"
              value={chiTiet.Ma_PhongBan}
              disabled
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Trạng thái</label>
            <input
              className="form-control"
              value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
              disabled
            />
          </div>
        </div>
        <div className="muc-ten">Thông tin phòng ban</div>
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <label className="form-label fw-semibold">Tên phòng ban <span className="text-danger">*</span></label>
            <input
              className="form-control"
              name="ten_PhongBan"
              defaultValue={chiTiet.Ten_PhongBan}
              required
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Công ty</label>
            <input
              className="form-control"
              value={congTy
                .map((ct) =>
                  ct.ID_CongTy === chiTiet.ID_CongTy ? ct.Ten_CongTy : "",
                )
                .join("")}
              disabled
            />
          </div>
          <div className="col-md-4">
            <label className="form-label fw-semibold">Phòng ban cha</label>
            <select
              className="form-select"
              name="id_PhongBanCha"
              defaultValue={chiTiet.ID_PhongBanCha ?? ""}
            >
              {/* Người DEPT: chỉ cho chọn "không có cha" khi phòng ban này vốn là gốc */}
              {(!chiTrongNhanh || chiTiet.ID_PhongBanCha === null) && (
                <option value="">-- Không có phòng ban cha --</option>
              )}
              {/* Cha hiện tại nằm ngoài nhánh của người DEPT (không có trong danh sách):
                  giữ nguyên giá trị đó để lưu không vô tình đổi cha */}
              {chiTiet.ID_PhongBanCha !== null &&
                !phongBan.some(
                  (pb) => pb.ID_PhongBan === chiTiet.ID_PhongBanCha,
                ) && (
                  <option value={chiTiet.ID_PhongBanCha}>
                    (Phòng ban cha hiện tại)
                  </option>
                )}
              {phongBan.map((itemphongban, index) => (
                <option key={index} value={itemphongban.ID_PhongBan}>
                  {itemphongban.Ten_PhongBan}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="muc-ten">Liên hệ và thời gian</div>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Email</label>
            <input
              className="form-control"
              type="email"
              name="email_PhongBan"
              defaultValue={chiTiet.Email_PhongBan ?? ""}
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Ngày thành lập</label>
            <input
              className="form-control"
              type="date"
              name="ngay_ThanhLap"
              defaultValue={doiNgay(chiTiet.Ngay_ThanhLap)}
            />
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
          <i className="bi bi-pencil-square me-1"></i>
          Cập nhật
        </button>
      </div>
    </form>
  );
};
export default PhongBanUpdate;
