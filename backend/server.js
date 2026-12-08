require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false } });
const q = (text, params) => pool.query(text, params);
const app = express();
app.use(helmet());
app.use(cors({ origin: (process.env.CORS_ORIGINS || '').split(',') }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { error: 'Too many attempts. Try later.' } });

// ---------- helpers ----------
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const sign = u => jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Please log in' }); }
};
const role = (...r) => (req, res, next) => r.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed' });
const bad = (res, msg) => res.status(400).json({ error: msg });
const okEmail = e => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);

// ---------- PUBLIC (no login) ----------
app.get('/api/courses', wrap(async (req, res) => res.json((await q('SELECT * FROM courses WHERE active ORDER BY id')).rows)));
app.get('/api/notices', wrap(async (req, res) => res.json((await q('SELECT * FROM notices ORDER BY id DESC LIMIT 20')).rows)));

// ---------- AUTH ----------
app.post('/api/auth/signup', loginLimit, wrap(async (req, res) => {   // creates STUDENTS only
  const { name, email, phone, password } = req.body;
  if (!name || !okEmail(email) || !password || password.length < 8) return bad(res, 'Name, valid email and 8+ char password required');
  try {
    const r = await q("INSERT INTO users(name,email,phone,password_hash,role) VALUES($1,$2,$3,$4,'student') RETURNING id,name,role",
      [name.trim(), email.toLowerCase(), phone || null, await bcrypt.hash(password, 12)]);
    res.json({ token: sign(r.rows[0]), role: 'student' });
  } catch (e) { if (e.code === '23505') return bad(res, 'Email already registered'); throw e; }
}));

async function doLogin(req, res, allowed) {
  const u = (await q('SELECT * FROM users WHERE email=$1', [String(req.body.email || '').toLowerCase()])).rows[0];
  const pass = u && await bcrypt.compare(String(req.body.password || ''), u.password_hash);
  if (!pass || !allowed.includes(u.role)) return res.status(401).json({ error: 'Invalid email or password' });
  res.json({ token: sign(u), role: u.role, name: u.name });   // frontend redirects by role
}
app.post('/api/auth/login', loginLimit, wrap((req, res) => doLogin(req, res, ['student', 'teacher'])));
app.post('/api/auth/admin-login', loginLimit, wrap((req, res) => doLogin(req, res, ['admin'])));  // used only by the admin site
app.get('/api/me', auth, (req, res) => res.json(req.user));

// ---------- STUDENT ----------
const student = [auth, role('student')];
app.get('/api/student/courses', student, wrap(async (req, res) =>
  res.json((await q('SELECT c.* FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=$1', [req.user.id])).rows)));
app.get('/api/student/tests', student, wrap(async (req, res) =>
  res.json((await q(`SELECT t.id,t.title,t.minutes,(SELECT count(*) FROM questions WHERE test_id=t.id)::int AS questions
    FROM tests t JOIN enrollments e ON e.course_id=t.course_id WHERE e.user_id=$1`, [req.user.id])).rows)));
app.get('/api/student/tests/:id', student, wrap(async (req, res) => {          // questions WITHOUT answers
  const ok = await q('SELECT 1 FROM tests t JOIN enrollments e ON e.course_id=t.course_id WHERE t.id=$1 AND e.user_id=$2', [req.params.id, req.user.id]);
  if (!ok.rowCount) return res.status(403).json({ error: 'Not enrolled' });
  res.json((await q('SELECT id,text,options,topic,marks,negative FROM questions WHERE test_id=$1 ORDER BY id', [req.params.id])).rows);
}));
app.post('/api/student/tests/:id/submit', student, wrap(async (req, res) => {  // scoring happens on the SERVER
  const given = req.body.answers || {};
  const qs = (await q('SELECT * FROM questions WHERE test_id=$1 ORDER BY id', [req.params.id])).rows;
  let score = 0, max = 0; const topics = {};
  const review = qs.map(x => {
    max += x.marks; const a = given[x.id]; topics[x.topic] ??= [0, 0]; topics[x.topic][1]++;
    if (a !== undefined && a !== null) { if (a === x.correct) { score += x.marks; topics[x.topic][0]++; } else score -= x.negative; }
    return { id: x.id, text: x.text, yourAnswer: a ?? null, correct: x.correct, explanation: x.explanation };
  });
  await q('INSERT INTO attempts(user_id,test_id,score,max_score,answers) VALUES($1,$2,$3,$4,$5)', [req.user.id, req.params.id, score, max, given]);
  res.json({ score, max, topics, review });
}));
app.get('/api/student/results', student, wrap(async (req, res) =>
  res.json((await q('SELECT a.*,t.title FROM attempts a JOIN tests t ON t.id=a.test_id WHERE a.user_id=$1 ORDER BY a.id DESC', [req.user.id])).rows)));
app.post('/api/student/doubts', student, wrap(async (req, res) => {
  if (!req.body.question) return bad(res, 'Question required');
  res.json((await q('INSERT INTO doubts(user_id,subject,question) VALUES($1,$2,$3) RETURNING *', [req.user.id, req.body.subject || null, req.body.question])).rows[0]);
}));

// ---------- TEACHER ----------
const teacher = [auth, role('teacher', 'admin')];
app.post('/api/teacher/tests', teacher, wrap(async (req, res) => {
  const { course_id, title, minutes, questions } = req.body;
  if (!title || !Array.isArray(questions) || !questions.length) return bad(res, 'Title and questions required');
  const t = (await q('INSERT INTO tests(course_id,title,minutes,created_by) VALUES($1,$2,$3,$4) RETURNING id', [course_id, title, minutes || 30, req.user.id])).rows[0];
  for (const x of questions)
    await q('INSERT INTO questions(test_id,text,options,correct,topic,explanation) VALUES($1,$2,$3,$4,$5,$6)', [t.id, x.text, JSON.stringify(x.options), x.correct, x.topic, x.explanation]);
  res.json({ id: t.id });
}));
app.get('/api/teacher/tests', teacher, wrap(async (req, res) =>
  res.json((await q('SELECT t.id,t.title,t.minutes,(SELECT count(*) FROM attempts WHERE test_id=t.id)::int AS attempts FROM tests t ORDER BY t.id DESC')).rows)));
app.get('/api/teacher/tests/:id/attempts', teacher, wrap(async (req, res) =>
  res.json((await q('SELECT a.score,a.max_score,a.created_at,u.name FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.test_id=$1 ORDER BY a.score DESC', [req.params.id])).rows)));
app.get('/api/teacher/doubts', teacher, wrap(async (req, res) =>
  res.json((await q('SELECT d.*,u.name FROM doubts d JOIN users u ON u.id=d.user_id WHERE answer IS NULL ORDER BY d.id')).rows)));
app.post('/api/teacher/doubts/:id/answer', teacher, wrap(async (req, res) => {
  await q('UPDATE doubts SET answer=$1, answered_by=$2 WHERE id=$3', [req.body.answer, req.user.id, req.params.id]); res.json({ ok: true });
}));

// ---------- ADMIN ----------
const admin = [auth, role('admin')];
app.get('/api/admin/users', admin, wrap(async (req, res) =>
  res.json((await q('SELECT id,name,email,phone,role,created_at FROM users ORDER BY id DESC')).rows)));
app.post('/api/admin/teachers', admin, wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !okEmail(email) || !password || password.length < 8) return bad(res, 'Invalid details');
  res.json((await q("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'teacher') RETURNING id,name,email",
    [name, email.toLowerCase(), await bcrypt.hash(password, 12)])).rows[0]);
}));
app.post('/api/admin/courses', admin, wrap(async (req, res) => {
  const c = req.body;
  res.json((await q('INSERT INTO courses(name,target,duration,subjects,timings,mode,fees) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    [c.name, c.target, c.duration, c.subjects, c.timings, c.mode, c.fees])).rows[0]);
}));
app.post('/api/admin/enroll', admin, wrap(async (req, res) => {
  await q('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.body.user_id, req.body.course_id]); res.json({ ok: true });
}));
app.post('/api/admin/notices', admin, wrap(async (req, res) =>
  res.json((await q('INSERT INTO notices(title) VALUES($1) RETURNING *', [req.body.title])).rows[0])));

// ---------- errors ----------
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });
app.listen(process.env.PORT || 4000, () => console.log('API running'));
