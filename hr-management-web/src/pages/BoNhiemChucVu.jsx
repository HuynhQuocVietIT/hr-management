import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
const BoNhiemChucVu = () => {
  // inputID_CongTy,
  // inputID_PhongBan,
  // inputID_ChucVu,
  // inputLa_Chinh,
  // inputNgay_BatDau,
  // inputNgay_KetThuc
  const navigate = useNavigate();
  // Có id khi bấm từ trang chi tiết nhân viên, không có thì tự chọn
  const { id } = useParams();
  const trangQuayLai = id ? "/ChiTietNhanVien/" + id : "/DanhMucNhanVien";

  // Nhân viên đang làm việc (chỉ những người này mới bổ nhiệm được)
  const [nhanVien, setNhanVien] = useState([]);
  const loadDanhSachNhanVien = async () => {
    await goiApi("/PhanCongChucVu/")
      .then((res) => res.json())
      .then((res) => {
        // API từ chối (403...) không có danh sách: coi như rỗng
        setNhanVien(Array.isArray(res.DanhSachNhanVien) ? res.DanhSachNhanVien : []);
      });
  };
  useEffect(() => {
    loadDanhSachNhanVien();
  }, []);

  const [congTy, setCongTy] = useState([]);
  const loadDanhMucCongTy = async () => {
    await goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => {
        setCongTy(Array.isArray(res) ? res : []);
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
        setPhongBan(Array.isArray(res) ? res : []);
      });
  };
  useEffect(() => {
    loadDanhMucPhongBan();
  }, []);

  const [chucVu, setChucVu] = useState([]);
  const loadDanhMucChucVu = async () => {
    await goiApi("/ChucVu/")
      .then((res) => res.json())
      .then((res) => {
        setChucVu(Array.isArray(res) ? res : []);
      });
  };
  useEffect(() => {
    loadDanhMucChucVu();
  }, []);

  // ===== CHỌN NHÂN VIÊN -> XEM CHỨC VỤ HIỆN CÓ =====
  const [idNhanVien, setIdNhanVien] = useState(id ?? "");
  const [chucVuCuaNhanVien, setChucVuCuaNhanVien] = useState([]);
  const xemChucVuNhanVien = async (id) => {
    setIdNhanVien(id);
    setChucVuCuaNhanVien([]);
    if (id === "") return;
    await goiApi("/PhanCongChucVu/chuc-vu-nhan-vien/" + id)
      .then((res) => res.json())
      .then((res) => {
        setChucVuCuaNhanVien(res.DanhSachChucVu);
      });
  };

  // Mở từ trang chi tiết: nhân viên đã chọn sẵn, tải chức vụ của người đó
  useEffect(() => {
    if (!id) return;
    goiApi("/PhanCongChucVu/chuc-vu-nhan-vien/" + id)
      .then((res) => res.json())
      .then((res) => {
        setChucVuCuaNhanVien(res.DanhSachChucVu);
      });
  }, [id]);

  // ===== CHỌN CÔNG TY -> LỌC PHÒNG BAN -> LỌC CHỨC VỤ =====
  const [idCongTy, setIdCongTy] = useState("");
  const [idPhongBan, setIdPhongBan] = useState("");
  const phongBanTheoCongTy = phongBan.filter(
    (pb) => pb.ID_CongTy === Number(idCongTy),
  );
  const chucVuTheoPhongBan = chucVu.filter(
    (cv) => cv.ID_PhongBan === Number(idPhongBan),
  );

  // "1991-08-07T17:00:00.000Z" -> "08/08/1991" (giờ Việt Nam)
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

  function handleSubmit(e) {
    // Chặn trình duyệt tải lại trang
    e.preventDefault();

    // Đọc dữ liệu từ form
    const form = e.target;
    const formData = new FormData(form);
    const ID_CongTy = formData.get("id_CongTy");
    const ID_PhongBan = formData.get("id_PhongBan");
    const ID_ChucVu = formData.get("id_ChucVu");
    const La_Chinh = formData.get("la_Chinh");
    const Ngay_BatDau = formData.get("ngay_BatDau");
    const Ngay_KetThuc = formData.get("ngay_KetThuc");

    goiApi("/PhanCongChucVu/nhan-vien/" + idNhanVien, {
      method: "POST",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputID_CongTy: Number(ID_CongTy),
        inputID_PhongBan: Number(ID_PhongBan),
        inputID_ChucVu: Number(ID_ChucVu),
        inputLa_Chinh: Number(La_Chinh),
        inputNgay_BatDau: Ngay_BatDau,
        inputNgay_KetThuc: Ngay_KetThuc, // "" = vô thời hạn
      }),
    }).then(async (response) => {
      const res = await response.json();
      // Hiện thông báo của API (thành công hoặc lý do bị từ chối)
      alert(res.Noi_DungCanhBao ?? res.message);
      // Thành công mới về danh sách, bị từ chối thì ở lại để sửa
      if (response.ok) navigate(trangQuayLai);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm mx-auto"
      style={{ maxWidth: 900 }}
    >
      <div className="card-header bg-primary text-white py-3">
        <h5 className="mb-0">
          <i className="bi bi-person-check me-2"></i>
          Bổ nhiệm chức vụ
        </h5>
      </div>
      <div className="card-body p-4">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Nhân viên <span className="text-danger">*</span></label>
            <select
              className="form-select"
              value={idNhanVien}
              onChange={(e) => xemChucVuNhanVien(e.target.value)}
              required
            >
              <option value="">-- Chọn nhân viên --</option>
              {nhanVien.map((itemnhanvien) => (
                <option
                  key={itemnhanvien.ID_NhanVien}
                  value={itemnhanvien.ID_NhanVien}
                >
                  {itemnhanvien.Ma_NhanVien} - {itemnhanvien.Ho_Ten}
                </option>
              ))}
            </select>
          </div>
          <div className="col-12">
            <label className="form-label fw-semibold">Chức vụ hiện có</label>
            {chucVuCuaNhanVien.length === 0 && (
              <div className="text-muted">Chưa có</div>
            )}
            {chucVuCuaNhanVien.map((item) => (
              <div key={item.ID_NhanVien_ChucVu}>
                {item.La_Chinh === 1 ? "Chính" : "Kiêm nhiệm"}: {item.Ten_ChucVu}{" "}
                - {item.Ten_PhongBan} - {item.Ten_CongTy} (
                {doiNgay(item.Ngay_BatDau)} đến{" "}
                {item.Ngay_KetThuc ? doiNgay(item.Ngay_KetThuc) : "Vô thời hạn"})
                {item.Tinh_Trang === 1 ? " - Đang đảm nhiệm" : ""}
                {item.Tinh_Trang === 2 ? " - Chờ nhận chức" : ""}
                {item.Tinh_Trang === 0 ? " - Hết hiệu lực" : ""}
              </div>
            ))}
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Công ty <span className="text-danger">*</span></label>
            <select
              className="form-select"
              name="id_CongTy"
              value={idCongTy}
              onChange={(e) => {
                setIdCongTy(e.target.value);
                // Đổi công ty thì chọn lại phòng ban
                setIdPhongBan("");
              }}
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
            <select
              className="form-select"
              name="id_PhongBan"
              value={idPhongBan}
              onChange={(e) => setIdPhongBan(e.target.value)}
              disabled={idCongTy === ""}
              required
            >
              <option value="">-- Chọn phòng ban --</option>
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
          <div className="col-md-6">
            <label className="form-label fw-semibold">Chức vụ <span className="text-danger">*</span></label>
            {/* key={idPhongBan}: đổi phòng ban thì chức vụ đã chọn bị xóa */}
            <select
              key={idPhongBan}
              className="form-select"
              name="id_ChucVu"
              disabled={idPhongBan === ""}
              required
            >
              <option value="">-- Chọn chức vụ --</option>
              {chucVuTheoPhongBan.map((itemchucvu) => (
                <option key={itemchucvu.ID_ChucVu} value={itemchucvu.ID_ChucVu}>
                  {itemchucvu.Ten_ChucVu}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Loại <span className="text-danger">*</span></label>
            <select className="form-select" name="la_Chinh" required>
              <option value="1">Chức vụ chính</option>
              <option value="0">Kiêm nhiệm</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Ngày bắt đầu <span className="text-danger">*</span></label>
            <input
              className="form-control"
              type="date"
              name="ngay_BatDau"
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Ngày kết thúc</label>
            <input className="form-control" type="date" name="ngay_KetThuc" />
          </div>
        </div>
      </div>
      <div className="card-footer d-flex justify-content-end gap-2 py-3">
        <button
          className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
          type="button"
          onClick={() => navigate(trangQuayLai)}
        >
          <i className="bi bi-arrow-left me-1"></i>
          Quay lại
        </button>
        <button className="btn rounded-pill text-nowrap btn-primary px-4" type="submit">
          <i className="bi bi-person-plus me-1"></i>
          Bổ nhiệm
        </button>
      </div>
    </form>
  );
};
export default BoNhiemChucVu;
