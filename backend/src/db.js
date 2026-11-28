const mongoose = require("mongoose");
const { mongoDb, mongoUri } = require("./config");

async function connectDatabase() {
  await mongoose.connect(mongoUri, { dbName: mongoDb });
  console.log("Connected to MongoDB");
}

module.exports = connectDatabase;
