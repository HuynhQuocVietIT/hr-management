import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import goiApi from "../api";
import { coQuyen } from "../quyen";

import "./HeaderComp.css";
// Mô tả phạm vi dữ liệu cho từng loại phạm vi
const MO_TA_PHAM_VI = {
  ALL: "toàn bộ tập đoàn",
  COMPANY: "công ty của bạn",
  DEPT: "phòng ban của bạn và các phòng ban cấp dưới",
  OWN: "thông tin của chính bạn",
};

// Các thẻ thống kê: quyền xem tương ứng, biểu tượng, màu và trang danh mục
const CAC_THE = [
  {
    khoa: "congTy",
    quyen: "COM_VIEW",
    tieuDe: "Công ty",
    moTa: "đang hoạt động",
    icon: "bi-buildings",
    mau: "blue",
    duongDan: "/DanhMucCongTy",
  },
  {
    khoa: "phongBan",
    quyen: "DEPT_VIEW",
    tieuDe: "Phòng ban",
    moTa: "đang hoạt động",
    icon: "bi-diagram-3",
    mau: "teal",
    duongDan: "/DanhMucPhongBan",
  },
  {
    khoa: "chucVu",
    quyen: "POS_VIEW",
    tieuDe: "Chức vụ",
    moTa: "đang hoạt động",
    icon: "bi-award",
    mau: "violet",
    duongDan: "/DanhMucChucVu",
  },
  {
    khoa: "nhanVien",
    quyen: "EMP_VIEW",
    tieuDe: "Nhân viên",
    moTa: "đang làm việc",
    icon: "bi-people",
    mau: "sky",
    duongDan: "/DanhMucNhanVien",
  },
];

// Các lối tắt thao tác nhanh: chỉ hiện khi có quyền tương ứng
const CAC_LOI_TAT = [
  {
    quyen: "EMP_CREATE",
    nhan: "Thêm nhân viên mới",
    icon: "bi-person-plus",
    duongDan: "/NhanVienCreate",
  },
  {
    quyen: "ASN_CREATE",
    nhan: "Bổ nhiệm chức vụ",
    icon: "bi-person-check",
    duongDan: "/BoNhiemChucVu",
  },
  {
    quyen: "DEPT_CREATE",
    nhan: "Thêm phòng ban",
    icon: "bi-diagram-3",
    duongDan: "/PhongBanCreate",
  },
  {
    quyen: "POS_CREATE",
    nhan: "Thêm chức vụ",
    icon: "bi-award",
    duongDan: "/ChucVuCreate",
  },
  {
    quyen: "COM_CREATE",
    nhan: "Thêm công ty",
    icon: "bi-buildings",
    duongDan: "/CongTyCreate",
  },
];

// Lời chào theo giờ trong ngày
function loiChao() {
  const gio = new Date().getHours();
  if (gio < 11) return "Chào buổi sáng";
  if (gio < 14) return "Chào buổi trưa";
  if (gio < 18) return "Chào buổi chiều";
  return "Chào buổi tối";
}

// Nội dung trang chủ (menu đã chuyển sang LayoutComp): bảng thống kê tổng quan
export default function HeaderComp() {
  const { quyen, nguoiDung } = useOutletContext();
  // Mỗi khóa là một danh sách đã tải về (null = đang tải hoặc không có quyền xem)
  const [duLieu, setDuLieu] = useState({
    congTy: null,
    phongBan: null,
    chucVu: null,
    nhanVien: null,
  });

  useEffect(() => {
    if (!quyen) return;

    // Tải danh sách nếu có quyền xem; API đã tự lọc theo phạm vi của người dùng
    const taiDanhSach = async (maQuyen, duongDan, layMang) => {
      if (!coQuyen(quyen, maQuyen)) return null;
      try {
        const res = await goiApi(duongDan);
        if (!res.ok) return null;
        return layMang(await res.json());
      } catch {
        return null;
      }
    };

    const taiTatCa = async () => {
      const [congTy, phongBan, chucVu, nhanVien] = await Promise.all([
        taiDanhSach("COM_VIEW", "/CongTy", (d) => d),
        taiDanhSach("DEPT_VIEW", "/PhongBan", (d) => d),
        taiDanhSach("POS_VIEW", "/ChucVu", (d) => d),
        taiDanhSach("EMP_VIEW", "/NhanVien", (d) => d.data),
      ]);
      setDuLieu({ congTy, phongBan, chucVu, nhanVien });
    };
    taiTatCa();
  }, [quyen]);

  // Tổng số và số đang hoạt động của từng danh mục
  const thongKe = (khoa) => {
    const ds = duLieu[khoa];
    if (!Array.isArray(ds)) return null;
    return {
      tong: ds.length,
      hoatDong: ds.filter((x) => x.Trang_Thai === 1).length,
    };
  };

  // Số nhân viên theo từng công ty (chỉ tính chức vụ đang đảm nhiệm, mỗi người một lần/công ty)
  const nhanVienTheoCongTy = (() => {
    if (!Array.isArray(duLieu.nhanVien)) return [];
    const dem = new Map();
    for (const nv of duLieu.nhanVien) {
      const congTyCuaNguoi = new Set(
        (nv.DanhSachChucVu ?? [])
          .filter((cv) => cv.Tinh_Trang === 1)
          .map((cv) => cv.Ten_CongTy),
      );
      for (const ten of congTyCuaNguoi) {
        dem.set(ten, (dem.get(ten) ?? 0) + 1);
      }
    }
    return [...dem.entries()]
      .map(([ten, soNguoi]) => ({ ten, soNguoi }))
      .sort((a, b) => b.soNguoi - a.soNguoi)
      .slice(0, 6);
  })();
  const nhieuNhat = nhanVienTheoCongTy[0]?.soNguoi ?? 1;

  // Nhân viên đang làm nhưng chưa có chức vụ nào: chờ bổ nhiệm
  const choBoNhiem = Array.isArray(duLieu.nhanVien)
    ? duLieu.nhanVien.filter(
        (nv) => nv.Trang_Thai === 1 && (nv.DanhSachChucVu ?? []).length === 0,
      ).length
    : 0;

  // Các phạm vi mà người dùng có (không trùng), theo thứ tự rộng đến hẹp
  const dsPhamVi = quyen
    ? ["ALL", "COMPANY", "DEPT", "OWN"].filter((pv) =>
        quyen.some((q) => q.Pham_Vi === pv),
      )
    : [];

  const dsLoiTat = CAC_LOI_TAT.filter((lt) => coQuyen(quyen, lt.quyen));
  const tenGoi = nguoiDung?.Ho_Ten?.trim().split(/\s+/).slice(-1)[0] ?? "";

  return (
    <div className="HeaderComp">
      {/* ===== LỜI CHÀO ===== */}
      <div className="dash-hero">
        <h4>
          {loiChao()}
          {tenGoi ? ", " + tenGoi : ""}
        </h4>
        <p>Chào mừng đến với hệ thống quản lý nhân sự.</p>
        {dsPhamVi.length > 0 && (
          <span className="dash-hero-chip">
            <i className="bi bi-shield-lock"></i>
            Dữ liệu trong phạm vi:{" "}
            {dsPhamVi.map((pv) => MO_TA_PHAM_VI[pv]).join("; ")}
          </span>
        )}
      </div>

      {/* ===== THẺ THỐNG KÊ ===== */}
      <div className="stat-grid">
        {CAC_THE.filter((the) => coQuyen(quyen, the.quyen)).map((the) => {
          const tk = thongKe(the.khoa);
          const tiLe = tk && tk.tong > 0 ? (tk.hoatDong / tk.tong) * 100 : 0;
          return (
            <Link key={the.khoa} to={the.duongDan} className="stat-card">
              <div className="stat-top">
                <span className={"stat-icon " + the.mau}>
                  <i className={"bi " + the.icon}></i>
                </span>
                <i className="bi bi-arrow-right stat-go"></i>
              </div>
              <div className="stat-value">{tk ? tk.tong : "–"}</div>
              <div className="stat-label">{the.tieuDe}</div>
              <div className="stat-meter">
                <span style={{ width: tiLe + "%" }}></span>
              </div>
              <div className="stat-sub">
                {tk ? tk.hoatDong + " " + the.moTa : "Đang tải..."}
              </div>
            </Link>
          );
        })}
      </div>

      {/* ===== BIỂU ĐỒ VÀ LỐI TẮT ===== */}
      <div className="dash-grid">
        {coQuyen(quyen, "EMP_VIEW") && (
          <div className="panel">
            <div className="panel-head">
              <h6>Nhân viên theo công ty</h6>
              <small>Chức vụ đang đảm nhiệm</small>
            </div>
            <div className="panel-body">
              {nhanVienTheoCongTy.length === 0 ? (
                <div className="empty-hint">
                  <i className="bi bi-bar-chart fs-4 d-block mb-1"></i>
                  Chưa có dữ liệu để thống kê
                </div>
              ) : (
                nhanVienTheoCongTy.map((dong) => (
                  <div className="bar-row" key={dong.ten}>
                    <div className="bar-row-top">
                      <span>{dong.ten}</span>
                      <span>{dong.soNguoi} người</span>
                    </div>
                    <div className="bar-track">
                      <span
                        style={{ width: (dong.soNguoi / nhieuNhat) * 100 + "%" }}
                      ></span>
                    </div>
                  </div>
                ))
              )}
              {choBoNhiem > 0 && (
                <div className="mt-3">
                  <span className="badge text-bg-warning">
                    {choBoNhiem} nhân viên đang chờ bổ nhiệm
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="panel">
          <div className="panel-head">
            <h6>{dsLoiTat.length > 0 ? "Thao tác nhanh" : "Quyền truy cập"}</h6>
          </div>
          <div className="panel-body">
            {dsLoiTat.length > 0 ? (
              dsLoiTat.map((lt) => (
                <Link key={lt.duongDan} to={lt.duongDan} className="quick-link">
                  <i className={"bi " + lt.icon}></i>
                  {lt.nhan}
                  <i className="bi bi-chevron-right"></i>
                </Link>
              ))
            ) : (
              <>
                <div className="scope-item">
                  <i className="bi bi-eye"></i>
                  <div>
                    <b>Chế độ xem</b>
                    <div className="text-muted small">
                      Bạn được xem thông tin trong phạm vi của mình. Các thao tác
                      thay đổi dữ liệu do bộ phận nhân sự thực hiện.
                    </div>
                  </div>
                </div>
                {dsPhamVi.map((pv) => (
                  <div className="scope-item" key={pv}>
                    <i className="bi bi-shield-check"></i>
                    <div>
                      <b>Phạm vi {pv}</b>
                      <div className="text-muted small">{MO_TA_PHAM_VI[pv]}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
