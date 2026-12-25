CREATE TABLE IF NOT EXISTS students (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  surname VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('female', 'male', 'other')),
  country VARCHAR(10) NOT NULL CHECK (country IN ('AZ', 'TR', 'DE', 'GB', 'US', 'other')),
  hobbies TEXT[] NOT NULL DEFAULT '{}',
  primary_course VARCHAR(30) NOT NULL DEFAULT 'web_dev' CHECK (
    primary_course IN ('web_dev', 'oop', 'databases', 'networks', 'ai')
  ),
  electives TEXT[] NOT NULL DEFAULT '{}',
  cv_original_name TEXT NOT NULL,
  cv_filename TEXT NOT NULL,
  satisfaction SMALLINT CHECK (satisfaction BETWEEN 1 AND 5),
  support_channel VARCHAR(20) CHECK (support_channel IN ('email', 'portal', 'office')),
  positives TEXT[] NOT NULL DEFAULT '{}',
  feedback TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Allow an existing installation of the original combined registration/survey form to upgrade.
ALTER TABLE students ALTER COLUMN primary_course SET DEFAULT 'web_dev';
ALTER TABLE students ALTER COLUMN satisfaction DROP NOT NULL;
ALTER TABLE students ALTER COLUMN support_channel DROP NOT NULL;
UPDATE students SET positives = '{}' WHERE positives IS NULL;
ALTER TABLE students ALTER COLUMN positives SET DEFAULT '{}';
ALTER TABLE students ALTER COLUMN positives SET NOT NULL;
ALTER TABLE students ALTER COLUMN feedback SET DEFAULT '';
ALTER TABLE students ALTER COLUMN feedback SET NOT NULL;

CREATE TABLE IF NOT EXISTS admins (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS terms (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(40) NOT NULL UNIQUE,
  is_current BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE UNIQUE INDEX IF NOT EXISTS terms_one_current_idx ON terms (is_current) WHERE is_current;

CREATE TABLE IF NOT EXISTS teachers (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS subjects (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  teacher_id BIGINT NOT NULL REFERENCES teachers(id)
);

CREATE TABLE IF NOT EXISTS grades (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id BIGINT NOT NULL REFERENCES subjects(id),
  term_id BIGINT NOT NULL REFERENCES terms(id),
  grade SMALLINT NOT NULL CHECK (grade BETWEEN 0 AND 100),
  is_sample BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, term_id)
);

CREATE TABLE IF NOT EXISTS subject_ratings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id BIGINT NOT NULL REFERENCES subjects(id),
  term_id BIGINT NOT NULL REFERENCES terms(id),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment VARCHAR(1000) NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject_id, term_id)
);

CREATE TABLE IF NOT EXISTS user_sessions (
  sid VARCHAR NOT NULL PRIMARY KEY,
  sess JSON NOT NULL,
  expire TIMESTAMP(6) NOT NULL
);
CREATE INDEX IF NOT EXISTS user_sessions_expire_idx ON user_sessions (expire);

UPDATE terms SET is_current = FALSE WHERE is_current;
INSERT INTO terms (name, is_current) VALUES ('Fall 2026', TRUE)
ON CONFLICT (name) DO UPDATE SET is_current = TRUE;

INSERT INTO teachers (name, email) VALUES
  ('Leyla Mammadova', 'leyla.mammadova@example.edu'),
  ('Rashad Aliyev', 'rashad.aliyev@example.edu'),
  ('Aysel Karimova', 'aysel.karimova@example.edu'),
  ('Murad Huseynov', 'murad.huseynov@example.edu'),
  ('Nigar Hasanli', 'nigar.hasanli@example.edu')
ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name;

INSERT INTO subjects (code, name, teacher_id)
SELECT seed.code, seed.name, teacher.id
FROM (VALUES
  ('web_dev', 'Web Development', 'leyla.mammadova@example.edu'),
  ('oop', 'Object-Oriented Programming', 'rashad.aliyev@example.edu'),
  ('databases', 'Database Systems', 'aysel.karimova@example.edu'),
  ('networks', 'Computer Networks', 'murad.huseynov@example.edu'),
  ('ai', 'Artificial Intelligence', 'nigar.hasanli@example.edu'),
  ('ui_ux', 'Interface Design', 'leyla.mammadova@example.edu')
) AS seed(code, name, teacher_email)
JOIN teachers AS teacher ON teacher.email = seed.teacher_email
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, teacher_id = EXCLUDED.teacher_id;

INSERT INTO terms (name, is_current) VALUES ('Legacy submissions', FALSE)
ON CONFLICT (name) DO NOTHING;

INSERT INTO subject_ratings (student_id, subject_id, term_id, rating, comment, created_at)
SELECT student.id, subject.id, term.id, student.satisfaction,
  LEFT(student.feedback, 1000), student.created_at
FROM students AS student
JOIN subjects AS subject ON subject.code = student.primary_course
JOIN terms AS term ON term.name = 'Legacy submissions'
WHERE student.satisfaction IS NOT NULL
ON CONFLICT (student_id, subject_id, term_id) DO NOTHING;
