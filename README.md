# Student Registration and Survey Portal

A small local Node.js/Express and PostgreSQL backend for the registration and survey form. It saves form submissions, hashes passwords with bcrypt, and stores uploaded CVs on the local disk.

## Requirements

- Ubuntu 22.04 LTS (or similar Linux)
- Node.js 20 or newer and npm
- PostgreSQL

## Run locally

1. Install Node.js 20+ and PostgreSQL if needed. On Ubuntu, install PostgreSQL with:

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
   CREATE ROLE student_portal LOGIN PASSWORD 'change_me';
   CREATE DATABASE student_portal OWNER student_portal;
   \q
   ```

3. From the repository directory, configure the connection and create the table:

   ```bash
   cp .env.example .env
   # Edit .env if your PostgreSQL username, password, or database differs.
   npm install
   set -a && . ./.env && set +a
   psql "$DATABASE_URL" -f db/schema.sql
   ```

4. Start the server and open <http://localhost:3000>:

   ```bash
   npm start
   ```

   For development with automatic server restarts, use `npm run dev`. Run the focused API tests with `npm test`.

The API accepts the portal form as `multipart/form-data` at `POST /api/students`. Required fields and selection values are validated server-side; CVs must be PDF, DOC, or DOCX and no larger than 5 MB. Passwords are stored as bcrypt hashes, not plaintext. Locally uploaded CVs go into `uploads/cv` by default; `.env` and uploaded files are excluded from Git.

This local-disk upload setup is for development only. Hosting on Vercel, Render, or another platform requires durable object storage for CV files; local instance storage may be temporary or unavailable across restarts.
