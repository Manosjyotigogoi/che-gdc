import express from "express";
import cors from "cors";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;
const DATA_FILE = resolve(__dirname, "user.json");

app.use(cors());
app.use(express.json());

// Ensure user.json exists
if (!existsSync(DATA_FILE)) {
  writeFileSync(DATA_FILE, "[]", "utf-8");
}

// GET all submissions
app.get("/api/submissions", (_req, res) => {
  const data = JSON.parse(readFileSync(DATA_FILE, "utf-8"));
  res.json(data);
});

// POST a new submission
app.post("/api/submissions", (req, res) => {
  const { name, address, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email, and message are required." });
  }

  const data = JSON.parse(readFileSync(DATA_FILE, "utf-8"));
  const entry = {
    id: Date.now(),
    name: name.trim(),
    address: (address || "").trim(),
    email: email.trim(),
    message: message.trim(),
    submittedAt: new Date().toISOString(),
  };
  data.push(entry);
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");

  res.status(201).json({ success: true, entry });
});

app.listen(PORT, () => {
  console.log(`✅  API server running at http://localhost:${PORT}`);
});
