const { Router } = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const VaultEntry = require("../models/VaultEntry");
const requireAdmin = require("../middleware/require-admin");

const router = Router();
router.use(requireAdmin);

router.get("/users", async (req, res, next) => {
  try {
    const [users, entryCounts] = await Promise.all([
      User.find().select("email role createdAt").sort({ createdAt: -1 }).lean(),
      VaultEntry.aggregate([{ $group: { _id: "$userId", count: { $sum: 1 } } }])
    ]);
    const counts = new Map(entryCounts.map(({ _id, count }) => [String(_id), count]));
    return res.json({
      users: users.map(({ _id, email, role, createdAt }) => ({
        id: String(_id),
        email,
        role,
        createdAt,
        vaultEntryCount: counts.get(String(_id)) || 0
      }))
    });
  } catch (error) {
    return next(error);
  }
});

router.delete("/users/:id", async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "User not found." });
  }

  try {
    const user = await User.findById(req.params.id).select("role");
    if (!user) return res.status(404).json({ error: "User not found." });
    if (String(user._id) === req.userId) {
      return res.status(400).json({ error: "You cannot delete your own admin account." });
    }
    if (user.role === "admin") {
      return res.status(403).json({ error: "Admin accounts cannot be deleted here." });
    }

    await VaultEntry.deleteMany({ userId: user._id });
    const deletion = await User.deleteOne({ _id: user._id, role: "user" });
    if (!deletion.deletedCount) {
      return res.status(409).json({ error: "This account changed while it was being deleted. Refresh and try again." });
    }
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
