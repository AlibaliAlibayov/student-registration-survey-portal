'use strict';

require('dotenv').config();

const { Pool } = require('pg');
const { createApp } = require('./src/app');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const app = createApp({
  pool,
  uploadDir: process.env.UPLOAD_DIR || 'uploads/cv',
});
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
      await pool.end();
    } catch (poolError) {
      console.error('Error closing the PostgreSQL pool:', poolError);
      process.exitCode = 1;
    }
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
