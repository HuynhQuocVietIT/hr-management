import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
export default function DanhMucPhongBan() {
  const navigate = useNavigate();
  const [phongBan, setPhongBan] = useState([]);
  const [congTy, setCongTy] = useState([]);

  const loadDanhMucCongTy = async () => {
    await fetch("http://localhost:3000/CongTy/")
      .then((res) => res.json())
      .then((res) => {
        setCongTy(res);
      });
  };
  useEffect(() => {
    loadDanhMucCongTy();
  }, []);
  const loadDanhMucPhongBan = async () => {
    await fetch("http://localhost:3000/PhongBan/")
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
    await fetch("http://localhost:3000/PhongBan/" + id + "/trang-thai", {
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
      <h4 className="mb-3">Danh sách phòng ban</h4>
      <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2 mb-2"
        onClick={() => {
          navigate("/PhongBanCreate");
        }}
      >
        <i className="bi bi-plus-lg me-1"></i>
        Thêm mới
      </button>
      <table className="table table-bordered">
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
                <td>
                  {phongBan.map((cha) =>
                    cha.ID_PhongBan === itemphongban.ID_PhongBanCha
                      ? cha.Ten_PhongBan
                      : "",
                  )}
                </td>
              </td>
              <td>{itemphongban.Email_PhongBan}</td>
              <td>{itemphongban.Ngay_ThanhLap}</td>
              <td>
                {itemphongban.Trang_Thai === 1
                  ? "Hoạt động"
                  : "Ngừng hoạt động"}
              </td>
              <td>
                <div style={{ display: "flex", gap: "8px" }}>
                  {" "}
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
                  <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                    onClick={() => {
                      navigate("/PhongBanUpdate/" + itemphongban.ID_PhongBan);
                    }}
                  >
                    <i className="bi bi-eye me-1"></i>
                    Xem
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
