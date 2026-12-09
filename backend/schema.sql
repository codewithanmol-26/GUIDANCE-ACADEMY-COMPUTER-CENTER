CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT,
  reg_no TEXT UNIQUE,
  teacher_code TEXT UNIQUE,
  roll_no TEXT,
  batch TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','teacher','director','admin')),
  fees_total INT NOT NULL DEFAULT 0,
  fees_paid INT NOT NULL DEFAULT 0,
  father_name TEXT,
  dob DATE,
  address TEXT,
  qualification TEXT,
  subject_specialty TEXT,
  designation TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  deleted_at TIMESTAMPTZ,
  deleted_by INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE users ALTER COLUMN email DROP NOT NULL;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student','teacher','director','admin'));
ALTER TABLE users ADD COLUMN IF NOT EXISTS reg_no TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS teacher_code TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS roll_no TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS batch TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS fees_total INT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS fees_paid INT NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS father_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS dob DATE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS qualification TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS subject_specialty TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS designation TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_by INT;
CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users (deleted_at) WHERE deleted_at IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_reg_no ON users (reg_no) WHERE reg_no IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_teacher_code ON users (teacher_code) WHERE teacher_code IS NOT NULL;

CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  target TEXT,
  duration TEXT,
  subjects TEXT,
  timings TEXT,
  mode TEXT DEFAULT 'Offline',
  fees INT DEFAULT 0,
  active BOOLEAN DEFAULT true
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_name ON courses (name);

CREATE TABLE IF NOT EXISTS enrollments (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  course_id INT REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS attendance (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id INT REFERENCES courses(id) ON DELETE SET NULL,
  att_date DATE NOT NULL,
  session_no INT NOT NULL DEFAULT 1,
  status TEXT NOT NULL CHECK (status IN ('present','absent','late')),
  marked_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, att_date, session_no)
);

CREATE TABLE IF NOT EXISTS question_bank (
  id SERIAL PRIMARY KEY,
  subject TEXT NOT NULL,
  chapter TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct INT NOT NULL,
  marks INT NOT NULL DEFAULT 1,
  negative INT NOT NULL DEFAULT 0,
  explanation TEXT DEFAULT '',
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tests (
  id SERIAL PRIMARY KEY,
  course_id INT REFERENCES courses(id) ON DELETE SET NULL,
  subject TEXT,
  title TEXT NOT NULL,
  minutes INT NOT NULL DEFAULT 30,
  start_at TIMESTAMPTZ,
  end_at TIMESTAMPTZ,
  marks_per_q INT NOT NULL DEFAULT 1,
  negative_per_q INT NOT NULL DEFAULT 0,
  all_students BOOLEAN NOT NULL DEFAULT true,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  deleted_at TIMESTAMPTZ,
  deleted_by INT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE tests ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS start_at TIMESTAMPTZ;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS end_at TIMESTAMPTZ;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS marks_per_q INT NOT NULL DEFAULT 1;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS negative_per_q INT NOT NULL DEFAULT 0;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS all_students BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE tests ADD COLUMN IF NOT EXISTS deleted_by INT;

CREATE TABLE IF NOT EXISTS test_assignments (
  test_id INT REFERENCES tests(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (test_id, user_id)
);

CREATE TABLE IF NOT EXISTS questions (
  id SERIAL PRIMARY KEY,
  test_id INT REFERENCES tests(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct INT NOT NULL,
  topic TEXT,
  explanation TEXT,
  marks INT DEFAULT 1,
  negative INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS attempts (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  test_id INT REFERENCES tests(id) ON DELETE CASCADE,
  score INT,
  max_score INT,
  correct_count INT NOT NULL DEFAULT 0,
  wrong_count INT NOT NULL DEFAULT 0,
  skipped_count INT NOT NULL DEFAULT 0,
  time_taken_sec INT NOT NULL DEFAULT 0,
  topic_stats JSONB,
  answers JSONB,
  review JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE attempts ADD COLUMN IF NOT EXISTS correct_count INT NOT NULL DEFAULT 0;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS wrong_count INT NOT NULL DEFAULT 0;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS skipped_count INT NOT NULL DEFAULT 0;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS time_taken_sec INT NOT NULL DEFAULT 0;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS topic_stats JSONB;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS review JSONB;

CREATE TABLE IF NOT EXISTS notices (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doubts (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  subject TEXT,
  question TEXT NOT NULL,
  answer TEXT,
  answered_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS password_reset_otps (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Performance indexes for auth, portals, tests, and analytics
CREATE INDEX IF NOT EXISTS idx_reset_otps_email_created ON password_reset_otps (LOWER(email), created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_upper_reg ON users (UPPER(reg_no)) WHERE reg_no IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_upper_tcode ON users (UPPER(teacher_code)) WHERE teacher_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users (LOWER(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_enrollments_user ON enrollments (user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance (user_id, att_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (att_date DESC);
CREATE INDEX IF NOT EXISTS idx_questions_test ON questions (test_id);
CREATE INDEX IF NOT EXISTS idx_attempts_user_id ON attempts (user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_attempts_test ON attempts (test_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_user ON test_assignments (user_id);
CREATE INDEX IF NOT EXISTS idx_qbank_subject ON question_bank (subject, id DESC);
