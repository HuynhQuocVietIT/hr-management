// Phát thông báo nổi lên màn hình. ThongBaoHost lắng nghe và hiển thị.
export const SU_KIEN_THONG_BAO = "hr-thong-bao";

export function hienThongBao(loai, noiDung) {
  if (!noiDung) return;
  window.dispatchEvent(
    new CustomEvent(SU_KIEN_THONG_BAO, { detail: { loai, noiDung } }),
  );
}
export const hienLoi = (noiDung) => hienThongBao("loi", noiDung);
export const hienThanhCong = (noiDung) => hienThongBao("thanhcong", noiDung);
export const hienCanhBao = (noiDung) => hienThongBao("canhbao", noiDung);
