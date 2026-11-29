
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const User = require("../models/User");

const router = express.Router();
const buckets = new Map();
function rateLimit(max = 8) {
  return (req, res, next) => {
    const key = `${req.path}:${req.ip}`;
    const now = Date.now(); const bucket = buckets.get(key) || { count: 0, until: now + 15 * 60 * 1000 };
    if (bucket.until <= now) { bucket.count = 0; bucket.until = now + 15 * 60 * 1000; }
    bucket.count += 1; buckets.set(key, bucket);
    if (bucket.count > max) return res.status(429).json({ message: "Too many attempts. Please wait a few minutes and try again." });
    next();
  };
}

// REGISTER USER
router.post("/register", rateLimit(5), async (req, res) => {
  try {
    const { fullName, username, email, password } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({
        message: "Please fill all required fields.",
      });
    }

    if (!/^[A-Za-z][A-Za-z0-9_.-]{2,23}$/.test(String(username).trim())) return res.status(400).json({ message: "Username must be 3–24 characters and begin with a letter." });
    if (!/^\S+@\S+\.\S+$/.test(String(email).trim())) return res.status(400).json({ message: "Enter a valid email address." });

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters.",
      });
    }

    const existingUser = await User.findOne({
      $or: [
        { email: email.trim().toLowerCase() },
        { username: username.trim().toLowerCase() },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email or username already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      fullName,
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role: process.env.ADMIN_EMAIL && email.trim().toLowerCase() === process.env.ADMIN_EMAIL.trim().toLowerCase() ? "admin" : "participant",
    });

    res.status(201).json({
      message: "Registration successful!",
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Registration failed.",
    });
  }
});

// LOGIN USER
router.post("/login", rateLimit(8), async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
  email: email.trim().toLowerCase()
});

if (!user) {
  return res.status(401).json({
    message: "Invalid email or password.",
  });
}

const isPasswordCorrect = await bcrypt.compare(
  password,
  user.password
);

if (!isPasswordCorrect) {
  return res.status(401).json({
    message: "Invalid email or password.",
  });
}

    if (user.disabled) return res.status(403).json({ message: "This account is disabled. Contact your MeetLite administrator." });
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        fullName: user.fullName,
        username: user.username,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    const refreshToken = jwt.sign({ id: user._id, type: "refresh" }, process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}:refresh`, { expiresIn: "14d" });
    user.refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    await user.save();
    res.cookie("meetliteRefresh", refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", path: "/api/auth", maxAge: 14 * 24 * 60 * 60 * 1000 });

    res.status(200).json({
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed.",
    });
  }
});

const getRefreshCookie = (req) => {
  const item = (req.headers.cookie || "").split(";").map((part) => part.trim()).find((part) => part.startsWith("meetliteRefresh="));
  return item ? decodeURIComponent(item.slice("meetliteRefresh=".length)) : "";
};

router.post("/refresh", async (req, res) => {
  try {
    const refreshToken = getRefreshCookie(req);
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}:refresh`);
    if (decoded.type !== "refresh") throw new Error("invalid refresh token");
    const user = await User.findById(decoded.id);
    const hash = crypto.createHash("sha256").update(refreshToken).digest("hex");
    if (!user?.refreshTokenHash || !crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(user.refreshTokenHash))) throw new Error("revoked refresh token");
    const accessToken = jwt.sign({ id: user._id, role: user.role, fullName: user.fullName, username: user.username }, process.env.JWT_SECRET, { expiresIn: "1d" });
    const nextRefresh = jwt.sign({ id: user._id, type: "refresh" }, process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}:refresh`, { expiresIn: "14d" });
    user.refreshTokenHash = crypto.createHash("sha256").update(nextRefresh).digest("hex"); await user.save();
    res.cookie("meetliteRefresh", nextRefresh, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", path: "/api/auth", maxAge: 14 * 24 * 60 * 60 * 1000 });
    res.json({ token: accessToken, user: { id: user._id, fullName: user.fullName, username: user.username, email: user.email, role: user.role, bio: user.bio, avatar: user.avatar } });
  } catch (error) { res.clearCookie("meetliteRefresh", { path: "/api/auth", sameSite: process.env.NODE_ENV === "production" ? "none" : "lax" }); res.status(401).json({ message: "Session expired. Please sign in again." }); }
});

router.post("/logout", async (req, res) => {
  try {
    const refreshToken = getRefreshCookie(req);
    if (refreshToken) { const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || `${process.env.JWT_SECRET}:refresh`); await User.updateOne({ _id: decoded.id }, { $set: { refreshTokenHash: null } }); }
  } catch (_) { /* Logout also works for expired sessions. */ }
  res.clearCookie("meetliteRefresh", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", path: "/api/auth" }); res.json({ message: "Signed out." });
});

router.post("/forgot-password", rateLimit(4), async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email });
  if (user && process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    const token = crypto.randomBytes(32).toString("hex");
    user.passwordResetHash = crypto.createHash("sha256").update(token).digest("hex"); user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000); await user.save();
    const base = String(process.env.FRONTEND_URL || "http://localhost:5173").split(",")[0].trim();
    const link = `${base}/reset-password?token=${token}`;
    const mail = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.MAIL_FROM, to: [user.email], subject: "Reset your MeetLite password", html: `<p>Use this link within 30 minutes to reset your password:</p><p><a href="${link}">Reset password</a></p>` }) });
    if (!mail.ok) return res.status(503).json({ message: "Reset email could not be sent. Check email service settings." });
  }
  res.json({ message: "If this address has an account and email delivery is configured, reset instructions are on the way." });
});

router.post("/reset-password", async (req, res) => {
  const { token, password } = req.body;
  if (typeof password !== "string" || password.length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters." });
  const hash = crypto.createHash("sha256").update(String(token || "")).digest("hex");
  const user = await User.findOne({ passwordResetHash: hash, passwordResetExpires: { $gt: new Date() } });
  if (!user) return res.status(400).json({ message: "This reset link is invalid or expired." });
  user.password = await bcrypt.hash(password, 10); user.passwordResetHash = null; user.passwordResetExpires = null; user.refreshTokenHash = null; await user.save();
  res.json({ message: "Password updated. Sign in with your new password." });
});

module.exports = router;
