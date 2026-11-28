const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const connectDatabase = require("./db");
const { port, webOrigins } = require("./config");
const requireAuth = require("./middleware/auth");
const authRoutes = require("./routes/auth");
const vaultRoutes = require("./routes/vault");
const adminRoutes = require("./routes/admin");
const ensureAdminAccount = require("./ensure-admin");

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: webOrigins, credentials: true }));
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please try again later." }
});

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/admin-login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/vault", requireAuth, vaultRoutes);
app.use("/api/admin", requireAuth, adminRoutes);
app.use((req, res) => res.status(404).json({ error: "Not found." }));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  return res.status(500).json({ error: "A server error occurred. Please try again." });
});

connectDatabase()
  .then(ensureAdminAccount)
  .then(() => app.listen(port, "0.0.0.0", () => console.log(`Vaultly API listening on port ${port}`)))
  .catch((error) => {
    console.error("Could not connect to MongoDB:", error.message);
    process.exitCode = 1;
  });
