import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { coQuyen } from "../quyen";
import goiApi from "../api";
const DanhMucNhanVien = () => {
  const navigate = useNavigate();
  const { quyen } = useOutletContext();
  const [nhanVien, setNhanVien] = useState([]);

  const loadDanhMucNhanVien = async () => {
    await goiApi("/NhanVien/")
      .then((res) => res.json())
      .then((res) => {
        // API trả { message, data } nên danh sách nằm trong res.data
        // API từ chối (403...) không có res.data: coi như danh sách rỗng
        setNhanVien(Array.isArray(res.data) ? res.data : []);
      });
  };
  useEffect(() => {
    loadDanhMucNhanVien();
  }, []);

  const [trangThaiMoi, setTrangThaiMoi] = useState(1);
  const doiTrangThai = async (id, trangThaiMoi) => {
    await goiApi("/NhanVien/trang-thai/" + id, {
      method: "PATCH",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTrang_Thai: trangThaiMoi,
      }),
    }).finally(() => {
      loadDanhMucNhanVien();
    });
  };

  // "1991-08-07T17:00:00.000Z" -> "08/08/1991" (giờ Việt Nam)
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

  return (
    <div>
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 className="mb-0">
            <i className="bi bi-people text-primary me-2"></i>
            Danh sách nhân viên
          </h5>
          <div className="d-flex gap-2">
            {coQuyen(quyen, "EMP_CREATE") && (
              <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                onClick={() => {
                  navigate("/NhanVienCreate");
                }}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Thêm mới
              </button>
            )}
            {coQuyen(quyen, "ASN_CREATE") && (
              <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                onClick={() => {
                  navigate("/BoNhiemChucVu");
                }}
              >
                <i className="bi bi-person-plus me-1"></i>
                Bổ nhiệm chức vụ
              </button>
            )}
          </div>
        </div>
        <div className="card-body table-responsive">
          <table className="table table-bordered table-hover align-middle mb-0">
            <thead className="text-center align-middle">
              {/* Dòng 1: tên nhóm. colSpan gộp cột, rowSpan gộp dòng */}
              <tr>
                <th colSpan={5} className="table-primary border border-secondary-subtle">Hồ sơ</th>
                <th colSpan={6} className="table-success border border-secondary-subtle">Thông tin công tác</th>
                <th rowSpan={2} className="table-warning border border-secondary-subtle">Thao tác</th>
              </tr>
              {/* Dòng 2: các cột trong từng nhóm */}
              <tr>
                <th className="table-primary border border-secondary-subtle">STT</th>
                <th className="table-primary border border-secondary-subtle">Mã NV</th>
                <th className="table-primary border border-secondary-subtle">Họ tên</th>
                <th className="table-primary border border-secondary-subtle">Giới tính</th>
                <th className="table-primary border border-secondary-subtle">Ngày sinh</th>
                <th className="table-success border border-secondary-subtle">Phòng ban</th>
                <th className="table-success border border-secondary-subtle">Chức vụ</th>
                <th className="table-success border border-secondary-subtle">Loại</th>
                <th className="table-success border border-secondary-subtle">Vào làm</th>
                <th className="table-success border border-secondary-subtle">Kết thúc</th>
                <th className="table-success border border-secondary-subtle">Trạng thái</th>
              </tr>
            </thead>
            <tbody>
              {nhanVien?.map((itemnhanvien, index) => (
                <tr key={itemnhanvien.ID_NhanVien}>
                  <td>{index + 1}</td>
                  <td>{itemnhanvien.Ma_NhanVien}</td>
                  <td>{itemnhanvien.Ho_Ten}</td>
                  <td>{itemnhanvien.Gioi_Tinh === 1 ? "Nam" : "Nữ"}</td>
                  <td>{doiNgay(itemnhanvien.Ngay_Sinh)}</td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {itemchucvu.Ten_PhongBan}
                      </div>
                    ))}
                  </td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {itemchucvu.Ten_ChucVu}
                      </div>
                    ))}
                  </td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {itemchucvu.La_Chinh === 1 ? "Chính" : "Kiêm nhiệm"}
                      </div>
                    ))}
                  </td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {doiNgay(itemchucvu.Ngay_BatDau)}
                      </div>
                    ))}
                  </td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {itemchucvu.Ngay_KetThuc
                          ? doiNgay(itemchucvu.Ngay_KetThuc)
                          : "Vô thời hạn"}
                      </div>
                    ))}
                  </td>
                  <td>
                    {itemnhanvien.DanhSachChucVu.length === 0
                      ? "Chờ bổ nhiệm"
                      : ""}
                    {itemnhanvien.DanhSachChucVu.map((itemchucvu) => (
                      <div
                        key={itemchucvu.ID_NhanVien_ChucVu}
                        className="text-nowrap"
                      >
                        {itemchucvu.Tinh_Trang === 1 ? "Đang đảm nhiệm" : ""}
                        {itemchucvu.Tinh_Trang === 2 ? "Chờ nhận chức" : ""}
                        {itemchucvu.Tinh_Trang === 0 ? "Hết hiệu lực" : ""}
                      </div>
                    ))}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {coQuyen(quyen, "EMP_STATUS") && (
                        <select
                          className="form-select form-select-sm w-auto rounded-pill"
                          name="trangThai"
                          value={itemnhanvien.Trang_Thai}
                          onChange={(e) => {
                            const trangThaiMoi = Number(e.target.value);
                            setTrangThaiMoi(trangThaiMoi);
                            doiTrangThai(itemnhanvien.ID_NhanVien, trangThaiMoi);
                          }}
                        >
                          <option value="1">Hoạt động</option>
                          <option value="0">Ngừng hoạt động</option>
                        </select>
                      )}
                      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                        onClick={() => {
                          navigate("/ChiTietNhanVien/" + itemnhanvien.ID_NhanVien);
                        }}
                      >
                        <i className="bi bi-eye me-1"></i>
                        Xem chi tiết
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default DanhMucNhanVien;
