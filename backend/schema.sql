CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','teacher','admin')),
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE courses (
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, target TEXT, duration TEXT,
  subjects TEXT, timings TEXT, mode TEXT, fees INT, active BOOLEAN DEFAULT true
);
CREATE TABLE enrollments (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  course_id INT REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, course_id)
);
CREATE TABLE tests (
  id SERIAL PRIMARY KEY, course_id INT REFERENCES courses(id),
  title TEXT NOT NULL, minutes INT NOT NULL DEFAULT 30,
  created_by INT REFERENCES users(id), created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE questions (
  id SERIAL PRIMARY KEY, test_id INT REFERENCES tests(id) ON DELETE CASCADE,
  text TEXT NOT NULL, options JSONB NOT NULL, correct INT NOT NULL,
  topic TEXT, explanation TEXT, marks INT DEFAULT 4, negative INT DEFAULT 1
);
CREATE TABLE attempts (
  id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id), test_id INT REFERENCES tests(id),
  score INT, max_score INT, answers JSONB, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE notices (
  id SERIAL PRIMARY KEY, title TEXT NOT NULL, created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE doubts (
  id SERIAL PRIMARY KEY, user_id INT REFERENCES users(id), subject TEXT,
  question TEXT NOT NULL, answer TEXT, answered_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
