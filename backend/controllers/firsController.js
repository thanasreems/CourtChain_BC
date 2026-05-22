const { readCollection, writeCollection, getNextId } = require("../models/store");

const createFir = (req, res) => {
  const { evidenceId, incidentTitle, incidentSummary, stationName, filedBy } = req.body;
  const firs = readCollection("firs");
  const evidence = readCollection("evidence");
  const numericEvidenceId = Number(evidenceId);
  const linkedEvidence = evidence.find((item) => item.id === numericEvidenceId);

  if (!numericEvidenceId || !incidentTitle || !incidentSummary || !stationName) {
    return res.status(400).json({ message: "Evidence, title, summary, and station name are required." });
  }

  if (!linkedEvidence) {
    return res.status(404).json({ message: "Linked evidence not found." });
  }

  if (!linkedEvidence.verified) {
    return res.status(400).json({ message: "Only verified evidence can be used to file an FIR." });
  }

  const existingFir = firs.find((item) => item.evidenceId === numericEvidenceId);
  if (existingFir) {
    return res.status(409).json({ message: "An FIR has already been filed for this evidence." });
  }

  const firNumber = `FIR-${new Date().getFullYear()}-${String(firs.length + 1).padStart(4, "0")}`;

  const newFir = {
    id: getNextId(firs),
    firNumber,
    evidenceId: numericEvidenceId,
    evidenceTitle: linkedEvidence.title,
    incidentTitle,
    incidentSummary,
    stationName,
    filedBy: filedBy || "Police Officer",
    status: "FIR Filed",
    createdAt: new Date().toISOString()
  };

  linkedEvidence.firFiled = true;
  linkedEvidence.firNumber = firNumber;
  linkedEvidence.status = "FIR Filed";

  firs.push(newFir);
  writeCollection("evidence", evidence);
  writeCollection("firs", firs);

  return res.status(201).json({
    message: "FIR filed successfully.",
    fir: newFir
  });
};

const getFirs = (_req, res) => {
  const firs = readCollection("firs");
  return res.status(200).json(firs);
};

module.exports = {
  createFir,
  getFirs
};
