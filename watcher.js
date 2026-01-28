import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// 1. Connect MongoDB
await mongoose.connect(process.env.MONGO_URI);
console.log("✅ MongoDB connected");

// 2. Flexible schema (important)
const eveLogSchema = new mongoose.Schema({}, { strict: false });

// 3. Model
const EveLog = mongoose.model("users", eveLogSchema);

// 4. Start watching
const changeStream = EveLog.watch([], {
  fullDocument: "updateLookup",
});

console.log("👀 Watching users collection...");

// 5. Listen changes
changeStream.on("change", (change) => {
  console.log("🔔 Change detected:", change.operationType);

  // INSERT
  if (change.operationType === "insert") {
    console.log("🟢 INSERTED DATA:");
    console.log(change.fullDocument);
  }

  // UPDATE
  if (change.operationType === "update") {
    console.log("🟡 UPDATED DATA:");
    console.log(change.fullDocument);
  }

  // DELETE
  if (change.operationType === "delete") {
    console.log("🔴 DELETED ID:");
    console.log(change.documentKey._id);
  }
});

// 6. Handle errors
changeStream.on("error", (err) => {
  console.error("❌ Change Stream Error:", err);
  process.exit(1);
});

// 7. Keep process alive
process.on("SIGINT", async () => {
  console.log("🛑 Closing watcher...");
  await mongoose.disconnect();
  process.exit(0);
});
