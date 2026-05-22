const express = require("express");
const { getUsers, createUser, updateUserRole, deleteUser } = require("../controllers/usersController");

const router = express.Router();

router.get("/", getUsers);
router.post("/", createUser);
router.put("/:id", updateUserRole);
router.delete("/:id", deleteUser);

module.exports = router;
