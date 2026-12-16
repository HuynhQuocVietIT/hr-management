const express = require("express");
const router = express.Router();
const db = require("../config/db");
const phanQuyen = require("../middleware/phanQuyen");
const crypto = require("node:crypto");
//GET  api lấy danh sách nhân viên
router.get("/", phanQuyen("EMP_VIEW"), async (req, res) => {
  try {
    // 1. Lấy nhân viên theo phạm vi
    let dieuKien = "";
    const thamSo = [];

    if (!req.phamVi.includes("ALL")) {
      // Không có công ty nào còn hiệu lực thì không thấy ai
      if (req.dsCongTy.length === 0) {
        return res.status(200).json({
          message: "Lấy danh sách nhân viên thành công",
          data: [],
        });
      }
      dieuKien = `WHERE (
        ID_NhanVien IN (
          SELECT nvcv.ID_NhanVien
          FROM NhanVien_ChucVu nvcv
          JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
          JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
          WHERE pb.ID_CongTy IN (?)
        )
        OR ID_NhanVien NOT IN (SELECT ID_NhanVien FROM NhanVien_ChucVu)
      )`;
      thamSo.push(req.dsCongTy);
    }
    // 1. Lấy toàn bộ nhân viên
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

    // 2. Lấy toàn bộ phân công chức vụ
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

    // 3. Gom chức vụ theo ID nhân viên
    const chucVuTheoNhanVien = new Map();

    for (const chucVu of danhSachChucVu) {
      const idNhanVien = chucVu.ID_NhanVien;

      if (!chucVuTheoNhanVien.has(idNhanVien)) {
        chucVuTheoNhanVien.set(idNhanVien, []);
      }

      chucVuTheoNhanVien.get(idNhanVien).push(chucVu);
    }

    // 4. Gắn danh sách chức vụ vào từng nhân viên
    const ketQua = nhanVien.map((nv) => ({
      ...nv,
      DanhSachChucVu: chucVuTheoNhanVien.get(nv.ID_NhanVien) || [],
    }));

    // 5. Trả kết quả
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

// GET api lấy chi tiết nhân viên theo id
router.get("/:id", phanQuyen("EMP_VIEW"), async (req, res) => {
  try {
    const inputid = Number(req.params.id);

    // 1. Kiểm tra ID nhân viên
    if (!Number.isSafeInteger(inputid) || inputid <= 0) {
      return res.status(400).json({
        message: "ID nhân viên không hợp lệ",
      });
    }

    // 2. Lấy thông tin nhân viên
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

    if (nhanVien.length === 0) {
      return res.status(404).json({
        message: "Không tìm thấy nhân viên",
      });
    }

    // 3. Lấy danh sách chức vụ của nhân viên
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

    // 4. Lấy danh sách thân nhân của nhân viên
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

    // 5. Trả kết quả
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
//PUT api câp nhật nhân viên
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

  // 1. Kiểm tra ID nhân viên
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID nhân viên không hợp lệ",
    });
  }

  // 2. Kiểm tra họ tên
  if (
    typeof inputHo_Ten !== "string" ||
    !inputHo_Ten.trim() ||
    inputHo_Ten.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Họ tên nhân viên không hợp lệ",
    });
  }

  // 3. Kiểm tra giới tính
  // Quy ước tạm: 0 = Nữ, 1 = Nam
  if (![0, 1].includes(inputGioi_Tinh)) {
    return res.status(400).json({
      message: "Giới tính không hợp lệ",
    });
  }

  // 4. Hàm kiểm tra ngày YYYY-MM-DD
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

  // 5. Kiểm tra ngày sinh và ngày vào làm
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

  // Lấy ngày hiện tại theo múi giờ Việt Nam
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

  // 6. Kiểm tra số điện thoại: VARCHAR(13)
  if (
    typeof inputSDT_NhanVien !== "string" ||
    !/^\+?[0-9]{9,12}$/.test(inputSDT_NhanVien.trim()) ||
    inputSDT_NhanVien.trim().length > 13
  ) {
    return res.status(400).json({
      message: "Số điện thoại nhân viên không hợp lệ",
    });
  }

  // 7. Kiểm tra email: VARCHAR(100)
  if (
    typeof inputEmail_NhanVien !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_NhanVien.trim()) ||
    inputEmail_NhanVien.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Email nhân viên không hợp lệ",
    });
  }

  // 8. Kiểm tra địa chỉ: VARCHAR(255)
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
    // 9. Kiểm tra nhân viên tồn tại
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

    // 10. Cập nhật thông tin cá nhân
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
//POST  api thêm nhân viên
router.post("/", phanQuyen("EMP_CREATE"), async (req, res) => {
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

  // 1. Kiểm tra họ tên
  if (
    typeof inputHo_Ten !== "string" ||
    !inputHo_Ten.trim() ||
    inputHo_Ten.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Họ tên nhân viên không hợp lệ",
    });
  }

  // 2. Kiểm tra giới tính
  // Tạm quy ước 0 = Nữ, 1 = Nam
  if (![0, 1].includes(inputGioi_Tinh)) {
    return res.status(400).json({
      message: "Giới tính không hợp lệ",
    });
  }

  // 3. Hàm kiểm tra ngày YYYY-MM-DD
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

  // 4. Kiểm tra ngày sinh
  if (!ngayHopLe(inputNgay_Sinh)) {
    return res.status(400).json({
      message: "Ngày sinh không hợp lệ",
    });
  }

  // 5. Kiểm tra ngày vào làm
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

  // 6. Kiểm tra số điện thoại
  if (
    typeof inputSDT_NhanVien !== "string" ||
    !/^\+?[0-9]{9,12}$/.test(inputSDT_NhanVien.trim()) ||
    inputSDT_NhanVien.trim().length > 13
  ) {
    return res.status(400).json({
      message: "Số điện thoại nhân viên không hợp lệ",
    });
  }

  // 7. Kiểm tra email
  if (
    typeof inputEmail_NhanVien !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail_NhanVien.trim()) ||
    inputEmail_NhanVien.trim().length > 100
  ) {
    return res.status(400).json({
      message: "Email nhân viên không hợp lệ",
    });
  }

  // 8. Kiểm tra địa chỉ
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

    // 9. Tạo mã nhân viên tạm
    const maTam = `T${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

    // 10. Thêm hồ sơ nhân viên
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

    // 11. Sinh mã nhân viên theo ID vừa tạo
    const maNhanVien = `NV${result.insertId}`;

    await connection.query(
      `UPDATE NhanVien
       SET Ma_NhanVien = ?
       WHERE ID_NhanVien = ?`,
      [maNhanVien, result.insertId],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Thêm nhân viên thành công",
      ID_NhanVien: result.insertId,
      Ma_NhanVien: maNhanVien,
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
//PATCH  api chuyển đổi trạng thái

router.patch("/trang-thai/:id", phanQuyen("EMP_STATUS"), async (req, res) => {
  const inputid = Number(req.params.id);
  const { inputTrang_Thai } = req.body ?? {};

  // 1. Kiểm tra dữ liệu đầu vào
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

    // 2. Kiểm tra và khóa nhân viên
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

    // 3. Nếu trạng thái không thay đổi
    if (nhanVien[0].Trang_Thai === inputTrang_Thai) {
      await connection.commit();

      return res.status(200).json({
        message: "Nhân viên đã ở trạng thái yêu cầu",
        ID_NhanVien: inputid,
        Trang_Thai: inputTrang_Thai,
      });
    }

    // 4. Nếu yêu cầu chuyển sang nghỉ việc
    if (inputTrang_Thai === 0) {
      // 4.1 Kiểm tra quan hệ quản lý hiện tại
      // và những quan hệ được lên lịch trong tương lai.
      // Kiểm tra cả hai vai trò:
      // - Người quản lý
      // - Người được quản lý
      // 1 bắt đầu từ hôm nay, 2 là đang chờ, và 0 la hết hiệu lực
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

      // 4.2 Nếu còn quan hệ quản lý thì từ chối
      if (quanHeQuanLy.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message:
            "Nhân viên còn quan hệ quản lý chưa xử lý. " +
            "Vui lòng kết thúc hoặc hủy quan hệ quản lý trước.",
          DanhSachQuanHeQuanLy: quanHeQuanLy,
        });
      }

      // 4.3 kiểm tra nhân viên có đang đảm nhiệm chức vụ hay không.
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

      // 4.4 Chuyển trạng thái nhân viên thành nghỉ việc
      await connection.query(
        `UPDATE NhanVien
         SET Trang_Thai = 0
         WHERE ID_NhanVien = ?`,
        [inputid],
      );

      // 4.5 Hoàn tất transaction
      await connection.commit();

      return res.status(200).json({
        message: "Chuyển nhân viên sang nghỉ việc thành công",
        ID_NhanVien: inputid,
        Ho_Ten: nhanVien[0].Ho_Ten,
        Trang_Thai: 0,
      });
    }

    // 5. Nhân viên quay lại làm việc
    // Không tự khôi phục chức vụ và quản lý cũ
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
