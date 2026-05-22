const { readCollection, writeCollection, getNextId } = require("../models/store");

const register = (req, res) => {
  const { name, email, password, role } = req.body;
  const users = readCollection("users");

  if (!name || !email || !password || !role) {
    return res.status(400).json({ message: "All registration fields are required." });
  }

  const existingUser = users.find((user) => user.email.toLowerCase() === email.toLowerCase());

  if (existingUser) {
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

  return res.status(201).json({
    message: "Registration successful.",
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      walletAddress: newUser.walletAddress
    }
  });
};

const login = (req, res) => {
  const { email, password } = req.body;
  const users = readCollection("users");

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const user = users.find(
    (entry) => entry.email.toLowerCase() === email.toLowerCase() && entry.password === password
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  return res.status(200).json({
    message: "Login successful.",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      walletAddress: user.walletAddress
    }
  });
};

module.exports = {
  register,
  login
};
