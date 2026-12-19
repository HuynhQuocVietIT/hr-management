import { Route, Routes } from "react-router-dom";
import DanhMucCongTy from "./pages/DanhMucCongTy";
import CongTyCreate from "./pages/CongTyCreate";
import CongTyUpdate from "./pages/CongTyUpdate";
import DanhMucPhongBan from "./pages/DanhMucPhongBan";
import PhongBanCreate from "./pages/PhongBanCreate";
import PhongBanUpdate from "./pages/PhongBanUpdate";
import HeaderComp from "./components/HeaderComp";
import LayoutComp from "./components/LayoutComp";
import DanhMucChucVu from "./pages/DanhMucChucVu";
import ChucVuCreate from "./pages/ChucVuCreate";
import ChucVuUpdate from "./pages/ChucVuUpdate";
import NhanVienCreate from "./pages/NhanVienCreate";
import DanhMucNhanVien from "./pages/DanhMucNhanVien";
import NhanVienUpdate from "./pages/NhanVienUpdate";
import BoNhiemChucVu from "./pages/BoNhiemChucVu";
import ChiTietNhanVien from "./pages/ChiTietNhanVien";
import NhanVienChucVu from "./pages/NhanVienChucVu";
import Login from "./pages/Login";
import CanQuyen from "./components/CanQuyen";
import ChiTietCongTy from "./pages/ChiTietCongTy";
import ChiTietPhongBan from "./pages/ChiTietPhongBan";
import ChiTietChucVu from "./pages/ChiTietChucVu";
import DoiMatKhau from "./components/DoiMatKhau";
function App() {
  return (
    // App.jsx
    <Routes>
      {/* Mọi route nằm trong LayoutComp thì đều có sidebar */}
      <Route element={<LayoutComp />}>
        <Route path="/" element={<HeaderComp />} />

        <Route path="/DanhMucCongTy" element={<DanhMucCongTy />} />
        <Route
          path="/CongTyCreate"
          element={
            <CanQuyen ma="COM_CREATE" phamVi="ALL" veTrang="/DanhMucCongTy">
              <CongTyCreate />
            </CanQuyen>
          }
        />
        <Route
          path="/CongTyUpdate/:id"
          element={
            <CanQuyen ma="COM_UPDATE" veTrang="/DanhMucCongTy">
              <CongTyUpdate />
            </CanQuyen>
          }
        />

        <Route path="/ChiTietCongTy/:id" element={<ChiTietCongTy />} />

        <Route path="/DanhMucPhongBan" element={<DanhMucPhongBan />} />
        <Route
          path="/PhongBanCreate"
          element={
            <CanQuyen ma="DEPT_CREATE" veTrang="/DanhMucPhongBan">
              <PhongBanCreate />
            </CanQuyen>
          }
        />
        <Route
          path="/PhongBanUpdate/:id"
          element={
            <CanQuyen ma="DEPT_UPDATE" veTrang="/DanhMucPhongBan">
              <PhongBanUpdate />
            </CanQuyen>
          }
        />
        <Route path="/ChiTietPhongBan/:id" element={<ChiTietPhongBan />} />

        <Route path="/DanhMucChucVu" element={<DanhMucChucVu />} />
        <Route
          path="/ChucVuCreate"
          element={
            <CanQuyen ma="POS_CREATE" veTrang="/DanhMucChucVu">
              <ChucVuCreate />
            </CanQuyen>
          }
        />
        <Route
          path="/ChucVuUpdate/:id"
          element={
            <CanQuyen ma="POS_UPDATE" veTrang="/DanhMucChucVu">
              <ChucVuUpdate />
            </CanQuyen>
          }
        />
        <Route path="/ChiTietChucVu/:id" element={<ChiTietChucVu />} />

        <Route path="/DanhMucNhanVien" element={<DanhMucNhanVien />} />
        <Route
          path="/NhanVienCreate"
          element={
            <CanQuyen ma="EMP_CREATE" veTrang="/DanhMucNhanVien">
              <NhanVienCreate />
            </CanQuyen>
          }
        />
        <Route
          path="/NhanVienUpdate/:id"
          element={
            <CanQuyen ma="EMP_UPDATE" veTrang="/DanhMucNhanVien">
              <NhanVienUpdate />
            </CanQuyen>
          }
        />
        <Route
          path="/BoNhiemChucVu/:id?"
          element={
            <CanQuyen ma="ASN_CREATE" veTrang="/DanhMucNhanVien">
              <BoNhiemChucVu />
            </CanQuyen>
          }
        />

        <Route path="/ChiTietNhanVien/:id" element={<ChiTietNhanVien />} />
        <Route path="/NhanVienChucVu" element={<NhanVienChucVu />} />
        {/* Ai đã đăng nhập cũng đổi được mật khẩu của chính mình, không cần quyền riêng */}
        <Route path="/DoiMatKhau" element={<DoiMatKhau />} />
      </Route>
      <Route path="/Login" element={<Login />} />
    </Routes>
  );
}
export default App;
