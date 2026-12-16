// quyen là mảng /Auth/me trả về: [{ Ma_Quyen: "COM_CREATE", Pham_Vi: "ALL" }, ...]
// quyen = null nghĩa là đang tải: chưa biết, nên coi như chưa có quyền
export function coQuyen(quyen, maQuyen, phamVi) {
  if (!quyen) return false;
  return quyen.some(
    (q) => q.Ma_Quyen === maQuyen && (!phamVi || q.Pham_Vi === phamVi),
  );
}
