const { Router } = require("express");
const VaultEntry = require("../models/VaultEntry");
const { decryptPassword, encryptPassword } = require("../crypto");

const router = Router();
const fields = ["title", "username", "website", "category", "notes"];

function validEntry(body, needsPassword, partial = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  if (partial && Object.keys(body).length === 0) return false;
  if ((!partial || body.title !== undefined) &&
      (typeof body.title !== "string" || !body.title.trim() || body.title.length > 100)) return false;
  if (needsPassword && (typeof body.password !== "string" || !body.password || body.password.length > 4096)) return false;
  if (body.password !== undefined &&
      (typeof body.password !== "string" || !body.password || body.password.length > 4096)) return false;
  if (body.isFavorite !== undefined && typeof body.isFavorite !== "boolean") return false;
  const maxLengths = { username: 200, website: 500, category: 40, notes: 2000 };
  return fields.slice(1).every((field) => (
    body[field] === undefined ||
    (typeof body[field] === "string" && body[field].length <= maxLengths[field])
  )) && (partial ? Object.keys(body).every((key) => [...fields, "password", "isFavorite"].includes(key)) : true);
}

function safeEntry(entry) {
  return {
    id: String(entry._id),
    title: entry.title,
    username: entry.username,
    website: entry.website,
    category: entry.category,
    notes: entry.notes,
    isFavorite: entry.isFavorite || false,
    strengthScore: Number.isInteger(entry.strengthScore) ? entry.strengthScore : null,
    createdAt: entry.createdAt,
    updatedAt: entry.updatedAt
  };
}

router.get("/", async (req, res, next) => {
  try {
    const entries = await VaultEntry.find({ userId: req.userId })
      .select("+passwordFingerprint")
      .sort({ updatedAt: -1 })
      .lean();
    const fingerprintCounts = new Map();
    for (const entry of entries) {
      if (entry.passwordFingerprint) {
        fingerprintCounts.set(
          entry.passwordFingerprint,
          (fingerprintCounts.get(entry.passwordFingerprint) || 0) + 1
        );
      }
    }
    return res.json({
      entries: entries.map((entry) => ({
        ...safeEntry(entry),
        isReused: Boolean(entry.passwordFingerprint && fingerprintCounts.get(entry.passwordFingerprint) > 1)
      }))
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (req, res, next) => {
  if (!validEntry(req.body, true)) {
    return res.status(400).json({ error: "Add a title and password, and check that all fields are valid." });
  }
  try {
    const entry = await VaultEntry.create({
      userId: req.userId,
      ...Object.fromEntries(fields.map((field) => [field, req.body[field]?.trim() || (field === "category" ? "Personal" : "")])),
      isFavorite: req.body.isFavorite === true,
      ...encryptPassword(req.body.password)
    });
    return res.status(201).json({ entry: safeEntry(entry) });
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/reveal", async (req, res, next) => {
  try {
    const entry = await VaultEntry.findOne({ _id: req.params.id, userId: req.userId });
    if (!entry) return res.status(404).json({ error: "Password entry not found." });
    return res.json({ password: decryptPassword(entry) });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ error: "Password entry not found." });
    return next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  if (!validEntry(req.body, false, true)) {
    return res.status(400).json({ error: "Check that all fields are valid." });
  }
  try {
    const updates = Object.fromEntries(
      fields.filter((field) => req.body[field] !== undefined).map((field) => [field, req.body[field].trim()])
    );
    if (req.body.isFavorite !== undefined) updates.isFavorite = req.body.isFavorite;
    if (req.body.password !== undefined) {
      Object.assign(updates, encryptPassword(req.body.password));
    }
    const entry = await VaultEntry.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      updates,
      { new: true, runValidators: true }
    );
    if (!entry) return res.status(404).json({ error: "Password entry not found." });
    return res.json({ entry: safeEntry(entry) });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ error: "Password entry not found." });
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const entry = await VaultEntry.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!entry) return res.status(404).json({ error: "Password entry not found." });
    return res.json({ ok: true });
  } catch (error) {
    if (error.name === "CastError") return res.status(404).json({ error: "Password entry not found." });
    return next(error);
  }
});

module.exports = router;
