const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const fs = require("fs");

const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const evidenceRoutes = require("./routes/evidence");
const firRoutes = require("./routes/firs");
const caseRoutes = require("./routes/cases");

const app = express();
const PORT = 5000;
const uploadsDirectory = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadsDirectory)) {
  fs.mkdirSync(uploadsDirectory, { recursive: true });
}

app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use("/uploads", express.static(uploadsDirectory));

app.get("/", (_req, res) => {
  res.json({
    app: "JusticeChain API",
    message: "JusticeChain backend is running on port 5000."
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/evidence", evidenceRoutes);
app.use("/api/firs", firRoutes);
app.use("/api/cases", caseRoutes);

app.listen(PORT, () => {
  console.log(`JusticeChain backend server is running on http://localhost:${PORT}`);
});
