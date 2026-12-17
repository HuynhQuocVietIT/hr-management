import { useDebugValue } from "react";
import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";
const CongTyUpdate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Lấy danh sách quyền từ Layout, chỉ dùng để ẩn/hiện giao diện
  // (backend mới là nơi chặn thật)
  const { quyen } = useOutletContext();
  // Ô "Công ty cha" chỉ hiện với người có quyền sửa công ty ở phạm vi tập đoàn (ALL)
  // Người cấp công ty (COMPANY) vẫn sửa được các trường khác
  const duocDoiCha = coQuyen(quyen, "COM_UPDATE", "ALL");
  const [chiTiet, setChiTiet] = useState(null);
  const xemThongTinCongTy = async (id) => {
    await goiApi("/CongTy/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        // Server trả lỗi (404 công ty ngoài phạm vi, 400 ID sai...)
        // thì quay về danh sách công ty, không hiện form trống
        if (!ok) {
          navigate("/DanhMucCongTy");
          return;
        }
        setChiTiet(data);
      });
  };
  useEffect(() => {
    xemThongTinCongTy(id);
  }, [id]);

  // Danh sách công ty cho ô chọn Công ty cha
  const [congTy, setCongTy] = useState([]);
  useEffect(() => {
    goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => setCongTy(res));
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
    const Ten_CongTy = formData.get("ten_CongTy");
    // Có quyền ALL: lấy giá trị người dùng chọn trong ô.
    // Không có quyền ALL: ô bị ẩn nên gửi lại công ty cha hiện tại (null đổi thành ""),
    // để backend thấy cha không thay đổi và vẫn cho sửa các trường khác
    const ID_CongTyCha = duocDoiCha
      ? formData.get("id_CongTyCha")
      : (chiTiet.ID_CongTyCha ?? "");
    const Dia_Diem = formData.get("dia_Diem");
    const SDT_CongTy = formData.get("sdt_CongTy");
    const Email_CongTy = formData.get("email_CongTy");
    const Ngay_ThanhLap = formData.get("ngay_ThanhLap");

    goiApi("/CongTy/" + id, {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTen_CongTy: Ten_CongTy,
        inputID_CongTyCha: ID_CongTyCha === "" ? "" : Number(ID_CongTyCha),
        inputDia_Diem: Dia_Diem,
        inputSDT_CongTy: SDT_CongTy,
        inputEmail_CongTy: Email_CongTy,
        inputNgay_ThanhLap: Ngay_ThanhLap,
      }),
    }).finally(() => {
      navigate("/DanhMucCongTy");
    });
  }

  if (chiTiet === null || congTy.length === 0) return <p>Đang tải...</p>;
  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm mx-auto"
      style={{ maxWidth: 900 }}
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-building me-2"></i>
          Cập nhật công ty
        </h5>
      </div>
      <div className="card-body p-4">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">ID công ty</label>
            <input
              className="form-control"
              value={chiTiet.ID_CongTy}
              disabled
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Mã công ty</label>
            <input
              className="form-control"
              value={chiTiet.Ma_CongTy}
              disabled
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">
              Tên công ty <span className="text-danger">*</span>
            </label>
            <input
              className="form-control"
              name="ten_CongTy"
              defaultValue={chiTiet.Ten_CongTy}
              required
            />
          </div>
          {duocDoiCha && (
            <div className="col-md-6">
              <label className="form-label fw-semibold">Công ty cha</label>
              <select
                className="form-select"
                name="id_CongTyCha"
                defaultValue={chiTiet.ID_CongTyCha ?? ""}
              >
                <option value="">-- Không có công ty cha --</option>
                {congTy.map((itemcongty, index) => (
                  <option key={index} value={itemcongty.ID_CongTy}>
                    {itemcongty.Ten_CongTy}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="col-md-6">
            <label className="form-label fw-semibold">
              Địa điểm <span className="text-danger">*</span>
            </label>
            <input
              className="form-control"
              name="dia_Diem"
              defaultValue={chiTiet.Dia_Diem}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">
              Số điện thoại <span className="text-danger">*</span>
            </label>
            <input
              className="form-control"
              type="tel"
              name="sdt_CongTy"
              defaultValue={chiTiet.SDT_CongTy}
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">
              Email <span className="text-danger">*</span>
            </label>
            <input
              className="form-control"
              type="email"
              name="email_CongTy"
              defaultValue={chiTiet.Email_CongTy}
              required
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
        <button
          className="btn rounded-pill text-nowrap btn-primary px-4"
          type="submit"
        >
          <i className="bi bi-pencil-square me-1"></i>
          Cập nhật
        </button>
      </div>
    </form>
  );
};
export default CongTyUpdate;
