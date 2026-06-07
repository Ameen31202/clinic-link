# Clinic Link — MySQL Connection Guide

This project has been converted from direct Supabase browser calls to a secure MySQL-backed architecture:

- React/Vite frontend runs on `http://localhost:8080`
- Node/Express API runs on `http://localhost:4000`
- API connects to MySQL database `clinic_link`

## 1) Create the database

Open MySQL Workbench and run:

```sql
DROP DATABASE IF EXISTS clinic_link;
CREATE DATABASE clinic_link CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE clinic_link;
```

Then run the file:

```text
database/clinic_link_mysql_schema.sql
```

The schema includes clinics, users, appointments, doctors, services, content pages, queue, subscriptions, notifications, analytics, views, procedures, triggers, and demo records.

## 2) Configure environment variables

Copy `.env.example` to `.env` and set your MySQL password:

```env
VITE_API_URL=http://localhost:4000/api
API_PORT=4000
CLIENT_ORIGIN=http://localhost:8080
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=clinic_link
DEMO_OTP_CODE=123456
```

## 3) Install packages

```bash
npm install
```

## 4) Run the API server

```bash
npm run dev:server
```

Check the connection:

```text
http://localhost:4000/api/health
```

Expected response:

```json
{
  "data": {
    "status": "ok",
    "database": "clinic_link"
  }
}
```

## 5) Run the frontend

In a second terminal:

```bash
npm run dev:client
```

Then open:

```text
http://localhost:8080
```

## 6) OTP behavior during development

The API stores OTP records in `auth_otps`. During development the accepted OTP is:

```text
123456
```

Change it in `.env` using `DEMO_OTP_CODE`.

## What is connected to MySQL now

The frontend now calls the Express API for:

- Auth session, login, signup OTP, password reset OTP
- Clinic registration and clinic settings
- Clinic directory and public clinic pages
- Doctors CRUD with specialties/certifications/schedules
- Services CRUD
- Appointments CRUD and appointment lookup
- Patient creation during appointment booking
- Appointment receipt rows
- Live queue create/update/delete/reset/display
- Content editor page/block save and load
- Logo upload through the API `/uploads` folder

## Important production notes

For production, replace demo OTP with a real email/SMS/WhatsApp provider, store API secrets only on the server, and host the API behind HTTPS.

## Update: fully connected remaining modules

This package also connects the previously local/mock modules to MySQL through the Express API:

- Admin login now uses `/api/admin/login` and `users.global_role IN ('admin','super_admin')`.
- The old demo admin credentials still work after importing the schema:
  - `owner@cliniclink.app`
  - `admin123`
- Admin clinic management now reads/writes `clinics`, `users`, `doctors`, `appointments`, `clinic_subscriptions`, and `subscription_payments`.
- Admin subscription management now reads/writes `clinic_subscriptions` and updates the clinic plan/status.
- Admin settings now persist to `admin_settings`.
- Theme mode now persists through `/api/preferences/theme` into MySQL user metadata or `admin_settings`.
- Custom specialties now persist to `specialties` with `is_custom = 1`.
- WhatsApp configuration, templates, and logs now use `notification_channels`, `notification_templates`, and `notification_logs`.
- Content editor saves to `clinic_content_pages` and `clinic_content_blocks` and no longer uses localStorage for content.
- Queue display freeze state now uses `queue_display_settings` instead of localStorage.
- Admin analytics now loads from MySQL through `/api/admin/analytics`.

The only remaining browser `localStorage` usage is for authentication token storage and active clinic selection, which are client session preferences rather than database content.


## Fix for “Failed to fetch” on admin login

This message means the browser cannot reach the backend API, or CORS blocked the request. In this version the local setup is simplified:

```bash
npm install
npm run dev
```

`npm run dev` now starts both the MySQL API server and the Vite frontend together. The frontend uses `/api` and Vite proxies requests to `http://localhost:4000`, so the browser no longer depends on a hardcoded API URL.

Check these URLs:

- Frontend: `http://localhost:8080`
- API health through frontend proxy: `http://localhost:8080/api/health`
- API health directly: `http://localhost:4000/api/health`

If `/api/health` says MySQL failed, update `.env` with the correct `DB_USER`, `DB_PASSWORD`, and `DB_NAME`, then restart `npm run dev`.
