CREATE TABLE IF NOT EXISTS students (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  surname VARCHAR(100) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('female', 'male', 'other')),
  country VARCHAR(10) NOT NULL CHECK (country IN ('AZ', 'TR', 'DE', 'GB', 'US', 'other')),
  hobbies TEXT[] NOT NULL DEFAULT '{}',
  primary_course VARCHAR(30) NOT NULL CHECK (
    primary_course IN ('web_dev', 'oop', 'databases', 'networks', 'ai')
  ),
  electives TEXT[] NOT NULL DEFAULT '{}',
  cv_original_name TEXT NOT NULL,
  cv_filename TEXT NOT NULL,
  satisfaction SMALLINT NOT NULL CHECK (satisfaction BETWEEN 1 AND 5),
  support_channel VARCHAR(20) NOT NULL CHECK (support_channel IN ('email', 'portal', 'office')),
  positives TEXT[] NOT NULL DEFAULT '{}',
  feedback TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
