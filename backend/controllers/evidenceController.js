const { readCollection, writeCollection, getNextId } = require("../models/store");

const createEvidence = (req, res) => {
  const evidence = readCollection("evidence");
  const {
    title,
    description,
    type,
    walletAddress,
    blockchainTxHash,
    blockchainRecordId,
    uploadedBy,
    fileCategory,
    complaint,
    uploadSource,
    verified
  } = req.body;
  const uploadedFile = req.file;

  if (!title || !type) {
    return res.status(400).json({ message: "Evidence title and type are required." });
  }

  const newEvidence = {
    id: getNextId(evidence),
    title,
    description: description || "",
    type,
    complaint: complaint || "",
    walletAddress: walletAddress || "",
    blockchainTxHash: blockchainTxHash || "",
    blockchainRecordId: blockchainRecordId || null,
    uploadedBy: uploadedBy || "Unknown",
    uploadSource: uploadSource || "Citizen",
    fileCategory: fileCategory || type,
    fileName: uploadedFile ? uploadedFile.originalname : "",
    filePath: uploadedFile ? `/uploads/${uploadedFile.filename}` : "",
    fileMimeType: uploadedFile ? uploadedFile.mimetype : "",
    fileSize: uploadedFile ? uploadedFile.size : 0,
    status: verified === "true" ? "Verified" : "Submitted",
    verified: verified === "true",
    createdAt: new Date().toISOString()
  };

  evidence.push(newEvidence);
  writeCollection("evidence", evidence);

  return res.status(201).json({
    message: "Evidence saved successfully.",
    evidence: newEvidence
  });
};

const getEvidence = (_req, res) => {
  const evidence = readCollection("evidence");
  return res.status(200).json(evidence);
};

const verifyEvidence = (req, res) => {
  const evidenceId = Number(req.params.id);
  const { verifierName } = req.body;
  const evidence = readCollection("evidence");
  const item = evidence.find((entry) => entry.id === evidenceId);

  if (!item) {
    return res.status(404).json({ message: "Evidence not found." });
  }

  item.verified = true;
  item.status = "Verified";
  item.verifiedBy = verifierName || "Police";
  item.verifiedAt = new Date().toISOString();
  writeCollection("evidence", evidence);

  return res.status(200).json({
    message: "Evidence verified successfully.",
    evidence: item
  });
};

module.exports = {
  createEvidence,
  getEvidence,
  verifyEvidence
};
