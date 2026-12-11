// PostgreSQL when DATABASE_URL is set (production). Otherwise an embedded Postgres
// (PGlite) stored in server/.data, so development needs no database install.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { services, faqs, testimonials, stats } from '../src/data.js';
import { pricing, frequencies } from '../src/pricing.js';
import { config } from '../src/config.js';

const SCHEMA = `
create table if not exists users (
  id serial primary key,
  email text not null unique,
  name text not null,
  role text not null check (role in ('admin','editor','bookings')),
  password text not null,
  failed int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key,
  user_id int not null references users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists services (
  id text primary key,
  title text not null,
  tag text not null default '',
  short text not null default '',
  items jsonb not null default '[]',
  price jsonb not null default '{"type":"flat","text":"Quote on request","hint":""}',
  position int not null default 0,
  visible boolean not null default true
);
create table if not exists content (key text primary key, value jsonb not null);
create table if not exists bookings (
  id serial primary key,
  created_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','quoted','confirmed','done','cancelled')),
  company text not null,
  name text not null,
  email text not null,
  phone text not null,
  address text not null,
  size text not null default '',
  frequency text not null default '',
  preferred_date text not null default '',
  preferred_time text not null default '',
  notes text not null default '',
  services jsonb not null
);
create table if not exists booking_notes (
  id serial primary key,
  booking_id int not null references bookings(id) on delete cascade,
  author text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create table if not exists audit_log (
  id serial primary key,
  at timestamptz not null default now(),
  who text not null,
  action text not null
);
`;

async function connect() {
  if (process.env.DATABASE_URL) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
    return { query: async (q, p) => (await pool.query(q, p)).rows, exec: (q) => pool.query(q) };
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set.'); // Vercel has no lasting disk
  const { PGlite } = await import('@electric-sql/pglite');
  const dir = process.env.DATA_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '.data');
  const lite = new PGlite(dir);
  return { query: async (q, p) => (await lite.query(q, p)).rows, exec: (q) => lite.exec(q) };
}

// First run only: copy what is currently written into the website's code.
async function seed(db) {
  const [{ n }] = await db.query('select count(*)::int as n from services');
  if (!n) {
    for (const [i, s] of services.entries()) {
      await db.query(
        'insert into services (id,title,tag,short,items,price,position) values ($1,$2,$3,$4,$5,$6,$7) on conflict (id) do nothing',
        [s.id, s.title, s.tag, s.short, JSON.stringify(s.items), JSON.stringify(pricing[s.id]), i],
      );
    }
  }
  const { phone, phoneLink, email, address, hours, offer } = config;
  const defaults = {
    contact: { phone, phoneLink, email, address, hours, offer },
    faqs,
    testimonials,
    stats,
    discounts: Object.fromEntries(frequencies.map((f) => [f.id, f.discount])),
  };
  for (const [k, v] of Object.entries(defaults)) {
    await db.query('insert into content (key,value) values ($1,$2) on conflict (key) do nothing', [k, JSON.stringify(v)]);
  }
}

export async function openDb() {
  const db = await connect();
  await db.exec(SCHEMA);
  await seed(db);
  return db;
}
