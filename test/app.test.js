'use strict';

const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');
const { bootstrapAdmin, createApp } = require('../src/app');

let server;
let uploadDir;
let baseUrl;
let studentHash;
let adminHash;
let ratingSubmitted;
let createdCvName;
let adminInsert;
let queryLog;

function createPool() {
  return {
    async query(sql, values = []) {
      queryLog.push({ sql, values });
      if (sql.includes('FROM admins WHERE email')) {
        if (values[0] === 'admin@example.edu') {
          return { rows: [{ id: '9', email: values[0], password_hash: adminHash }] };
        }
        return { rows: [] };
      }
      if (sql.includes('FROM students WHERE email')) {
        if (values[0] === 'ada@example.edu') {
          return {
            rows: [{
              id: '42',
              email: values[0],
              password_hash: studentHash,
              name: 'Ada',
              surname: 'Lovelace',
            }],
          };
        }
        return { rows: [] };
      }
      if (sql.includes('INSERT INTO admins')) {
        adminInsert = values;
        return { rows: [] };
      }
      if (sql.includes('INSERT INTO students')) {
        createdCvName = values[10];
        return { rows: [{ id: '43', name: values[0], surname: values[1], email: values[2] }] };
      }
      if (sql.includes('FROM terms WHERE is_current')) {
        return { rows: [{ id: 1, name: 'Fall 2026' }] };
      }
      if (sql.includes('INSERT INTO grades')) return { rows: [], rowCount: 6 };
      if (sql.includes('FROM grades')) {
        return {
          rows: [{
            subject_id: 3,
            subject_code: 'databases',
            subject_name: 'Database Systems',
            teacher_name: 'Aysel Karimova',
            grade: 82,
            is_sample: true,
            rated: ratingSubmitted,
          }],
        };
      }
      if (sql.includes('FROM subject_ratings AS rating') && sql.includes('WHERE rating.student_id')) {
        return {
          rows: ratingSubmitted
            ? [{
              id: 5,
              term: 'Fall 2026',
              subject_code: 'databases',
              subject_name: 'Database Systems',
              teacher_name: 'Aysel Karimova',
              rating: 5,
              comment: 'Helpful course',
              created_at: new Date().toISOString(),
            }]
            : [],
        };
      }
      if (sql.includes('INSERT INTO subject_ratings')) {
        if (ratingSubmitted) {
          const error = new Error('duplicate rating');
          error.code = '23505';
          throw error;
        }
        ratingSubmitted = true;
        return { rows: [{ id: 5 }] };
      }
      if (sql.includes('FROM admins')) return { rows: [] };
      if (sql.includes('cv_original_name, cv_filename')) {
        return { rows: [{ cv_original_name: 'resume.pdf', cv_filename: createdCvName || 'private-cv.pdf' }] };
      }
      if (sql.includes('FROM students WHERE id')) {
        return {
          rows: [{
            name: 'Ada',
            surname: 'Lovelace',
            email: 'ada@example.edu',
            gender: 'female',
            country: 'GB',
            hobbies: ['coding'],
            primary_course: 'databases',
            electives: ['cloud'],
            cv_original_name: 'resume.pdf',
            created_at: new Date().toISOString(),
          }],
        };
      }
      if (sql.includes('FROM subjects AS subject')) {
        return {
          rows: [{
            term: 'Fall 2026',
            subject_code: 'databases',
            subject_name: 'Database Systems',
            teacher_name: 'Aysel Karimova',
            response_count: 1,
            average_rating: '5.00',
            responses: [{ rating: 5, comment: 'Helpful course' }],
          }],
        };
      }
      if (sql.includes('CROSS JOIN students AS student') && sql.includes('LEFT JOIN grades AS grade')) {
        return {
          rows: [
            {
              term: 'Fall 2026',
              student_id: '42',
              student_name: 'Ada',
              student_surname: 'Lovelace',
              student_email: 'ada@example.edu',
              subject_id: 3,
              subject_code: 'databases',
              subject_name: 'Database Systems',
              teacher_name: 'Aysel Karimova',
              grade: 82,
              is_sample: true,
            },
            {
              term: 'Fall 2026',
              student_id: '43',
              student_name: 'Grace',
              student_surname: 'Hopper',
              student_email: 'grace@example.edu',
              subject_id: 3,
              subject_code: 'databases',
              subject_name: 'Database Systems',
              teacher_name: 'Aysel Karimova',
              grade: null,
              is_sample: null,
            },
          ],
        };
      }
      return { rows: [] };
    },
  };
}

async function login(email, password, role = 'student') {
  const response = await fetch(`${baseUrl}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role }),
  });
  return {
    response,
    cookie: response.headers.get('set-cookie')?.split(';')[0],
    body: await response.json(),
  };
}

before(async () => {
  uploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'student-portal-test-'));
  studentHash = await bcrypt.hash('correct horse battery staple', 4);
  adminHash = await bcrypt.hash('local-admin-password', 4);
  ratingSubmitted = false;
  createdCvName = null;
  adminInsert = null;
  queryLog = [];
  const app = createApp({
    pool: createPool(),
    uploadDir,
    sessionSecret: 'test-session-secret-with-at-least-thirty-two-characters',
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

function makeRegistrationForm(overrides = {}) {
  const form = new FormData();
  const values = {
    name: 'Ada',
    surname: 'Lovelace',
    email: 'ada.new@example.edu',
    password: 'correct horse battery staple',
    gender: 'female',
    country: 'GB',
    'hobbies[]': ['coding', 'reading'],
    primary_course: 'databases',
    'electives[]': ['cloud'],
    ...overrides,
  };
  for (const [name, value] of Object.entries(values)) {
    for (const item of Array.isArray(value) ? value : [value]) form.append(name, item);
  }
  form.append('cv', new Blob(['private CV file'], { type: 'application/pdf' }), 'resume.pdf');
  return form;
}

test('students authenticate and get protected sample grades and response history', async () => {
  const loginResult = await login('ada@example.edu', 'correct horse battery staple');
  assert.equal(loginResult.response.status, 200);
  assert.equal(loginResult.body.user.role, 'student');

  const dashboardResponse = await fetch(`${baseUrl}/api/dashboard`, {
    headers: { Cookie: loginResult.cookie },
  });
  const dashboard = await dashboardResponse.json();
  assert.equal(dashboardResponse.status, 200);
  assert.equal(dashboard.term, 'Fall 2026');
  assert.equal(dashboard.grades[0].is_sample, true);
  assert.ok(queryLog.some(({ sql }) => sql.includes('floor(random() * 41 + 60)')));

  const historyResponse = await fetch(`${baseUrl}/api/surveys`, {
    headers: { Cookie: loginResult.cookie },
  });
  assert.deepEqual((await historyResponse.json()).surveys, []);
});

test('student registration hashes the password and creates a private uploaded CV', async () => {
  const response = await fetch(`${baseUrl}/api/register`, {
    method: 'POST',
    body: makeRegistrationForm(),
  });
  const result = await response.json();
  assert.equal(response.status, 201);
  assert.equal(result.user.role, 'student');
  const cookie = response.headers.get('set-cookie')?.split(';')[0];
  assert.notEqual(queryLog.at(-1).values[3], 'correct horse battery staple');
  assert.equal(await fs.readFile(path.join(uploadDir, createdCvName), 'utf8'), 'private CV file');
  const cvResponse = await fetch(`${baseUrl}/api/profile/cv`, { headers: { Cookie: cookie } });
  assert.equal(cvResponse.status, 200);
  assert.equal(await cvResponse.text(), 'private CV file');
});

test('student can submit one rating per subject and term, but cannot access admin results', async () => {
  const loginResult = await login('ada@example.edu', 'correct horse battery staple');
  const submitRating = () => fetch(`${baseUrl}/api/surveys`, {
    method: 'POST',
    headers: { Cookie: loginResult.cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ subjectId: 3, rating: 5, comment: 'Helpful course' }),
  });
  assert.equal((await submitRating()).status, 201);
  assert.equal((await submitRating()).status, 409);

  const forbidden = await fetch(`${baseUrl}/api/admin/ratings`, {
    headers: { Cookie: loginResult.cookie },
  });
  assert.equal(forbidden.status, 403);
  const gradesForbidden = await fetch(`${baseUrl}/api/admin/grades`, {
    headers: { Cookie: loginResult.cookie },
  });
  assert.equal(gradesForbidden.status, 403);
});

test('admin login unlocks anonymous teacher rating results only', async () => {
  const loginResult = await login('admin@example.edu', 'local-admin-password', 'admin');
  assert.equal(loginResult.response.status, 200);
  assert.equal(loginResult.body.user.role, 'admin');
  const response = await fetch(`${baseUrl}/api/admin/ratings`, {
    headers: { Cookie: loginResult.cookie },
  });
  const { ratings } = await response.json();
  assert.equal(response.status, 200);
  assert.equal(ratings[0].average_rating, '5.00');
  assert.equal(ratings[0].responses[0].comment, 'Helpful course');
  assert.equal(queryLog.at(-1).sql.includes('student_id'), false);
});

test('admin can view current-term student subjects and grades, including missing grades', async () => {
  const admin = await login('admin@example.edu', 'local-admin-password', 'admin');
  assert.equal(admin.response.status, 200);
  const response = await fetch(`${baseUrl}/api/admin/grades`, {
    headers: { Cookie: admin.cookie },
  });
  const { grades } = await response.json();
  assert.equal(response.status, 200);
  assert.equal(grades.length, 2);
  assert.deepEqual(
    [grades[0].student_name, grades[0].subject_name, grades[0].teacher_name, grades[0].grade],
    ['Ada', 'Database Systems', 'Aysel Karimova', 82],
  );
  assert.equal(grades[0].is_sample, true);
  assert.equal(grades[1].student_email, 'grace@example.edu');
  assert.equal(grades[1].grade, null);
  assert.match(queryLog.at(-1).sql, /CROSS JOIN students AS student/);
  assert.match(queryLog.at(-1).sql, /LEFT JOIN grades AS grade/);
});

test('unauthenticated visitors cannot see profile data or fetch the CV', async () => {
  assert.equal((await fetch(`${baseUrl}/api/profile`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/profile/cv`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/dashboard`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/admin/grades`)).status, 401);
});

test('serves the separated registration page and Khazar brand assets', async () => {
  const [home, registration, icon, wordmark, campus, stylesheet] = await Promise.all([
    fetch(baseUrl),
    fetch(`${baseUrl}/register`),
    fetch(`${baseUrl}/assets/khazar-icon.png`),
    fetch(`${baseUrl}/assets/khazar-wordmark.jpg`),
    fetch(`${baseUrl}/assets/khazar-campus.jpeg`),
    fetch(`${baseUrl}/studentsurvey.css`),
  ]);
  assert.equal(home.status, 200);
  const homeHtml = await home.text();
  assert.match(homeHtml, /id="auth-screen"/);
  assert.match(homeHtml, /data-view="admin-grades"/);
  assert.match(homeHtml, /class="language-picker">[\s\S]*?language-select-portal/);
  assert.doesNotMatch(homeHtml, /class="brand-wordmark"/);
  assert.equal(registration.status, 200);
  assert.match(await registration.text(), /id="register-form"/);
  assert.equal(icon.headers.get('content-type'), 'image/png');
  assert.equal(wordmark.headers.get('content-type'), 'image/jpeg');
  assert.equal(campus.headers.get('content-type'), 'image/jpeg');
  const css = await stylesheet.text();
  assert.match(css, /body::before/);
  assert.match(css, /filter:\s*blur\(7px\)/);
  assert.match(css, /khazar-campus\.jpeg/);
});

test('logout invalidates the student session', async () => {
  const loginResult = await login('ada@example.edu', 'correct horse battery staple');
  const logout = await fetch(`${baseUrl}/api/logout`, {
    method: 'POST',
    headers: { Cookie: loginResult.cookie, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(logout.status, 200);
  const dashboard = await fetch(`${baseUrl}/api/dashboard`, {
    headers: { Cookie: loginResult.cookie },
  });
  assert.equal(dashboard.status, 401);
});

test('admin bootstrap requires configured credentials and stores only a password hash', async () => {
  await assert.rejects(
    () => bootstrapAdmin(createPool(), 'admin@example.edu', 'short'),
    /at least 12 characters/,
  );
  await bootstrapAdmin(createPool(), 'ADMIN@example.edu', 'a-long-local-admin-password');
  assert.equal(adminInsert[0], 'admin@example.edu');
  assert.equal(adminInsert[1].startsWith('$2'), true);
  assert.notEqual(adminInsert[1], 'a-long-local-admin-password');
});
