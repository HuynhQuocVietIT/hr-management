const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const db = require("./db");

// Phần 2: gõ từ đây
const THOI_GIAN_SONG = 1000 * 60 * 60 * 8; // 8 giờ
const khoSession = new MySQLStore({ expiration: THOI_GIAN_SONG }, db);
module.exports = session({
  name: "hr_sid",
  secret: process.env.SESSION_SECRET,
  store: khoSession,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: THOI_GIAN_SONG,
  },
});