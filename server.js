'use strict';

require('dotenv').config();

const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const { Pool } = require('pg');
const { bootstrapAdmin, createApp } = require('./src/app');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const PgSessionStore = connectPgSimple(session);
const sessionStore = new PgSessionStore({
  pool,
  tableName: 'user_sessions',
  createTableIfMissing: false,
});

async function start() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must be set in .env.');
  }
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must be set to at least 32 characters.');
  }

  await bootstrapAdmin(pool, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  const app = createApp({
    pool,
    sessionStore,
    sessionSecret: process.env.SESSION_SECRET,
    uploadDir: process.env.UPLOAD_DIR || 'uploads/cv',
  });
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => {
    console.log(`Student portal listening on http://localhost:${port}`);
  });

  async function shutdown() {
    server.close(async (error) => {
      if (error) {
        console.error('Error closing the HTTP server:', error);
        process.exitCode = 1;
      }
      try {
        await sessionStore.close();
        await pool.end();
      } catch (closeError) {
        console.error('Error closing server resources:', closeError);
        process.exitCode = 1;
      }
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch(async (error) => {
  console.error('Could not start the student portal:', error);
  await pool.end();
  process.exitCode = 1;
});
