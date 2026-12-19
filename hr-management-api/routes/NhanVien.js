const express = require("express");
const router = express.Router();
const db = require("../config/db");
const phanQuyen = require("../middleware/phanQuyen");
const crypto = require("node:crypto");
const bcrypt = require("bcrypt");

// Vai trò thấp nhất, gán mặc định cho tài khoản mới. Quyền của vai trò này nằm trong
// bảng VaiTro_Quyen với phạm vi OWN: chỉ xem và sửa hồ sơ của chính mình
const VAI_TRO_MAC_DINH = "NHAN_VIEN";
// Bỏ các ký tự dễ nhầm (0/O, 1/l/I) cho mật khẩu tạm
const KY_TU_MAT_KHAU = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function sinhMatKhauTam(doDai = 12) {
  let ketQua = "";
  for (let i = 0; i < doDai; i++) {
    ketQua += KY_TU_MAT_KHAU[crypto.randomInt(KY_TU_MAT_KHAU.length)];
  }
  return ketQua;
}

// Tạo tài khoản cho nhân viên vừa thêm và gán vai trò thấp nhất.
// Chạy trong CÙNG giao dịch với việc thêm nhân viên: lỗi thì hoàn tác cả hai.
// Trả { loi } nếu không tạo được, hoặc { tenDangNhap, matKhauTam } nếu thành công.
async function taoTaiKhoanChoNhanVien(connection, idNhanVien, trangThai, idNguoiCap) {
  // Tên đăng nhập theo mẫu nv01, nv02... (NV9 -> nv09)
  const tenDangNhap = "nv" + String(idNhanVien).padStart(2, "0");

  const [trung] = await connection.query(
    `SELECT 1 FROM TaiKhoan WHERE Ten_DangNhap = ?`,
    [tenDangNhap],
  );
  if (trung.length > 0) {
    return { loi: "Tên đăng nhập " + tenDangNhap + " đã tồn tại" };
  }

  const [vaiTro] = await connection.query(
    `SELECT ID_VaiTro FROM VaiTro WHERE Ma_VaiTro = ? AND Trang_Thai = 1`,
    [VAI_TRO_MAC_DINH],
  );
  if (vaiTro.length === 0) {
    return { loi: "Chưa cấu hình vai trò " + VAI_TRO_MAC_DINH };
  }

  // Mật khẩu tạm: băm bcrypt 10 vòng như các tài khoản có sẵn. Doi_MatKhau giữ mặc định 1 như các tài khoản có sẵn (hiện không bắt buộc đổi)
  const matKhauTam = sinhMatKhauTam();
  const hash = await bcrypt.hash(matKhauTam, 10);

  const [taiKhoan] = await connection.query(
    `INSERT INTO TaiKhoan (ID_NhanVien, Ten_DangNhap, MatKhau_hash, Doi_MatKhau, Trang_Thai)
     VALUES (?, ?, ?, 1, ?)`,
    [idNhanVien, tenDangNhap, hash, trangThai],
  );

  await connection.query(
    `INSERT INTO TaiKhoan_VaiTro (ID_TaiKhoan, ID_VaiTro, ID_NguoiCap)
     VALUES (?, ?, ?)`,
    [taiKhoan.insertId, vaiTro[0].ID_VaiTro, idNguoiCap],
  );

  return { tenDangNhap, matKhauTam };
}

// Nhân viên này có nằm trong phạm vi của người đang đăng nhập không?
async function trongPhamVi(req, idNhanVien) {
  if (req.phamVi.includes("ALL")) return true;
  // Dùng cho API GHI: chỉ ALL và COMPANY. DEPT và OWN không ghi qua hàm này
  // (OWN chỉ được sửa hồ sơ của chính mình, xử lý riêng trong PUT)
  if (req.dsCongTy.length === 0) return false;

  const [rows] = await db.query(
    `SELECT 1 FROM NhanVien
     WHERE ID_NhanVien = ?
       AND (
         ID_NhanVien IN (
           SELECT nvcv.ID_NhanVien
           FROM NhanVien_ChucVu nvcv
           JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
           JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
           WHERE pb.ID_CongTy IN (?)
         )
         OR ID_NhanVien NOT IN (SELECT ID_NhanVien FROM NhanVien_ChucVu)
       )`,
    [idNhanVien, req.dsCongTy],
  );
  return rows.length > 0;
}

// Điều kiện XEM nhân viên theo phạm vi (chỉ dùng cho GET; API ghi vẫn dùng trongPhamVi)
// Thỏa MỘT trong các đường: công ty, phòng ban, chính mình. Trả null nếu không có đường nào
function dieuKienXemNhanVien(req) {
  const cacDieuKien = [];
  const thamSo = [];

  // COMPANY: nhân viên thuộc công ty của mình, hoặc chưa có chức vụ nào
  if (req.dsCongTy.length > 0) {
    cacDieuKien.push(`(
      ID_NhanVien IN (
        SELECT nvcv.ID_NhanVien
        FROM NhanVien_ChucVu nvcv
        JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
        JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
        WHERE pb.ID_CongTy IN (?)
      )
      OR ID_NhanVien NOT IN (SELECT ID_NhanVien FROM NhanVien_ChucVu)
    )`);
    thamSo.push(req.dsCongTy);
  }

  // DEPT: nhân viên có chức vụ thuộc phòng ban trong cây của mình
  // (người chưa có chức vụ nào thì người DEPT không thấy)
  if (req.dsPhongBan.length > 0) {
    cacDieuKien.push(`ID_NhanVien IN (
      SELECT nvcv.ID_NhanVien
      FROM NhanVien_ChucVu nvcv
      JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
      WHERE cv.ID_PhongBan IN (?)
    )`);
    thamSo.push(req.dsPhongBan);
  }

  // OWN: chính hồ sơ của mình (ID lấy từ tài khoản trong DB, không lấy từ frontend)
  if (req.idNhanVien) {
    cacDieuKien.push("ID_NhanVien = ?");
    thamSo.push(req.idNhanVien);
  }

  if (cacDieuKien.length === 0) return null;

  return { sql: "(" + cacDieuKien.join(" OR ") + ")", thamSo };
}

// -------- API GET / : LẤY DANH SÁCH NHÂN VIÊN --------
router.get("/", phanQuyen("EMP_VIEW"), async (req, res) => {
  try {
    // Chuẩn bị điều kiện lọc theo phạm vi của người đăng nhập
    let dieuKien = "";
    const thamSo = [];

    if (!req.phamVi.includes("ALL")) {
      const xem = dieuKienXemNhanVien(req);

      // Không có đường nào để xem: trả danh sách trống
      if (!xem) {
        return res.status(200).json({
          message: "Lấy danh sách nhân viên thành công",
          data: [],
        });
      }
      dieuKien = "WHERE " + xem.sql;
      thamSo.push(...xem.thamSo);
    }
    // Lấy danh sách nhân viên (đã lọc theo phạm vi)
    const [nhanVien] = await db.query(
      `SELECT
          ID_NhanVien,
          Ma_NhanVien,
          Ho_Ten,
          Gioi_Tinh,
          Ngay_Sinh,
          SDT_NhanVien,
          Email_NhanVien,
          Dia_Chi,
          Ngay_VaoLam,
          Trang_Thai
              FROM NhanVien
       ${dieuKien}
       ORDER BY ID_NhanVien DESC`,
      thamSo,
    );

    // Lấy các phân công chức vụ kèm phòng ban, công ty và tình trạng
    const [danhSachChucVu] = await db.query(
      `SELECT
          NVCV.ID_NhanVien_ChucVu,
          NVCV.ID_NhanVien,

          CV.ID_ChucVu,
          CV.Ten_ChucVu,

          NVCV.La_Chinh,
          NVCV.Ngay_BatDau,
          NVCV.Ngay_KetThuc,
          NVCV.Trang_Thai,

          CASE
            WHEN NVCV.Trang_Thai = 0
              OR (
                NVCV.Ngay_KetThuc IS NOT NULL
                AND NVCV.Ngay_KetThuc < CURDATE()
              )
              THEN 0

            WHEN NVCV.Ngay_BatDau > CURDATE()
              THEN 2

            ELSE 1
          END AS Tinh_Trang,

          PB.ID_PhongBan,
          PB.Ten_PhongBan,

          CT.ID_CongTy,
          CT.Ten_CongTy

       FROM NhanVien_ChucVu NVCV

       JOIN ChucVu CV
         ON NVCV.ID_ChucVu = CV.ID_ChucVu

       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan

       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy

       ORDER BY
         NVCV.La_Chinh DESC,
         NVCV.Ngay_BatDau DESC,
         NVCV.ID_NhanVien_ChucVu DESC`,
    );

    // Gom chức vụ theo từng nhân viên
    const chucVuTheoNhanVien = new Map();

    for (const chucVu of danhSachChucVu) {
      const idNhanVien = chucVu.ID_NhanVien;

      if (!chucVuTheoNhanVien.has(idNhanVien)) {
        chucVuTheoNhanVien.set(idNhanVien, []);
      }

      chucVuTheoNhanVien.get(idNhanVien).push(chucVu);
    }

    // Gắn danh sách chức vụ vào từng nhân viên
    const ketQua = nhanVien.map((nv) => ({
      ...nv,
      DanhSachChucVu: chucVuTheoNhanVien.get(nv.ID_NhanVien) || [],
    }));

    // Trả danh sách về cho web
    return res.status(200).json({
      message: "Lấy danh sách nhân viên thành công",
      data: ketQua,
    });
  } catch (err) {
    console.error("Lỗi lấy danh sách nhân viên:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});

// -------- API GET /:id : LẤY CHI TIẾT NHÂN VIÊN --------
router.get("/:id", phanQuyen("EMP_VIEW"), async (req, res) => {
  try {
    const inputid = Number(req.params.id);

    // Kiểm tra id trên đường dẫn là số nguyên dương
    if (!Number.isSafeInteger(inputid) || inputid <= 0) {
      return res.status(400).json({
        message: "ID nhân viên không hợp lệ",
      });
    }

    // Kiểm tra nhân viên có thuộc phạm vi của người đăng nhập không
    // Ngoài phạm vi thì báo không tìm thấy, để không lộ người đó có tồn tại
    if (!req.phamVi.includes("ALL")) {
      const xem = dieuKienXemNhanVien(req);
      let thay = false;

      if (xem) {
        const [rows] = await db.query(
          `SELECT 1 FROM NhanVien WHERE ID_NhanVien = ? AND ${xem.sql}`,
          [inputid, ...xem.thamSo],
        );
        thay = rows.length > 0;
      }

      if (!thay) {
        return res.status(404).json({
          message: "Không tìm thấy nhân viên",
        });
      }
    }

    // Lấy hồ sơ nhân viên
    const [nhanVien] = await db.query(
      `SELECT
          ID_NhanVien,
          Ma_NhanVien,
          Ho_Ten,
          Gioi_Tinh,
          Ngay_Sinh,
          SDT_NhanVien,
          Email_NhanVien,
          Dia_Chi,
          Ngay_VaoLam,
          Trang_Thai
       FROM NhanVien
       WHERE ID_NhanVien = ?`,
      [inputid],
    );

    // Không có nhân viên này trong database
    if (nhanVien.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }

    // Lấy các chức vụ của nhân viên
    const [danhSachChucVu] = await db.query(
      `SELECT
          NVCV.ID_NhanVien_ChucVu,

          CV.ID_ChucVu,
          CV.Ten_ChucVu,

          NVCV.La_Chinh,
          NVCV.Ngay_BatDau,
          NVCV.Ngay_KetThuc,
          NVCV.Trang_Thai,

          CASE
            WHEN NVCV.Trang_Thai = 0
              OR (
                NVCV.Ngay_KetThuc IS NOT NULL
                AND NVCV.Ngay_KetThuc < CURDATE()
              )
              THEN 0

            WHEN NVCV.Ngay_BatDau > CURDATE()
              THEN 2

            ELSE 1
          END AS Tinh_Trang,

          PB.ID_PhongBan,
          PB.Ten_PhongBan,

          CT.ID_CongTy,
          CT.Ten_CongTy

       FROM NhanVien_ChucVu NVCV

       JOIN ChucVu CV
         ON NVCV.ID_ChucVu = CV.ID_ChucVu

       JOIN PhongBan PB
         ON CV.ID_PhongBan = PB.ID_PhongBan

       JOIN CongTy CT
         ON PB.ID_CongTy = CT.ID_CongTy

       WHERE NVCV.ID_NhanVien = ?

       ORDER BY
         NVCV.La_Chinh DESC,
         NVCV.Ngay_BatDau DESC,
         NVCV.ID_NhanVien_ChucVu DESC`,
      [inputid],
    );

    // Lấy thân nhân của nhân viên
    const [danhSachThanNhan] = await db.query(
      `SELECT
          ID_ThanNhan,
          Ho_Ten,
          Quan_He,
          Gioi_Tinh,
          Ngay_Sinh,
          SDT_ThanNhan,
          Phu_Thuoc,
          Phu_Thuoc_Tu,
          Phu_Thuoc_Den
       FROM ThanNhan
       WHERE ID_NhanVien = ?
       ORDER BY ID_ThanNhan`,
      [inputid],
    );

    // Trả chi tiết nhân viên về cho web
    return res.status(200).json({
      ...nhanVien[0],
      DanhSachChucVu: danhSachChucVu,
      DanhSachThanNhan: danhSachThanNhan,
    });
  } catch (err) {
    console.error("Lỗi lấy chi tiết nhân viên:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});

// -------- API PUT /:id : CẬP NHẬT NHÂN VIÊN --------
router.put("/:id", phanQuyen("EMP_UPDATE"), async (req, res) => {
  const inputid = Number(req.params.id);

  const {
    inputHo_Ten,
    inputGioi_Tinh,
    inputNgay_Sinh,
    inputSDT_NhanVien,
    inputEmail_NhanVien,
    inputDia_Chi,
    inputNgay_VaoLam,
  } = req.body;

  // Kiểm tra id trên đường dẫn là số nguyên dương
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID nhân viên không hợp lệ",
    });
  }

  // Kiểm tra họ tên: bắt buộc, tối đa 100 ký tự
  if (
    typeof inputHo_Ten !== "string" ||
    !inputHo_Ten.trim() ||
    inputHo_Ten.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Họ tên nhân viên không hợp lệ",
    });
  }

  // Kiểm tra giới tính: 0 = Nữ, 1 = Nam
  if (![0, 1].includes(inputGioi_Tinh)) {
    return res.status(400).json({
      message: "Giới tính không hợp lệ",
    });
  }

  // Hàm kiểm tra chuỗi ngày đúng dạng YYYY-MM-DD và là ngày có thật
  const ngayHopLe = (giaTri) => {
    if (typeof giaTri !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(giaTri)) {
      return false;
    }

    const ngay = new Date(`${giaTri}T00:00:00Z`);

    return (
      !Number.isNaN(ngay.getTime()) &&
      ngay.toISOString().slice(0, 10) === giaTri
    );
  };

  // Kiểm tra ngày sinh và ngày vào làm hợp lệ
  if (!ngayHopLe(inputNgay_Sinh)) {
    return res.status(400).json({
      message: "Ngày sinh không hợp lệ",
    });
  }

  if (!ngayHopLe(inputNgay_VaoLam)) {
    return res.status(400).json({
      message: "Ngày vào làm không hợp lệ",
    });
  }

  // Ngày hôm nay theo giờ Việt Nam, để so sánh
  const homNay = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  // Ngày sinh không được ở tương lai
  if (inputNgay_Sinh > homNay) {
    return res.status(400).json({
      message: "Ngày sinh không được lớn hơn ngày hiện tại",
    });
  }

  // Ngày vào làm không được trước ngày sinh
  if (inputNgay_VaoLam < inputNgay_Sinh) {
    return res.status(400).json({
      message: "Ngày vào làm không được trước ngày sinh",
    });
  }

  // Kiểm tra số điện thoại: 9 đến 12 số, có thể bắt đầu bằng +
  if (
    typeof inputSDT_NhanVien !== "string" ||
    !/^\+?[0-9]{9,12}$/.test(inputSDT_NhanVien.trim()) ||
    inputSDT_NhanVien.trim().length > 13
  ) {
    return res.status(400).json({
      message: "Số điện thoại nhân viên không hợp lệ",
    });
  }

  // Kiểm tra email đúng dạng, tối đa 100 ký tự
  if (
    typeof inputEmail_NhanVien !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_NhanVien.trim()) ||
    inputEmail_NhanVien.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Email nhân viên không hợp lệ",
    });
  }

  // Kiểm tra địa chỉ: bắt buộc, tối đa 255 ký tự
  if (
    typeof inputDia_Chi !== "string" ||
    !inputDia_Chi.trim() ||
    inputDia_Chi.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Địa chỉ không hợp lệ",
    });
  }

  try {
    // Kiểm tra nhân viên có tồn tại không
    const [nhanVien] = await db.query(
      `SELECT ID_NhanVien
       FROM NhanVien
       WHERE ID_NhanVien = ?`,
      [inputid],
    );
    if (nhanVien.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }

    // Được sửa khi thỏa MỘT trong hai: nhân viên thuộc phạm vi (ALL, COMPANY),
    // hoặc đó chính là hồ sơ của mình (OWN; req.idNhanVien lấy từ tài khoản trong DB)
    const theoPhamVi = await trongPhamVi(req, inputid);
    const laChinhMinh = req.idNhanVien === inputid;

    if (!theoPhamVi && !laChinhMinh) {
      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }

    // Chỉ sửa hồ sơ của chính mình (không có quyền theo phạm vi): không được đổi ngày vào làm
    if (!theoPhamVi) {
      await db.query(
        `UPDATE NhanVien
         SET Ho_Ten = ?,
             Gioi_Tinh = ?,
             Ngay_Sinh = ?,
             SDT_NhanVien = ?,
             Email_NhanVien = ?,
             Dia_Chi = ?
         WHERE ID_NhanVien = ?`,
        [
          inputHo_Ten.trim(),
          inputGioi_Tinh,
          inputNgay_Sinh,
          inputSDT_NhanVien.trim(),
          inputEmail_NhanVien.trim(),
          inputDia_Chi.trim(),
          inputid,
        ],
      );

      return res.status(200).json({
        message: "Cập nhật thông tin nhân viên thành công",
      });
    }

    // Cập nhật thông tin cá nhân
    await db.query(
      `UPDATE NhanVien
       SET Ho_Ten = ?,
           Gioi_Tinh = ?,
           Ngay_Sinh = ?,
           SDT_NhanVien = ?,
           Email_NhanVien = ?,
           Dia_Chi = ?,
           Ngay_VaoLam = ?
       WHERE ID_NhanVien = ?`,
      [
        inputHo_Ten.trim(),
        inputGioi_Tinh,
        inputNgay_Sinh,
        inputSDT_NhanVien.trim(),
        inputEmail_NhanVien.trim(),
        inputDia_Chi.trim(),
        inputNgay_VaoLam,
        inputid,
      ],
    );

    return res.status(200).json({
      message: "Cập nhật thông tin nhân viên thành công",
    });
  } catch (err) {
    console.error("Lỗi cập nhật nhân viên:", err);

    // Trùng số điện thoại hoặc email
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Số điện thoại hoặc email đã được sử dụng",
      });
    }

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});
// -------- API POST / : THÊM NHÂN VIÊN --------
router.post("/", phanQuyen("EMP_CREATE"), async (req, res) => {
  // Chỉ ALL và COMPANY được tạo nhân viên. DEPT và OWN chỉ xem (và OWN sửa hồ sơ mình)
  if (!req.phamVi.includes("ALL") && req.dsCongTy.length === 0) {
    return res.status(403).json({
      message: "Bạn không có quyền thực hiện",
    });
  }

  const {
    inputHo_Ten,
    inputGioi_Tinh,
    inputNgay_Sinh,
    inputSDT_NhanVien,
    inputEmail_NhanVien,
    inputDia_Chi,
    inputNgay_VaoLam,
    inputTrang_Thai,
  } = req.body;

  // Kiểm tra họ tên: chuỗi, không rỗng, tối đa 100 ký tự
  if (
    typeof inputHo_Ten !== "string" ||
    !inputHo_Ten.trim() ||
    inputHo_Ten.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Họ tên nhân viên không hợp lệ",
    });
  }

  // Kiểm tra giới tính: 0 = Nữ, 1 = Nam
  if (![0, 1].includes(inputGioi_Tinh)) {
    return res.status(400).json({
      message: "Giới tính không hợp lệ",
    });
  }

  // Hàm kiểm tra chuỗi ngày đúng dạng YYYY-MM-DD và là ngày có thật
  const ngayHopLe = (giaTri) => {
    if (typeof giaTri !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(giaTri)) {
      return false;
    }

    const ngay = new Date(`${giaTri}T00:00:00Z`);

    return (
      !Number.isNaN(ngay.getTime()) &&
      ngay.toISOString().slice(0, 10) === giaTri
    );
  };

  // Kiểm tra ngày sinh hợp lệ
  if (!ngayHopLe(inputNgay_Sinh)) {
    return res.status(400).json({
      message: "Ngày sinh không hợp lệ",
    });
  }

  // Kiểm tra ngày vào làm hợp lệ
  if (!ngayHopLe(inputNgay_VaoLam)) {
    return res.status(400).json({
      message: "Ngày vào làm không hợp lệ",
    });
  }

  // Ngày hiện tại theo múi giờ Việt Nam
  const homNay = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (inputNgay_Sinh > homNay) {
    return res.status(400).json({
      message: "Ngày sinh không được lớn hơn ngày hiện tại",
    });
  }

  if (inputNgay_VaoLam < inputNgay_Sinh) {
    return res.status(400).json({
      message: "Ngày vào làm không được trước ngày sinh",
    });
  }

  // Kiểm tra số điện thoại: 9–12 chữ số, có thể bắt đầu bằng +
  if (
    typeof inputSDT_NhanVien !== "string" ||
    !/^\+?[0-9]{9,12}$/.test(inputSDT_NhanVien.trim()) ||
    inputSDT_NhanVien.trim().length > 13
  ) {
    return res.status(400).json({
      message: "Số điện thoại nhân viên không hợp lệ",
    });
  }

  // Kiểm tra email đúng dạng, tối đa 100 ký tự
  if (
    typeof inputEmail_NhanVien !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_NhanVien.trim()) ||
    inputEmail_NhanVien.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Email nhân viên không hợp lệ",
    });
  }

  // Kiểm tra địa chỉ: không rỗng, tối đa 255 ký tự
  if (
    typeof inputDia_Chi !== "string" ||
    !inputDia_Chi.trim() ||
    inputDia_Chi.trim().length > 255
  ) {
    return res.status(400).json({
      message: "Địa chỉ không hợp lệ",
    });
  }

  // Kiểm tra trạng thái: 0 = Nghỉ việc, 1 = Đang làm
  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({
      message: "Trạng thái phải là 0 hoặc 1",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Tạo mã tạm (vì mã thật cần ID, mà ID chỉ có sau khi thêm)
    const maTam = `T${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

    // Thêm hồ sơ nhân viên vào bảng
    const [result] = await connection.query(
      `INSERT INTO NhanVien
       (
         Ma_NhanVien,
         Ho_Ten,
         Gioi_Tinh,
         Ngay_Sinh,
         SDT_NhanVien,
         Email_NhanVien,
         Dia_Chi,
         Ngay_VaoLam,
         Trang_Thai
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        maTam,
        inputHo_Ten.trim(),
        inputGioi_Tinh,
        inputNgay_Sinh,
        inputSDT_NhanVien.trim(),
        inputEmail_NhanVien.trim(),
        inputDia_Chi.trim(),
        inputNgay_VaoLam,
        inputTrang_Thai,
      ],
    );

    // Đổi mã tạm thành mã thật theo ID vừa tạo (NV + ID)
    const maNhanVien = `NV${result.insertId}`;

    await connection.query(
      `UPDATE NhanVien
       SET Ma_NhanVien = ?
       WHERE ID_NhanVien = ?`,
      [maNhanVien, result.insertId],
    );

    // Tạo tài khoản đăng nhập + gán vai trò thấp nhất (cùng giao dịch)
    const taiKhoan = await taoTaiKhoanChoNhanVien(
      connection,
      result.insertId,
      inputTrang_Thai,
      req.session.ID_TaiKhoan,
    );
    if (taiKhoan.loi) {
      await connection.rollback();
      return res.status(409).json({
        message: taiKhoan.loi,
      });
    }

    await connection.commit();

    // Mật khẩu tạm chỉ trả về đúng lần này, không lưu bản gốc và không ghi log
    return res.status(201).json({
      message: "Thêm nhân viên thành công",
      ID_NhanVien: result.insertId,
      Ma_NhanVien: maNhanVien,
      TaiKhoan: {
        Ten_DangNhap: taiKhoan.tenDangNhap,
        MatKhau_Tam: taiKhoan.matKhauTam,
        Vai_Tro: VAI_TRO_MAC_DINH,
      },
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi thêm nhân viên:", err);

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Số điện thoại hoặc email đã được sử dụng",
      });
    }

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});
// -------- API PATCH /trang-thai/:id : ĐỔI TRẠNG THÁI NHÂN VIÊN --------
router.patch("/trang-thai/:id", phanQuyen("EMP_STATUS"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputTrang_Thai } = req.body ?? {};

  // Kiểm tra ID và trạng thái gửi lên
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID nhân viên không hợp lệ",
    });
  }

  if (![0, 1].includes(inputTrang_Thai)) {
    return res.status(400).json({
      message: "Trạng thái phải là 0 hoặc 1",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Tìm nhân viên và khóa dòng để người khác không sửa cùng lúc
    const [nhanVien] = await connection.query(
      `SELECT ID_NhanVien, Ho_Ten, Trang_Thai
       FROM NhanVien
       WHERE ID_NhanVien = ?
       FOR UPDATE`,
      [inputid],
    );

    if (nhanVien.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }
    // Kiểm tra nhân viên có thuộc phạm vi công ty của người đăng nhập không
    if (!(await trongPhamVi(req, inputid))) {
      await connection.rollback();

      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }
    // Đã ở trạng thái yêu cầu thì không cần làm gì
    if (nhanVien[0].Trang_Thai === inputTrang_Thai) {
      await connection.commit();

      return res.status(200).json({
        message: "Nhân viên đã ở trạng thái yêu cầu",
        ID_NhanVien: inputid,
        Trang_Thai: inputTrang_Thai,
      });
    }

    // Trường hợp chuyển sang nghỉ việc
    if (inputTrang_Thai === 0) {
      // Tìm quan hệ quản lý còn hiệu lực hoặc sắp có hiệu lực,
      // cả khi là người quản lý lẫn người được quản lý
      // Tinh_Trang: 1 = đang hiệu lực, 2 = đang chờ
      const [quanHeQuanLy] = await connection.query(
        `SELECT
           ID_BanQuanLy,
           ID_NhanVien,
           ID_NguoiQuanLy,
           Loai_QuanLy,
           Ngay_BatDau,
           Ngay_KetThuc,
           CASE
             WHEN Ngay_BatDau > CURDATE() THEN 2
             ELSE 1
            
           END AS Tinh_Trang

         FROM BanQuanLy
         WHERE (
           ID_NguoiQuanLy = ?
           OR ID_NhanVien = ?
         )
         AND Trang_Thai = 1
         AND (
           Ngay_KetThuc IS NULL
           OR Ngay_KetThuc >= CURDATE()
         )
         FOR UPDATE`,
        [inputid, inputid],
      );

      // Còn quan hệ quản lý thì từ chối
      if (quanHeQuanLy.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message:
            "Nhân viên còn quan hệ quản lý chưa xử lý. " +
            "Vui lòng kết thúc hoặc hủy quan hệ quản lý trước.",
          DanhSachQuanHeQuanLy: quanHeQuanLy,
        });
      }

      // Tìm chức vụ đang đảm nhiệm hoặc chờ hiệu lực
      const [dangDamNhiem] = await connection.query(
        `SELECT
      nvcv.ID_NhanVien_ChucVu,
      nvcv.ID_NhanVien,
      nvcv.ID_ChucVu,
      cv.Ten_ChucVu,
      nvcv.La_Chinh,
      nvcv.Ngay_BatDau,
      nvcv.Ngay_KetThuc,
      CASE
        WHEN nvcv.Ngay_BatDau > CURDATE() THEN 2
        ELSE 1
      END AS Tinh_Trang
   FROM NhanVien_ChucVu nvcv
   JOIN ChucVu cv
     ON cv.ID_ChucVu = nvcv.ID_ChucVu
   WHERE nvcv.ID_NhanVien = ?
     AND nvcv.Trang_Thai = 1
     AND (
       nvcv.Ngay_KetThuc IS NULL
       OR nvcv.Ngay_KetThuc >= CURDATE()
     )
   FOR UPDATE`,
        [inputid],
      );

      if (dangDamNhiem.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message:
            "Nhân viên còn chức vụ đang đảm nhiệm hoặc chờ hiệu lực. " +
            "Vui lòng kết thúc hoặc hủy phân công trước khi nghỉ việc.",
          DanhSachChucVu: dangDamNhiem,
        });
      }

      // Không còn vướng gì thì chuyển sang nghỉ việc
      await connection.query(
        `UPDATE NhanVien
         SET Trang_Thai = 0
         WHERE ID_NhanVien = ?`,
        [inputid],
      );

      // Lưu thay đổi
      await connection.commit();

      return res.status(200).json({
        message: "Chuyển nhân viên sang nghỉ việc thành công",
        ID_NhanVien: inputid,
        Ho_Ten: nhanVien[0].Ho_Ten,
        Trang_Thai: 0,
      });
    }

    // Trường hợp quay lại làm việc (không tự khôi phục chức vụ và quản lý cũ)
    await connection.query(
      `UPDATE NhanVien
       SET Trang_Thai = 1
       WHERE ID_NhanVien = ?`,
      [inputid],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Chuyển nhân viên sang đang làm thành công",
      ID_NhanVien: inputid,
      Ho_Ten: nhanVien[0].Ho_Ten,
      Trang_Thai: 1,
    });
  } catch (err) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackErr) {
        console.error("Lỗi rollback:", rollbackErr);
      }
    }

    console.error("Lỗi cập nhật trạng thái nhân viên:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;
