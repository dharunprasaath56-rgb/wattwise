# WattWise — Sidebar project + MySQL backend/schema alignment

This package includes the existing WattWise React/Vite frontend with the left sidebar, the Express/MySQL backend, and a corrected `mysql_schema.sql` whose table/column names match the SQL queries in `server.js`. The `.env` file is intentionally not included.

## Important frontend note
The existing React frontend still has Supabase calls in `AuthContext.tsx`, `BillAnalyser.tsx`, and `Dashboard.tsx`. This package aligns the SQL schema with the provided Express backend, but it does **not** claim that every frontend operation has been migrated from Supabase to MySQL. Keep your Supabase environment values until those calls are migrated, or complete that migration before removing Supabase.

## 1. Create the MySQL database
1. Open MySQL Workbench and connect to your local MySQL Server.
2. Open `mysql_schema.sql` from this folder.
3. Execute the full script. It creates the `wattwise` database and tables: `users`, `electricity_bills`, `appliances`, `devices`, `energy_readings`, and `recommendations`.

## 2. Configure backend environment
Copy `.env.example` to `.env`, then set `DB_USER`, `DB_PASSWORD`, and a strong random `JWT_SECRET`. Never upload or share `.env`.

## 3. Install dependencies
In the project folder (where `package.json` is located):
```bash
npm install
```

## 4. Start backend and frontend
Terminal 1:
```bash
npm run server
```
Check `http://localhost:4000/api/health`; it should return `ok: true` and `database: connected`.

Terminal 2:
```bash
npm run dev
```
Open the Vite URL shown in the terminal.

## Schema consistency fix
The backend queries use `users.user_id` and `users.full_name`, plus `electricity_bills`, `appliances`, `energy_readings`, and `recommendations`. The old SQL file used different names (`users.id`, `users.name`, `bills`, `user_appliances`, and `monthly_analysis`), which caused schema mismatch errors. The included SQL now matches the current backend's expected names.

## Data ownership and safety
The API uses a signed JWT and parameterized SQL. Protected queries should always filter records by `req.user.id`; do not trust a user ID sent by the browser. The ESP32 should not connect directly to MySQL.
