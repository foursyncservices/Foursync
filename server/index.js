import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { openDb } from './db.js';
import { createApp } from './app.js';

const db = await openDb();
const app = createApp(db);

// In production this one server also serves the built website.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const [{ n }] = await db.query('select count(*)::int as n from users');
const port = Number(process.env.PORT) || 3001;
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
  if (!n) console.log('No sign-ins yet. Stop the server and run: npm run create-admin');
});
