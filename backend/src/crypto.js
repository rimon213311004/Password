const { createCipheriv, createDecipheriv, createHmac, randomBytes } = require("node:crypto");
const { encryptionKey } = require("./config");

function scorePassword(password) {
  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^a-zA-Z0-9]/.test(password)
  ].filter(Boolean).length;
  let score = Number(password.length >= 12) + Number(password.length >= 16) +
    Number(classes >= 3) + Number(classes === 4);
  if (/^(.)\1+$/.test(password) || /^(password|qwerty|letmein|welcome|admin|123456)/i.test(password)) {
    score = 0;
  }
  return Math.min(score, 4);
}

function fingerprintPassword(password) {
  const fingerprintKey = createHmac("sha256", encryptionKey)
    .update("vaultly/password-fingerprint")
    .digest();
  return createHmac("sha256", fingerprintKey).update(password, "utf8").digest("hex");
}

function encryptPassword(password) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  return {
    encryptedPassword: encrypted.toString("base64"),
    passwordIv: iv.toString("base64"),
    passwordTag: cipher.getAuthTag().toString("base64"),
    strengthScore: scorePassword(password),
    passwordFingerprint: fingerprintPassword(password)
  };
}

function decryptPassword(entry) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey,
    Buffer.from(entry.passwordIv, "base64")
  );
  decipher.setAuthTag(Buffer.from(entry.passwordTag, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(entry.encryptedPassword, "base64")),
    decipher.final()
  ]).toString("utf8");
}

module.exports = { decryptPassword, encryptPassword, fingerprintPassword, scorePassword };
