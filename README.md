# FourSync Services website and admin panel

## Run it on your computer

    npm install
    npm run create-admin     # first time only: your name, email and password
    npm run server           # backend on http://localhost:3001
    npm run dev              # website on http://localhost:5173 (second terminal)

The admin panel is at http://localhost:5173/admin.

Without `DATABASE_URL`, data is kept in `server/.data` (embedded Postgres). Only one
program can use it at a time, so stop the server before running `create-admin`.

## Putting it online

The admin panel needs the Node server and a PostgreSQL database. A static host alone
(the current `vercel.json` / `_redirects` setup) shows the website but not the admin,
and bookings keep going by email as before.

On a Node host: `npm install`, `npm run build`, `npm start`, with these settings:

| Setting        | Value                                  |
| -------------- | -------------------------------------- |
| `DATABASE_URL` | PostgreSQL connection string           |
| `NODE_ENV`     | `production` (HTTPS-only sign-in cookie) |
| `TRUST_PROXY`  | `1` if the host sits behind a proxy    |
| `PORT`         | usually set by the host                |

Run `npm run create-admin` once with the same `DATABASE_URL`.

## Not built yet

- Photo uploads
- Editing page headlines and the About page text
- Preview before publishing, and restoring earlier versions
- Email alerts for new bookings
- Daily backups (use the database host's backups)
