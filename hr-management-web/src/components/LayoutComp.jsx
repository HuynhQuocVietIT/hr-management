import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import goiApi from "../api";
import { useEffect } from "react";
import { coQuyen } from "../quyen";
// Khung chung của mọi trang: sidebar bên trái, thanh trên, nội dung ở giữa
export default function LayoutComp() {
  // Ẩn / hiện sidebar bằng nút ☰
  const [hienMenu, setHienMenu] = useState(true);
  const [nguoiDung, setNguoiDung] = useState(null);
  const [quyen, setQuyen] = useState(null);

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
  return (
    <div className="d-flex min-vh-100">
      {/* ===== SIDEBAR ===== */}
      {hienMenu && (
        <div
          className="bg-light border-end flex-shrink-0"
          style={{ width: "240px" }}
        >
          <div className="border-bottom text-center py-3">
            <b>HR MANAGEMENT</b>
          </div>
          {/* NavLink tự thêm class "active" cho mục đang mở */}
          <div className="nav nav-pills flex-column p-2">
            <NavLink to="/" end className="nav-link fw-bold">
              Trang chủ
            </NavLink>

            {/* Mục menu chỉ hiện khi có quyền xem tương ứng (ẩn menu chỉ là giao diện,
                backend mới là nơi chặn thật). Nhóm không còn mục nào thì ẩn luôn tiêu đề */}
            {(coQuyen(quyen, "COM_VIEW") ||
              coQuyen(quyen, "DEPT_VIEW") ||
              coQuyen(quyen, "POS_VIEW")) && (
              <div className="px-3 py-2 fw-bold">Cơ cấu tổ chức</div>
            )}
            {coQuyen(quyen, "COM_VIEW") && (
              <NavLink to="/DanhMucCongTy" className="nav-link ps-4">
                Công ty
              </NavLink>
            )}
            {coQuyen(quyen, "DEPT_VIEW") && (
              <NavLink to="/DanhMucPhongBan" className="nav-link ps-4">
                Phòng ban
              </NavLink>
            )}
            {coQuyen(quyen, "POS_VIEW") && (
              <NavLink to="/DanhMucChucVu" className="nav-link ps-4">
                Chức vụ
              </NavLink>
            )}

            {(coQuyen(quyen, "EMP_VIEW") || coQuyen(quyen, "ASN_CREATE")) && (
              <div className="px-3 py-2 fw-bold">Quản lý nhân sự</div>
            )}
            {coQuyen(quyen, "EMP_VIEW") && (
              <NavLink to="/DanhMucNhanVien" className="nav-link ps-4">
                {/* Người chỉ có phạm vi OWN chỉ thấy hồ sơ của chính mình */}
                {coQuyen(quyen, "EMP_VIEW", "ALL") ||
                coQuyen(quyen, "EMP_VIEW", "COMPANY") ||
                coQuyen(quyen, "EMP_VIEW", "DEPT")
                  ? "Danh sách nhân viên"
                  : "Hồ sơ của tôi"}
              </NavLink>
            )}
            {coQuyen(quyen, "ASN_CREATE") && (
              <NavLink to="/BoNhiemChucVu" className="nav-link ps-4">
                Bổ nhiệm chức vụ
              </NavLink>
            )}
          </div>
        </div>
      )}

      {/* minWidth: 0 để bảng rộng tự cuộn ngang, không đẩy vỡ khung */}
      <div className="flex-grow-1 bg-body-tertiary" style={{ minWidth: 0 }}>
        {/* ===== THANH TRÊN ===== */}
        {/* justify-content-between: nút menu nằm trái, đăng nhập nằm phải */}
        <div className="bg-white border-bottom px-3 py-2 d-flex justify-content-between align-items-center">
          <button
            type="button"
            className="btn btn-light border rounded-3"
            title="Ẩn / hiện menu"
            onClick={() => setHienMenu(!hienMenu)}
          >
            <i className="bi bi-list"></i>
          </button>

          {nguoiDung ? (
            <div>
              <span className="fw-bold me-3">{nguoiDung.Ho_Ten}</span>
              <button
                type="button"
                className="btn btn-sm btn-outline-danger"
                onClick={dangXuat}
              >
                Đăng xuất
              </button>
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
        </div>

        {/* ===== NỘI DUNG: Outlet là chỗ hiện trang theo đường dẫn ===== */}
        <div className="p-3">
          <Outlet context={{ quyen, nguoiDung }} />
        </div>
      </div>
    </div>
  );
}
