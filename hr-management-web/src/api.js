import { hienLoi, hienThanhCong } from "./thongBao";

const DIA_CHI = "http://localhost:3000";

// Thông báo mặc định khi API không kèm message
const LOI_MAC_DINH = {
  400: "Dữ liệu không hợp lệ",
  403: "Bạn không có quyền thực hiện thao tác này",
  404: "Không tìm thấy dữ liệu",
  409: "Dữ liệu bị trùng hoặc xung đột",
  500: "Lỗi máy chủ, vui lòng thử lại sau",
};

export default async function goiApi(duongDan, tuyChon) {
  const phuongThuc = (tuyChon?.method ?? "GET").toUpperCase();
  const laThaoTacGhi = phuongThuc !== "GET";

  let res;
  try {
    res = await fetch(DIA_CHI + duongDan, {
      ...tuyChon,
      credentials: "include",
    });
  } catch (loi) {
    // Mất kết nối: chỉ báo với thao tác ghi (trang tự xử lý phần tải dữ liệu)
    if (laThaoTacGhi) hienLoi("Không kết nối được máy chủ");
    throw loi;
  }

  if (res.status === 401 && window.location.pathname !== "/Login") {
    window.location.href = "/Login";
  }

  // Thao tác ghi: tự hiện kết quả trên màn hình (GET thì trang tự hiện lỗi)
  if (laThaoTacGhi && res.status !== 401) {
    let data = null;
    try {
      data = await res.clone().json();
    } catch {
      // phản hồi không phải JSON
    }
    const noiDung = data?.Noi_DungCanhBao ?? data?.message;
    if (!res.ok) {
      hienLoi(noiDung ?? LOI_MAC_DINH[res.status] ?? "Thao tác thất bại");
    } else if (!duongDan.startsWith("/Auth")) {
      hienThanhCong(noiDung ?? "Thao tác thành công");
    }
  } else if (res.status === 401 && laThaoTacGhi && duongDan.startsWith("/Auth")) {
    // Đăng nhập sai: trả 401 nhưng đang ở trang Login nên cần báo
    try {
      const data = await res.clone().json();
      hienLoi(data?.message ?? "Sai thông tin đăng nhập");
    } catch {
      hienLoi("Sai thông tin đăng nhập");
    }
  }

  return res;
}
