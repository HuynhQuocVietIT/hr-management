// quyen là mảng /Auth/me trả về: [{ Ma_Quyen: "COM_CREATE", Pham_Vi: "ALL" }, ...]
// quyen = null nghĩa là đang tải: chưa biết, nên coi như chưa có quyền
export function coQuyen(quyen, maQuyen, phamVi) {
  if (!quyen) return false;
  return quyen.some(
    (q) => q.Ma_Quyen === maQuyen && (!phamVi || q.Pham_Vi === phamVi),
  );
}

// Có mã quyền này với phạm vi rộng (ALL hoặc COMPANY) không
export function coPhamViRong(quyen, maQuyen) {
  return coQuyen(quyen, maQuyen, "ALL") || coQuyen(quyen, maQuyen, "COMPANY");
}

// Có mã quyền này nhưng chỉ ở phạm vi hẹp (DEPT, OWN), không có ALL hay COMPANY
export function chiPhamViHep(quyen, maQuyen) {
  return coQuyen(quyen, maQuyen) && !coPhamViRong(quyen, maQuyen);
}

// Có được sửa hồ sơ nhân viên này không (chỉ để ẩn/hiện nút, backend mới chặn thật)
// Quyền rộng: sửa được nhân viên (backend lọc theo công ty). OWN: chỉ hồ sơ của chính mình
export function duocSuaNhanVien(quyen, nguoiDung, idNhanVien) {
  if (coPhamViRong(quyen, "EMP_UPDATE")) return true;
  return (
    coQuyen(quyen, "EMP_UPDATE", "OWN") &&
    !!nguoiDung &&
    nguoiDung.ID_NhanVien === idNhanVien
  );
}
