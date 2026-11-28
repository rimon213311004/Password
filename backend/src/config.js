require("dotenv").config();

const required = ["MONGODB_URI", "MONGODB_DB", "JWT_SECRET", "ENCRYPTION_KEY"];
for (const name of required) {
  if (!process.env[name]) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
}

  if (Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32) {
    throw new Error("JWT_SECRET must be at least 32 bytes long.");
  }

const encryptionKey = Buffer.from(process.env.ENCRYPTION_KEY, "base64");
if (encryptionKey.length !== 32) {
  throw new Error("ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
}

const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "";
const adminPassword = process.env.ADMIN_PASSWORD || "";
const minimumAdminPasswordBytes = process.env.NODE_ENV === "production" ? 16 : 9;
if (Boolean(adminEmail) !== Boolean(adminPassword)) {
  throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD to enable the admin account.");
}
if (adminEmail && (adminEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail) || Buffer.byteLength(adminPassword, "utf8") < minimumAdminPasswordBytes || Buffer.byteLength(adminPassword, "utf8") > 72)) {
  throw new Error(`ADMIN_EMAIL must be valid and ADMIN_PASSWORD must be ${minimumAdminPasswordBytes}-72 bytes long.`);
}

module.exports = {
  adminEmail,
  adminPassword,
  encryptionKey,
  jwtSecret: process.env.JWT_SECRET,
  mongoUri: process.env.MONGODB_URI,
  mongoDb: process.env.MONGODB_DB,
  port: Number(process.env.PORT || 4000),
  webOrigin: process.env.WEB_ORIGIN || "http://localhost:3000",
  webOrigins: (process.env.WEB_ORIGIN || "http://localhost:3000").split(",").map((origin) => origin.trim()).filter(Boolean),
  production: process.env.NODE_ENV === "production"
};
