'use strict';

const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const session = require('express-session');
const multer = require('multer');

const MAX_CV_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const OPTIONS = {
  gender: new Set(['female', 'male', 'other']),
  country: new Set(['AZ', 'TR', 'DE', 'GB', 'US', 'other']),
  hobbies: new Set(['coding', 'gaming', 'reading', 'design', 'sports', 'music']),
  primary_course: new Set(['web_dev', 'oop', 'databases', 'networks', 'ai']),
  electives: new Set(['ui_ux', 'cloud', 'security']),
};

class ValidationError extends Error {}
class UnsupportedFileTypeError extends Error {}

function requiredText(body, name, maxLength) {
  const value = body[name];
  if (typeof value !== 'string') {
    throw new ValidationError(`${name} is required.`);
  }

  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) {
    throw new ValidationError(`${name} must be between 1 and ${maxLength} characters.`);
  }
  return trimmed;
}

function selectedOption(body, name, allowed) {
  const value = requiredText(body, name, 100);
  if (!allowed.has(value)) {
    throw new ValidationError(`${name} has an invalid value.`);
  }
  return value;
}

function selectedOptions(body, name, allowed) {
  const value = body[name] ?? body[`${name}[]`];
  if (value === undefined) return [];

  const values = Array.isArray(value) ? value : [value];
  if (values.some((item) => typeof item !== 'string' || !allowed.has(item))) {
    throw new ValidationError(`${name} contains an invalid value.`);
  }
  return [...new Set(values)];
}

function validateRegistration(body, file) {
  if (!file) throw new ValidationError('A CV file is required.');

  const name = requiredText(body, 'name', 100);
  const surname = requiredText(body, 'surname', 100);
  const email = requiredText(body, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError('Enter a valid email address.');
  }

  const password = body.password;
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    throw new ValidationError('Password must be at least 8 characters and no more than 72 bytes.');
  }

  return {
    name,
    surname,
    email,
    password,
    gender: selectedOption(body, 'gender', OPTIONS.gender),
    country: selectedOption(body, 'country', OPTIONS.country),
    hobbies: selectedOptions(body, 'hobbies', OPTIONS.hobbies),
    primaryCourse: selectedOption(body, 'primary_course', OPTIONS.primary_course),
    electives: selectedOptions(body, 'electives', OPTIONS.electives),
  };
}

function validateRating(body) {
  const subjectId = Number(body.subjectId);
  if (!Number.isSafeInteger(subjectId) || subjectId <= 0) {
    throw new ValidationError('Choose a valid subject.');
  }
  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    throw new ValidationError('Rating must be between 1 and 5.');
  }
  const comment = body.comment === undefined ? '' : body.comment;
  if (typeof comment !== 'string' || comment.trim().length > 1000) {
    throw new ValidationError('Comments must be 1000 characters or fewer.');
  }
  return { subjectId, rating: body.rating, comment: comment.trim() };
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function createApp({
  pool,
  uploadDir = 'uploads/cv',
  rootDir = path.join(__dirname, '..'),
  sessionStore,
  sessionSecret,
} = {}) {
  if (!pool || typeof pool.query !== 'function') {
    throw new TypeError('createApp requires a PostgreSQL pool with a query method.');
  }
  if (typeof sessionSecret !== 'string' || sessionSecret.length < 32) {
    throw new TypeError('A session secret of at least 32 characters is required.');
  }

  const resolvedUploadDir = path.resolve(uploadDir);
  fs.mkdirSync(resolvedUploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: resolvedUploadDir,
    filename: (_req, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  });
  const upload = multer({
    storage,
    limits: { fileSize: MAX_CV_SIZE, files: 1, fields: 20, parts: 21, fieldSize: 10_000 },
    fileFilter: (_req, file, callback) => {
      if (!ALLOWED_EXTENSIONS.has(path.extname(file.originalname).toLowerCase())) {
        callback(new UnsupportedFileTypeError('Only PDF, DOC or DOCX files are allowed.'));
        return;
      }
      callback(null, true);
    },
  });

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '20kb' }));
  app.use(session({
    name: 'student-portal.sid',
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 8 * 60 * 60 * 1000,
    },
  }));

  const requireRole = (role) => (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ message: 'Please sign in first.' });
    if (req.session.user.role !== role) {
      return res.status(403).json({ message: 'You do not have permission to access this page.' });
    }
    return next();
  };
  const requireStudent = requireRole('student');
  const requireAdmin = requireRole('admin');

  app.get('/', (_req, res) => res.sendFile(path.join(rootDir, 'studentsurvey.html')));
  app.get('/register', (_req, res) => res.sendFile(path.join(rootDir, 'register.html')));
  for (const asset of [
    'studentsurvey.css',
    'studentsurvey.js',
    'register.js',
    'portal-common.js',
  ]) {
    app.get(`/${asset}`, (_req, res) => res.sendFile(path.join(rootDir, asset)));
  }
  app.get('/assets/:asset', (req, res, next) => {
    if (!['khazar-icon.png', 'khazar-wordmark.jpg', 'khazar-campus.jpeg'].includes(req.params.asset)) {
      return res.status(404).end();
    }
    return res.sendFile(path.join(rootDir, 'assets', req.params.asset), (error) => {
      if (error) next(error);
    });
  });

  app.get('/api/session', (req, res) => {
    res.json({ user: req.session.user || null });
  });

  app.post('/api/register', upload.single('cv'), async (req, res, next) => {
    let savedFile = req.file?.path;
    try {
      const student = validateRegistration(req.body, req.file);
      const passwordHash = await bcrypt.hash(student.password, 12);
      const result = await pool.query(
        `INSERT INTO students (
          name, surname, email, password_hash, gender, country, hobbies,
          primary_course, electives, cv_original_name, cv_filename
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING id, email, name, surname`,
        [
          student.name,
          student.surname,
          student.email,
          passwordHash,
          student.gender,
          student.country,
          student.hobbies,
          student.primaryCourse,
          student.electives,
          path.basename(req.file.originalname),
          path.basename(req.file.path),
        ],
      );
      const row = result.rows[0];
      savedFile = undefined;
      await regenerateSession(req);
      req.session.user = {
        id: row.id,
        email: row.email,
        name: `${row.name} ${row.surname}`,
        role: 'student',
      };
      await saveSession(req);
      return res.status(201).json({ user: req.session.user });
    } catch (error) {
      if (savedFile) {
        try {
          await fs.promises.unlink(savedFile);
        } catch (cleanupError) {
          if (cleanupError.code !== 'ENOENT') {
            console.error('Could not remove an unreferenced CV upload:', cleanupError);
          }
        }
      }
      return next(error);
    }
  });

  app.post('/api/login', async (req, res, next) => {
    try {
      const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body.password === 'string' ? req.body.password : '';
      const role = req.body.role === 'admin' ? 'admin' : 'student';
      if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
      }

      const table = role === 'admin' ? 'admins' : 'students';
      const result = await pool.query(
        `SELECT id, email, password_hash, ${role === 'student' ? 'name, surname' : "'' AS name, '' AS surname"}
         FROM ${table} WHERE email = $1`,
        [email],
      );
      const account = result.rows[0];
      if (!account || !(await bcrypt.compare(password, account.password_hash))) {
        return res.status(401).json({ message: 'Email or password is incorrect.' });
      }

      await regenerateSession(req);
      req.session.user = {
        id: account.id,
        email: account.email,
        name: role === 'student' ? `${account.name} ${account.surname}` : 'Administrator',
        role,
      };
      await saveSession(req);
      return res.json({ user: req.session.user });
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/logout', async (req, res, next) => {
    try {
      await destroySession(req);
      res.clearCookie('student-portal.sid', {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
      });
      return res.json({ message: 'Signed out.' });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/profile', requireStudent, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT name, surname, email, gender, country, hobbies, primary_course,
          electives, cv_original_name, created_at
         FROM students WHERE id = $1`,
        [req.session.user.id],
      );
      if (!result.rows[0]) return res.status(404).json({ message: 'Profile not found.' });
      return res.json({ profile: result.rows[0] });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/profile/cv', requireStudent, async (req, res, next) => {
    try {
      const result = await pool.query(
        'SELECT cv_original_name, cv_filename FROM students WHERE id = $1',
        [req.session.user.id],
      );
      if (!result.rows[0]) return res.status(404).json({ message: 'Profile not found.' });
      const filePath = path.join(resolvedUploadDir, path.basename(result.rows[0].cv_filename));
      return res.download(filePath, path.basename(result.rows[0].cv_original_name), (error) => {
        if (error && !res.headersSent) next(error);
      });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/dashboard', requireStudent, async (req, res, next) => {
    try {
      const termResult = await pool.query(
        'SELECT id, name FROM terms WHERE is_current = TRUE',
      );
      const term = termResult.rows[0];
      if (!term) return res.status(503).json({ message: 'No current term is configured.' });

      await pool.query(
        `INSERT INTO grades (student_id, subject_id, term_id, grade, is_sample)
         SELECT $1, subject.id, $2, floor(random() * 41 + 60)::smallint, TRUE
         FROM subjects AS subject
         ON CONFLICT (student_id, subject_id, term_id) DO NOTHING`,
        [req.session.user.id, term.id],
      );
      const result = await pool.query(
        `SELECT subject.id AS subject_id, subject.code AS subject_code, subject.name AS subject_name,
          teacher.name AS teacher_name, grades.grade, grades.is_sample,
          (ratings.id IS NOT NULL) AS rated
         FROM grades
         JOIN subjects AS subject ON subject.id = grades.subject_id
         JOIN teachers AS teacher ON teacher.id = subject.teacher_id
         LEFT JOIN subject_ratings AS ratings
           ON ratings.student_id = grades.student_id
          AND ratings.subject_id = grades.subject_id
          AND ratings.term_id = grades.term_id
         WHERE grades.student_id = $1 AND grades.term_id = $2
         ORDER BY subject.name`,
        [req.session.user.id, term.id],
      );
      return res.json({ term: term.name, grades: result.rows });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/surveys', requireStudent, async (req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT rating.id, term.name AS term, subject.name AS subject_name,
          teacher.name AS teacher_name, rating.rating, rating.comment, rating.created_at
         FROM subject_ratings AS rating
         JOIN terms AS term ON term.id = rating.term_id
         JOIN subjects AS subject ON subject.id = rating.subject_id
         JOIN teachers AS teacher ON teacher.id = subject.teacher_id
         WHERE rating.student_id = $1
         ORDER BY rating.created_at DESC`,
        [req.session.user.id],
      );
      return res.json({ surveys: result.rows });
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/surveys', requireStudent, async (req, res, next) => {
    try {
      const { subjectId, rating, comment } = validateRating(req.body);
      const result = await pool.query(
        `INSERT INTO subject_ratings (student_id, subject_id, term_id, rating, comment)
         SELECT $1, subject.id, term.id, $3, $4
         FROM subjects AS subject CROSS JOIN terms AS term
         WHERE subject.id = $2 AND term.is_current = TRUE
         RETURNING id`,
        [req.session.user.id, subjectId, rating, comment],
      );
      if (!result.rows[0]) {
        return res.status(400).json({ message: 'Subject or current term was not found.' });
      }
      return res.status(201).json({ message: 'Your rating has been recorded.' });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/admin/ratings', requireAdmin, async (_req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT term.name AS term, subject.code AS subject_code, subject.name AS subject_name,
          teacher.name AS teacher_name, COUNT(rating.id)::integer AS response_count,
          ROUND(AVG(rating.rating)::numeric, 2) AS average_rating,
          COALESCE(
            json_agg(json_build_object('rating', rating.rating, 'comment', rating.comment)
              ORDER BY rating.created_at DESC) FILTER (WHERE rating.id IS NOT NULL),
            '[]'::json
          ) AS responses
         FROM subjects AS subject
         JOIN teachers AS teacher ON teacher.id = subject.teacher_id
         CROSS JOIN terms AS term
         LEFT JOIN subject_ratings AS rating
           ON rating.subject_id = subject.id AND rating.term_id = term.id
         GROUP BY term.id, subject.id, subject.code, teacher.id
         ORDER BY term.name DESC, subject.name`,
      );
      return res.json({ ratings: result.rows });
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/admin/grades', requireAdmin, async (_req, res, next) => {
    try {
      const result = await pool.query(
        `SELECT term.name AS term, student.id AS student_id,
          student.name AS student_name, student.surname AS student_surname,
          student.email AS student_email, subject.id AS subject_id,
          subject.code AS subject_code, subject.name AS subject_name,
          teacher.name AS teacher_name, grade.grade, grade.is_sample
         FROM terms AS term
         CROSS JOIN students AS student
         CROSS JOIN subjects AS subject
         JOIN teachers AS teacher ON teacher.id = subject.teacher_id
         LEFT JOIN grades AS grade
           ON grade.student_id = student.id
          AND grade.subject_id = subject.id
          AND grade.term_id = term.id
         WHERE term.is_current = TRUE
         ORDER BY student.surname, student.name, subject.name`,
      );
      return res.json({ grades: result.rows });
    } catch (error) {
      return next(error);
    }
  });

  app.use((req, res) => res.status(404).json({ message: 'Not found.' }));
  app.use((error, _req, res, _next) => {
    if (error instanceof ValidationError || error instanceof UnsupportedFileTypeError) {
      return res.status(400).json({ message: error.message });
    }
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'The CV must be 5 MB or smaller.' });
      }
      return res.status(400).json({ message: 'The uploaded form is invalid.' });
    }
    if (error.code === '23505') {
      return res.status(409).json({ message: 'This account or subject rating already exists.' });
    }

    console.error('Portal request failed:', error);
    return res.status(500).json({ message: 'The request could not be completed.' });
  });

  return app;
}

async function bootstrapAdmin(pool, email, password) {
  if (!email && !password) return false;
  if (!email || !password) {
    throw new Error('Set both ADMIN_EMAIL and ADMIN_PASSWORD to bootstrap the admin account.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
    throw new Error('ADMIN_EMAIL must be valid and ADMIN_PASSWORD must be at least 12 characters.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO admins (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO NOTHING`,
    [email.toLowerCase(), passwordHash],
  );
  return true;
}

module.exports = { bootstrapAdmin, createApp };
