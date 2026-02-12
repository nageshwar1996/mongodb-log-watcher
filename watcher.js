import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// 1. Connect MongoDB
await mongoose.connect(process.env.MONGO_URI);
console.log("✅ MongoDB connected");

// 2. Flexible schema (important)
const eveLogSchema = new mongoose.Schema({}, { strict: false });

// 3. Model
const UserLog = mongoose.model("users", eveLogSchema);

// 4. Start watching
const changeStream = UserLog.watch([], {
  fullDocument: "updateLookup",
});

console.log("👀 Watching users collection...");

// 5. Listen changes
changeStream.on("change", (change) => {
  console.log("🔔 Change detected:", change.operationType);

  checkCollectionSize();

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

async function checkCollectionSize() {
  const db = mongoose.connection.db;

  const stats = await db.command({
    collStats: "users",
  });

  const sizeBytes = stats.size;
  const storageBytes = stats.storageSize;

  const sizeKB = (sizeBytes / 1024).toFixed(2);
  const sizeMB = (sizeBytes / (1024 * 1024)).toFixed(4);

  const storageKB = (storageBytes / 1024).toFixed(2);
  const storageMB = (storageBytes / (1024 * 1024)).toFixed(4);

  console.log("📦 Collection Stats:");
  console.log(`   Data Size: ${sizeBytes} B | ${sizeKB} KB | ${sizeMB} MB`);
  console.log(`   Storage Size: ${storageBytes} B | ${storageKB} KB | ${storageMB} MB`);
  console.log(`   Documents Count: ${stats.count}`);
  console.log(`   Avg Document Size: ${stats.avgObjSize} B`);

  // 50MB trigger
  if (sizeBytes >= 50 * 1024 * 1024) {
    console.log("🔥 Collection crossed 50MB");
    // trigger event here
  }
}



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
