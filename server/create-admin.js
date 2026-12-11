// Creates the first admin sign-in (or resets its password). Run with the server stopped.
import readline from 'node:readline';
import { openDb } from './db.js';
import { hashPassword, MIN_PASSWORD } from './auth.js';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
let hide = false;
const write = rl._writeToOutput?.bind(rl);
rl._writeToOutput = (s) => { if (!hide) write(s); };
const lines = rl[Symbol.asyncIterator]();
const ask = async (q, secret = false) => {
  process.stdout.write(q);
  hide = secret;
  const { value = '' } = await lines.next();
  hide = false;
  if (secret) process.stdout.write('\n');
  return value;
};

const name = (await ask('Your name: ')).trim();
const email = (await ask('Email: ')).trim().toLowerCase();
const password = await ask(`Password (at least ${MIN_PASSWORD} characters, not shown): `, true);
rl.close();

if (!name || !email.includes('@') || password.length < MIN_PASSWORD) {
  console.error('Nothing saved: check the name, email and password length.');
  process.exit(1);
}
const db = await openDb();
await db.query(
  `insert into users (email,name,role,password) values ($1,$2,'admin',$3)
   on conflict (email) do update set name=$2, role='admin', password=$3, failed=0, locked_until=null`,
  [email, name, await hashPassword(password)],
);
console.log(`Admin sign-in saved for ${email}.`);
process.exit(0);
