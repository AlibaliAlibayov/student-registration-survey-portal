'use strict';

const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const multer = require('multer');

const MAX_CV_SIZE = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const OPTIONS = {
  gender: new Set(['female', 'male', 'other']),
  country: new Set(['AZ', 'TR', 'DE', 'GB', 'US', 'other']),
  hobbies: new Set(['coding', 'gaming', 'reading', 'design', 'sports', 'music']),
  primary_course: new Set(['web_dev', 'oop', 'databases', 'networks', 'ai']),
  electives: new Set(['ui_ux', 'cloud', 'security']),
  support_channel: new Set(['email', 'portal', 'office']),
  positives: new Set(['clear_steps', 'course_variety', 'fast_upload']),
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

function validateSubmission(body, file) {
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

  const satisfactionValue = body.satisfaction;
  if (typeof satisfactionValue !== 'string' || !/^[1-5]$/.test(satisfactionValue)) {
    throw new ValidationError('satisfaction must be a rating from 1 to 5.');
  }

  const feedback = body.feedback === undefined ? '' : body.feedback;
  if (typeof feedback !== 'string' || feedback.trim().length > 2000) {
    throw new ValidationError('feedback must be 2000 characters or fewer.');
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
    satisfaction: Number(satisfactionValue),
    supportChannel: selectedOption(body, 'support_channel', OPTIONS.support_channel),
    positives: selectedOptions(body, 'positives', OPTIONS.positives),
    feedback: feedback.trim(),
  };
}

function createApp({ pool, uploadDir = 'uploads/cv', rootDir = path.join(__dirname, '..') }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new TypeError('createApp requires a PostgreSQL pool with a query method.');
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
      const extension = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(extension)) {
        callback(new UnsupportedFileTypeError('Only PDF, DOC or DOCX files are allowed.'));
        return;
      }
      callback(null, true);
    },
  });

  const app = express();
  app.disable('x-powered-by');

  app.get('/', (_req, res) => res.sendFile(path.join(rootDir, 'studentsurvey.html')));
  app.get('/studentsurvey.css', (_req, res) => res.sendFile(path.join(rootDir, 'studentsurvey.css')));
  app.get('/studentsurvey.js', (_req, res) => res.sendFile(path.join(rootDir, 'studentsurvey.js')));

  app.post('/api/students', upload.single('cv'), async (req, res, next) => {
    let savedFile = req.file?.path;
    try {
      const submission = validateSubmission(req.body, req.file);
      const passwordHash = await bcrypt.hash(submission.password, 12);
      const result = await pool.query(
        `INSERT INTO students (
          name, surname, email, password_hash, gender, country, hobbies,
          primary_course, electives, cv_original_name, cv_filename,
          satisfaction, support_channel, positives, feedback
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15
        ) RETURNING id`,
        [
          submission.name,
          submission.surname,
          submission.email,
          passwordHash,
          submission.gender,
          submission.country,
          submission.hobbies,
          submission.primaryCourse,
          submission.electives,
          path.basename(req.file.originalname),
          path.basename(req.file.path),
          submission.satisfaction,
          submission.supportChannel,
          submission.positives,
          submission.feedback,
        ],
      );

      savedFile = undefined;
      res.status(201).json({
        message: 'Student registration submitted successfully.',
        id: result.rows[0].id,
      });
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
      next(error);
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
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    console.error('Student submission failed:', error);
    return res.status(500).json({ message: 'The submission could not be saved.' });
  });

  return app;
}

module.exports = { createApp };
