const bcrypt = require("bcryptjs");
const User = require("./models/User");
const { adminEmail, adminPassword } = require("./config");

async function ensureAdminAccount() {
  await User.updateMany({ role: { $exists: false } }, { $set: { role: "user" } });
  if (!adminEmail) return;

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await User.findOneAndUpdate(
    { email: adminEmail },
    { $set: { passwordHash, role: "admin" }, $setOnInsert: { email: adminEmail } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
}

module.exports = ensureAdminAccount;
