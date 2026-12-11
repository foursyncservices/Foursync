# FourSync Services website

    npm install
    npm run dev      # http://localhost:5173
    npm run build    # output in dist/

Bookings are emailed to `BOOKING_EMAIL` in `src/config.js` through FormSubmit. The first
booking sends an activation link to that inbox; click it once.

Contact details are in `src/config.js`, services in `src/data.js`, prices in `src/pricing.js`.
