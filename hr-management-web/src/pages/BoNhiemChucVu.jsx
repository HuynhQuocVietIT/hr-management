import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import "./BoNhiemChucVu.css";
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
    })
      .then((response) => {
        // Thông báo của API đã hiện trên màn hình (goiApi)
        // Thành công mới về danh sách, bị từ chối thì ở lại để sửa
        if (response.ok) navigate(trangQuayLai);
      })
      .catch(() => {});
  }

  // Nhân viên đang chọn + chức vụ chính đang đảm nhiệm để hiện ở thẻ thông tin
  const nhanVienChon = nhanVien.find(
    (nv) => String(nv.ID_NhanVien) === String(idNhanVien),
  );
  const chucVuHienTai =
    chucVuCuaNhanVien.find((cv) => cv.La_Chinh === 1 && cv.Tinh_Trang === 1) ??
    chucVuCuaNhanVien.find((cv) => cv.Tinh_Trang === 1);
  // Chữ cái đầu của tên làm ảnh đại diện
  const chuDau = nhanVienChon
    ? nhanVienChon.Ho_Ten.trim().split(" ").pop().charAt(0).toUpperCase()
    : "";

  return (
    <form
      onSubmit={handleSubmit}
      className="card border-0 shadow-sm BoNhiemChucVu"
    >
      <div className="card-body">
        {/* ===== TIÊU ĐỀ ===== */}
        <div className="bn-tieude">
          <span className="bn-tieude-icon">
            <i className="bi bi-person-check"></i>
          </span>
          <div>
            <h4 className="bn-tieude-ten">Bổ nhiệm chức vụ</h4>
            <p className="bn-tieude-mota">
              Thiết lập chức vụ và thời gian công tác của nhân viên
            </p>
          </div>
        </div>

        {/* ===== 01. NHÂN VIÊN ===== */}
        <section className="bn-muc">
          <h6 className="bn-muc-ten">
            <i className="bi bi-person"></i>01. Thông tin nhân viên
          </h6>
          <label className="form-label">
            Nhân viên <span className="bn-sao">*</span>
          </label>
          <select
            className="form-select"
            value={idNhanVien}
            onChange={(e) => xemChucVuNhanVien(e.target.value)}
            required
          >
            <option value="">Tìm và chọn nhân viên</option>
            {nhanVien.map((itemnhanvien) => (
              <option
                key={itemnhanvien.ID_NhanVien}
                value={itemnhanvien.ID_NhanVien}
              >
                {itemnhanvien.Ma_NhanVien} - {itemnhanvien.Ho_Ten}
              </option>
            ))}
          </select>

          {/* Thẻ thông tin: trống khi chưa chọn, đầy đủ khi đã chọn */}
          <div className={"bn-the" + (nhanVienChon ? " bn-the-co" : "")}>
            <div className="bn-the-dau">
              <span className="bn-the-anh">
                {nhanVienChon ? chuDau : <i className="bi bi-person"></i>}
              </span>
              <div>
                <div className="bn-the-ten">
                  {nhanVienChon ? nhanVienChon.Ho_Ten : "Chưa chọn nhân viên"}
                </div>
                <div className="bn-the-phu">
                  {nhanVienChon
                    ? "Mã nhân viên: " + nhanVienChon.Ma_NhanVien
                    : "Thông tin sẽ hiển thị sau khi chọn"}
                </div>
              </div>
            </div>
            <div className="bn-the-luoi">
              <div>
                <span className="bn-the-nhan">Công ty hiện tại</span>
                <span className="bn-the-giatri">
                  {chucVuHienTai?.Ten_CongTy ?? "—"}
                </span>
              </div>
              <div>
                <span className="bn-the-nhan">Phòng ban hiện tại</span>
                <span className="bn-the-giatri">
                  {chucVuHienTai?.Ten_PhongBan ?? "—"}
                </span>
              </div>
              <div>
                <span className="bn-the-nhan">Chức vụ hiện tại</span>
                <span className="bn-the-giatri">
                  {chucVuHienTai?.Ten_ChucVu ?? "—"}
                </span>
              </div>
            </div>
            {/* Mọi chức vụ nhân viên đang có, để tránh bổ nhiệm trùng */}
            {chucVuCuaNhanVien.length > 0 && (
              <ul className="bn-the-ds">
                {chucVuCuaNhanVien.map((item) => (
                  <li key={item.ID_NhanVien_ChucVu}>
                    <span
                      className={
                        "bn-nhan " +
                        (item.Tinh_Trang === 1
                          ? "bn-nhan-xanh"
                          : item.Tinh_Trang === 2
                            ? "bn-nhan-vang"
                            : "bn-nhan-do")
                      }
                    >
                      {item.Tinh_Trang === 1 ? "Đang đảm nhiệm" : ""}
                      {item.Tinh_Trang === 2 ? "Chờ nhận chức" : ""}
                      {item.Tinh_Trang === 0 ? "Hết hiệu lực" : ""}
                    </span>
                    <span>
                      <strong>
                        {item.La_Chinh === 1 ? "Chính" : "Kiêm nhiệm"}:{" "}
                        {item.Ten_ChucVu}
                      </strong>{" "}
                      - {item.Ten_PhongBan} - {item.Ten_CongTy} (
                      {doiNgay(item.Ngay_BatDau)} đến{" "}
                      {item.Ngay_KetThuc
                        ? doiNgay(item.Ngay_KetThuc)
                        : "Vô thời hạn"}
                      )
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* ===== 02. THÔNG TIN BỔ NHIỆM ===== */}
        <section className="bn-muc">
          <h6 className="bn-muc-ten">
            <i className="bi bi-briefcase"></i>02. Thông tin bổ nhiệm
          </h6>
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label">
                Công ty <span className="bn-sao">*</span>
              </label>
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
                <option value="">Chọn công ty</option>
                {congTy.map((itemcongty) => (
                  <option key={itemcongty.ID_CongTy} value={itemcongty.ID_CongTy}>
                    {itemcongty.Ten_CongTy}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label">
                Phòng ban <span className="bn-sao">*</span>
              </label>
              <select
                className="form-select"
                name="id_PhongBan"
                value={idPhongBan}
                onChange={(e) => setIdPhongBan(e.target.value)}
                disabled={idCongTy === ""}
                required
              >
                <option value="">Chọn phòng ban</option>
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
            <div className="col-md-4">
              <label className="form-label">
                Chức vụ bổ nhiệm <span className="bn-sao">*</span>
              </label>
              {/* key={idPhongBan}: đổi phòng ban thì chức vụ đã chọn bị xóa */}
              <select
                key={idPhongBan}
                className="form-select"
                name="id_ChucVu"
                disabled={idPhongBan === ""}
                required
              >
                <option value="">Chọn chức vụ</option>
                {chucVuTheoPhongBan.map((itemchucvu) => (
                  <option key={itemchucvu.ID_ChucVu} value={itemchucvu.ID_ChucVu}>
                    {itemchucvu.Ten_ChucVu}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">
                Loại chức vụ <span className="bn-sao">*</span>
              </label>
              <div className="bn-loai">
                <label className="bn-loai-the">
                  <input type="radio" name="la_Chinh" value="1" defaultChecked />
                  <span className="bn-loai-noidung">
                    <span className="bn-loai-ten">
                      <i className="bi bi-briefcase"></i>Chức vụ chính
                    </span>
                    <span className="bn-loai-mota">Chức vụ công tác chính</span>
                  </span>
                </label>
                <label className="bn-loai-the">
                  <input type="radio" name="la_Chinh" value="0" />
                  <span className="bn-loai-noidung">
                    <span className="bn-loai-ten">
                      <i className="bi bi-layers"></i>Chức vụ kiêm nhiệm
                    </span>
                    <span className="bn-loai-mota">Đảm nhiệm thêm chức vụ</span>
                  </span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* ===== 03. THỜI GIAN HIỆU LỰC ===== */}
        <section className="bn-muc">
          <h6 className="bn-muc-ten">
            <i className="bi bi-calendar-event"></i>03. Thời gian hiệu lực
          </h6>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">
                Ngày bắt đầu <span className="bn-sao">*</span>
              </label>
              <input
                className="form-control"
                type="date"
                name="ngay_BatDau"
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Ngày kết thúc</label>
              <input className="form-control" type="date" name="ngay_KetThuc" />
              <div className="bn-goiy">Để trống nếu không xác định thời hạn.</div>
            </div>
          </div>
        </section>
      </div>

      {/* ===== CHÂN TRANG ===== */}
      <div className="card-footer bn-chan">
        <span className="bn-batbuoc">
          <span className="bn-sao">*</span> Thông tin bắt buộc
        </span>
        <div className="d-flex gap-2">
          <button
            className="btn rounded-pill text-nowrap btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate(trangQuayLai)}
          >
            Hủy bỏ
          </button>
          <button className="btn rounded-pill text-nowrap btn-primary px-4" type="submit">
            <i className="bi bi-check-lg me-1"></i>
            Xác nhận bổ nhiệm
          </button>
        </div>
      </div>
    </form>
  );
};
export default BoNhiemChucVu;
