const express = require("express");
const { createCase, getCases, addVerdict } = require("../controllers/casesController");

const router = express.Router();

router.get("/", getCases);
router.post("/", createCase);
router.put("/:id/verdict", addVerdict);

module.exports = router;
