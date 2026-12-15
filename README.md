# Laundry System

A cashier and record-keeping app for laundry businesses, from drop-off to pickup.

## Features

- **Orders:** several services in one order, existing or new customers, automatic order numbers, and print-ready receipts.
- **Laundry status:** not started, in progress, ready for pickup, and picked up.
- **Payments:** paid, deposit, or unpaid, recorded as cash or QRIS.
- **Dashboard:** income for today and this month, the laundry queue, and an income chart for the last 7 days.
- **Reports:** monthly and yearly summaries that can be downloaded as CSV.
- **Access rights:** admins manage services, customers, users, reports, and the activity log. Employees record orders and update the laundry status.

## Tech stack

Node.js, Express, EJS, MySQL or MariaDB, and Chart.js. Login uses `express-session` and `bcryptjs`.

## Getting started

You need Node.js 20 or newer and MySQL or MariaDB (the one bundled with XAMPP also works).

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Create the `laundry_app` database, then import `database/schema.sql` with phpMyAdmin or in a terminal:

   ```bash
   mysql -u root -p -e "CREATE DATABASE laundry_app"
   mysql -u root -p laundry_app -e "source database/schema.sql"
   ```

3. Copy `.env.example` to `.env`, then fill in `SESSION_SECRET`, `ADMIN_PASSWORD`, and the database connection.

4. Create the first admin account, then start the app:

   ```bash
   node seedAdmin.js
   node app.js
   ```

Open <http://localhost:3000> and log in with that admin account.
