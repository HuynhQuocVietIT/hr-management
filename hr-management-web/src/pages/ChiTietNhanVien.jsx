import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { useParams } from "react-router-dom";
import goiApi from "../api";
import { coQuyen, duocSuaNhanVien } from "../quyen";
import "./ChiTietNhanVien.css";
const ChiTietNhanVien = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  // Các nút chỉ hiện với người có quyền tương ứng
  // Chỉ để ẩn/hiện giao diện, backend mới là nơi chặn thật
  const { quyen, nguoiDung } = useOutletContext();
  const [chiTiet, setChiTiet] = useState(null);
  const [loi, setLoi] = useState("");
  const xemThongTinNhanVien = async (id) => {
    await goiApi("/NhanVien/" + id)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          // 403, 404: hiện thông báo của API thay vì vẽ trang trống
          setLoi(data.message);
          return;
        }
        setChiTiet(data);
      });
  };
  useEffect(() => {
    xemThongTinNhanVien(id);
  }, [id]);

  // "1991-08-07T17:00:00.000Z" -> "08/08/1991" (giờ Việt Nam)
  const doiNgay = (giaTri) => {
    if (!giaTri) return "";
    return new Date(giaTri).toLocaleDateString("en-GB", {
      timeZone: "Asia/Ho_Chi_Minh",
    });
  };

  // Dòng đang gửi yêu cầu kết thúc: khóa nút để không bấm đúp
  const [idDangKetThuc, setIdDangKetThuc] = useState(null);

  // Kết thúc một chức vụ: API ghi ngày kết thúc = hôm nay
  const ketThucChucVu = async (itemchucvu) => {
    // Hỏi lại vì thao tác này không hoàn tác được trên giao diện
    if (!window.confirm("Kết thúc chức vụ " + itemchucvu.Ten_ChucVu + "?")) {
      return;
    }
    setIdDangKetThuc(itemchucvu.ID_NhanVien_ChucVu);
    await goiApi(
      "/NhanVienChucVu/ket-thuc/" +
        itemchucvu.ID_NhanVien_ChucVu,
      {
        method: "PATCH",
        headers: {
          "content-Type": "application/json",
        },
        body: JSON.stringify({
          inputID_NhanVien: Number(id),
          inputID_ChucVu: itemchucvu.ID_ChucVu,
          inputLa_Chinh: itemchucvu.La_Chinh,
          // API cần YYYY-MM-DD theo giờ Việt Nam
          inputNgay_BatDau: new Date(itemchucvu.Ngay_BatDau).toLocaleDateString(
            "sv-SE",
            { timeZone: "Asia/Ho_Chi_Minh" },
          ),
          inputTrang_Thai: itemchucvu.Trang_Thai,
        }),
      },
    )
      .then(() => {
        // Thông báo của API đã hiện trên màn hình (goiApi)
        // Tải lại: chức vụ đã có ngày kết thúc thì nút bị khóa
        return xemThongTinNhanVien(id);
      })
      .catch(() => {})
      .finally(() => setIdDangKetThuc(null));
  };

  // ===== CẬP NHẬT NGÀY KẾT THÚC =====
  // idSuaNgay: dòng đang mở ô chọn ngày (null = không dòng nào)
  const [idSuaNgay, setIdSuaNgay] = useState(null);
  const [ngayMoi, setNgayMoi] = useState("");
  const luuNgayKetThuc = async (idPhanCong) => {
    // Đã lưu thì không sửa lại được nên hỏi lại
    if (!window.confirm("Lưu ngày kết thúc " + ngayMoi + "?")) return;
    await goiApi(
      "/NhanVienChucVu/ngay-ket-thuc/" + idPhanCong,
      {
        method: "PATCH",
        headers: {
          "content-Type": "application/json",
        },
        body: JSON.stringify({
          inputNgay_KetThuc: ngayMoi, // từ ô date, dạng YYYY-MM-DD
        }),
      },
    ).then(async (response) => {
      // Thông báo đã hiện trên màn hình (goiApi)
      // Thành công thì đóng ô và tải lại, bị từ chối thì giữ ô để sửa
      if (response.ok) {
        setIdSuaNgay(null);
        xemThongTinNhanVien(id);
      }
    });
  };

  if (loi !== "")
    return (
      <div
        className="card border-0 shadow-sm mx-auto"
        style={{ maxWidth: 600 }}
      >
        <div className="card-body text-center p-4">
          <i className="bi bi-exclamation-triangle fs-1 text-warning"></i>
          <p className="mt-2 mb-3">{loi}</p>
          <button
            className="btn rounded-pill btn-outline-secondary px-4"
            type="button"
            onClick={() => navigate("/DanhMucNhanVien")}
          >
            <i className="bi bi-arrow-left me-1"></i>
            Quay lại
          </button>
        </div>
      </div>
    );
  if (chiTiet === null) return <p>Đang tải...</p>;

  // find: lấy chức vụ chính đang đảm nhiệm (không có thì là undefined)
  const chucVuChinh = chiTiet.DanhSachChucVu.find(
    (cv) => cv.La_Chinh === 1 && cv.Tinh_Trang === 1,
  );

  return (
    <div className="ChiTietNhanVien">
      <h4 className="mb-3">Chi tiết nhân viên</h4>
      {/* ===== CỤM 1: HỒ SƠ NHÂN VIÊN ===== */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <b>Hồ sơ nhân viên</b>
          {/* Quyền rộng: nút hiện như cũ. Người chỉ có OWN: chỉ hiện ở hồ sơ của chính mình */}
          {duocSuaNhanVien(quyen, nguoiDung, Number(id)) && (
            <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
              type="button"
              onClick={() => navigate("/NhanVienUpdate/" + id)}
            >
              <i className="bi bi-pencil-square me-1"></i>
              Cập nhật
            </button>
          )}
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-person-badge"></i>
                </span>
                <label className="form-label fw-semibold">Mã nhân viên</label>
                <input
                  className="form-control"
                  value={chiTiet.Ma_NhanVien}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-person"></i>
                </span>
                <label className="form-label fw-semibold">Họ tên</label>
                <input
                  className="form-control"
                  value={chiTiet.Ho_Ten}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-gender-ambiguous"></i>
                </span>
                <label className="form-label fw-semibold">Giới tính</label>
                <input
                  className="form-control"
                  value={chiTiet.Gioi_Tinh === 1 ? "Nam" : "Nữ"}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-cake2"></i>
                </span>
                <label className="form-label fw-semibold">Ngày sinh</label>
                <input
                  className="form-control"
                  value={doiNgay(chiTiet.Ngay_Sinh)}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-telephone"></i>
                </span>
                <label className="form-label fw-semibold">Số điện thoại</label>
                <input
                  className="form-control"
                  value={chiTiet.SDT_NhanVien}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-envelope"></i>
                </span>
                <label className="form-label fw-semibold">Email</label>
                <input
                  className="form-control"
                  value={chiTiet.Email_NhanVien}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-geo-alt"></i>
                </span>
                <label className="form-label fw-semibold">Địa chỉ</label>
                <input
                  className="form-control"
                  value={chiTiet.Dia_Chi}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-calendar-check"></i>
                </span>
                <label className="form-label fw-semibold">Ngày vào làm</label>
                <input
                  className="form-control"
                  value={doiNgay(chiTiet.Ngay_VaoLam)}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-activity"></i>
                </span>
                <label className="form-label fw-semibold">Trạng thái</label>
                <input
                  className="form-control"
                  value={chiTiet.Trang_Thai === 1 ? "Đang làm" : "Nghỉ việc"}
                  disabled
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== CỤM 2: ĐƠN VỊ CÔNG TÁC (theo chức vụ chính) ===== */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3 d-flex justify-content-between align-items-center">
          <b>Đơn vị công tác</b>
          {/* Nhân viên đã nghỉ việc thì không bổ nhiệm được */}
          {coQuyen(quyen, "ASN_CREATE") && (
            <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
              type="button"
              disabled={chiTiet.Trang_Thai !== 1}
              onClick={() => navigate("/BoNhiemChucVu/" + id)}
            >
              <i className="bi bi-person-plus me-1"></i>
              Bổ nhiệm chức vụ
            </button>
          )}
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-building"></i>
                </span>
                <label className="form-label fw-semibold">Công ty</label>
                <input
                  className="form-control"
                  value={chucVuChinh ? chucVuChinh.Ten_CongTy : "Chờ bổ nhiệm"}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-diagram-3"></i>
                </span>
                <label className="form-label fw-semibold">Phòng ban</label>
                <input
                  className="form-control"
                  value={chucVuChinh ? chucVuChinh.Ten_PhongBan : "Chờ bổ nhiệm"}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-6">
              <div className="truong">
                <span className="truong-icon">
                  <i className="bi bi-briefcase"></i>
                </span>
                <label className="form-label fw-semibold">Chức vụ chính</label>
                <input
                  className="form-control"
                  value={chucVuChinh ? chucVuChinh.Ten_ChucVu : "Chờ bổ nhiệm"}
                  disabled
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== CỤM 3: DANH SÁCH CHỨC VỤ ===== */}
      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white py-3">
          <b>Danh sách chức vụ</b>
        </div>
        <div className="card-body table-responsive">
          <table className="table table-bordered table-hover align-middle mb-0">
            <thead className="table-light text-center">
              <tr>
                <th>STT</th>
                <th>Chức vụ</th>
                <th>Loại</th>
                <th>Phòng ban</th>
                <th>Công ty</th>
                <th>Ngày bắt đầu</th>
                <th>Ngày kết thúc</th>
                <th>Tình trạng</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {chiTiet.DanhSachChucVu.map((itemchucvu, index) => (
                <tr key={itemchucvu.ID_NhanVien_ChucVu}>
                  <td>{index + 1}</td>
                  <td>{itemchucvu.Ten_ChucVu}</td>
                  <td>{itemchucvu.La_Chinh === 1 ? "Chính" : "Kiêm nhiệm"}</td>
                  <td>{itemchucvu.Ten_PhongBan}</td>
                  <td>{itemchucvu.Ten_CongTy}</td>
                  <td>{doiNgay(itemchucvu.Ngay_BatDau)}</td>
                  <td>
                    {itemchucvu.Ngay_KetThuc
                      ? doiNgay(itemchucvu.Ngay_KetThuc)
                      : "Vô thời hạn"}
                    {/* Chỉ sửa được khi ngày kết thúc còn trống */}
                    {coQuyen(quyen, "ASN_END") &&
                      !itemchucvu.Ngay_KetThuc &&
                      idSuaNgay !== itemchucvu.ID_NhanVien_ChucVu && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary rounded-circle ms-2"
                          title="Cập nhật ngày kết thúc"
                          onClick={() => {
                            setIdSuaNgay(itemchucvu.ID_NhanVien_ChucVu);
                            setNgayMoi("");
                          }}
                        >
                          <i className="bi bi-pencil"></i>
                        </button>
                      )}
                    {idSuaNgay === itemchucvu.ID_NhanVien_ChucVu && (
                      <div style={{ display: "flex", gap: "4px" }}>
                        <input
                          type="date"
                          className="form-control form-control-sm"
                          value={ngayMoi}
                          onChange={(e) => setNgayMoi(e.target.value)}
                        />
                        <button className="btn btn-sm rounded-pill text-nowrap btn-success"
                          type="button"
                          disabled={ngayMoi === ""}
                          onClick={() =>
                            luuNgayKetThuc(itemchucvu.ID_NhanVien_ChucVu)
                          }
                        >
                          <i className="bi bi-check-lg me-1"></i>
                          Lưu
                        </button>
                        <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary" type="button" onClick={() => setIdSuaNgay(null)}>
                          <i className="bi bi-x-lg me-1"></i>
                          Hủy
                        </button>
                      </div>
                    )}
                  </td>
                  <td>
                    {itemchucvu.Tinh_Trang === 1 ? "Đang đảm nhiệm" : ""}
                    {itemchucvu.Tinh_Trang === 2 ? "Chờ nhận chức" : ""}
                    {itemchucvu.Tinh_Trang === 0 ? "Hết hiệu lực" : ""}
                  </td>
                  <td>
                    {/* Chỉ chức vụ đang đảm nhiệm mới có nút */}
                    {itemchucvu.Tinh_Trang === 1 && coQuyen(quyen, "ASN_END") ? (
                      // Đã có ngày kết thúc (vừa kết thúc xong hoặc đã đặt ngày) thì khóa nút
                      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-danger px-3"
                        type="button"
                        disabled={
                          Boolean(itemchucvu.Ngay_KetThuc) ||
                          idDangKetThuc === itemchucvu.ID_NhanVien_ChucVu
                        }
                        onClick={() => ketThucChucVu(itemchucvu)}
                      >
                        <i
                          className={
                            "bi me-1 " +
                            (itemchucvu.Ngay_KetThuc
                              ? "bi-check-circle"
                              : "bi-stop-circle")
                          }
                        ></i>
                        {itemchucvu.Ngay_KetThuc ? "Đã kết thúc" : "Kết thúc"}
                      </button>
                    ) : (
                      ""
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-secondary px-3" type="button" onClick={() => navigate("/DanhMucNhanVien")}>
        <i className="bi bi-arrow-left me-1"></i>
        Quay lại
      </button>
    </div>
  );
};
export default ChiTietNhanVien;
