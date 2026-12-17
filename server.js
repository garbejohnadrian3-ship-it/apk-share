const express = require("express");
const multer = require("multer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "current.json");
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use(express.static(path.join(__dirname, "public")));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, _file, cb) => cb(null, crypto.randomBytes(16).toString("hex") + ".apk")
});
const upload = multer({
  storage,
  limits: { fileSize: 300 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = path.extname(file.originalname).toLowerCase() === ".apk";
    cb(ok ? null : new Error("Please upload an .apk file only."), ok);
  }
});

function readCurrent() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { return null; }
}
function writeCurrent(value) {
  fs.writeFileSync(DB_FILE, JSON.stringify(value, null, 2));
}
function clearExpired() {
  const item = readCurrent();
  if (item && Date.now() >= item.expiresAt) {
    try { fs.unlinkSync(path.join(UPLOAD_DIR, item.storedName)); } catch {}
    try { fs.unlinkSync(DB_FILE); } catch {}
    return true;
  }
  return false;
}

app.get("/api/status", (_req, res) => {
  clearExpired();
  const item = readCurrent();
  if (!item) return res.json({ uploaded: false });
  res.json({
    uploaded: true,
    filename: item.originalName,
    expiresAt: item.expiresAt,
    downloadUrl: `/d/${item.token}`
  });
});

app.post("/api/upload", upload.single("apk"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Choose an APK file first." });
  const previous = readCurrent();
  if (previous) {
    try { fs.unlinkSync(path.join(UPLOAD_DIR, previous.storedName)); } catch {}
  }
  const token = crypto.randomBytes(24).toString("hex");
  const item = {
    token,
    storedName: req.file.filename,
    originalName: path.basename(req.file.originalname),
    expiresAt: Date.now() + ONE_DAY_MS
  };
  writeCurrent(item);
  res.json({ success: true, filename: item.originalName, expiresAt: item.expiresAt, downloadUrl: `/d/${token}` });
});

app.get("/d/:token", (req, res) => {
  clearExpired();
  const item = readCurrent();
  if (!item || item.token !== req.params.token) {
    return res.status(404).sendFile(path.join(__dirname, "public", "expired.html"));
  }
  const filePath = path.join(UPLOAD_DIR, item.storedName);
  if (!fs.existsSync(filePath)) return res.status(404).sendFile(path.join(__dirname, "public", "expired.html"));
  res.download(filePath, item.originalName);
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "File is too large. Maximum size is 300 MB." });
  }
  res.status(400).json({ error: err.message || "Upload failed." });
});

app.listen(PORT, () => console.log(`APK SHARE running on port ${PORT}`));
