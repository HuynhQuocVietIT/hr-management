import { useOutletContext } from "react-router-dom";

// Mô tả phạm vi dữ liệu cho từng loại phạm vi
const MO_TA_PHAM_VI = {
  ALL: "toàn bộ tập đoàn",
  COMPANY: "công ty của bạn",
  DEPT: "phòng ban của bạn và các phòng ban cấp dưới",
  OWN: "thông tin của chính bạn",
};

// Nội dung trang chủ (menu đã chuyển sang LayoutComp)
export default function HeaderComp() {
  const { quyen } = useOutletContext();

  // Các phạm vi mà người dùng có (không trùng), theo thứ tự rộng đến hẹp
  const dsPhamVi = quyen
    ? ["ALL", "COMPANY", "DEPT", "OWN"].filter((pv) =>
        quyen.some((q) => q.Pham_Vi === pv),
      )
    : [];

  return (
    <div>
      <h4 className="mb-3">Chào mừng đến với hệ thống quản lý nhân sự</h4>
      {dsPhamVi.length > 0 && (
        <p className="text-muted">
          Bạn đang làm việc với dữ liệu thuộc:{" "}
          {dsPhamVi.map((pv) => MO_TA_PHAM_VI[pv]).join("; ")}.
        </p>
      )}
    </div>
  );
}
