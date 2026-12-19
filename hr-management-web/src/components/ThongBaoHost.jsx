import { useEffect, useState } from "react";
import { SU_KIEN_THONG_BAO } from "../thongBao";
import "./ThongBaoHost.css";

const BIEU_TUONG = {
  loi: "bi-x-octagon-fill",
  thanhcong: "bi-check-circle-fill",
  canhbao: "bi-exclamation-triangle-fill",
};
const THOI_GIAN = { loi: 8000, thanhcong: 4000, canhbao: 8000 };

let dem = 0;

export default function ThongBaoHost() {
  const [ds, setDs] = useState([]);

  useEffect(() => {
    const khiCoThongBao = (e) => {
      const { loai, noiDung } = e.detail;
      const id = ++dem;
      // Giữ tối đa 4 thông báo cùng lúc
      setDs((cu) => [...cu.slice(-3), { id, loai, noiDung }]);
      setTimeout(
        () => setDs((cu) => cu.filter((t) => t.id !== id)),
        THOI_GIAN[loai] ?? 6000,
      );
    };
    window.addEventListener(SU_KIEN_THONG_BAO, khiCoThongBao);
    return () => window.removeEventListener(SU_KIEN_THONG_BAO, khiCoThongBao);
  }, []);

  return (
    <div className="ThongBaoHost" aria-live="polite">
      {ds.map((t) => (
        <div key={t.id} className={"tb-item tb-" + t.loai} role="alert">
          <i className={"bi " + (BIEU_TUONG[t.loai] ?? BIEU_TUONG.loi)} />
          <span className="tb-noidung">{t.noiDung}</span>
          <button
            type="button"
            className="tb-dong"
            aria-label="Đóng"
            onClick={() => setDs((cu) => cu.filter((x) => x.id !== t.id))}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      ))}
    </div>
  );
}
