require("dotenv").config();

const express = require("express");
const cors = require("cors");
const phienDangNhap = require("./config/session");
const app = express();

app.use(cors());
app.use(express.json());
app.use(phienDangNhap);
// cấu hình điều hướng api
app.use("/CongTy", require("./routes/CongTy"));
app.use("/PhongBan", require("./routes/PhongBan"));
app.use("/ChucVu", require("./routes/ChucVu"));
app.use("/NhanVien", require("./routes/NhanVien"));
app.use("/PhanCongChucVu", require("./routes/PhanCongChucVu"));
app.use("/NhanVienChucVu", require("./routes/NhanVienChucVu"));
app.use("/Auth", require("./routes/Auth"));


app.get("/", (req, res) => {
  res.json({ message: "HR Management API is running" });
});

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running...");
});