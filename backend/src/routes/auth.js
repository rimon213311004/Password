const { Router } = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { adminEmail, jwtSecret, production } = require("../config");
const requireAuth = require("../middleware/auth");

const router = Router();
const cookieOptions = {
  httpOnly: true,
  secure: production,
  sameSite: production ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000
};

function validCredentials(email, password) {
  return (
    typeof email === "string" &&
    email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    typeof password === "string" &&
    password.length >= 12 &&
    password.length <= 128 &&
    Buffer.byteLength(password, "utf8") <= 72
  );
}

function setSession(res, userId) {
  const token = jwt.sign({}, jwtSecret, { subject: String(userId), expiresIn: "7d" });
  res.cookie("vault_session", token, cookieOptions);
}

router.post("/register", async (req, res, next) => {
  const { email, password } = req.body;
  if (!validCredentials(email, password)) {
    return res.status(400).json({
      error: "Enter a valid email and a master password between 12 and 128 characters."
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.exists({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email: normalizedEmail, passwordHash });
    setSession(res, user._id);
    return res.status(201).json({ user: { email: user.email, role: user.role } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Enter your email and master password." });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const matches = user && (await bcrypt.compare(password, user.passwordHash));
    if (!matches) {
      return res.status(401).json({ error: "Email or master password is incorrect." });
    }
    setSession(res, user._id);
    return res.json({ user: { email: user.email, role: user.role } });
  } catch (error) {
    return next(error);
  }
});

router.post("/admin-login", async (req, res, next) => {
  if (!adminEmail) {
    return res.status(503).json({ error: "Admin sign-in is not configured on this server." });
  }

  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Enter the administrator email and password." });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const user = normalizedEmail === adminEmail ? await User.findOne({ email: adminEmail }) : null;
    const matches = user?.role === "admin" && (await bcrypt.compare(password, user.passwordHash));
    if (!matches) {
      return res.status(401).json({ error: "Administrator email or password is incorrect." });
    }
    setSession(res, user._id);
    return res.json({ user: { email: user.email, role: user.role } });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("vault_session", { ...cookieOptions, maxAge: undefined });
  return res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
