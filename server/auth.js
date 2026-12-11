import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const SESSION_HOURS = 12;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;
export const MIN_PASSWORD = 10;
export const ROLES = ['admin', 'editor', 'bookings'];

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `${salt.toString('hex')}:${key.toString('hex')}`;
}

async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const test = await scrypt(password, Buffer.from(salt, 'hex'), 64);
  return crypto.timingSafeEqual(test, Buffer.from(key, 'hex'));
}

const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

const readCookie = (req) => /(?:^|;\s*)fs_session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1];

const setCookie = (res, value, maxAge) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `fs_session=${value}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${maxAge}${secure}`);
};

export async function login(db, res, email, password) {
  const [user] = await db.query('select * from users where email=$1', [email.trim().toLowerCase()]);
  const wrong = { status: 401, error: 'Wrong email or password.' };
  if (!user) {
    await hashPassword(password); // same work as a real check, so timing does not reveal accounts
    return wrong;
  }
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    return { status: 429, error: `Too many wrong passwords. Try again in ${LOCK_MINUTES} minutes.` };
  }
  if (!(await verifyPassword(password, user.password))) {
    const failed = user.failed + 1;
    const until = failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60000) : null;
    await db.query('update users set failed=$1, locked_until=$2 where id=$3', [until ? 0 : failed, until, user.id]);
    return wrong;
  }
  await db.query('update users set failed=0, locked_until=null where id=$1', [user.id]);
  await db.query('delete from sessions where expires_at < now()');
  const token = crypto.randomBytes(32).toString('hex');
  await db.query('insert into sessions (token_hash,user_id,expires_at) values ($1,$2,$3)', [
    sha(token), user.id, new Date(Date.now() + SESSION_HOURS * 3600000),
  ]);
  setCookie(res, token, SESSION_HOURS * 3600);
  return { user: { id: user.id, email: user.email, name: user.name, role: user.role } };
}

export async function logout(db, req, res) {
  const token = readCookie(req);
  if (token) await db.query('delete from sessions where token_hash=$1', [sha(token)]);
  setCookie(res, '', 0);
}

// requireRole(db) = any signed-in user; requireRole(db, 'editor') = editor or admin.
export const requireRole = (db, ...roles) => async (req, res, next) => {
  const token = readCookie(req);
  const [user] = token
    ? await db.query(
      'select u.id,u.email,u.name,u.role from sessions s join users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at > now()',
      [sha(token)],
    )
    : [];
  if (!user) return res.status(401).json({ error: 'Please sign in.' });
  if (roles.length && user.role !== 'admin' && !roles.includes(user.role)) {
    return res.status(403).json({ error: 'Your sign-in does not allow this.' });
  }
  req.user = user;
  next();
};
