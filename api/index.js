// Vercel runs the backend from here. `npm start` (server/index.js) is for ordinary Node hosts.
import { openDb } from '../server/db.js';
import { createApp } from '../server/app.js';

let ready;

export default async function handler(req, res) {
  try {
    ready ||= openDb().then(createApp);
    const app = await ready;
    return app(req, res);
  } catch (err) {
    ready = undefined; // try again on the next request
    console.error(err);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'The server is not ready.' }));
  }
}
