const mongoose = require("mongoose");

const vaultEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    username: { type: String, default: "", maxlength: 200 },
    website: { type: String, default: "", maxlength: 500 },
    category: { type: String, default: "Personal", maxlength: 40 },
    notes: { type: String, default: "", maxlength: 2000 },
    isFavorite: { type: Boolean, default: false },
    strengthScore: { type: Number, min: 0, max: 4, default: null },
    passwordFingerprint: { type: String, select: false },
    encryptedPassword: { type: String, required: true },
    passwordIv: { type: String, required: true },
    passwordTag: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("VaultEntry", vaultEntrySchema);
