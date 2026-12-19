import { useState } from "react";
import { useEffect } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { coQuyen } from "../quyen";
import goiApi from "../api";
import "./DanhMucChucVu.css";
const DanhMucChucVu = () => {
  const navigate = useNavigate();
  const { quyen } = useOutletContext();
  const [chucVu, setChucVu] = useState([]);

  const loadDanhMucChucVu = async () => {
    await goiApi("/ChucVu/")
      .then((res) => res.json())
      .then((res) => {
        // API từ chối (403...) trả về object, không phải mảng: coi như danh sách rỗng
        setChucVu(Array.isArray(res) ? res : []);
      });
  };
  useEffect(() => {
    loadDanhMucChucVu();
  }, []);
  const [trangThaiMoi, setTrangThaiMoi] = useState(1);
  const doiTrangThai = async (id, trangThaiMoi) => {
    await goiApi("/ChucVu/trang-thai/" + id, {
      method: "PATCH",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTrang_Thai: trangThaiMoi,
      }),
    }).finally(() => {
      loadDanhMucChucVu();
    })
      .catch(() => {});
  };
  return (
    <div className="DanhMucChucVu">
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 className="mb-0">
            <i className="bi bi-briefcase text-primary me-2"></i>
            Danh sách chức vụ
          </h5>
          <div className="d-flex gap-2">
            {coQuyen(quyen, "POS_CREATE") && (
              <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                onClick={() => {
                  navigate("/ChucVuCreate");
                }}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Thêm mới
              </button>
            )}
          </div>
        </div>
        <div className="card-body table-responsive">
          <table className="table table-bordered table-hover align-middle mb-0">
            {/* Độ rộng cột: bảng fixed lấy theo colgroup (cột Phòng ban để auto co giãn) */}
            <colgroup>
              <col className="cot-stt" />
              <col className="cot-ma" />
              <col className="cot-ten" />
              <col />
              <col className="cot-congty" />
              <col className="cot-trangthai" />
              <col className="cot-thaotac" />
            </colgroup>
            <thead className="text-center align-middle">
              {/* Dòng 1: tên nhóm. colSpan gộp cột, rowSpan gộp dòng */}
              <tr>
                <th colSpan={3} className="table-primary border border-secondary-subtle">
                  Thông tin chức vụ
                </th>
                <th colSpan={2} className="table-success border border-secondary-subtle">
                  Đơn vị trực thuộc
                </th>
                <th colSpan={2} className="table-warning border border-secondary-subtle">
                  Trạng thái và thao tác
                </th>
              </tr>
              {/* Dòng 2: các cột trong từng nhóm */}
              <tr>
                <th className="table-primary border border-secondary-subtle">STT</th>
                <th className="table-primary border border-secondary-subtle">Mã chức vụ</th>
                <th className="table-primary border border-secondary-subtle">Tên chức vụ</th>
                <th className="table-success border border-secondary-subtle">Phòng ban</th>
                <th className="table-success border border-secondary-subtle">Công ty</th>
                <th className="table-warning border border-secondary-subtle">Trạng thái</th>
                <th className="table-warning border border-secondary-subtle">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {chucVu?.map((itemchucvu, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>
                    <span className="ma-chucvu">{itemchucvu.Ma_ChucVu}</span>
                  </td>
                  <td>{itemchucvu.Ten_ChucVu}</td>
                  <td>{itemchucvu.Ten_PhongBan}</td>
                  <td>{itemchucvu.Ten_CongTy}</td>
                  <td>
                    <span className={itemchucvu.Trang_Thai === 1 ? "badge text-bg-success" : "badge text-bg-danger"}>
                  {itemchucvu.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
                </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {coQuyen(quyen, "POS_STATUS") && (
                        <select
                          className={
                            "form-select form-select-sm w-auto rounded-pill " +
                            (itemchucvu.Trang_Thai === 1 ? "tt-hoatdong" : "tt-ngung")
                          }
                          name="trangThai"
                          value={itemchucvu.Trang_Thai}
                          onChange={(e) => {
                            const trangThaiMoi = Number(e.target.value);
                            setTrangThaiMoi(trangThaiMoi);
                            doiTrangThai(itemchucvu.ID_ChucVu, trangThaiMoi);
                          }}
                        >
                          <option value="1">Hoạt động</option>
                          <option value="0">Ngừng hoạt động</option>
                        </select>
                      )}
                      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                        onClick={() => {
                          navigate("/ChiTietChucVu/" + itemchucvu.ID_ChucVu);
                        }}
                      >
                        <i className="bi bi-eye me-1"></i>
                        Xem
                      </button>
                      {coQuyen(quyen, "POS_UPDATE") && (
                        <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                          onClick={() => {
                            navigate("/ChucVuUpdate/" + itemchucvu.ID_ChucVu);
                          }}
                        >
                          <i className="bi bi-pencil-square me-1"></i>
                          Cập nhật
                        </button>
                      )}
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
export default DanhMucChucVu;
