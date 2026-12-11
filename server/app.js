import express from 'express';
import { login, logout, requireRole, hashPassword, ROLES, MIN_PASSWORD } from './auth.js';

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const STATUSES = ['new', 'quoted', 'confirmed', 'done', 'cancelled'];

class Bad extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const str = (v, label, max = 200, required = false) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new Bad(`${label} is required.`);
  if (s.length > max) throw new Bad(`${label} is too long.`);
  return s;
};
const num = (v, label, max = 1e7) => {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) throw new Bad(`${label} must be a number from 0 to ${max}.`);
  return n;
};
const list = (v, label, max = 50) => {
  if (!Array.isArray(v) || v.length > max) throw new Bad(`${label} must be a list of up to ${max}.`);
  return v;
};

function cleanPrice(p) {
  if (p?.type === 'area') {
    return { type: 'area', low: num(p.low, 'Low rate'), high: num(p.high, 'High rate'), min: num(p.min, 'Minimum charge') };
  }
  return { type: 'flat', text: str(p?.text, 'Price text', 80, true), hint: str(p?.hint, 'Price note', 300) };
}

function cleanService(b) {
  const items = list(b.items, 'Sub-categories', 40).map((i) => str(i, 'Sub-category', 80)).filter(Boolean);
  return {
    title: str(b.title, 'Name', 80, true),
    tag: str(b.tag, 'Label', 40),
    short: str(b.short, 'Description', 400, true),
    items: [...new Set(items)],
    price: cleanPrice(b.price),
    visible: b.visible !== false,
  };
}

const CONTENT = {
  contact: (v) => Object.fromEntries(
    ['phone', 'phoneLink', 'email', 'address', 'hours', 'offer'].map((k) => [k, str(v?.[k], k, 200, k !== 'offer')]),
  ),
  faqs: (v) => list(v, 'Questions').map((f) => ({ q: str(f?.q, 'Question', 200, true), a: str(f?.a, 'Answer', 1000, true) })),
  testimonials: (v) => list(v, 'Client comments').map((t) => ({
    quote: str(t?.quote, 'Comment', 600, true), name: str(t?.name, 'Name', 80, true), role: str(t?.role, 'Role', 120),
  })),
  stats: (v) => list(v, 'Figures', 8).map((s) => ({ value: str(s?.value, 'Figure', 20, true), label: str(s?.label, 'Label', 60, true) })),
  discounts: (v) => Object.fromEntries(
    ['One-time', 'Monthly', 'Fortnightly', 'Weekly'].map((k) => [k, num(v?.[k] ?? 0, `${k} discount`, 0.9)]),
  ),
};

// Small in-memory limiter: `max` requests per `minutes` for each visitor address.
function limit(max, minutes) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < minutes * 60000);
    if (recent.length >= max) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    hits.set(req.ip, [...recent, now]);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop spreadsheets running cell text as a formula
  return `"${s.replace(/"/g, '""')}"`;
};
const serviceText = (s) => s.map((x) => `${x.title}: ${x.items.join(', ') || 'not specified'}`).join(' | ');

export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY || process.env.VERCEL) app.set('trust proxy', 1);

  const api = express.Router();
  // Express 4 does not catch rejected promises by itself.
  const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const auth = (...roles) => h(requireRole(db, ...roles));
  const log = (req, action) => db.query('insert into audit_log (who,action) values ($1,$2)', [req.user.email, action]);

  api.use((req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    // A form on another site cannot send JSON without permission, which blocks cross-site requests.
    if (!['GET', 'HEAD'].includes(req.method) && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send JSON.' });
    }
    next();
  });
  api.use(express.json({ limit: '100kb' }));

  const siteData = async (all) => {
    const services = await db.query(`select * from services ${all ? '' : 'where visible'} order by position, title`);
    const content = Object.fromEntries((await db.query('select key,value from content')).map((r) => [r.key, r.value]));
    return { services, ...content };
  };

  /* ---------- public ---------- */
  api.get('/site', h(async (req, res) => res.json(await siteData(false))));

  api.post('/bookings', limit(10, 15), h(async (req, res) => {
    const b = req.body || {};
    if (b._hp) return res.status(201).json({ ok: true }); // honeypot
    const known = await db.query('select id,title,items from services where visible order by position');
    const wanted = list(b.services, 'Services', 20);
    const services = known.flatMap((s) => {
      const w = wanted.find((x) => x?.id === s.id);
      return w ? [{ id: s.id, title: s.title, items: s.items.filter((i) => Array.isArray(w.items) && w.items.includes(i)) }] : [];
    });
    if (!services.length) throw new Bad('Choose at least one service.');
    const email = str(b.email, 'Email', 200, true);
    if (!EMAIL_RE.test(email)) throw new Bad('Enter a valid email.');
    await db.query(
      `insert into bookings (company,name,email,phone,address,size,frequency,preferred_date,preferred_time,notes,services)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        str(b.company, 'Company', 200, true), str(b.name, 'Name', 200, true), email, str(b.phone, 'Phone', 40, true),
        str(b.address, 'Address', 400, true), str(b.size, 'Size', 20), str(b.frequency, 'Frequency', 40),
        str(b.date, 'Date', 20), str(b.time, 'Time', 40), str(b.notes, 'Notes', 3000), JSON.stringify(services),
      ],
    );
    res.status(201).json({ ok: true });
  }));

  /* ---------- sign in ---------- */
  api.post('/auth/login', limit(20, 15), h(async (req, res) => {
    const r = await login(db, res, str(req.body.email, 'Email', 200, true), str(req.body.password, 'Password', 200, true));
    res.status(r.status || 200).json(r.error ? { error: r.error } : r.user);
  }));
  api.post('/auth/logout', h(async (req, res) => { await logout(db, req, res); res.json({ ok: true }); }));
  api.get('/auth/me', auth(), (req, res) => res.json(req.user));

  /* ---------- bookings ---------- */
  api.get('/admin/bookings', auth('bookings'), h(async (req, res) => {
    res.json(await db.query('select * from bookings order by created_at desc, id desc limit 1000'));
  }));
  api.get('/admin/bookings.csv', auth('bookings'), h(async (req, res) => {
    const rows = await db.query('select * from bookings order by created_at desc, id desc');
    const head = ['Received', 'Status', 'Company', 'Contact', 'Email', 'Phone', 'Address', 'Services', 'Size (sq ft)', 'Frequency', 'Preferred date', 'Preferred time', 'Notes'];
    const lines = rows.map((r) => [
      new Date(r.created_at).toISOString().slice(0, 10), r.status, r.company, r.name, r.email, r.phone, r.address,
      serviceText(r.services), r.size, r.frequency, r.preferred_date, r.preferred_time, r.notes,
    ]);
    res.type('text/csv').attachment('bookings.csv');
    res.send(`﻿${[head, ...lines].map((l) => l.map(csvCell).join(',')).join('\r\n')}`);
  }));
  const bookingId = (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > 2e9) throw new Bad('Booking not found.', 404);
    return id;
  };
  api.get('/admin/bookings/:id/notes', auth('bookings'), h(async (req, res) => {
    res.json(await db.query('select * from booking_notes where booking_id=$1 order by id', [bookingId(req)]));
  }));
  api.post('/admin/bookings/:id/notes', auth('bookings'), h(async (req, res) => {
    const id = bookingId(req);
    if (!(await db.query('select 1 from bookings where id=$1', [id])).length) throw new Bad('Booking not found.', 404);
    await db.query('insert into booking_notes (booking_id,author,body) values ($1,$2,$3)', [id, req.user.name, str(req.body.body, 'Note', 2000, true)]);
    res.status(201).json({ ok: true });
  }));
  api.patch('/admin/bookings/:id', auth('bookings'), h(async (req, res) => {
    const id = bookingId(req);
    if (!STATUSES.includes(req.body.status)) throw new Bad('Unknown status.');
    const rows = await db.query('update bookings set status=$1 where id=$2 returning id', [req.body.status, id]);
    if (!rows.length) throw new Bad('Booking not found.', 404);
    await log(req, `Booking #${id} marked ${req.body.status}`);
    res.json({ ok: true });
  }));

  /* ---------- website ---------- */
  api.get('/admin/site', auth('editor'), h(async (req, res) => res.json(await siteData(true))));

  api.post('/admin/services', auth('admin'), h(async (req, res) => {
    const s = cleanService(req.body);
    const id = s.title.toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!id) throw new Bad('Use letters or numbers in the name.');
    if ((await db.query('select 1 from services where id=$1', [id])).length) throw new Bad('A service with this name already exists.');
    await db.query(
      `insert into services (id,title,tag,short,items,price,visible,position)
       values ($1,$2,$3,$4,$5,$6,$7,(select coalesce(max(position),-1)+1 from services))`,
      [id, s.title, s.tag, s.short, JSON.stringify(s.items), JSON.stringify(s.price), s.visible],
    );
    await log(req, `Added service "${s.title}"`);
    res.status(201).json({ id });
  }));
  api.put('/admin/services/:id', auth('admin'), h(async (req, res) => {
    const s = cleanService(req.body);
    const rows = await db.query(
      'update services set title=$1,tag=$2,short=$3,items=$4,price=$5,visible=$6 where id=$7 returning id',
      [s.title, s.tag, s.short, JSON.stringify(s.items), JSON.stringify(s.price), s.visible, req.params.id],
    );
    if (!rows.length) throw new Bad('Service not found.', 404);
    await log(req, `Edited service "${s.title}"`);
    res.json({ ok: true });
  }));
  api.delete('/admin/services/:id', auth('admin'), h(async (req, res) => {
    // Bookings keep their own copy of the service name, so old requests are unaffected.
    const rows = await db.query('delete from services where id=$1 returning title', [req.params.id]);
    if (!rows.length) throw new Bad('Service not found.', 404);
    await log(req, `Removed service "${rows[0].title}"`);
    res.json({ ok: true });
  }));
  api.put('/admin/service-order', auth('admin'), h(async (req, res) => {
    for (const [i, id] of list(req.body.ids, 'Order').entries()) {
      await db.query('update services set position=$1 where id=$2', [i, String(id)]);
    }
    await log(req, 'Changed service order');
    res.json({ ok: true });
  }));

  api.put('/admin/content/:key', auth('editor'), h(async (req, res) => {
    const { key } = req.params;
    if (!Object.hasOwn(CONTENT, key)) throw new Bad('Unknown section.', 404);
    if (key === 'discounts' && req.user.role !== 'admin') throw new Bad('Only an admin can change prices.', 403);
    await db.query('update content set value=$1 where key=$2', [JSON.stringify(CONTENT[key](req.body.value)), key]);
    await log(req, `Changed ${key}`);
    res.json({ ok: true });
  }));

  /* ---------- team ---------- */
  api.get('/admin/users', auth('admin'), h(async (req, res) => {
    res.json(await db.query('select id,email,name,role from users order by id'));
  }));
  const password = (v) => {
    if (typeof v !== 'string' || v.length < MIN_PASSWORD || v.length > 200) throw new Bad(`Password needs at least ${MIN_PASSWORD} characters.`);
    return v;
  };
  api.post('/admin/users', auth('admin'), h(async (req, res) => {
    const email = str(req.body.email, 'Email', 200, true).toLowerCase();
    if (!EMAIL_RE.test(email)) throw new Bad('Enter a valid email.');
    if (!ROLES.includes(req.body.role)) throw new Bad('Unknown role.');
    if ((await db.query('select 1 from users where email=$1', [email])).length) throw new Bad('That email already has a sign-in.');
    await db.query('insert into users (email,name,role,password) values ($1,$2,$3,$4)', [
      email, str(req.body.name, 'Name', 80, true), req.body.role, await hashPassword(password(req.body.password)),
    ]);
    await log(req, `Added ${req.body.role} sign-in for ${email}`);
    res.status(201).json({ ok: true });
  }));
  api.put('/admin/users/:id/password', auth('admin'), h(async (req, res) => {
    const id = Number(req.params.id) || 0;
    const rows = await db.query('update users set password=$1, failed=0, locked_until=null where id=$2 returning email', [
      await hashPassword(password(req.body.password)), id,
    ]);
    if (!rows.length) throw new Bad('Person not found.', 404);
    await db.query('delete from sessions where user_id=$1', [id]);
    await log(req, `Reset password for ${rows[0].email}`);
    res.json({ ok: true });
  }));
  api.delete('/admin/users/:id', auth('admin'), h(async (req, res) => {
    const id = Number(req.params.id) || 0;
    if (id === req.user.id) throw new Bad('You cannot remove your own sign-in.');
    const rows = await db.query('delete from users where id=$1 returning email', [id]);
    if (!rows.length) throw new Bad('Person not found.', 404);
    await log(req, `Removed sign-in for ${rows[0].email}`);
    res.json({ ok: true });
  }));
  api.get('/admin/activity', auth('admin'), h(async (req, res) => {
    res.json(await db.query('select * from audit_log order by id desc limit 200'));
  }));

  api.use((req, res) => res.status(404).json({ error: 'Not found.' }));
  api.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : err.message });
  });

  app.use('/api', api);
  return app;
}
