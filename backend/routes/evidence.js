const express = require("express");
const multer = require("multer");
const path = require("path");
const { createEvidence, getEvidence, verifyEvidence } = require("../controllers/evidenceController");

const router = express.Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const sanitizedName = file.originalname.replace(/\s+/g, "-");
    cb(null, `${uniqueSuffix}-${sanitizedName}`);
  }
});

const fileFilter = (_req, file, cb) => {
  const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/webm",
    "audio/mpeg",
    "audio/wav",
    "audio/webm",
    "application/pdf"
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
    return;
  }

  cb(new Error("Only image, video, audio, and PDF files are allowed."));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024
  }
});

router.get("/", getEvidence);
router.post("/", upload.single("evidenceFile"), createEvidence);
router.put("/:id/verify", verifyEvidence);

module.exports = router;
