import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
// trong DanhMucCongTy.jsx
import { useOutletContext } from "react-router-dom";
import { coQuyen } from "../quyen";
import goiApi from "../api";
export default function DanhMucCongTy() {
  const navigate = useNavigate();
  const { quyen } = useOutletContext();
  const [congTy, setCongTy] = useState([]);

  const loadDanhMucCongTy = async () => {
    await goiApi("/CongTy/")
      .then((res) => res.json())
      .then((res) => {
        setCongTy(res);
      });
  };
  useEffect(() => {
    loadDanhMucCongTy();
  }, []);
  const [trangThaiMoi, setTrangThaiMoi] = useState(1);
  const doiTrangThai = async (id, trangThaiMoi) => {
    await goiApi("/CongTy/trang-thai/" + id, {
      method: "PATCH",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTrang_Thai: trangThaiMoi,
      }),
    }).finally(() => {
      loadDanhMucCongTy();
    });
  };
  return (
    <div>
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 className="mb-0">
            <i className="bi bi-building text-primary me-2"></i>
            Danh sách công ty
          </h5>
          {coQuyen(quyen, "COM_CREATE", "ALL") && (
            <div className="d-flex gap-2">
              <button
                className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                onClick={() => {
                  navigate("/CongTyCreate");
                }}
              >
                <i className="bi bi-plus-lg me-1"></i>
                Thêm mới
              </button>
            </div>
          )}
        </div>
        <div className="card-body table-responsive">
          <table className="table table-bordered table-hover align-middle mb-0">
            <thead className="text-center align-middle">
              {/* Dòng 1: tên nhóm, colSpan gộp cột */}
              <tr>
                <th
                  colSpan={5}
                  className="table-primary border border-secondary-subtle"
                >
                  Thông tin công ty
                </th>
                <th
                  colSpan={3}
                  className="table-success border border-secondary-subtle"
                >
                  Thông tin liên hệ
                </th>
                <th className="table-info border border-secondary-subtle">
                  Thời gian
                </th>
                <th
                  colSpan={2}
                  className="table-warning border border-secondary-subtle"
                >
                  Trạng thái và thao tác
                </th>
              </tr>
              {/* Dòng 2: các cột trong từng nhóm */}
              <tr>
                <th className="table-primary border border-secondary-subtle">
                  STT
                </th>
                <th className="table-primary border border-secondary-subtle">
                  ID
                </th>
                <th className="table-primary border border-secondary-subtle">
                  Mã công ty
                </th>
                <th className="table-primary border border-secondary-subtle">
                  Tên công ty
                </th>
                <th className="table-primary border border-secondary-subtle">
                  Công ty cha
                </th>
                <th className="table-success border border-secondary-subtle">
                  Địa điểm
                </th>
                <th className="table-success border border-secondary-subtle">
                  Số điện thoại
                </th>
                <th className="table-success border border-secondary-subtle">
                  Email
                </th>
                <th className="table-info border border-secondary-subtle">
                  Ngày thành lập
                </th>
                <th className="table-warning border border-secondary-subtle">
                  Trạng thái
                </th>
                <th className="table-warning border border-secondary-subtle">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody>
              {congTy?.map((itemcongty, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{itemcongty.ID_CongTy}</td>
                  <td>{itemcongty.Ma_CongTy}</td>
                  <td>{itemcongty.Ten_CongTy}</td>
                  <td>
                    {congTy.map((cha) =>
                      cha.ID_CongTy === itemcongty.ID_CongTyCha
                        ? cha.Ten_CongTy
                        : "",
                    )}
                  </td>
                  <td>{itemcongty.Dia_Diem}</td>
                  <td>{itemcongty.SDT_CongTy}</td>
                  <td>{itemcongty.Email_CongTy}</td>
                  <td>
                    {itemcongty.Ngay_ThanhLap &&
                      new Date(itemcongty.Ngay_ThanhLap).toLocaleDateString(
                        "en-GB",
                        {
                          timeZone: "Asia/Ho_Chi_Minh",
                        },
                      )}
                  </td>
                  <td>
                    <span
                      className={
                        itemcongty.Trang_Thai === 1
                          ? "badge text-bg-success"
                          : "badge text-bg-secondary"
                      }
                    >
                      {itemcongty.Trang_Thai === 1
                        ? "Hoạt động"
                        : "Ngừng hoạt động"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {/* Chỉ cấp tập đoàn (ALL) được ngừng hoặc mở lại công ty */}
                      {coQuyen(quyen, "COM_STATUS", "ALL") && (
                        <select
                          className="form-select form-select-sm w-auto rounded-pill"
                          name="trangThai"
                          value={itemcongty.Trang_Thai}
                          onChange={(e) => {
                            const trangThaiMoi = Number(e.target.value);
                            setTrangThaiMoi(trangThaiMoi);
                            doiTrangThai(itemcongty.ID_CongTy, trangThaiMoi);
                          }}
                        >
                          <option value="1">Hoạt động</option>
                          <option value="0">Ngừng hoạt động</option>
                        </select>
                      )}

                      <button
                        className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                        onClick={() => {
                          navigate("/ChiTietCongTy/" + itemcongty.ID_CongTy);
                        }}
                      >
                        <i className="bi bi-eye me-1"></i>
                        Xem
                      </button>
                      {coQuyen(quyen, "COM_UPDATE") && (
                        <button
                          className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                          onClick={() => {
                            navigate("/CongTyUpdate/" + itemcongty.ID_CongTy);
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
}
