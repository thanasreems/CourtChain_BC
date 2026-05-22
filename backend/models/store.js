const fs = require("fs");
const path = require("path");

const dataDirectory = path.join(__dirname, "..", "data");

const files = {
  users: path.join(dataDirectory, "users.json"),
  evidence: path.join(dataDirectory, "evidence.json"),
  firs: path.join(dataDirectory, "firs.json"),
  cases: path.join(dataDirectory, "cases.json")
};

const defaultData = {
  users: [
    {
      id: 1,
      name: "System Admin",
      email: "admin@justicechain.local",
      password: "admin123",
      role: "Admin",
      walletAddress: ""
    }
  ],
  evidence: [],
  firs: [],
  cases: []
};

function ensureDataFiles() {
  if (!fs.existsSync(dataDirectory)) {
    fs.mkdirSync(dataDirectory, { recursive: true });
  }

  Object.entries(files).forEach(([key, filePath]) => {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultData[key], null, 2));
    }
  });
}

function readCollection(name) {
  ensureDataFiles();
  const raw = fs.readFileSync(files[name], "utf-8");
  return JSON.parse(raw || "[]");
}

function writeCollection(name, data) {
  ensureDataFiles();
  fs.writeFileSync(files[name], JSON.stringify(data, null, 2));
}

function getNextId(collection) {
  return collection.length === 0 ? 1 : Math.max(...collection.map((item) => Number(item.id) || 0)) + 1;
}

ensureDataFiles();

module.exports = {
  readCollection,
  writeCollection,
  getNextId
};
