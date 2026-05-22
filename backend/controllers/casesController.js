const { readCollection, writeCollection, getNextId } = require("../models/store");

const createCase = (req, res) => {
  const { title, summary, evidenceIds, firId, lawyerName, lawyerNotes } = req.body;
  const cases = readCollection("cases");
  const evidence = readCollection("evidence");
  const firs = readCollection("firs");

  if (!title || !summary || !Array.isArray(evidenceIds) || evidenceIds.length === 0) {
    return res.status(400).json({ message: "Case title, summary, and evidence selection are required." });
  }

  const linkedEvidence = evidence.filter((item) => item.verified && evidenceIds.includes(item.id));
  const linkedFir = firId ? firs.find((item) => item.id === Number(firId)) : null;

  if (linkedEvidence.length === 0) {
    return res.status(400).json({ message: "Only verified evidence can be attached to a case." });
  }

  const newCase = {
    id: getNextId(cases),
    title,
    summary,
    evidenceIds,
    firId: linkedFir ? linkedFir.id : null,
    firNumber: linkedFir ? linkedFir.firNumber : "",
    lawyerName: lawyerName || "Lawyer",
    lawyerNotes: lawyerNotes || "",
    status: "Under Review",
    decision: "Pending",
    judgeRemarks: "",
    closed: false,
    createdAt: new Date().toISOString(),
    linkedEvidenceCount: linkedEvidence.length
  };

  cases.push(newCase);
  writeCollection("cases", cases);

  return res.status(201).json({
    message: "Case created successfully.",
    case: newCase
  });
};

const getCases = (_req, res) => {
  const cases = readCollection("cases");
  return res.status(200).json(cases);
};

const addVerdict = (req, res) => {
  const caseId = Number(req.params.id);
  const { decision, remarks, judgeName, closeCase } = req.body;
  const cases = readCollection("cases");
  const legalCase = cases.find((entry) => entry.id === caseId);

  if (!legalCase) {
    return res.status(404).json({ message: "Case not found." });
  }

  if (!decision) {
    return res.status(400).json({ message: "Decision is required." });
  }

  legalCase.decision = decision;
  legalCase.judgeRemarks = remarks || "";
  legalCase.judgeName = judgeName || "Judge";
  legalCase.closed = Boolean(closeCase);
  legalCase.status = legalCase.closed ? "Closed" : "Decision Recorded";
  legalCase.updatedAt = new Date().toISOString();
  writeCollection("cases", cases);

  return res.status(200).json({
    message: "Judge decision saved successfully.",
    case: legalCase
  });
};

module.exports = {
  createCase,
  getCases,
  addVerdict
};
