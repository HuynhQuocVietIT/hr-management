import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
const PhongBanUpdate = () => {
  // inputTen_PhongBan,
  // inputID_PhongBanCha
  // inputEmail_PhongBan,
  // inputNgay_ThanhLap,
  const [congTy, setCongTy] = useState([]);

  const loadDanhMucCongTy = async () => {
    await fetch("http://localhost:3000/CongTy/")
      .then((res) => res.json())
      .then((res) => {
        setCongTy(res);
      });
  };
  useEffect(() => {
    loadDanhMucCongTy();
  }, []);
  const { id } = useParams();
  const [chiTiet, setChiTiet] = useState(null);
  const xemThongTinPhongBan = async (id) => {
    await fetch("http://localhost:3000/PhongBan/" + id)
      .then((res) => res.json())
      .then((res) => {
        setChiTiet(res);
      });
  };
  useEffect(() => {
    xemThongTinPhongBan(id);
  }, [id]);
  // Danh sách phòng ban cho ô chọn Phòng ban cha
  const navigate = useNavigate();
  const [phongBan, setPhongBan] = useState([]);
  const loadDanhMucPhongBan = async () => {
    await fetch("http://localhost:3000/PhongBan/")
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

    fetch("http://localhost:3000/PhongBan/" + id, {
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
    }).finally(() => {
      navigate("/DanhMucPhongBan");
    });
  }

  if (chiTiet === null || phongBan.length === 0 || congTy.length === 0)
    return <p>Đang tải...</p>;
  return (

    <form onSubmit={handleSubmit}>
      <h4 className="mb-3">Cập nhật phòng ban</h4>

      <div className="row mb-1">
        <div className="col-2">ID phòng ban</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.ID_PhongBan}
            disabled
          />
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Mã phòng ban</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.Ma_PhongBan}
            disabled
          />
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Tên phòng ban</div>
        <div className="col-4">
          <input
            className="form-control"
            name="ten_PhongBan"
            defaultValue={chiTiet.Ten_PhongBan}
            required
          />
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Công ty</div>
        <div className="col-4">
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
      </div>

      <div className="row mb-1">
        <div className="col-2">Phòng ban cha</div>
        <div className="col-4">
          <select
            className="form-control"
            name="id_PhongBanCha"
            defaultValue={chiTiet.ID_PhongBanCha ?? ""}
          >
            <option value="">-- Không có phòng ban cha --</option>
            {phongBan.map((itemphongban, index) => (
              <option key={index} value={itemphongban.ID_PhongBan}>
                {itemphongban.Ten_PhongBan}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Email</div>
        <div className="col-4">
          <input
            className="form-control"
            type="email"
            name="email_PhongBan"
            defaultValue={chiTiet.Email_PhongBan ?? ""}
          />
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Ngày thành lập</div>
        <div className="col-4">
          <input
            className="form-control"
            type="date"
            name="ngay_ThanhLap"
            defaultValue={doiNgay(chiTiet.Ngay_ThanhLap)}
          />
        </div>
      </div>

      <div className="row mb-1">
        <div className="col-2">Trạng thái</div>
        <div className="col-4">
          <input
            className="form-control"
            value={chiTiet.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
            disabled
          />
        </div>
      </div>
      
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2" type="submit"><i className="bi bi-pencil-square me-1"></i>Cập nhật</button>
      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucPhongBan")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </form>
  );
};
export default PhongBanUpdate;
