import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
const NhanVienUpdate = () => {
  // inputHo_Ten,
  // inputGioi_Tinh,
  // inputNgay_Sinh,
  // inputSDT_NhanVien,
  // inputEmail_NhanVien,
  // inputDia_Chi,
  // inputNgay_VaoLam
  const { id } = useParams();
  const navigate = useNavigate();
  const [chiTiet, setChiTiet] = useState(null);
  const xemThongTinNhanVien = async (id) => {
    await fetch("http://localhost:3000/NhanVien/" + id)
      .then((res) => res.json())
      .then((res) => {
        setChiTiet(res);
      });
  };
  useEffect(() => {
    xemThongTinNhanVien(id);
  }, [id]);

  // Ô type="date" chỉ nhận dạng YYYY-MM-DD (giờ Việt Nam)
  // "1991-08-07T17:00:00.000Z" -> "1991-08-08"
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("sv-SE", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const Ho_Ten = formData.get("ho_Ten");
    const Gioi_Tinh = formData.get("gioi_Tinh");
    const Ngay_Sinh = formData.get("ngay_Sinh");
    const SDT_NhanVien = formData.get("sdt_NhanVien");
    const Email_NhanVien = formData.get("email_NhanVien");
    const Dia_Chi = formData.get("dia_Chi");
    const Ngay_VaoLam = formData.get("ngay_VaoLam");

    fetch("http://localhost:3000/NhanVien/" + id, {
      method: "PUT",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputHo_Ten: Ho_Ten,
        inputGioi_Tinh: Number(Gioi_Tinh),
        inputNgay_Sinh: Ngay_Sinh,
        inputSDT_NhanVien: SDT_NhanVien,
        inputEmail_NhanVien: Email_NhanVien,
        inputDia_Chi: Dia_Chi,
        inputNgay_VaoLam: Ngay_VaoLam,
      }),
    }).finally(() => {
      navigate("/DanhMucNhanVien");
    });
  }

  if (chiTiet === null) return <p>Đang tải...</p>;
  return (
    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Cập nhật nhân viên</h4>
      <div className="row mb-1">
        <div className="col-2">ID nhân viên</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.ID_NhanVien}
            disabled
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Mã nhân viên</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.Ma_NhanVien}
            disabled
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Họ tên</div>
        <div className="col-4">
          <input
            className="form-control"
            name="ho_Ten"
            defaultValue={chiTiet.Ho_Ten}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Giới tính</div>
        <div className="col-4">
          <select
            className="form-control"
            name="gioi_Tinh"
            defaultValue={chiTiet.Gioi_Tinh}
            required
          >
            <option value="1">Nam</option>
            <option value="0">Nữ</option>
          </select>
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày sinh</div>
        <div className="col-4">
          <input
            className="form-control"
            type="date"
            name="ngay_Sinh"
            defaultValue={doiNgay(chiTiet.Ngay_Sinh)}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Số điện thoại</div>
        <div className="col-4">
          <input
            className="form-control"
            name="sdt_NhanVien"
            defaultValue={chiTiet.SDT_NhanVien}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input
            className="form-control"
            type="email"
            name="email_NhanVien"
            defaultValue={chiTiet.Email_NhanVien}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Địa chỉ</div>
        <div className="col-4">
          <input
            className="form-control"
            name="dia_Chi"
            defaultValue={chiTiet.Dia_Chi}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Ngày vào làm</div>
        <div className="col-4">
          <input
            className="form-control"
            type="date"
            name="ngay_VaoLam"
            defaultValue={doiNgay(chiTiet.Ngay_VaoLam)}
            required
          />
        </div>
      </div>
      <div className="row mb-1">
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.Trang_Thai === 1 ? "Đang làm" : "Nghỉ việc"}
            disabled
          />
        </div>
      </div>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-pencil-square me-1"></i>Cập nhật</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucNhanVien")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default NhanVienUpdate;
