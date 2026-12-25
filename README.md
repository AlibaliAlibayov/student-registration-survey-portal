# Khazar University Student Portal

A locally runnable student portal built with Node.js, Express, and PostgreSQL. Students can register and sign in, view their profile and private CV, see current-term sample grades, rate each subject's assigned teacher once per term, and review their own survey history. Admins can view anonymous teacher ratings.

The portal has English and Azerbaijani interface language selection and uses the supplied Khazar University branding. A blurred campus photo sits behind a light blue-white overlay so foreground cards and text remain readable. The full wordmark appears on sign-in and registration pages; the compact emblem is used in the signed-in navigation.

## Requirements

- Ubuntu 22.04 LTS (or similar Linux)
- Node.js 20 or newer and npm
- PostgreSQL

## Local setup

1. Install PostgreSQL if needed:

   ```bash
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   ```

   Install a supported Node.js 20+ release using the [official Node.js installation instructions](https://nodejs.org/en/download), then check `node --version` and `npm --version`.

2. Create a local PostgreSQL user and database:

   ```bash
   sudo -u postgres psql
   ```

   In the PostgreSQL prompt:

   ```sql
   CREATE ROLE student_portal LOGIN PASSWORD 'choose_a_local_database_password';
   CREATE DATABASE student_portal OWNER student_portal;
   \q
   ```

3. Configure the app and apply its idempotent schema/seed script:

   ```bash
   cp .env.example .env
   # Edit DATABASE_URL, SESSION_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD.
   # Generate a session secret with: openssl rand -base64 48
   npm install
   set -a && . ./.env && set +a
   psql "$DATABASE_URL" -f db/schema.sql
   ```

   The administrator account is created from `ADMIN_EMAIL` and `ADMIN_PASSWORD` when the app starts. Both must be configured together; the password must be at least 12 characters. Its bcrypt hash is stored in the database. Changing the environment password does not overwrite an existing admin account password.

   The schema seeds demo subjects and teacher assignments for the current demo term, **Fall 2026**. Students receive clearly marked randomized sample grades from 60 to 100 when they first view the dashboard. Edit `db/schema.sql` if you want different local demo names, courses, or term.

4. Start the server and open <http://localhost:3000>:

   ```bash
   npm start
   ```

   Use `npm run dev` for automatic restarts and `npm test` for the API/session tests.

## Portal behavior

- Student registration is separate from the sign-in page. Passwords are hashed with bcrypt; authenticated sessions use HTTP-only, same-site cookies persisted in PostgreSQL.
- Surveys require a student session and allow one rating per subject and term. Students only see their own response history; teacher aggregates and comments are restricted to the configured admin account.
- The admin portal includes a current-term student/subject/teacher/grade table. Students without generated sample grades remain visible with a “Not generated” status.
- CV uploads accept PDF, DOC, and DOCX files up to 5 MB. Files are excluded from Git and served only through the authenticated student's profile.
- The sample grades and seeded teacher/student names are for local demonstration, not official university records.
- Local uploads are stored in `uploads/cv`. For hosting on Vercel, Render, or another platform, replace local-disk CV storage with durable private object storage; instance filesystems may be temporary or unavailable after restarts. Use a managed PostgreSQL service and unique production values for all secrets.
