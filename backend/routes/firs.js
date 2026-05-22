const express = require("express");
const { createFir, getFirs } = require("../controllers/firsController");

const router = express.Router();

router.get("/", getFirs);
router.post("/", createFir);

module.exports = router;
