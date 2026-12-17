import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { coQuyen } from "../quyen";
import goiApi from "../api";
export default function DanhMucPhongBan() {
  const navigate = useNavigate();
  const { quyen } = useOutletContext();
  const [phongBan, setPhongBan] = useState([]);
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
  const loadDanhMucPhongBan = async () => {
    await goiApi("/PhongBan/")
      .then((res) => res.json())
      .then((res) => {
        setPhongBan(res);
      });
  };
  useEffect(() => {
    loadDanhMucPhongBan();
  }, []);
  const [trangThaiMoi, setTrangThaiMoi] = useState(1);
  const doiTrangThai = async (id, trangThaiMoi) => {
    await goiApi("/PhongBan/" + id + "/trang-thai", {
      method: "PATCH",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTrang_Thai: trangThaiMoi,
      }),
    }).finally(() => {
      loadDanhMucPhongBan();
    });
  };
  return (
    <div>
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white py-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 className="mb-0">
            <i className="bi bi-diagram-3 text-primary me-2"></i>
            Danh sách phòng ban
          </h5>
          <div className="d-flex gap-2">
            {coQuyen(quyen, "DEPT_CREATE") && (
              <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                onClick={() => {
                  navigate("/PhongBanCreate");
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
            <thead className="text-center align-middle">
              {/* Dòng 1: tên nhóm. colSpan gộp cột, rowSpan gộp dòng */}
              <tr>
                <th colSpan={6} className="table-primary border border-secondary-subtle">
                  Thông tin phòng ban
                </th>
                <th className="table-success border border-secondary-subtle">
                  Thông tin liên hệ
                </th>
                <th className="table-info border border-secondary-subtle">
                  Thời gian
                </th>
                <th colSpan={2} className="table-warning border border-secondary-subtle">
                  Trạng thái và thao tác
                </th>
              </tr>
              {/* Dòng 2: các cột trong từng nhóm */}
              <tr>
                <th className="table-primary border border-secondary-subtle">STT</th>
                <th className="table-primary border border-secondary-subtle">ID</th>
                <th className="table-primary border border-secondary-subtle">Mã phòng ban</th>
                <th className="table-primary border border-secondary-subtle">Tên phòng ban</th>
                <th className="table-primary border border-secondary-subtle">Công ty</th>
                <th className="table-primary border border-secondary-subtle">Phòng ban cha</th>
                <th className="table-success border border-secondary-subtle">Email</th>
                <th className="table-info border border-secondary-subtle">Ngày thành lập</th>
                <th className="table-warning border border-secondary-subtle">Trạng thái</th>
                <th className="table-warning border border-secondary-subtle">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {phongBan?.map((itemphongban, index) => (
                <tr key={index}>
                  <td>{index + 1}</td>
                  <td>{itemphongban.ID_PhongBan}</td>
                  <td>{itemphongban.Ma_PhongBan}</td>
                  <td>{itemphongban.Ten_PhongBan}</td>
                  <td>
                    {congTy.map((ct) =>
                      ct.ID_CongTy === itemphongban.ID_CongTy ? ct.Ten_CongTy : "",
                    )}
                  </td>
                  <td>
                      {phongBan.map((cha) =>
                        cha.ID_PhongBan === itemphongban.ID_PhongBanCha
                          ? cha.Ten_PhongBan
                          : "",
                      )}
                    </td>
                  <td>{itemphongban.Email_PhongBan}</td>
                  <td>{itemphongban.Ngay_ThanhLap &&
                  new Date(itemphongban.Ngay_ThanhLap).toLocaleDateString("en-GB", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}</td>
                  <td>
                    <span className={itemphongban.Trang_Thai === 1 ? "badge text-bg-success" : "badge text-bg-secondary"}>
                  {itemphongban.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
                </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {coQuyen(quyen, "DEPT_STATUS") && (
                        <select
                          className="form-select form-select-sm w-auto rounded-pill"
                          name="trangThai"
                          value={itemphongban.Trang_Thai}
                          onChange={(e) => {
                            const trangThaiMoi = Number(e.target.value);
                            setTrangThaiMoi(trangThaiMoi);
                            doiTrangThai(itemphongban.ID_PhongBan, trangThaiMoi);
                          }}
                        >
                          <option value="1">Hoạt động</option>
                          <option value="0">Ngừng hoạt động</option>
                        </select>
                      )}
                      <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                        onClick={() => {
                          navigate("/ChiTietPhongBan/" + itemphongban.ID_PhongBan);
                        }}
                      >
                        <i className="bi bi-eye me-1"></i>
                        Xem
                      </button>
                      {coQuyen(quyen, "DEPT_UPDATE") && (
                        <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3"
                          onClick={() => {
                            navigate("/PhongBanUpdate/" + itemphongban.ID_PhongBan);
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
