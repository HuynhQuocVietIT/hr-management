import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import goiApi from "../api";
import { useEffect } from "react";
import { coQuyen } from "../quyen";

import "./LayoutComp.css";
// Tên nhóm và tên trang hiển thị trên thanh đường dẫn (breadcrumb), tra theo đoạn đầu của URL
const TEN_TRANG = {
  "": ["Tổng quan", null],
  DanhMucCongTy: ["Cơ cấu tổ chức", "Công ty"],
  CongTyCreate: ["Cơ cấu tổ chức", "Thêm công ty"],
  CongTyUpdate: ["Cơ cấu tổ chức", "Cập nhật công ty"],
  ChiTietCongTy: ["Cơ cấu tổ chức", "Chi tiết công ty"],
  DanhMucPhongBan: ["Cơ cấu tổ chức", "Phòng ban"],
  PhongBanCreate: ["Cơ cấu tổ chức", "Thêm phòng ban"],
  PhongBanUpdate: ["Cơ cấu tổ chức", "Cập nhật phòng ban"],
  ChiTietPhongBan: ["Cơ cấu tổ chức", "Chi tiết phòng ban"],
  DanhMucChucVu: ["Cơ cấu tổ chức", "Chức vụ"],
  ChucVuCreate: ["Cơ cấu tổ chức", "Thêm chức vụ"],
  ChucVuUpdate: ["Cơ cấu tổ chức", "Cập nhật chức vụ"],
  ChiTietChucVu: ["Cơ cấu tổ chức", "Chi tiết chức vụ"],
  DanhMucNhanVien: ["Quản lý nhân sự", "Nhân viên"],
  NhanVienCreate: ["Quản lý nhân sự", "Thêm nhân viên"],
  NhanVienUpdate: ["Quản lý nhân sự", "Cập nhật nhân viên"],
  ChiTietNhanVien: ["Quản lý nhân sự", "Hồ sơ nhân viên"],
  BoNhiemChucVu: ["Quản lý nhân sự", "Bổ nhiệm chức vụ"],
  NhanVienChucVu: ["Quản lý nhân sự", "Chức vụ nhân viên"],
  DoiMatKhau: ["Tài khoản", "Đổi mật khẩu"],
};

// Chữ cái đầu của họ và tên, dùng cho ảnh đại diện tròn: "Lê Hoàng Cường" -> "LC"
function chuCaiDau(hoTen) {
  if (!hoTen) return "?";
  const cacTu = hoTen.trim().split(/\s+/);
  if (cacTu.length === 1) return cacTu[0].charAt(0).toUpperCase();
  return (
    cacTu[0].charAt(0) + cacTu[cacTu.length - 1].charAt(0)
  ).toUpperCase();
}

// Khung chung của mọi trang: menu dọc bên trái, thanh trên, nội dung ở giữa
export default function LayoutComp() {
  // Ẩn / hiện sidebar bằng nút ☰ (màn hình nhỏ mặc định ẩn)
  const [hienMenu, setHienMenu] = useState(() => window.innerWidth >= 992);
  const [nguoiDung, setNguoiDung] = useState(null);
  const [quyen, setQuyen] = useState(null);
  const location = useLocation();

  useEffect(() => {
    goiApi("/Auth/me")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (ok) {
          setNguoiDung(data.nhanVien);
          setQuyen(data.quyen);
        }
      });
  }, []);

  function dangXuat() {
    goiApi("/Auth/dang-xuat", { method: "POST" }).then((res) => {
      if (!res.ok) {
        alert("Không thể đăng xuất");
        return;
      }
      window.location.href = "/Login";
    });
  }

  // Trang hiện tại, lấy từ đoạn đầu của đường dẫn
  const doanDau = location.pathname.split("/")[1] ?? "";
  const [tenNhom, tenTrang] = TEN_TRANG[doanDau] ?? ["Tổng quan", null];

  // Người chỉ có phạm vi OWN chỉ thấy hồ sơ của chính mình
  const xemDanhSachNhanVien =
    coQuyen(quyen, "EMP_VIEW", "ALL") ||
    coQuyen(quyen, "EMP_VIEW", "COMPANY") ||
    coQuyen(quyen, "EMP_VIEW", "DEPT");

  return (
    <div className="app-shell">
      {/* ===== MENU DỌC ===== */}
      {hienMenu && (
        <>
          {/* Nền mờ: chỉ hiện trên màn hình nhỏ, bấm vào để đóng menu */}
          <div className="app-backdrop" onClick={() => setHienMenu(false)} />
          <aside className="app-sidebar">
            <Link to="/" className="app-brand">
              <span className="app-brand-mark">
                <i className="bi bi-people-fill"></i>
              </span>
              <span>
                <div className="app-brand-name">HR MANAGEMENT</div>
                <div className="app-brand-sub">Quản lý nhân sự</div>
              </span>
            </Link>

            {/* NavLink tự thêm class "active" cho mục đang mở */}
            <nav className="app-nav">
              <div className="app-nav-label">Tổng quan</div>
              <NavLink to="/" end className="app-nav-link">
                <i className="bi bi-grid-1x2-fill"></i>
                Trang chủ
              </NavLink>

              {/* Mục menu chỉ hiện khi có quyền xem tương ứng (ẩn menu chỉ là giao diện,
                  backend mới là nơi chặn thật). Nhóm không còn mục nào thì ẩn luôn tiêu đề */}
              {(coQuyen(quyen, "COM_VIEW") ||
                coQuyen(quyen, "DEPT_VIEW") ||
                coQuyen(quyen, "POS_VIEW")) && (
                <div className="app-nav-label">Cơ cấu tổ chức</div>
              )}
              {coQuyen(quyen, "COM_VIEW") && (
                <NavLink to="/DanhMucCongTy" className="app-nav-link">
                  <i className="bi bi-buildings"></i>
                  Công ty
                </NavLink>
              )}
              {coQuyen(quyen, "DEPT_VIEW") && (
                <NavLink to="/DanhMucPhongBan" className="app-nav-link">
                  <i className="bi bi-diagram-3"></i>
                  Phòng ban
                </NavLink>
              )}
              {coQuyen(quyen, "POS_VIEW") && (
                <NavLink to="/DanhMucChucVu" className="app-nav-link">
                  <i className="bi bi-award"></i>
                  Chức vụ
                </NavLink>
              )}

              {(coQuyen(quyen, "EMP_VIEW") || coQuyen(quyen, "ASN_CREATE")) && (
                <div className="app-nav-label">Quản lý nhân sự</div>
              )}
              {coQuyen(quyen, "EMP_VIEW") && (
                <NavLink to="/DanhMucNhanVien" className="app-nav-link">
                  <i
                    className={
                      xemDanhSachNhanVien
                        ? "bi bi-people"
                        : "bi bi-person-vcard"
                    }
                  ></i>
                  {xemDanhSachNhanVien ? "Danh sách nhân viên" : "Hồ sơ của tôi"}
                </NavLink>
              )}
              {coQuyen(quyen, "ASN_CREATE") && (
                <NavLink to="/BoNhiemChucVu" className="app-nav-link">
                  <i className="bi bi-person-check"></i>
                  Bổ nhiệm chức vụ
                </NavLink>
              )}

              {/* Ai đã đăng nhập cũng có mục này, không cần quyền riêng */}
              <div className="app-nav-label">Tài khoản</div>
              <NavLink to="/DoiMatKhau" className="app-nav-link">
                <i className="bi bi-key"></i>
                Đổi mật khẩu
              </NavLink>
            </nav>

            <div className="app-sidebar-foot">
              <i className="bi bi-code-slash me-1"></i>
              Được phát triển bởi Huynh Quoc Viet
            </div>
          </aside>
        </>
      )}

      {/* minWidth: 0 (trong CSS) để bảng rộng tự cuộn ngang, không đẩy vỡ khung */}
      <div className="app-main">
        {/* ===== THANH TRÊN ===== */}
        {/* nút menu và đường dẫn nằm trái, ảnh đại diện nằm phải */}
        <header className="app-topbar">
          <div className="app-topbar-left">
            <button
              type="button"
              className="icon-btn"
              title="Ẩn / hiện menu"
              onClick={() => setHienMenu(!hienMenu)}
            >
              <i className="bi bi-list"></i>
            </button>

            <div className="app-breadcrumb">
              <i className="bi bi-house-door"></i>
              <i className="bi bi-chevron-right"></i>
              {tenTrang ? (
                <>
                  <span>{tenNhom}</span>
                  <i className="bi bi-chevron-right"></i>
                  <b>{tenTrang}</b>
                </>
              ) : (
                <b>{tenNhom}</b>
              )}
            </div>
          </div>

          {nguoiDung ? (
            // Ảnh đại diện tròn: rê chuột (hoặc bấm/Tab vào) để xem thông tin cơ bản
            <div className="user-menu">
              <button
                type="button"
                className="avatar avatar-btn"
                aria-label="Thông tin tài khoản"
              >
                {chuCaiDau(nguoiDung.Ho_Ten)}
              </button>

              <div className="user-card">
                <div className="user-card-inner">
                  <div className="user-card-head">
                    <span className="avatar">{chuCaiDau(nguoiDung.Ho_Ten)}</span>
                    <div>
                      <div className="user-card-name">{nguoiDung.Ho_Ten}</div>
                      <div className="user-card-code">
                        Mã nhân viên: {nguoiDung.Ma_NhanVien}
                      </div>
                    </div>
                  </div>

                  <div className="user-card-body">
                    <div className="user-card-row">
                      <i className="bi bi-briefcase"></i>
                      <div>
                        <div className="user-card-label">Chức vụ</div>
                        <div className="user-card-value">
                          {nguoiDung.Ten_ChucVu ?? "Chưa có chức vụ"}
                        </div>
                        {nguoiDung.Ten_PhongBan && (
                          <div className="user-card-sub">
                            {nguoiDung.Ten_PhongBan}
                            {nguoiDung.Ten_CongTy
                              ? " · " + nguoiDung.Ten_CongTy
                              : ""}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="user-card-row">
                      <i className="bi bi-envelope"></i>
                      <div>
                        <div className="user-card-label">Email</div>
                        <div className="user-card-value">
                          {nguoiDung.Email_NhanVien ?? "Chưa có email"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="user-card-foot">
                    {/* Mở đúng hồ sơ của người đang đăng nhập (giống bấm Xem chi tiết ở danh sách nhân viên) */}
                    <Link
                      to={"/ChiTietNhanVien/" + nguoiDung.ID_NhanVien}
                      className="btn btn-outline-primary w-100 rounded-pill mb-2"
                    >
                      <i className="bi bi-person-vcard me-2"></i>
                      Xem hồ sơ
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-danger w-100 rounded-pill"
                      onClick={dangXuat}
                    >
                      <i className="bi bi-box-arrow-right me-2"></i>
                      Đăng xuất
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <Link
              to="/Login"
              className="btn btn-sm btn-primary rounded-pill px-3"
            >
              <i className="bi bi-box-arrow-in-right me-1"></i>
              Đăng nhập
            </Link>
          )}
        </header>

        {/* ===== NỘI DUNG: Outlet là chỗ hiện trang theo đường dẫn ===== */}
        <main className="app-content">
          <Outlet context={{ quyen, nguoiDung }} />
        </main>
      </div>
    </div>
  );
}
