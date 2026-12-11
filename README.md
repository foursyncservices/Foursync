# FourSync Services website and admin panel

## Run it on your computer

    npm install
    npm run create-admin     # first time only: your name, email and password
    npm run server           # backend on http://localhost:3001
    npm run dev              # website on http://localhost:5173 (second terminal)

The admin panel is at http://localhost:5173/admin.

Without `DATABASE_URL`, data is kept in `server/.data` (embedded Postgres). Only one
program can use it at a time, so stop the server before running `create-admin`.

## Putting it online (Vercel)

1. Import the GitHub repository into Vercel. The website builds as a Vite project and
   the backend runs from `api/index.js`.
2. In the Vercel project, add a Postgres database (Storage, then Neon). Check that a
   `DATABASE_URL` setting now exists, then redeploy.
3. Create the first admin once, from your computer, using that same connection string:

       $env:DATABASE_URL="paste the connection string"
       npm run create-admin
       Remove-Item Env:DATABASE_URL

4. Add `foursync.in` under the project's Domains and copy the records Vercel shows
   into GoDaddy DNS. Leave the MX and TXT records alone, or email stops working.
5. Send one test booking. FormSubmit emails info@foursync.in an activation link the
   first time; click it once.

Until the database is set up, the website still works and bookings go by email.

## Not built yet

- Photo uploads
- Editing page headlines and the About page text
- Preview before publishing, and restoring earlier versions
- Daily backups (use the database host's backups)
