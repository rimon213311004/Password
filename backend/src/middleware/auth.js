const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config");
const User = require("../models/User");

async function requireAuth(req, res, next) {
  const token = req.cookies.vault_session;
  if (!token) {
    return res.status(401).json({ error: "Please sign in to continue." });
  }

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please sign in again." });
  }

  try {
    const user = await User.findById(payload.sub).select("email role");
    if (!user) {
      return res.status(401).json({ error: "Please sign in to continue." });
    }
    req.userId = String(user._id);
    req.user = { email: user.email, role: user.role };
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = requireAuth;
