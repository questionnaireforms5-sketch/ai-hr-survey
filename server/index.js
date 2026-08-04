const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const RESP_FILE = path.join(DATA_DIR, 'responses.json');

app.use(cors());
app.use(express.json());

async function ensureDataFile() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.access(RESP_FILE);
  } catch (e) {
    await fs.writeFile(RESP_FILE, '[]', 'utf8');
  }
}

app.post('/api/responses', async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'invalid payload' });
    await ensureDataFile();
    const raw = await fs.readFile(RESP_FILE, 'utf8');
    const arr = JSON.parse(raw || '[]');
    arr.push(payload);
    await fs.writeFile(RESP_FILE, JSON.stringify(arr, null, 2), 'utf8');
    res.status(201).json({ status: 'ok' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.get('/api/responses', async (req, res) => {
  try {
    await ensureDataFile();
    const raw = await fs.readFile(RESP_FILE, 'utf8');
    const arr = JSON.parse(raw || '[]');
    res.json(arr);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/validate', (req, res) => {
  const token = req.body && req.body.token;
  if (!token) return res.status(400).json({ error: 'missing token' });
  if (process.env.ADMIN_TOKEN && token === process.env.ADMIN_TOKEN) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ ok: false });
});

// Serve static site from the repository root (helpful for local testing)
app.use(express.static(path.join(__dirname, '..')));

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
