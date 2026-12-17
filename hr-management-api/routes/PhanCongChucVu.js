const express = require("express");
const db = require("../config/db");
const { randomBytes } = require("node:crypto");
const phanQuyen = require("../middleware/phanQuyen");

// Công ty này có nằm trong phạm vi của người đang đăng nhập không
async function trongPhamVi(req, idCongTy) {
  if (req.phamVi.includes("ALL")) return true;
  if (req.dsCongTy.length === 0) return false;
  return req.dsCongTy.includes(idCongTy);
}

// Nhân viên này có nằm trong phạm vi của người đang đăng nhập không
// (có chức vụ ở công ty mình, hoặc chưa có chức vụ nào)
async function nhanVienTrongPhamVi(req, idNhanVien) {
  if (req.phamVi.includes("ALL")) return true;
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
// Nhân viên này có XEM được chức vụ không (chỉ dùng cho GET; API ghi vẫn dùng nhanVienTrongPhamVi)
// Thỏa MỘT trong ba đường: ALL/COMPANY, chính mình (OWN), hoặc có chức vụ thuộc phòng ban của mình (DEPT)
async function xemDuocNhanVien(req, idNhanVien) {
  if (req.phamVi.includes("ALL")) return true;

  // OWN: chính hồ sơ của mình (req.idNhanVien lấy từ tài khoản trong DB)
  if (req.idNhanVien === idNhanVien) return true;

  // COMPANY: luật cũ (trả false nếu không có công ty nào)
  if (await nhanVienTrongPhamVi(req, idNhanVien)) return true;

  // DEPT: nhân viên có chức vụ thuộc phòng ban trong cây của mình
  if (req.dsPhongBan.length > 0) {
    const [rows] = await db.query(
      `SELECT 1
       FROM NhanVien_ChucVu nvcv
       JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
       WHERE nvcv.ID_NhanVien = ?
         AND cv.ID_PhongBan IN (?)
       LIMIT 1`,
      [idNhanVien, req.dsPhongBan],
    );
    if (rows.length > 0) return true;
  }

  return false;
}
// tạo router.
const router = express.Router();
// viết các api backend
//GET api lấy danh sách nhân viên

router.get("/", phanQuyen("ASN_CREATE"), async (req, res) => {
  try {
    let dieuKien = "";
    const thamSo = [];

    // Không phải ALL: chỉ thấy nhân viên thuộc công ty mình hoặc chưa có chức vụ nào
    if (!req.phamVi.includes("ALL")) {
      if (req.dsCongTy.length === 0) {
        return res.status(200).json({
          message: "Lấy danh sách nhân viên phục vụ bổ nhiệm thành công",
          DanhSachNhanVien: [],
        });
      }
      dieuKien = `AND (
        NV.ID_NhanVien IN (
          SELECT nvcv.ID_NhanVien
          FROM NhanVien_ChucVu nvcv
          JOIN ChucVu cv ON cv.ID_ChucVu = nvcv.ID_ChucVu
          JOIN PhongBan pb ON pb.ID_PhongBan = cv.ID_PhongBan
          WHERE pb.ID_CongTy IN (?)
        )
        OR NV.ID_NhanVien NOT IN (SELECT ID_NhanVien FROM NhanVien_ChucVu)
      )`;
      thamSo.push(req.dsCongTy);
    }

    // 1. Lấy danh sách nhân viên đang làm việc
    // và tính tình trạng bổ nhiệm của từng người
    const [danhSachNhanVien] = await db.query(
      `SELECT
          NV.ID_NhanVien,
          NV.Ma_NhanVien,
          NV.Ho_Ten,
          NV.Trang_Thai,

          CASE
            -- 1: Đang đảm nhiệm ít nhất một chức vụ
            WHEN EXISTS (
              SELECT 1
              FROM NhanVien_ChucVu NVCV
              WHERE NVCV.ID_NhanVien = NV.ID_NhanVien
                AND NVCV.Trang_Thai = 1
                AND NVCV.Ngay_BatDau <= CURDATE()
                AND (
                  NVCV.Ngay_KetThuc IS NULL
                  OR NVCV.Ngay_KetThuc >= CURDATE()
                )
            ) THEN 1

            -- 2: Có bổ nhiệm tương lai
            WHEN EXISTS (
              SELECT 1
              FROM NhanVien_ChucVu NVCV
              WHERE NVCV.ID_NhanVien = NV.ID_NhanVien
                AND NVCV.Trang_Thai = 1
                AND NVCV.Ngay_BatDau > CURDATE()
                AND (
                  NVCV.Ngay_KetThuc IS NULL
                  OR NVCV.Ngay_KetThuc >= NVCV.Ngay_BatDau
                )
            ) THEN 2

            -- 3: Đã từng được bổ nhiệm
            WHEN EXISTS (
              SELECT 1
              FROM NhanVien_ChucVu NVCV
              WHERE NVCV.ID_NhanVien = NV.ID_NhanVien
            ) THEN 3

            -- 0: Chưa từng được bổ nhiệm
            ELSE 0
          END AS Tinh_TrangBoNhiem

       FROM NhanVien NV
       WHERE NV.Trang_Thai = 1
       ${dieuKien}
       ORDER BY NV.ID_NhanVien DESC`,
      thamSo,
    );

    // 2. Trả kết quả
    return res.status(200).json({
      message: "Lấy danh sách nhân viên phục vụ bổ nhiệm thành công",
      DanhSachNhanVien: danhSachNhanVien,
    });
  } catch (err) {
    console.error("Lỗi lấy danh sách nhân viên để bổ nhiệm:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});

//GET api lấy danh sách chức vụ của nhân viên id.

router.get("/chuc-vu-nhan-vien/:id", phanQuyen("ASN_VIEW"), async (req, res) => {
  const inputid = Number(req.params.id);

  // 1. Kiểm tra ID nhân viên
  if (!Number.isSafeInteger(inputid) || inputid <= 0) {
    return res.status(400).json({
      message: "ID nhân viên không hợp lệ",
    });
  }

  try {
    // 2. Kiểm tra nhân viên tồn tại
    const [nhanVien] = await db.query(
      `SELECT ID_NhanVien, Ma_NhanVien, Ho_Ten, Trang_Thai
       FROM NhanVien
       WHERE ID_NhanVien = ?`,
      [inputid],
    );

    if (nhanVien.length === 0) {
      return res.status(404).json({
        message: "Nhân viên không tồn tại",
      });
    }

    // Nhân viên nằm ngoài phạm vi xem của người này: coi như không tồn tại
    if (!(await xemDuocNhanVien(req, inputid))) {
      return res.status(404).json({
        message: "Nhân viên không tồn tại",
      });
    }

    // 3. Lấy danh sách chức vụ của nhân viên
    const [danhSachChucVu] = await db.query(
      `SELECT
          NVCV.ID_NhanVien_ChucVu,
          NVCV.ID_ChucVu,
          CV.Ten_ChucVu,
          PB.ID_PhongBan,
          PB.Ten_PhongBan,
          CT.ID_CongTy,
          CT.Ten_CongTy,
          NVCV.La_Chinh,
          NVCV.Ngay_BatDau,
          NVCV.Ngay_KetThuc,
          NVCV.Trang_Thai,

          CASE
            WHEN NVCV.Trang_Thai = 0
              OR NVCV.Ngay_KetThuc < CURDATE()
              THEN 0

            WHEN NVCV.Ngay_BatDau > CURDATE()
              THEN 2

            ELSE 1
          END AS Tinh_Trang

       FROM NhanVien_ChucVu NVCV

       JOIN ChucVu CV
         ON CV.ID_ChucVu = NVCV.ID_ChucVu

       JOIN PhongBan PB
         ON PB.ID_PhongBan = CV.ID_PhongBan

       JOIN CongTy CT
         ON CT.ID_CongTy = PB.ID_CongTy

       WHERE NVCV.ID_NhanVien = ?

       ORDER BY
         CASE
           WHEN NVCV.Trang_Thai = 0
             OR NVCV.Ngay_KetThuc < CURDATE()
             THEN 2
           WHEN NVCV.Ngay_BatDau > CURDATE()
             THEN 1
           ELSE 0
         END,
         NVCV.La_Chinh DESC,
         NVCV.Ngay_BatDau DESC`,
      [inputid],
    );

    // 4. Trả kết quả
    return res.status(200).json({
      ID_NhanVien: nhanVien[0].ID_NhanVien,
      Ma_NhanVien: nhanVien[0].Ma_NhanVien,
      Ho_Ten: nhanVien[0].Ho_Ten,
      Trang_Thai: nhanVien[0].Trang_Thai,
      DanhSachChucVu: danhSachChucVu,
    });
  } catch (err) {
    console.error("Lỗi lấy chức vụ nhân viên:", err);

    return res.status(500).json({
      message: "Lỗi máy chủ",
    });
  }
});
// POST api thêm chức vụ cho nhân viên
router.post("/nhan-vien/:id", phanQuyen("ASN_CREATE"), async (req, res) => {
  const inputID_NhanVien = Number(req.params.id);

  const {
    inputID_CongTy,
    inputID_PhongBan,
    inputID_ChucVu,
    inputLa_Chinh,
    inputNgay_BatDau,
  } = req.body ?? {};

  // let vì bên dưới sẽ đổi "" thành null (sau khi đã kiểm tra xong).
  let { inputNgay_KetThuc } = req.body ?? {};

  // ===== 1. KIỂM TRA DỮ LIỆU ĐẦU VÀO =====

  if (!Number.isSafeInteger(inputID_CongTy) || inputID_CongTy <= 0) {
    return res.status(400).json({
      message: "ID Công Ty Không hợp lệ.",
    });
  }

  if (!Number.isSafeInteger(inputID_PhongBan) || inputID_PhongBan <= 0) {
    return res.status(400).json({
      message: "ID Phòng Ban Không hợp lệ.",
    });
  }

  if (!Number.isSafeInteger(inputID_NhanVien) || inputID_NhanVien <= 0) {
    return res.status(400).json({
      message: "ID nhân viên không hợp lệ",
    });
  }

  if (!Number.isSafeInteger(inputID_ChucVu) || inputID_ChucVu <= 0) {
    return res.status(400).json({
      message: "ID chức vụ không hợp lệ",
    });
  }

  if (inputLa_Chinh !== 0 && inputLa_Chinh !== 1) {
    return res.status(400).json({
      message: "La_Chinh phải bằng 0 hoặc 1",
    });
  }

  // Kiểm tra ngày theo định dạng YYYY-MM-DD,
  // đồng thời loại bỏ ngày không tồn tại.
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

  // Quy ước: frontend luôn gửi đủ trường, ô trống gửi "".
  // Chỉ có 2 trường hợp: "" (chưa nhập) hoặc phải đúng YYYY-MM-DD.
  // null, undefined, false, số, "  " ... đều thuộc nhóm "khác rỗng" -> 400.

  // Ngày bắt đầu: bắt buộc.
  if (inputNgay_BatDau === "") {
    return res.status(400).json({
      message: "Ngày bắt đầu là bắt buộc.",
    });
  }

  if (!ngayHopLe(inputNgay_BatDau)) {
    return res.status(400).json({
      message: "Ngày bắt đầu không hợp lệ. Yêu cầu YYYY-MM-DD",
    });
  }

  // Ngày kết thúc: "" là vô thời hạn. Kiểm tra TRƯỚC khi đổi "" thành null.
  if (inputNgay_KetThuc !== "" && !ngayHopLe(inputNgay_KetThuc)) {
    return res.status(400).json({
      message: "Ngày kết thúc phải để trống hoặc đúng định dạng YYYY-MM-DD",
    });
  }

  // Từ dòng này trở xuống inputNgay_KetThuc chỉ là null hoặc chuỗi ngày hợp lệ.
  if (inputNgay_KetThuc === "") inputNgay_KetThuc = null;

  if (inputNgay_KetThuc !== null && inputNgay_KetThuc < inputNgay_BatDau) {
    return res.status(400).json({
      message: "Ngày kết thúc không được trước ngày bắt đầu",
    });
  }

  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // ===== 2. KIỂM TRA NHÂN VIÊN =====

    // Khóa bản ghi nhân viên. Mọi API thay đổi
    // phân công của nhân viên phải dùng cùng
    // quy ước khóa để tránh tranh chấp.
    const [nhanVien] = await connection.query(
      `SELECT
          ID_NhanVien,
          Ma_NhanVien,
          Ho_Ten,
          DATE_FORMAT(
            Ngay_VaoLam, '%Y-%m-%d'
          ) AS Ngay_VaoLam,
          Trang_Thai
       FROM NhanVien
       WHERE ID_NhanVien = ?
       FOR UPDATE`,
      [inputID_NhanVien],
    );

    if (nhanVien.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Nhân viên không tồn tại",
      });
    }

    // 2a. Nhân viên nằm ngoài phạm vi của người này: coi như không tồn tại
    if (!(await nhanVienTrongPhamVi(req, inputID_NhanVien))) {
      await connection.rollback();

      return res.status(404).json({
        message: "Nhân viên không tồn tại",
      });
    }

    const nv = nhanVien[0];

    if (nv.Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Nhân viên không còn làm việc. Không thể bổ nhiệm.",
      });
    }

    if (inputNgay_BatDau < nv.Ngay_VaoLam) {
      await connection.rollback();

      return res.status(400).json({
        message:
          "Ngày bắt đầu bổ nhiệm không được trước ngày vào làm của nhân viên",
      });
    }

    // ===== 3. CẢNH BÁO NẾU BỔ NHIỆM XA HƠN 1 NĂM =====

    // Đây chỉ là cảnh báo, KHÔNG từ chối INSERT.
    const [kiemTraCanhBao] = await connection.query(
      `SELECT
          CASE
            WHEN ? > DATE_ADD(
              CURDATE(), INTERVAL 1 YEAR
            )
            THEN 1
            ELSE 0
          END AS CanhBao`,
      [inputNgay_BatDau],
    );

    const canhBaoBoNhiem = kiemTraCanhBao[0].CanhBao === 1;

    // ===== 4. KIỂM TRA CHỨC VỤ =====
    const [chucVu] = await connection.query(
      `SELECT
          ID_ChucVu,
          ID_PhongBan,
          Ten_ChucVu,
          Trang_Thai
       FROM ChucVu
       WHERE ID_ChucVu = ?
       FOR SHARE`,
      [inputID_ChucVu],
    );

    if (chucVu.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Chức vụ không tồn tại",
      });
    }

    const cv = chucVu[0];

    if (cv.Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Chức vụ đã ngừng hoạt động",
      });
    }

    // 4b. Chức vụ có thuộc đúng phòng ban client gửi không.
    // Phòng ban thật lấy từ DB. Không tin dữ liệu client.
    if (cv.ID_PhongBan !== inputID_PhongBan) {
      await connection.rollback();

      return res.status(422).json({
        message: "Chức vụ không thuộc phòng ban đã chọn. Vui lòng chọn lại.",
      });
    }

    // ===== 5. KIỂM TRA PHÒNG BAN =====
    const [phongBan] = await connection.query(
      `SELECT
          ID_PhongBan,
          ID_CongTy,
          Ten_PhongBan,
          Trang_Thai
       FROM PhongBan
       WHERE ID_PhongBan = ?
       FOR SHARE`,
      [cv.ID_PhongBan],
    );

    if (phongBan.length === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Phòng ban của chức vụ không tồn tại",
      });
    }

    const pb = phongBan[0];

    if (pb.Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Phòng ban đã ngừng hoạt động",
      });
    }

    // 5b. Phòng ban có thuộc đúng công ty client gửi không.
    if (pb.ID_CongTy !== inputID_CongTy) {
      await connection.rollback();

      return res.status(422).json({
        message: "Phòng ban không thuộc công ty đã chọn. Vui lòng chọn lại.",
      });
    }

    // 5c. Công ty đích (đọc từ DB) nằm ngoài phạm vi: coi như không tồn tại
    if (!(await trongPhamVi(req, pb.ID_CongTy))) {
      await connection.rollback();

      return res.status(404).json({
        message: "Công ty không tồn tại",
      });
    }

    // ===== 6. KIỂM TRA CÔNG TY =====
    const [congTy] = await connection.query(
      `SELECT
          ID_CongTy,
          Ten_CongTy,
          Trang_Thai
       FROM CongTy
       WHERE ID_CongTy = ?
       FOR SHARE`,
      [pb.ID_CongTy],
    );

    if (congTy.length === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "Công ty của chức vụ không tồn tại",
      });
    }

    const ct = congTy[0];

    if (ct.Trang_Thai !== 1) {
      await connection.rollback();

      return res.status(409).json({
        message: "Công ty đã ngừng hoạt động",
      });
    }

    // ===== 7. KIỂM TRA TRÙNG CÙNG CHỨC VỤ =====

    // Khoảng thời gian dùng hai đầu mút bao gồm.
    // NULL tại ngày kết thúc nghĩa là vô thời hạn.
    const [trungChucVu] = await connection.query(
      `SELECT ID_NhanVien_ChucVu
       FROM NhanVien_ChucVu
       WHERE ID_NhanVien = ?
         AND ID_ChucVu = ?
         AND Trang_Thai = 1
         AND (
           Ngay_KetThuc IS NULL
           OR Ngay_KetThuc >= ?
         )
         AND (
           ? IS NULL
           OR Ngay_BatDau <= ?
         )
       LIMIT 1`,
      [
        inputID_NhanVien,
        inputID_ChucVu,
        inputNgay_BatDau,
        inputNgay_KetThuc,
        inputNgay_KetThuc,
      ],
    );

    if (trungChucVu.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        message:
          "Nhân viên đã được phân công chức vụ này trong khoảng thời gian chồng lấn. Vui lòng nhập lại thời gian.",
      });
    }

    // ===== 8. BỔ NHIỆM CHỨC VỤ CHÍNH =====

    if (inputLa_Chinh === 1) {
      // Không cho phép hai chức vụ chính chồng lấn.
      const [chinhChongLan] = await connection.query(
        `SELECT
            ID_NhanVien_ChucVu,
            Ngay_BatDau,
            Ngay_KetThuc
         FROM NhanVien_ChucVu
         WHERE ID_NhanVien = ?
           AND La_Chinh = 1
           AND Trang_Thai = 1
           AND (
             Ngay_KetThuc IS NULL
             OR Ngay_KetThuc >= ?
           )
           AND (
             ? IS NULL
             OR Ngay_BatDau <= ?
           )
         LIMIT 1`,
        [
          inputID_NhanVien,
          inputNgay_BatDau,
          inputNgay_KetThuc,
          inputNgay_KetThuc,
        ],
      );

      if (chinhChongLan.length > 0) {
        await connection.rollback();

        return res.status(409).json({
          message:
            "Nhân viên đã có chức vụ chính trong khoảng thời gian này. Không được bổ nhiệm chức vụ chính chồng lấn.",
        });
      }
    }

    // ===== 9. BỔ NHIỆM CHỨC VỤ KIÊM NHIỆM =====
    if (inputLa_Chinh === 0) {
      // Chức vụ chính phải bao phủ toàn bộ
      // khoảng thời gian kiêm nhiệm.
      //
      // Kiêm nhiệm vô thời hạn chỉ hợp lệ
      // khi chức vụ chính cũng vô thời hạn.
      const [chinhPhuHop] = await connection.query(
        `SELECT
            NVCV.ID_NhanVien_ChucVu,
            NVCV.Ngay_BatDau,
            NVCV.Ngay_KetThuc,
            PB.ID_PhongBan,
            PB.Ten_PhongBan,
            PB.ID_CongTy
         FROM NhanVien_ChucVu NVCV
         JOIN ChucVu CV ON CV.ID_ChucVu = NVCV.ID_ChucVu
         JOIN PhongBan PB ON PB.ID_PhongBan = CV.ID_PhongBan
         WHERE NVCV.ID_NhanVien = ?
           AND NVCV.La_Chinh = 1
           AND NVCV.Trang_Thai = 1
           AND NVCV.Ngay_BatDau <= ?
           AND (
             NVCV.Ngay_KetThuc IS NULL
             OR (
               ? IS NOT NULL
               AND NVCV.Ngay_KetThuc >= ?
             )
           )
         LIMIT 1`,
        [
          inputID_NhanVien,
          inputNgay_BatDau,
          inputNgay_KetThuc,
          inputNgay_KetThuc,
        ],
      );

      if (chinhPhuHop.length === 0) {
        const [dsChinh] = await connection.query(
          `SELECT
              ID_NhanVien_ChucVu,
              DATE_FORMAT(
                Ngay_BatDau, '%Y-%m-%d'
              ) AS Ngay_BatDau,
              DATE_FORMAT(
                Ngay_KetThuc, '%Y-%m-%d'
              ) AS Ngay_KetThuc
           FROM NhanVien_ChucVu
           WHERE ID_NhanVien = ?
             AND La_Chinh = 1
             AND Trang_Thai = 1
           ORDER BY Ngay_BatDau DESC`,
          [inputID_NhanVien],
        );

        await connection.rollback();

        if (dsChinh.length === 0) {
          return res.status(409).json({
            message:
              "Nhân viên chưa có chức vụ chính. Vui lòng bổ nhiệm chức vụ chính trước.",
          });
        }

        const chinhGanNhat = dsChinh.find(
          (item) => item.Ngay_BatDau <= inputNgay_BatDau,
        );

        if (!chinhGanNhat) {
          return res.status(409).json({
            message:
              "Ngày bắt đầu kiêm nhiệm nằm trước thời gian chức vụ chính. Vui lòng nhập lại ngày bắt đầu.",
            DanhSachChucVuChinh: dsChinh,
          });
        }

        if (inputNgay_KetThuc === null && chinhGanNhat.Ngay_KetThuc !== null) {
          return res.status(409).json({
            message:
              "Không thể kiêm nhiệm vô thời hạn khi chức vụ chính có ngày kết thúc. Vui lòng nhập ngày kết thúc kiêm nhiệm.",
            ChucVuChinh: chinhGanNhat,
          });
        }

        return res.status(409).json({
          message:
            "Thời gian kiêm nhiệm vượt ngoài khoảng thời gian chức vụ chính. Vui lòng nhập lại ngày bắt đầu hoặc ngày kết thúc.",
          ChucVuChinh: chinhGanNhat,
        });
      }

      // 9b. Kiêm nhiệm phải cùng công ty và cùng phòng ban
      // với chức vụ chính trong khoảng thời gian đó.
      const chinh = chinhPhuHop[0];

      if (chinh.ID_CongTy !== pb.ID_CongTy) {
        await connection.rollback();

        return res.status(422).json({
          message: "Không được kiêm nhiệm chức vụ ở công ty khác với chức vụ chính.",
        });
      }

      if (chinh.ID_PhongBan !== pb.ID_PhongBan) {
        await connection.rollback();

        return res.status(422).json({
          message: `Không được kiêm nhiệm chức vụ ở phòng ban khác. Chức vụ chính đang thuộc phòng ban "${chinh.Ten_PhongBan}".`,
        });
      }
    }

    // ===== 10. INSERT PHÂN CÔNG CHỨC VỤ =====
    const [result] = await connection.query(
      `INSERT INTO NhanVien_ChucVu
       (
         ID_NhanVien,
         ID_ChucVu,
         La_Chinh,
         Ngay_BatDau,
         Ngay_KetThuc,
         Trang_Thai
       )
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        inputID_NhanVien,
        inputID_ChucVu,
        inputLa_Chinh,
        inputNgay_BatDau,
        inputNgay_KetThuc,
      ],
    );

    await connection.commit();

    // ===== 11. TRẢ RESPONSE CHO FRONTEND =====

    return res.status(201).json({
      message: "Bổ nhiệm chức vụ thành công",

      Canh_Bao: canhBaoBoNhiem,

      Noi_DungCanhBao: canhBaoBoNhiem
        ? "Ngày bắt đầu bổ nhiệm cách hiện tại hơn 1 năm. Phân công đã được lưu thành công, vui lòng kiểm tra lại kế hoạch nhân sự."
        : null,

      PhanCong: {
        ID_NhanVien_ChucVu: result.insertId,
        ID_NhanVien: inputID_NhanVien,
        Ma_NhanVien: nv.Ma_NhanVien,
        Ho_Ten: nv.Ho_Ten,

        ID_ChucVu: cv.ID_ChucVu,
        Ten_ChucVu: cv.Ten_ChucVu,

        ID_PhongBan: pb.ID_PhongBan,
        Ten_PhongBan: pb.Ten_PhongBan,

        ID_CongTy: ct.ID_CongTy,
        Ten_CongTy: ct.Ten_CongTy,

        La_Chinh: inputLa_Chinh,
        Ngay_BatDau: inputNgay_BatDau,
        Ngay_KetThuc: inputNgay_KetThuc,
        Trang_Thai: 1,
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

    console.error("Lỗi bổ nhiệm chức vụ:", err);

    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Phân công vi phạm ràng buộc trùng dữ liệu",
      });
    }

    if (
      err.code === "ER_LOCK_DEADLOCK" ||
      err.code === "ER_LOCK_WAIT_TIMEOUT"
    ) {
      return res.status(409).json({
        message: "Dữ liệu đang được cập nhật đồng thời. Vui lòng thử lại.",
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
module.exports = router;
