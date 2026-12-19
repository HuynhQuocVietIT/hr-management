require("dotenv").config();

const express = require("express");
const cors = require("cors");
const phienDangNhap = require("./config/session");
const app = express();

app.use(cors({
  origin: "http://localhost:5173",   // chỉ nhận từ web của bạn
  credentials: true,                 // cho phép gửi kèm cookie
}));
app.use(express.json());
app.use(phienDangNhap);
const xacThuc = require("./middleware/xacThuc");
// cấu hình điều hướng api
app.use("/CongTy", xacThuc,require("./routes/CongTy"));
app.use("/PhongBan",xacThuc, require("./routes/PhongBan"));
app.use("/ChucVu",xacThuc, require("./routes/ChucVu"));
app.use("/NhanVien",xacThuc, require("./routes/NhanVien"));
app.use("/PhanCongChucVu",xacThuc, require("./routes/PhanCongChucVu"));
app.use("/NhanVienChucVu",xacThuc, require("./routes/NhanVienChucVu"));
app.use("/TaiKhoan", xacThuc, require("./routes/TaiKhoan"));
app.use("/Auth", require("./routes/Auth"));


app.get("/", (req, res) => {
  res.json({ message: "HR Management API is running" });
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running...");
});