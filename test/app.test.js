'use strict';

const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { createApp } = require('../src/app');

let server;
let uploadDir;
let baseUrl;
let queries;

before(async () => {
  uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'student-portal-test-'));
  queries = [];
  const app = createApp({
    pool: {
      async query(sql, values) {
        queries.push({ sql, values });
        return { rows: [{ id: '42' }] };
      },
    },
    uploadDir,
  });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await fs.rm(uploadDir, { recursive: true, force: true });
});

function makeForm(overrides = {}) {
  const { cv, cvName, ...fieldOverrides } = overrides;
  const fields = {
    name: 'Ada',
    surname: 'Lovelace',
    email: 'ada@example.edu',
    password: 'correct horse battery staple',
    gender: 'female',
    country: 'GB',
    'hobbies[]': ['coding', 'reading'],
    primary_course: 'databases',
    'electives[]': ['cloud'],
    satisfaction: '5',
    support_channel: 'email',
    'positives[]': ['clear_steps'],
    feedback: 'Great portal',
    ...fieldOverrides,
  };
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      form.append(name, item);
    }
  }
  if (cv !== false) {
    const file = cv || new Blob(['sample CV'], { type: 'application/pdf' });
    form.append('cv', file, cvName || 'resume.PDF');
  }
  return form;
}

test('accepts the portal form, stores a password hash, and saves the CV', async () => {
  const response = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    body: makeForm(),
  });
  const body = await response.json();

  assert.equal(response.status, 201);
  assert.equal(body.id, '42');
  assert.equal(queries.length, 1);
  assert.equal(queries[0].values[2], 'ada@example.edu');
  assert.notEqual(queries[0].values[3], 'correct horse battery staple');
  assert.equal(await bcrypt.compare('correct horse battery staple', queries[0].values[3]), true);
  assert.deepEqual(queries[0].values[6], ['coding', 'reading']);
  assert.deepEqual(queries[0].values[8], ['cloud']);
  assert.equal(queries[0].values[11], 5);
  assert.deepEqual(await fs.readdir(uploadDir).then((files) => files.length), 1);
});

test('rejects invalid form options and removes the uploaded CV', async () => {
  const response = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    body: makeForm({ country: 'XX' }),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /country/);
  assert.equal(queries.length, 1);
  assert.deepEqual(await fs.readdir(uploadDir).then((files) => files.length), 1);
});

test('rejects unsupported and oversized CV uploads', async () => {
  const unsupported = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    body: makeForm({ cvName: 'resume.exe' }),
  });
  assert.equal(unsupported.status, 400);
  assert.match((await unsupported.json()).message, /PDF, DOC or DOCX/);

  const oversizedFile = new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: 'application/pdf' });
  const oversized = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    body: makeForm({ cv: oversizedFile }),
  });
  assert.equal(oversized.status, 400);
  assert.match((await oversized.json()).message, /5 MB/);
  assert.equal(queries.length, 1);
  assert.deepEqual(await fs.readdir(uploadDir).then((files) => files.length), 1);
});
