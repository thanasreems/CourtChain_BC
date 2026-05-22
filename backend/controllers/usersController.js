const { readCollection, writeCollection, getNextId } = require("../models/store");

const getUsers = (_req, res) => {
  const users = readCollection("users");
  const sanitizedUsers = users.map(({ password, ...user }) => user);
  return res.status(200).json(sanitizedUsers);
};

const createUser = (req, res) => {
  const { name, email, password, role } = req.body;
  const users = readCollection("users");

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "Name, email, password, and role are required." });
  }

  if (users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ message: "A user with this email already exists." });
  }

  const newUser = {
    id: getNextId(users),
    name,
    email,
    password,
    role,
    walletAddress: ""
  };

  users.push(newUser);
  writeCollection("users", users);

  const { password: _password, ...safeUser } = newUser;
  return res.status(201).json({
    message: "User created successfully.",
    user: safeUser
  });
};

const updateUserRole = (req, res) => {
  const userId = Number(req.params.id);
  const { role, walletAddress } = req.body;
  const users = readCollection("users");
  const user = users.find((entry) => entry.id === userId);

  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  if (role) {
    user.role = role;
  }

  if (walletAddress !== undefined) {
    user.walletAddress = walletAddress;
  }

  writeCollection("users", users);

  const { password, ...safeUser } = user;
  return res.status(200).json({
    message: "User updated successfully.",
    user: safeUser
  });
};

const deleteUser = (req, res) => {
  const userId = Number(req.params.id);
  const users = readCollection("users");
  const userIndex = users.findIndex((entry) => entry.id === userId);

  if (userIndex === -1) {
    return res.status(404).json({ message: "User not found." });
  }

  const [deletedUser] = users.splice(userIndex, 1);
  writeCollection("users", users);

  const { password, ...safeUser } = deletedUser;
  return res.status(200).json({
    message: "User deleted successfully.",
    user: safeUser
  });
};

module.exports = {
  getUsers,
  createUser,
  updateUserRole,
  deleteUser
};
