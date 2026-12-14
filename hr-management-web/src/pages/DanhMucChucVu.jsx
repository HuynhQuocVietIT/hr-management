import { useState } from "react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
const DanhMucChucVu = () => {
  const navigate = useNavigate();
  const [chucVu, setChucVu] = useState([]);

  const loadDanhMucChucVu = async () => {
    await fetch("http://localhost:3000/ChucVu/")
      .then((res) => res.json())
      .then((res) => {
        setChucVu(res);
      });
  };
  useEffect(() => {
    loadDanhMucChucVu();
  }, []);
  const [trangThaiMoi, setTrangThaiMoi] = useState(1);
  const doiTrangThai = async (id, trangThaiMoi) => {
    await fetch("http://localhost:3000/ChucVu/trang-thai/" + id, {
      method: "PATCH",
      headers: {
        "content-Type": "application/json",
      },
      body: JSON.stringify({
        inputTrang_Thai: trangThaiMoi,
      }),
    }).finally(() => {
      loadDanhMucChucVu();
    });
  };
  return (
    <div>
      <h4 className="mb-3">Danh sách chức vụ</h4>
       <button className="btn btn-sm rounded-pill text-nowrap btn-primary px-3 me-2 mb-2"
        onClick={() => {
          navigate("/ChucVuCreate");
        }}
      >
        <i className="bi bi-plus-lg me-1"></i>
        Thêm mới
      </button>
      <table className="table table-bordered">
        <thead className="text-center align-middle">
          {/* Dòng 1: tên nhóm. colSpan gộp cột, rowSpan gộp dòng */}
          <tr>
            <th colSpan={4} className="table-primary border border-secondary-subtle">
              Thông tin chức vụ
            </th>
            <th colSpan={2} className="table-success border border-secondary-subtle">
              Đơn vị trực thuộc
            </th>
            <th rowSpan={2} className="table-info border border-secondary-subtle">
              Mô tả
            </th>
            <th colSpan={2} className="table-warning border border-secondary-subtle">
              Trạng thái và thao tác
            </th>
          </tr>
          {/* Dòng 2: các cột trong từng nhóm */}
          <tr>
            <th className="table-primary border border-secondary-subtle">STT</th>
            <th className="table-primary border border-secondary-subtle">ID</th>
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
              <td>{itemchucvu.ID_ChucVu}</td>
              <td>{itemchucvu.Ma_ChucVu}</td>
              <td>{itemchucvu.Ten_ChucVu}</td>
              <td>{itemchucvu.Ten_PhongBan}</td>
              <td>{itemchucvu.Ten_CongTy}</td>
              <td>{itemchucvu.Mo_Ta}</td>
              <td>
                {itemchucvu.Trang_Thai === 1 ? "Hoạt động" : "Ngừng hoạt động"}
              </td>
              <td>
                 <div style={{ display: "flex", gap: "8px" }}>
                  {" "}
                  <select
                    className="form-select form-select-sm w-auto rounded-pill"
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
                  
                  <button className="btn btn-sm rounded-pill text-nowrap btn-outline-primary px-3"
                    onClick={() => {
                      navigate("/ChucVuUpdate/" + itemchucvu.ID_ChucVu);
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
};
export default DanhMucChucVu;
