require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 8000,
  keepAlive: true,
  ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false }
});
const q = (text, params) => pool.query(text, params);

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : true }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, max: 400, validate: false }));
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, validate: false, message: { error: 'Too many attempts. Try later.' } });
const otpLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, validate: false, message: { error: 'Too many OTP requests. Please wait 15 minutes.' } });

// ---------- helpers ----------
const COACHING_EMAIL = process.env.COACHING_EMAIL || 'guidanceacademycomputercenter@gmail.com';
const escHtml = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const maskEmail = e => {
  const [loc, dom] = String(e || '').split('@');
  if (!dom) return e;
  return (loc.length <= 2 ? loc[0] + '*' : loc.slice(0, 2) + '***') + '@' + dom;
};
const hashOtp = (target, otp) => crypto.createHmac('sha256', process.env.JWT_SECRET || 'ga-otp-secret').update(String(target).toLowerCase() + ':' + String(otp).trim()).digest('hex');

async function sendOtpEmail({ to, name, otp, loginId, roleLabel }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const err = new Error('Email service not configured. Add RESEND_API_KEY in environment variables.');
    err.status = 503;
    throw err;
  }
  const from = process.env.MAIL_FROM || 'Guidance Academy <noreply@anmol.website>';
  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:500px;margin:0 auto;padding:24px;border:1px solid #E4E7EC;border-radius:14px;background:#FFFFFF;color:#1B2124">
      <h2 style="margin:0 0 8px;color:#5A4BDA">Guidance Academy &amp; Computer Center</h2>
      <p style="margin:0 0 16px;color:#5A6475;font-size:14px">Password Reset Verification</p>
      <p style="margin:0 0 12px">Hello <b>${escHtml(name || 'User')}</b>${roleLabel ? ` (${escHtml(roleLabel)})` : ''},</p>
      <p style="margin:0 0 16px">Use this 6-digit OTP to reset the password for account ID <b>${escHtml(loginId || to)}</b>:</p>
      <div style="background:#F1EFFF;border:1px dashed #5A4BDA;border-radius:12px;padding:16px;text-align:center;font-size:30px;font-weight:800;letter-spacing:8px;color:#4335B8;margin:16px 0">${otp}</div>
      <p style="margin:0 0 8px;font-size:13.5px;color:#5A6475">This OTP is valid for <b>10 minutes</b>. Do not share it with anyone.</p>
      <p style="margin:0;font-size:12.5px;color:#94A3B8">Coaching Support: ${escHtml(COACHING_EMAIL)}</p>
    </div>`;
  const text = `Hello ${name || 'User'},\n\nYour Guidance Academy password reset OTP for ${loginId || to} is: ${otp}\nValid for 10 minutes.\n\nCoaching Email: ${COACHING_EMAIL}`;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], reply_to: COACHING_EMAIL, subject: `${otp} is your Guidance Academy OTP (${loginId || name || 'Reset'})`, html, text })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || data.error || 'Failed to send OTP email via Resend');
    err.status = 502;
    throw err;
  }
  return data;
}
let schemaReady = null;
function ensureLatestSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await q(`
        ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
        ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('student','teacher','director','admin'));
        ALTER TABLE users ADD COLUMN IF NOT EXISTS designation TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_by INT;
        ALTER TABLE tests ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
        ALTER TABLE tests ADD COLUMN IF NOT EXISTS deleted_by INT;
        ALTER TABLE question_bank ADD COLUMN IF NOT EXISTS chapter TEXT NOT NULL DEFAULT '';
        ALTER TABLE attendance ADD COLUMN IF NOT EXISTS session_no INT NOT NULL DEFAULT 1;
        DO $$
        DECLARE c TEXT;
        BEGIN
          SELECT conname INTO c FROM pg_constraint
          WHERE conrelid='attendance'::regclass AND contype='u' AND conname <> 'attendance_user_date_sess_key'
          LIMIT 1;
          IF c IS NOT NULL THEN
            EXECUTE 'ALTER TABLE attendance DROP CONSTRAINT ' || quote_ident(c);
          END IF;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conrelid='attendance'::regclass AND conname='attendance_user_date_sess_key'
          ) THEN
            ALTER TABLE attendance ADD CONSTRAINT attendance_user_date_sess_key UNIQUE (user_id, att_date, session_no);
          END IF;
        END $$;
        CREATE INDEX IF NOT EXISTS idx_users_deleted_at ON users (deleted_at) WHERE deleted_at IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_tests_deleted_at ON tests (deleted_at) WHERE deleted_at IS NOT NULL;
        DELETE FROM users WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';
        DELETE FROM tests WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days';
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
      `);
      const dir = await q("SELECT id FROM users WHERE role='director' OR UPPER(teacher_code)='GAD101' LIMIT 1");
      if (!dir.rowCount) {
        const hash = await bcrypt.hash('GAD@101', 10);
        const emailUsed = await q('SELECT id FROM users WHERE LOWER(email)=$1 LIMIT 1', [COACHING_EMAIL.toLowerCase()]);
        await q(
          "INSERT INTO users(name,teacher_code,email,password_hash,role,designation) VALUES($1,'GAD101',$2,$3,'director','Director of Coaching') ON CONFLICT DO NOTHING",
          ['Director (Guidance Academy)', emailUsed.rowCount ? null : COACHING_EMAIL, hash]
        );
      }
    })().catch(err => { schemaReady = null; throw err; });
  }
  return schemaReady;
}
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const sign = u => jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
const auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
};
const role = (...r) => (req, res, next) => (r.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed' }));
const bad = (res, msg) => res.status(400).json({ error: msg });
const okEmail = e => typeof e === 'string' && /^\S+@\S+\.\S+$/.test(e);
const todayISO = () => new Date().toISOString().slice(0, 10);
const normReg = s => String(s || '').trim().toUpperCase().replace(/^GACC-?2026-?/, 'GACC').replace(/\s+/g, '');
const normCode = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
const isReleased = endAt => !endAt || Date.now() >= new Date(endAt).getTime();

function aggregateTopicStats(attemptRows) {
  const topics = {};
  for (const row of attemptRows) {
    const stats = row.topic_stats || {};
    for (const [topic, val] of Object.entries(stats)) {
      if (!Array.isArray(val) || val.length < 2) continue;
      topics[topic] ??= [0, 0];
      topics[topic][0] += Number(val[0]) || 0;
      topics[topic][1] += Number(val[1]) || 0;
    }
  }
  return Object.entries(topics).map(([topic, [correct, total]]) => ({
    topic,
    correct,
    total,
    pct: total ? Math.round((correct / total) * 100) : 0
  })).sort((a, b) => a.pct - b.pct);
}

async function getStudentRecords({ search = '', courseId = null } = {}) {
  await ensureLatestSchema();
  const params = [];
  const conds = ["u.role='student'", 'u.deleted_at IS NULL'];
  if (search) {
    params.push(`%${search.toLowerCase()}%`);
    conds.push(`(LOWER(u.name) LIKE $${params.length} OR LOWER(COALESCE(u.email,'')) LIKE $${params.length} OR LOWER(COALESCE(u.reg_no,'')) LIKE $${params.length} OR LOWER(COALESCE(u.roll_no,'')) LIKE $${params.length})`);
  }
  if (courseId) {
    params.push(Number(courseId));
    conds.push(`EXISTS (SELECT 1 FROM enrollments e2 WHERE e2.user_id=u.id AND e2.course_id=$${params.length})`);
  }

  const sql = `
    WITH enroll_agg AS (
      SELECT e.user_id, string_agg(c.name, ', ' ORDER BY c.id) AS courses
      FROM enrollments e JOIN courses c ON c.id=e.course_id
      GROUP BY e.user_id
    ),
    att_agg AS (
      SELECT user_id,
        COUNT(*)::int AS att_total,
        COUNT(*) FILTER (WHERE status IN ('present','late'))::int AS att_present
      FROM attendance
      GROUP BY user_id
    ),
    attempt_agg AS (
      SELECT user_id,
        COUNT(*)::int AS tests_taken,
        COALESCE(ROUND(AVG(CASE WHEN max_score > 0 THEN GREATEST(0, score::numeric) / max_score * 100 ELSE 0 END)), 0)::int AS avg_pct
      FROM attempts
      GROUP BY user_id
    )
    SELECT u.id, u.name, u.email, u.phone, u.reg_no, u.roll_no, u.batch, u.fees_total, u.fees_paid, u.created_at,
      COALESCE(ea.courses, '') AS courses,
      COALESCE(aa.att_total, 0) AS att_total,
      COALESCE(aa.att_present, 0) AS att_present,
      COALESCE(ta.tests_taken, 0) AS tests_taken,
      COALESCE(ta.avg_pct, 0) AS avg_pct
    FROM users u
    LEFT JOIN enroll_agg ea ON ea.user_id=u.id
    LEFT JOIN att_agg aa ON aa.user_id=u.id
    LEFT JOIN attempt_agg ta ON ta.user_id=u.id
    WHERE ${conds.join(' AND ')}
    ORDER BY COALESCE(u.reg_no, '') ASC, u.id DESC`;
  const rows = (await q(sql, params)).rows;
  return rows.map(r => ({
    ...r,
    att_pct: r.att_total ? Math.round((r.att_present / r.att_total) * 100) : 0
  }));
}

// ---------- HEALTH & PUBLIC ----------
app.get('/api/health', async (req, res) => {
  try {
    await q('SELECT 1');
    res.json({ ok: true, jwt: Boolean(process.env.JWT_SECRET) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.code || e.message });
  }
});

app.get('/api/courses', wrap(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.json((await q('SELECT * FROM courses WHERE active ORDER BY id')).rows);
}));

app.get('/api/notices', wrap(async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.json((await q('SELECT * FROM notices ORDER BY id DESC LIMIT 20')).rows);
}));

app.get('/api/faculty', wrap(async (req, res) => {
  await ensureLatestSchema();
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.json((await q(
    "SELECT id,name,teacher_code,role,designation,qualification,subject_specialty FROM users WHERE role IN ('director','teacher') AND active=true AND deleted_at IS NULL ORDER BY CASE WHEN role='director' THEN 0 ELSE 1 END, id ASC"
  )).rows);
}));

// ---------- AUTH ----------
async function nextRegNo(client = pool) {
  const r = await client.query("SELECT reg_no FROM users WHERE reg_no ~ '^GACC[0-9]+$' ORDER BY SUBSTRING(reg_no FROM '[0-9]+')::int DESC LIMIT 1");
  const last = r.rows[0]?.reg_no ? Number(r.rows[0].reg_no.replace(/\D/g, '')) : 400;
  return 'GACC' + (last + 1);
}

app.post('/api/auth/signup', loginLimit, wrap(async (req, res) => {
  const { name, email, phone, password, reg_no, course_id } = req.body;
  if (!name || !password || password.length < 6) {
    return bad(res, 'Name and 6+ character password required');
  }
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  const reg = reg_no ? normReg(reg_no) : await nextRegNo();
  try {
    const r = await q(
      "INSERT INTO users(name,email,phone,reg_no,password_hash,role) VALUES($1,$2,$3,$4,$5,'student') RETURNING id,name,role,reg_no",
      [name.trim(), email ? email.toLowerCase() : null, phone || null, reg, await bcrypt.hash(password, 10)]
    );
    const user = r.rows[0];
    if (course_id) {
      await q('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [user.id, Number(course_id)]);
    }
    res.json({ token: sign(user), role: 'student', name: user.name, reg_no: user.reg_no });
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Registration number or email already registered');
    throw e;
  }
}));

async function findUserByIdentifier(raw, cols = 'id,name,email,role,reg_no,teacher_code,designation,password_hash') {
  await ensureLatestSchema();
  const s = String(raw || '').trim();
  if (!s) return null;
  let u;
  if (!s.includes('@') && normReg(s).startsWith('GACC')) {
    u = (await q(`SELECT ${cols} FROM users WHERE UPPER(reg_no)=$1 AND role='student' AND deleted_at IS NULL`, [normReg(s)])).rows[0];
  }
  if (!u && !s.includes('@')) {
    u = (await q(`SELECT ${cols} FROM users WHERE UPPER(teacher_code)=$1 AND role IN ('teacher','director','admin') AND deleted_at IS NULL`, [normCode(s)])).rows[0];
  }
  if (!u && !s.includes('@')) {
    u = (await q(`SELECT ${cols} FROM users WHERE UPPER(reg_no)=$1 AND role='student' AND deleted_at IS NULL`, [normCode(s)])).rows[0];
  }
  if (!u && s.includes('@')) {
    u = (await q(`SELECT ${cols} FROM users WHERE LOWER(email)=$1 AND deleted_at IS NULL`, [s.toLowerCase()])).rows[0];
  }
  return u || null;
}

async function doLogin(req, res, allowed) {
  await ensureLatestSchema();
  const raw = String(req.body.login_id || req.body.reg_no || req.body.teacher_code || req.body.email || '').trim();
  const password = String(req.body.password || '');
  if (!raw || !password) return res.status(401).json({ error: 'Login ID and password required' });

  const cols = 'id,name,email,role,reg_no,teacher_code,designation,password_hash';
  let u;
  if (req.body.reg_no) {
    u = (await q(`SELECT ${cols} FROM users WHERE UPPER(reg_no)=$1 AND role='student' AND deleted_at IS NULL`, [normReg(req.body.reg_no)])).rows[0];
  } else if (req.body.teacher_code) {
    u = (await q(`SELECT ${cols} FROM users WHERE UPPER(teacher_code)=$1 AND role IN ('teacher','director','admin') AND deleted_at IS NULL`, [normCode(req.body.teacher_code)])).rows[0];
  } else {
    u = await findUserByIdentifier(raw, cols);
  }
  const pass = u && await bcrypt.compare(password, u.password_hash);
  if (!pass || !allowed.includes(u.role)) return res.status(401).json({ error: 'Invalid credentials' });
  res.json({ token: sign(u), role: u.role, name: u.name, reg_no: u.reg_no, teacher_code: u.teacher_code, designation: u.designation });
}
app.post('/api/auth/login', loginLimit, wrap((req, res) => doLogin(req, res, ['student', 'teacher', 'director'])));
app.post('/api/auth/admin-login', loginLimit, wrap((req, res) => doLogin(req, res, ['admin'])));

app.post('/api/auth/forgot-password', otpLimit, wrap(async (req, res) => {
  const rawId = String(req.body.login_id || req.body.reg_no || req.body.teacher_code || req.body.email || '').trim();
  if (!rawId) return bad(res, 'Enter Student Reg. No. or Teacher / Director Code');
  const u = await findUserByIdentifier(rawId, 'id,name,email,role,reg_no,teacher_code');
  if (!u) return res.status(404).json({ error: 'No account found with this Student Reg. No. or Teacher / Director Code.' });

  const targetEmail = (u.email && okEmail(u.email)) ? u.email.toLowerCase() : COACHING_EMAIL;
  const sentToCoaching = !(u.email && okEmail(u.email));
  const lastOtp = (await q(
    'SELECT created_at FROM password_reset_otps WHERE user_id=$1 AND used_at IS NULL ORDER BY id DESC LIMIT 1',
    [u.id]
  )).rows[0];
  if (lastOtp) {
    const elapsedSec = Math.floor((Date.now() - new Date(lastOtp.created_at).getTime()) / 1000);
    if (elapsedSec < 30) {
      const wait = 30 - elapsedSec;
      return res.status(429).json({ error: `Please wait ${wait}s before resending OTP.`, retryAfter: wait });
    }
  }

  if (!process.env.RESEND_API_KEY) {
    return res.status(503).json({ error: 'Email service is not configured yet. Add RESEND_API_KEY in environment variables.' });
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const loginId = u.reg_no || u.teacher_code || u.email;
  const otpHash = hashOtp(u.id + ':' + targetEmail, otp);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  await q('UPDATE password_reset_otps SET used_at=now() WHERE user_id=$1 AND used_at IS NULL', [u.id]);
  const inserted = (await q(
    'INSERT INTO password_reset_otps(user_id,email,otp_hash,expires_at) VALUES($1,$2,$3,$4) RETURNING id',
    [u.id, targetEmail, otpHash, expiresAt]
  )).rows[0];

  try {
    await sendOtpEmail({ to: targetEmail, name: u.name, otp, loginId, roleLabel: u.role });
  } catch (err) {
    await q('DELETE FROM password_reset_otps WHERE id=$1', [inserted.id]).catch(() => {});
    return res.status(err.status || 502).json({ error: err.message });
  }
  const masked = maskEmail(targetEmail);
  res.json({
    ok: true,
    cooldown: 30,
    target: masked,
    sentToCoaching,
    message: sentToCoaching
      ? `No personal email on file — OTP sent to Coaching Email (${COACHING_EMAIL}). Contact coaching to get your OTP.`
      : `OTP sent to registered email (${masked}). Check Inbox or Spam.`
  });
}));

app.post('/api/auth/reset-password', loginLimit, wrap(async (req, res) => {
  const rawId = String(req.body.login_id || req.body.reg_no || req.body.teacher_code || req.body.email || '').trim();
  const otp = String(req.body.otp || '').trim();
  const newPassword = String(req.body.new_password || '');
  if (!rawId) return bad(res, 'Student Reg. No. or Teacher / Director Code required');
  if (!/^\d{6}$/.test(otp)) return bad(res, 'Enter the 6-digit OTP');
  if (newPassword.length < 6) return bad(res, 'New password must be at least 6 characters');

  const u = await findUserByIdentifier(rawId, 'id,role,reg_no,teacher_code,email');
  if (!u) return bad(res, 'Account not found');

  const row = (await q(
    'SELECT id,email,otp_hash,attempts,expires_at FROM password_reset_otps WHERE user_id=$1 AND used_at IS NULL ORDER BY id DESC LIMIT 1',
    [u.id]
  )).rows[0];
  if (!row) return bad(res, 'No active OTP found. Please request a new OTP.');
  if (new Date(row.expires_at).getTime() < Date.now()) return bad(res, 'OTP expired. Please click Resend OTP.');
  if (row.attempts >= 5) return res.status(429).json({ error: 'Too many wrong attempts. Please request a new OTP.' });

  const expected = Buffer.from(row.otp_hash, 'hex');
  const actual = Buffer.from(hashOtp(u.id + ':' + row.email, otp), 'hex');
  const match = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  if (!match) {
    await q('UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id=$1', [row.id]);
    return bad(res, 'Invalid OTP. Please check and try again.');
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await q('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, u.id]);
  await q('UPDATE password_reset_otps SET used_at=now() WHERE user_id=$1 AND used_at IS NULL', [u.id]);
  res.json({
    ok: true,
    message: 'Password reset successful! You can now log in.',
    login_id: u.reg_no || u.teacher_code || u.email,
    role: u.role
  });
}));
app.get('/api/me', auth, wrap(async (req, res) => {
  await ensureLatestSchema();
  const u = (await q('SELECT id,name,email,phone,reg_no,teacher_code,roll_no,batch,role,father_name,dob,address,qualification,subject_specialty,designation,created_at FROM users WHERE id=$1 AND deleted_at IS NULL', [req.user.id])).rows[0];
  if (!u) return res.status(401).json({ error: 'Account unavailable' });
  res.json(u);
}));
app.patch('/api/me', auth, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { name, email, phone, father_name, dob, address, qualification, subject_specialty, designation, password } = req.body;
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  if (password && password.length < 6) return bad(res, 'Password must be at least 6 characters');
  try {
    if (password) {
      await q('UPDATE users SET password_hash=$1 WHERE id=$2', [await bcrypt.hash(password, 10), req.user.id]);
    }
    const r = await q(
      `UPDATE users SET
        name=COALESCE(NULLIF($1,''),name),
        email=COALESCE(NULLIF($2,''),email),
        phone=COALESCE($3,phone),
        father_name=COALESCE($4,father_name),
        dob=COALESCE($5,dob),
        address=COALESCE($6,address),
        qualification=COALESCE($7,qualification),
        subject_specialty=COALESCE($8,subject_specialty),
        designation=COALESCE($9,designation)
       WHERE id=$10
       RETURNING id,name,email,phone,reg_no,teacher_code,roll_no,batch,role,father_name,dob,address,qualification,subject_specialty,designation,created_at`,
      [
        name ? name.trim() : null,
        email ? email.trim().toLowerCase() : null,
        phone ?? null,
        father_name ?? null,
        dob || null,
        address ?? null,
        qualification ?? null,
        subject_specialty ?? null,
        designation ?? null,
        req.user.id
      ]
    );
    res.json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Email already in use');
    throw e;
  }
}));

// ---------- STUDENT ----------
const student = [auth, role('student')];

app.get('/api/student/overview', student, wrap(async (req, res) => {
  const [profile, courses, attRows, attempts, notices] = await Promise.all([
    q('SELECT id,name,email,phone,reg_no,roll_no,batch,father_name,dob,address FROM users WHERE id=$1', [req.user.id]),
    q('SELECT c.* FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=$1 ORDER BY c.id', [req.user.id]),
    q('SELECT att_date,status FROM attendance WHERE user_id=$1 ORDER BY att_date DESC LIMIT 60', [req.user.id]),
    q('SELECT a.id,a.score,a.max_score,a.created_at,t.title,t.end_at FROM attempts a JOIN tests t ON t.id=a.test_id WHERE a.user_id=$1 AND t.deleted_at IS NULL ORDER BY a.id DESC LIMIT 10', [req.user.id]),
    q('SELECT * FROM notices ORDER BY id DESC LIMIT 10')
  ]);
  const total = attRows.rows.length;
  const present = attRows.rows.filter(r => r.status === 'present').length;
  const late = attRows.rows.filter(r => r.status === 'late').length;
  const absent = attRows.rows.filter(r => r.status === 'absent').length;
  const attPct = total ? Math.round(((present + late) / total) * 100) : 0;
  const releasedAttempts = attempts.rows.filter(a => isReleased(a.end_at));
  const avgPct = releasedAttempts.length
    ? Math.round(releasedAttempts.reduce((s, a) => s + (a.max_score > 0 ? Math.max(0, a.score) / a.max_score * 100 : 0), 0) / releasedAttempts.length)
    : 0;
  const recentAttempts = attempts.rows.map(a => {
    const rel = isReleased(a.end_at);
    return { id: a.id, title: a.title, created_at: a.created_at, end_at: a.end_at, released: rel, score: rel ? a.score : null, max_score: rel ? a.max_score : null };
  });
  res.json({
    profile: profile.rows[0],
    courses: courses.rows,
    attendance: { total, present, late, absent, pct: attPct, recent: attRows.rows.slice(0, 15) },
    avgPct,
    testsTaken: attempts.rows.length,
    recentAttempts,
    notices: notices.rows
  });
}));

app.get('/api/student/attendance', student, wrap(async (req, res) => {
  await ensureLatestSchema();
  const rows = (await q(
    `SELECT a.att_date, COALESCE(a.session_no,1)::int AS session_no, a.status, c.name AS course_name
     FROM attendance a LEFT JOIN courses c ON c.id=a.course_id
     WHERE a.user_id=$1 ORDER BY a.att_date DESC, COALESCE(a.session_no,1) DESC LIMIT 200`,
    [req.user.id]
  )).rows;
  const total = rows.length;
  const present = rows.filter(r => r.status === 'present').length;
  const late = rows.filter(r => r.status === 'late').length;
  const absent = rows.filter(r => r.status === 'absent').length;
  res.json({
    summary: { total, present, late, absent, pct: total ? Math.round(((present + late) / total) * 100) : 0 },
    records: rows
  });
}));

app.get('/api/student/courses', student, wrap(async (req, res) =>
  res.json((await q('SELECT c.* FROM courses c JOIN enrollments e ON e.course_id=c.id WHERE e.user_id=$1', [req.user.id])).rows)));

const studentTestAccessSql = `
  (t.all_students = true AND (t.course_id IS NULL OR EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id=t.course_id AND e.user_id=$1)))
  OR EXISTS (SELECT 1 FROM test_assignments ta WHERE ta.test_id=t.id AND ta.user_id=$1)`;

app.get('/api/student/tests', student, wrap(async (req, res) => {
  await ensureLatestSchema();
  const rows = (await q(`
    SELECT t.id, t.title, t.subject, t.minutes, t.start_at, t.end_at, t.marks_per_q, t.negative_per_q,
      c.name AS course_name,
      (SELECT count(*) FROM questions WHERE test_id=t.id)::int AS questions,
      COALESCE((SELECT SUM(marks) FROM questions WHERE test_id=t.id), 0)::int AS total_marks,
      a.id AS attempt_id, a.score, a.max_score, a.created_at AS submitted_at
    FROM tests t
    LEFT JOIN courses c ON c.id=t.course_id
    LEFT JOIN LATERAL (
      SELECT id, score, max_score, created_at FROM attempts WHERE test_id=t.id AND user_id=$1 ORDER BY id DESC LIMIT 1
    ) a ON true
    WHERE t.deleted_at IS NULL AND (${studentTestAccessSql})
    ORDER BY t.id DESC`, [req.user.id])).rows;
  res.json(rows.map(r => {
    const rel = isReleased(r.end_at);
    return { ...r, released: rel, score: rel ? r.score : null, max_score: rel ? r.max_score : null };
  }));
}));

app.get('/api/student/tests/:id', student, wrap(async (req, res) => {
  await ensureLatestSchema();
  const ok = await q(
    `SELECT t.id, t.title, t.subject, t.minutes, t.start_at, t.end_at, t.marks_per_q, t.negative_per_q
     FROM tests t
     WHERE t.id=$2 AND t.deleted_at IS NULL AND (${studentTestAccessSql})`,
    [req.user.id, req.params.id]
  );
  if (!ok.rowCount) return res.status(403).json({ error: 'You are not assigned to this test' });
  const t = ok.rows[0];
  const now = Date.now();
  if (t.start_at && now < new Date(t.start_at).getTime()) {
    return res.status(403).json({ error: 'Test has not started yet' });
  }
  if (t.end_at && now > new Date(t.end_at).getTime()) {
    return res.status(403).json({ error: 'Test closing time has passed' });
  }
  const existing = await q('SELECT id FROM attempts WHERE test_id=$1 AND user_id=$2 LIMIT 1', [t.id, req.user.id]);
  if (existing.rowCount) return bad(res, 'You have already submitted this test');

  let remainingSeconds = t.minutes * 60;
  if (t.end_at) {
    const untilEnd = Math.floor((new Date(t.end_at).getTime() - now) / 1000);
    remainingSeconds = Math.max(10, Math.min(remainingSeconds, untilEnd));
  }
  const questions = (await q('SELECT id,text,options,topic,marks,negative FROM questions WHERE test_id=$1 ORDER BY id', [req.params.id])).rows;
  res.json({ test: { ...t, remainingSeconds }, questions });
}));

app.post('/api/student/tests/:id/submit', student, wrap(async (req, res) => {
  await ensureLatestSchema();
  const ok = await q(
    `SELECT t.id, t.title, t.end_at FROM tests t WHERE t.id=$2 AND t.deleted_at IS NULL AND (${studentTestAccessSql})`,
    [req.user.id, req.params.id]
  );
  if (!ok.rowCount) return res.status(403).json({ error: 'You are not assigned to this test' });
  const t = ok.rows[0];
  if (t.end_at && Date.now() > new Date(t.end_at).getTime() + 60000) {
    return res.status(403).json({ error: 'Test deadline has passed; submission rejected' });
  }
  const existing = await q('SELECT id FROM attempts WHERE test_id=$1 AND user_id=$2 LIMIT 1', [t.id, req.user.id]);
  if (existing.rowCount) return bad(res, 'You have already submitted this test');

  const given = req.body.answers || {};
  const timeTakenSec = Math.max(0, Number(req.body.timeTakenSec) || 0);
  const qs = (await q('SELECT * FROM questions WHERE test_id=$1 ORDER BY id', [req.params.id])).rows;
  if (!qs.length) return bad(res, 'Test has no questions');
  let score = 0, max = 0, correctCount = 0, wrongCount = 0, skippedCount = 0;
  const topics = {}, attemptedNumbers = [], skippedNumbers = [];
  const review = qs.map((x, idx) => {
    max += x.marks;
    const topicName = x.topic || 'General';
    const a = given[x.id];
    topics[topicName] ??= [0, 0];
    topics[topicName][1]++;
    if (a !== undefined && a !== null && a !== '') {
      attemptedNumbers.push(idx + 1);
      if (Number(a) === x.correct) {
        score += x.marks;
        correctCount++;
        topics[topicName][0]++;
      } else {
        score -= x.negative;
        wrongCount++;
      }
    } else {
      skippedCount++;
      skippedNumbers.push(idx + 1);
    }
    return {
      id: x.id, qNo: idx + 1, topic: topicName, marks: x.marks, negative: x.negative,
      text: x.text, options: x.options, yourAnswer: a ?? null, correct: x.correct, explanation: x.explanation
    };
  });
  const ins = (await q(
    'INSERT INTO attempts(user_id,test_id,score,max_score,correct_count,wrong_count,skipped_count,time_taken_sec,topic_stats,answers,review) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id',
    [req.user.id, req.params.id, score, max, correctCount, wrongCount, skippedCount, timeTakenSec, JSON.stringify(topics), JSON.stringify(given), JSON.stringify(review)]
  )).rows[0];
  const released = isReleased(t.end_at);
  const summary = {
    attemptId: ins.id,
    title: t.title,
    end_at: t.end_at,
    released,
    totalQuestions: qs.length,
    attemptedCount: attemptedNumbers.length,
    skippedCount,
    attemptedNumbers,
    skippedNumbers,
    timeTakenSec
  };
  if (!released) return res.json(summary);
  res.json({ ...summary, score, max, correctCount, wrongCount, topics, review });
}));

app.get('/api/student/attempts/:id', student, wrap(async (req, res) => {
  const row = (await q(
    `SELECT a.*, t.title, t.subject, t.minutes, t.end_at
     FROM attempts a JOIN tests t ON t.id=a.test_id
     WHERE a.id=$1 AND a.user_id=$2 AND t.deleted_at IS NULL`,
    [req.params.id, req.user.id]
  )).rows[0];
  if (!row) return res.status(404).json({ error: 'Paper analysis not found' });
  const rev = Array.isArray(row.review) ? row.review : [];
  const attemptedNumbers = [], skippedNumbers = [];
  rev.forEach((x, idx) => {
    const qNo = x.qNo || (idx + 1);
    if (x.yourAnswer !== undefined && x.yourAnswer !== null && x.yourAnswer !== '') attemptedNumbers.push(qNo);
    else skippedNumbers.push(qNo);
  });
  const released = isReleased(row.end_at);
  if (!released) {
    return res.json({
      id: row.id, test_id: row.test_id, title: row.title, subject: row.subject, end_at: row.end_at,
      created_at: row.created_at, time_taken_sec: row.time_taken_sec, released: false,
      totalQuestions: rev.length || (attemptedNumbers.length + row.skipped_count),
      attemptedCount: attemptedNumbers.length || ((row.correct_count || 0) + (row.wrong_count || 0)),
      skippedCount: row.skipped_count || skippedNumbers.length,
      attemptedNumbers, skippedNumbers
    });
  }
  res.json({
    ...row,
    released: true,
    totalQuestions: rev.length,
    attemptedCount: attemptedNumbers.length,
    skippedCount: skippedNumbers.length,
    attemptedNumbers,
    skippedNumbers,
    topicAnalysis: aggregateTopicStats([row])
  });
}));

app.get('/api/student/results', student, wrap(async (req, res) => {
  await ensureLatestSchema();
  const rawAttempts = (await q(
    'SELECT a.id,a.test_id,a.score,a.max_score,a.correct_count,a.wrong_count,a.skipped_count,a.time_taken_sec,a.topic_stats,a.created_at,t.title,t.subject,t.end_at FROM attempts a JOIN tests t ON t.id=a.test_id WHERE a.user_id=$1 AND t.deleted_at IS NULL ORDER BY a.id DESC',
    [req.user.id]
  )).rows;
  const attempts = rawAttempts.map(a => {
    const rel = isReleased(a.end_at);
    return rel ? { ...a, released: true } : {
      id: a.id, test_id: a.test_id, title: a.title, subject: a.subject, end_at: a.end_at,
      created_at: a.created_at, time_taken_sec: a.time_taken_sec, skipped_count: a.skipped_count,
      attempted_count: (a.correct_count || 0) + (a.wrong_count || 0),
      released: false, score: null, max_score: null, correct_count: null, wrong_count: null, topic_stats: null
    };
  });
  const releasedRaw = rawAttempts.filter(a => isReleased(a.end_at));
  const leaderboard = (await q(`
    SELECT u.id, u.name, u.reg_no,
      COALESCE(SUM(best.best_score), 0)::int AS points
    FROM users u
    LEFT JOIN (
      SELECT a.user_id, a.test_id, MAX(a.score) AS best_score
      FROM attempts a JOIN tests t ON t.id=a.test_id
      WHERE t.deleted_at IS NULL AND (t.end_at IS NULL OR t.end_at <= now())
      GROUP BY a.user_id, a.test_id
    ) best ON best.user_id=u.id
    WHERE u.role='student' AND u.deleted_at IS NULL
    GROUP BY u.id, u.name, u.reg_no
    ORDER BY points DESC, u.id ASC
    LIMIT 10`)).rows;
  res.json({ attempts, topicAnalysis: aggregateTopicStats(releasedRaw), leaderboard });
}));

app.get('/api/student/doubts', student, wrap(async (req, res) =>
  res.json((await q('SELECT * FROM doubts WHERE user_id=$1 ORDER BY id DESC', [req.user.id])).rows)));

app.post('/api/student/doubts', student, wrap(async (req, res) => {
  if (!req.body.question) return bad(res, 'Question required');
  res.json((await q(
    'INSERT INTO doubts(user_id,subject,question) VALUES($1,$2,$3) RETURNING *',
    [req.user.id, req.body.subject || 'General', req.body.question.trim()]
  )).rows[0]);
}));

// ---------- TEACHER & DIRECTOR & ADMIN (Attendance, Tests, Analysis, Student Records) ----------
const teacher = [auth, role('teacher', 'director', 'admin')];
const directorOrAdmin = [auth, role('director', 'admin')];

app.get('/api/teacher/students', teacher, wrap(async (req, res) => {
  const rows = await getStudentRecords({ search: req.query.search || '', courseId: req.query.course_id || null });
  res.json(rows);
}));

app.get('/api/teacher/students/:id', teacher, wrap(async (req, res) => {
  const stu = (await q(
    `SELECT u.id, u.name, u.email, u.phone, u.reg_no, u.roll_no, u.batch, u.father_name, u.dob, u.address, u.created_at,
      COALESCE((SELECT string_agg(c.name, ', ' ORDER BY c.id) FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=u.id), '') AS courses,
      (SELECT e.course_id FROM enrollments e WHERE e.user_id=u.id ORDER BY e.course_id LIMIT 1) AS course_id
     FROM users u WHERE u.id=$1 AND u.role='student' AND u.deleted_at IS NULL`,
    [req.params.id]
  )).rows[0];
  if (!stu) return res.status(404).json({ error: 'Student not found' });
  const [attendance, attempts] = await Promise.all([
    q('SELECT att_date,status FROM attendance WHERE user_id=$1 ORDER BY att_date DESC LIMIT 60', [stu.id]),
    q('SELECT a.score,a.max_score,a.topic_stats,a.created_at,t.title FROM attempts a JOIN tests t ON t.id=a.test_id WHERE a.user_id=$1 ORDER BY a.id DESC', [stu.id])
  ]);
  const totalAtt = attendance.rows.length;
  const presentAtt = attendance.rows.filter(r => r.status !== 'absent').length;
  res.json({
    student: stu,
    attendanceSummary: { total: totalAtt, present: presentAtt, pct: totalAtt ? Math.round((presentAtt / totalAtt) * 100) : 0 },
    attendance: attendance.rows,
    attempts: attempts.rows,
    topicAnalysis: aggregateTopicStats(attempts.rows)
  });
}));

app.patch('/api/teacher/students/:id', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { name, reg_no, roll_no, batch, father_name, dob, phone, email, address, password, course_id } = req.body;
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  if (password && password.length < 6) return bad(res, 'Password must be at least 6 characters');
  try {
    if (password) {
      await q("UPDATE users SET password_hash=$1 WHERE id=$2 AND role='student' AND deleted_at IS NULL", [await bcrypt.hash(password, 10), req.params.id]);
    }
    const r = await q(
      `UPDATE users SET
        name=COALESCE(NULLIF($1,''),name),
        reg_no=COALESCE(NULLIF($2,''),reg_no),
        roll_no=COALESCE($3,roll_no),
        batch=COALESCE($4,batch),
        father_name=COALESCE($5,father_name),
        dob=COALESCE($6,dob),
        phone=COALESCE($7,phone),
        email=COALESCE(NULLIF($8,''),email),
        address=COALESCE($9,address)
       WHERE id=$10 AND role='student' AND deleted_at IS NULL
       RETURNING id,name,email,phone,reg_no,roll_no,batch,father_name,dob,address,created_at`,
      [
        name ? name.trim() : null,
        reg_no ? normReg(reg_no) : null,
        roll_no ?? null,
        batch ?? null,
        father_name ?? null,
        dob || null,
        phone ?? null,
        email ? email.trim().toLowerCase() : null,
        address ?? null,
        req.params.id
      ]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Student not found' });
    if (course_id !== undefined) {
      await q('DELETE FROM enrollments WHERE user_id=$1', [req.params.id]);
      if (course_id) {
        await q('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [Number(req.params.id), Number(course_id)]);
      }
    }
    res.json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Registration number or email already exists');
    throw e;
  }
}));

app.get('/api/teacher/attendance', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const date = String(req.query.date || todayISO()).slice(0, 10);
  const courseId = req.query.course_id ? Number(req.query.course_id) : null;
  const params = [date];
  let filter = '';
  if (courseId) {
    params.push(courseId);
    filter = `AND EXISTS (SELECT 1 FROM enrollments e WHERE e.user_id=u.id AND e.course_id=$2)`;
  }
  const [stuRes, dotsRes] = await Promise.all([
    q(`
      SELECT u.id, u.name, u.reg_no, u.roll_no, u.batch,
        COALESCE((SELECT string_agg(c.name, ', ') FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=u.id), '') AS courses,
        (SELECT a.status FROM attendance a WHERE a.user_id=u.id AND a.att_date=$1 ORDER BY COALESCE(a.session_no,1) ASC LIMIT 1) AS status
      FROM users u
      WHERE u.role='student' AND u.deleted_at IS NULL ${filter}
      ORDER BY COALESCE(u.reg_no, '') ASC, u.name ASC`, params),
    q(`
      SELECT user_id, to_char(att_date, 'YYYY-MM-DD') AS att_date, status
      FROM (
        SELECT a.user_id, a.att_date, a.status,
          ROW_NUMBER() OVER (PARTITION BY a.user_id ORDER BY a.att_date DESC) AS rn
        FROM attendance a
        WHERE a.att_date < $1
      ) t
      WHERE rn <= 5
      ORDER BY user_id, att_date ASC`, [date])
  ]);
  const dotMap = {};
  for (const r of dotsRes.rows) {
    (dotMap[r.user_id] ??= []).push({ date: r.att_date, status: r.status });
  }
  const saved = stuRes.rows.some(s => Boolean(s.status));
  res.json({
    date,
    saved,
    students: stuRes.rows.map(s => ({ ...s, recentDots: dotMap[s.id] || [] }))
  });
}));

app.get('/api/teacher/attendance/summary', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const rows = (await q(`
    SELECT att_date,
      COUNT(*)::int AS total,
      COUNT(*) FILTER (WHERE status='present')::int AS present,
      COUNT(*) FILTER (WHERE status='late')::int AS late,
      COUNT(*) FILTER (WHERE status='absent')::int AS absent
    FROM attendance
    GROUP BY att_date
    ORDER BY att_date DESC
    LIMIT 60`)).rows;
  res.json(rows);
}));

app.get('/api/teacher/attendance/register', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const courseId = req.query.course_id ? Number(req.query.course_id) : null;
  const students = await getStudentRecords({ courseId });
  const stuIds = new Set(students.map(s => s.id));
  const attRows = (await q(`
    SELECT a.user_id, to_char(a.att_date, 'YYYY-MM-DD') AS att_date, a.status
    FROM attendance a
    JOIN users u ON u.id=a.user_id AND u.role='student' AND u.deleted_at IS NULL
    ORDER BY a.att_date ASC, a.user_id ASC`)).rows;
  const dayMap = {};
  const records = {};
  for (const r of attRows) {
    if (courseId && !stuIds.has(r.user_id)) continue;
    const key = r.att_date;
    dayMap[key] ??= { key, att_date: key, present: 0, late: 0, absent: 0, total: 0 };
    if (!(records[r.user_id] || {})[key]) dayMap[key].total++;
    const prev = (records[r.user_id] || {})[key];
    if (prev) {
      if (prev === 'present') dayMap[key].present--;
      else if (prev === 'late') dayMap[key].late--;
      else dayMap[key].absent--;
    }
    if (r.status === 'present') dayMap[key].present++;
    else if (r.status === 'late') dayMap[key].late++;
    else dayMap[key].absent++;
    (records[r.user_id] ??= {})[key] = r.status;
  }
  const sessions = Object.values(dayMap).sort((a, b) => a.att_date.localeCompare(b.att_date));
  res.json({
    sessions,
    students: students.map(s => ({ id: s.id, name: s.name, reg_no: s.reg_no, roll_no: s.roll_no, courses: s.courses, batch: s.batch })),
    records
  });
}));

app.post('/api/teacher/attendance', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { date, course_id, records } = req.body;
  if (!date || !Array.isArray(records) || !records.length) return bad(res, 'Date and records required');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const r of records) {
      if (!['present', 'absent', 'late'].includes(r.status)) continue;
      await client.query(`
        INSERT INTO attendance(user_id, course_id, att_date, session_no, status, marked_by)
        VALUES($1, $2, $3, 1, $4, $5)
        ON CONFLICT (user_id, att_date, session_no)
        DO UPDATE SET status=EXCLUDED.status, course_id=EXCLUDED.course_id, marked_by=EXCLUDED.marked_by`,
        [Number(r.user_id), course_id ? Number(course_id) : null, String(date).slice(0, 10), r.status, req.user.id]
      );
    }
    await client.query('COMMIT');
    res.json({ ok: true, count: records.length });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

app.delete('/api/teacher/attendance', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const date = String(req.query.date || '').slice(0, 10);
  const courseId = req.query.course_id ? Number(req.query.course_id) : null;
  if (!date) return bad(res, 'Date required');
  if (courseId) {
    await q(
      'DELETE FROM attendance WHERE att_date=$1 AND user_id IN (SELECT user_id FROM enrollments WHERE course_id=$2)',
      [date, courseId]
    );
  } else {
    await q('DELETE FROM attendance WHERE att_date=$1', [date]);
  }
  res.json({ ok: true });
}));

async function seedBankBatch(items) {
  if (!items.length) return;
  const vals = [];
  const placeholders = items.map((item, i) => {
    const b = i * 8;
    vals.push(item.subject, String(item.chapter || ''), item.topic, item.text, JSON.stringify(item.options), item.correct, item.marks, item.negative);
    return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8})`;
  });
  await q(
    `INSERT INTO question_bank(subject,chapter,topic,text,options,correct,marks,negative) VALUES ${placeholders.join(',')}`,
    vals
  );
}

let librarySeeded = null;
function ensureLibrarySeeded() {
  if (!librarySeeded) {
    librarySeeded = (async () => {
      const existing = await q('SELECT DISTINCT subject FROM question_bank');
      const have = new Set(existing.rows.map(r => r.subject));
      if (!have.has('MS Paint')) {
        await seedBankBatch(require('./scripts/msPaintLibrary'));
      }
      if (!have.has('ADCA')) {
        await seedBankBatch(require('./scripts/adcaModule1to4Library'));
      }
    })().catch(err => { librarySeeded = null; throw err; });
  }
  return librarySeeded;
}

app.get('/api/teacher/library', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  await ensureLibrarySeeded();
  const params = [];
  const conds = [];
  if (req.query.subject) {
    params.push(req.query.subject);
    conds.push(`subject=$${params.length}`);
  }
  if (req.query.chapter) {
    params.push(req.query.chapter);
    conds.push(`chapter=$${params.length}`);
  }
  if (req.query.topic) {
    params.push(req.query.topic);
    conds.push(`topic=$${params.length}`);
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const qs = await q(`SELECT id,subject,COALESCE(chapter,'') AS chapter,topic,text,options,correct,marks,negative,explanation FROM question_bank ${where} ORDER BY id ASC`, params);
  let subjects, chapters, topics;
  if (!where) {
    subjects = [...new Set(qs.rows.map(r => r.subject))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    chapters = [...new Set(qs.rows.map(r => r.chapter).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    topics = [...new Set(qs.rows.map(r => r.topic))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } else {
    const [subs, chs, tops] = await Promise.all([
      q('SELECT DISTINCT subject FROM question_bank ORDER BY subject'),
      q("SELECT DISTINCT chapter FROM question_bank WHERE chapter <> '' ORDER BY chapter"),
      q('SELECT DISTINCT topic FROM question_bank ORDER BY topic')
    ]);
    subjects = subs.rows.map(r => r.subject);
    chapters = chs.rows.map(r => r.chapter);
    topics = tops.rows.map(r => r.topic);
  }
  res.json({ questions: qs.rows, subjects, chapters, topics });
}));

app.post('/api/teacher/library', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const items = Array.isArray(req.body.items) ? req.body.items : [req.body];
  const inserted = [];
  for (const x of items) {
    const { subject, chapter, topic, text, options, correct, marks, negative, explanation } = x;
    if (!subject || !topic || !text || !Array.isArray(options) || options.length < 2) {
      return bad(res, 'Subject, topic, question text, and options are required');
    }
    const row = (await q(
      'INSERT INTO question_bank(subject,chapter,topic,text,options,correct,marks,negative,explanation,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',
      [subject.trim(), String(chapter || '').trim(), topic.trim(), text.trim(), JSON.stringify(options), Number(correct) || 0, Number(marks) || 1, Number(negative ?? 0), explanation || '', req.user.id]
    )).rows[0];
    inserted.push(row);
  }
  res.json(Array.isArray(req.body.items) ? { count: inserted.length, items: inserted } : inserted[0]);
}));

app.delete('/api/teacher/library/:id', teacher, wrap(async (req, res) => {
  await q('DELETE FROM question_bank WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

app.post('/api/teacher/tests', teacher, wrap(async (req, res) => {
  const { course_id, subject, title, minutes, start_at, end_at, marks_per_q, negative_per_q, all_students, student_ids, question_ids, questions } = req.body;
  const hasBank = Array.isArray(question_ids) && question_ids.length > 0;
  const hasManual = Array.isArray(questions) && questions.length > 0;
  if (!title || (!hasBank && !hasManual)) return bad(res, 'Title and at least one question required');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const mpq = marks_per_q !== undefined ? Number(marks_per_q) : (hasBank ? 1 : 4);
    const npq = negative_per_q !== undefined ? Number(negative_per_q) : (hasBank ? 0 : 1);
    const forAll = all_students !== false;
    const startDt = start_at ? new Date(start_at) : new Date();
    const endDt = end_at ? new Date(end_at) : new Date(startDt.getTime() + 24 * 60 * 60 * 1000);
    if (endDt <= startDt) {
      await client.query('ROLLBACK');
      return bad(res, 'Closing time must be after starting time');
    }
    const t = (await client.query(
      'INSERT INTO tests(course_id,subject,title,minutes,start_at,end_at,marks_per_q,negative_per_q,all_students,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id',
      [
        course_id ? Number(course_id) : null,
        subject || null,
        title.trim(),
        Number(minutes) || 30,
        startDt.toISOString(),
        endDt.toISOString(),
        mpq,
        npq,
        forAll,
        req.user.id
      ]
    )).rows[0];

    if (!forAll && Array.isArray(student_ids)) {
      for (const sid of student_ids) {
        await client.query('INSERT INTO test_assignments(test_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [t.id, Number(sid)]);
      }
    }

    if (hasBank) {
      const bankRows = (await client.query('SELECT * FROM question_bank WHERE id = ANY($1::int[]) ORDER BY id ASC', [question_ids.map(Number)])).rows;
      for (const x of bankRows) {
        await client.query(
          'INSERT INTO questions(test_id,text,options,correct,topic,explanation,marks,negative) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
          [t.id, x.text, JSON.stringify(x.options), Number(x.correct), x.topic || 'General', x.explanation || '', mpq, npq]
        );
      }
    }

    if (hasManual) {
      for (const x of questions) {
        await client.query(
          'INSERT INTO questions(test_id,text,options,correct,topic,explanation,marks,negative) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',
          [t.id, x.text, JSON.stringify(x.options), Number(x.correct), x.topic || 'General', x.explanation || '', Number(x.marks) || mpq, Number(x.negative ?? npq)]
        );
      }
    }
    await client.query('COMMIT');
    res.json({ id: t.id });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

app.get('/api/teacher/tests', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  return res.json((await q(`
    SELECT t.id, t.title, t.subject, t.minutes, t.start_at, t.end_at, t.marks_per_q, t.negative_per_q, t.all_students, c.name AS course_name,
      (SELECT count(*) FROM questions WHERE test_id=t.id)::int AS questions,
      (SELECT count(*) FROM test_assignments WHERE test_id=t.id)::int AS assigned_count,
      (SELECT count(*) FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.test_id=t.id AND u.role='student' AND u.deleted_at IS NULL)::int AS attempts,
      COALESCE((SELECT ROUND(AVG(CASE WHEN a.max_score>0 THEN GREATEST(0,a.score::numeric)/a.max_score*100 ELSE 0 END)) FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.test_id=t.id AND u.role='student' AND u.deleted_at IS NULL), 0)::int AS avg_pct
    FROM tests t
    LEFT JOIN courses c ON c.id=t.course_id
    WHERE t.deleted_at IS NULL
    ORDER BY t.id DESC`)).rows);
}));

app.delete('/api/teacher/tests/:id', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return bad(res, 'Invalid test ID');
  const r = await q(
    'UPDATE tests SET deleted_at=now(), deleted_by=$2 WHERE id=$1 AND deleted_at IS NULL RETURNING id, title',
    [id, req.user.id]
  );
  if (!r.rowCount) return res.status(404).json({ error: 'Test not found' });
  res.json({ ok: true, id, recycleBinDays: 30 });
}));

app.get('/api/teacher/tests/:id/attempts', teacher, wrap(async (req, res) =>
  res.json((await q(
    `SELECT a.id, a.score, a.max_score, a.created_at, u.name, u.reg_no, u.roll_no,
      CASE WHEN a.max_score>0 THEN ROUND(GREATEST(0,a.score::numeric)/a.max_score*100)::int ELSE 0 END AS pct
     FROM attempts a JOIN users u ON u.id=a.user_id
     WHERE a.test_id=$1 AND u.role='student' AND u.deleted_at IS NULL ORDER BY a.score DESC`,
    [req.params.id]
  )).rows)));

app.get('/api/teacher/analysis', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  const [testsRes, attemptsRes, attTrendRes, students] = await Promise.all([
    q(`SELECT t.id, t.title, t.created_at,
        COUNT(a.id)::int AS attempts,
        COALESCE(ROUND(AVG(CASE WHEN a.max_score>0 THEN GREATEST(0,a.score::numeric)/a.max_score*100 ELSE 0 END)), 0)::int AS avg_pct,
        COALESCE(MAX(CASE WHEN a.max_score>0 THEN ROUND(GREATEST(0,a.score::numeric)/a.max_score*100) ELSE 0 END), 0)::int AS max_pct,
        COALESCE(MIN(CASE WHEN a.max_score>0 THEN ROUND(GREATEST(0,a.score::numeric)/a.max_score*100) ELSE 0 END), 0)::int AS min_pct,
        COALESCE(ROUND(COUNT(*) FILTER (WHERE a.max_score>0 AND (a.score::numeric/a.max_score)>=0.4) * 100.0 / NULLIF(COUNT(a.id),0)), 0)::int AS pass_rate
       FROM tests t
       LEFT JOIN attempts a ON a.test_id=t.id AND EXISTS (SELECT 1 FROM users u WHERE u.id=a.user_id AND u.role='student' AND u.deleted_at IS NULL)
       WHERE t.deleted_at IS NULL
       GROUP BY t.id, t.title, t.created_at ORDER BY t.id DESC`),
    q("SELECT a.topic_stats, a.score, a.max_score FROM attempts a JOIN tests t ON t.id=a.test_id JOIN users u ON u.id=a.user_id WHERE t.deleted_at IS NULL AND u.role='student' AND u.deleted_at IS NULL"),
    q(`SELECT att_date, COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status IN ('present','late'))::int AS present
       FROM attendance GROUP BY att_date ORDER BY att_date DESC LIMIT 12`),
    getStudentRecords()
  ]);
  const allAttempts = attemptsRes.rows;
  const overallAvg = allAttempts.length
    ? Math.round(allAttempts.reduce((s, a) => s + (a.max_score > 0 ? Math.max(0, a.score) / a.max_score * 100 : 0), 0) / allAttempts.length)
    : 0;
  const passCount = allAttempts.filter(a => a.max_score > 0 && a.score / a.max_score >= 0.4).length;
  const overallPassRate = allAttempts.length ? Math.round((passCount / allAttempts.length) * 100) : 0;
  const atRisk = students.filter(s => (s.att_total > 0 && s.att_pct < 75) || (s.tests_taken > 0 && s.avg_pct < 50));
  const attendanceTrend = attTrendRes.rows.reverse().map(r => ({
    date: r.att_date,
    pct: r.total ? Math.round((r.present / r.total) * 100) : 0,
    present: r.present,
    total: r.total
  }));

  res.json({
    summary: {
      totalStudents: students.length,
      totalTests: testsRes.rows.length,
      totalAttempts: allAttempts.length,
      overallAvg,
      overallPassRate
    },
    tests: testsRes.rows,
    attendanceTrend,
    topics: aggregateTopicStats(allAttempts),
    atRisk
  });
}));

app.get('/api/teacher/doubts', teacher, wrap(async (req, res) =>
  res.json((await q('SELECT d.*,u.name FROM doubts d JOIN users u ON u.id=d.user_id WHERE u.deleted_at IS NULL ORDER BY (d.answer IS NOT NULL), d.id DESC')).rows)));

app.post('/api/teacher/doubts/:id/answer', teacher, wrap(async (req, res) => {
  await q('UPDATE doubts SET answer=$1, answered_by=$2 WHERE id=$3', [req.body.answer, req.user.id, req.params.id]);
  res.json({ ok: true });
}));

// ---------- DIRECTOR & ADMIN: TEACHER PROFILES & 30-DAY RECYCLE BIN ----------
app.get('/api/director/teachers', directorOrAdmin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const roles = req.user.role === 'admin' ? "('teacher','director')" : "('teacher')";
  res.json((await q(
    `SELECT id,name,teacher_code,role,designation,qualification,subject_specialty,dob,phone,email,address,created_at
     FROM users WHERE role IN ${roles} AND deleted_at IS NULL
     ORDER BY CASE WHEN role='director' THEN 0 ELSE 1 END, id DESC`
  )).rows);
}));

app.post('/api/director/teachers', directorOrAdmin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { name, teacher_code, email, phone, password, designation, qualification, subject_specialty, dob, address } = req.body;
  if (!name || !teacher_code || !password || password.length < 6) {
    return bad(res, 'Teacher code, name and 6+ char password required');
  }
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  try {
    res.json((await q(
      `INSERT INTO users(name,teacher_code,email,phone,password_hash,role,designation,qualification,subject_specialty,dob,address)
       VALUES($1,$2,$3,$4,$5,'teacher',$6,$7,$8,$9,$10)
       RETURNING id,name,teacher_code,role,designation,qualification,subject_specialty,dob,phone,email,address,created_at`,
      [
        name.trim(), normCode(teacher_code), email ? email.trim().toLowerCase() : null, phone || null,
        await bcrypt.hash(password, 10), designation ? designation.trim() : null,
        qualification || null, subject_specialty || null, dob || null, address || null
      ]
    )).rows[0]);
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Teacher code or email already exists');
    throw e;
  }
}));

app.patch('/api/director/teachers/:id', directorOrAdmin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { name, teacher_code, designation, qualification, subject_specialty, dob, phone, email, address, password } = req.body;
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  if (password && password.length < 6) return bad(res, 'Password must be at least 6 characters');
  const allowedRoles = req.user.role === 'admin' ? "('teacher','director')" : "('teacher')";
  try {
    if (password) {
      await q(`UPDATE users SET password_hash=$1 WHERE id=$2 AND role IN ${allowedRoles} AND deleted_at IS NULL`, [await bcrypt.hash(password, 10), req.params.id]);
    }
    const r = await q(
      `UPDATE users SET
        name=COALESCE(NULLIF($1,''),name),
        teacher_code=COALESCE(NULLIF($2,''),teacher_code),
        designation=COALESCE($3,designation),
        qualification=COALESCE($4,qualification),
        subject_specialty=COALESCE($5,subject_specialty),
        dob=COALESCE($6,dob),
        phone=COALESCE($7,phone),
        email=COALESCE(NULLIF($8,''),email),
        address=COALESCE($9,address)
       WHERE id=$10 AND role IN ${allowedRoles} AND deleted_at IS NULL
       RETURNING id,name,teacher_code,role,designation,qualification,subject_specialty,dob,phone,email,address,created_at`,
      [
        name ? name.trim() : null,
        teacher_code ? normCode(teacher_code) : null,
        designation ?? null,
        qualification ?? null,
        subject_specialty ?? null,
        dob || null,
        phone ?? null,
        email ? email.trim().toLowerCase() : null,
        address ?? null,
        req.params.id
      ]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Teacher not found' });
    res.json(r.rows[0]);
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Teacher code or email already exists');
    throw e;
  }
}));

app.delete('/api/director/teachers/:id', directorOrAdmin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const allowedRoles = req.user.role === 'admin' ? "('teacher','director')" : "('teacher')";
  const r = await q(`UPDATE users SET deleted_at=now(), deleted_by=$2, active=false WHERE id=$1 AND role IN ${allowedRoles} AND deleted_at IS NULL RETURNING id`, [req.params.id, req.user.id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Teacher not found' });
  res.json({ ok: true, recycleBinDays: 30 });
}));

app.delete('/api/director/students/:id', directorOrAdmin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const r = await q("UPDATE users SET deleted_at=now(), deleted_by=$2, active=false WHERE id=$1 AND role='student' AND deleted_at IS NULL RETURNING id", [req.params.id, req.user.id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Student not found' });
  res.json({ ok: true, recycleBinDays: 30 });
}));

app.get('/api/recycle-bin', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  await Promise.all([
    q("DELETE FROM users WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days'"),
    q("DELETE FROM tests WHERE deleted_at IS NOT NULL AND deleted_at < now() - interval '30 days'")
  ]);
  const userRows = req.user.role === 'teacher' ? [] : (await q(`
    SELECT u.id, 'user'::text AS item_type, u.name, u.role, u.reg_no, u.teacher_code, u.roll_no, u.batch, u.father_name, u.dob,
      u.phone, u.email, u.address, u.designation, u.qualification, u.subject_specialty, u.created_at, u.deleted_at,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (u.deleted_at + interval '30 days' - now())) / 86400))::int AS days_left,
      COALESCE((SELECT string_agg(c.name, ', ' ORDER BY c.id) FROM enrollments e JOIN courses c ON c.id=e.course_id WHERE e.user_id=u.id), '') AS courses,
      (SELECT COUNT(*)::int FROM attendance a WHERE a.user_id=u.id) AS att_count,
      (SELECT COUNT(*)::int FROM attempts t WHERE t.user_id=u.id) AS attempts_count,
      (SELECT COUNT(*)::int FROM doubts d WHERE d.user_id=u.id) AS doubts_count
    FROM users u
    WHERE u.deleted_at IS NOT NULL AND u.role IN ${req.user.role === 'admin' ? "('student','teacher','director')" : "('student','teacher')"}
    ORDER BY u.deleted_at DESC`)).rows;
  const testRows = (await q(`
    SELECT t.id, 'test'::text AS item_type, t.title AS name, 'test'::text AS role, t.subject, t.minutes, t.start_at, t.end_at, t.created_at, t.deleted_at,
      GREATEST(0, CEIL(EXTRACT(EPOCH FROM (t.deleted_at + interval '30 days' - now())) / 86400))::int AS days_left,
      COALESCE((SELECT c.name FROM courses c WHERE c.id=t.course_id), 'All') AS courses,
      (SELECT COUNT(*)::int FROM questions q WHERE q.test_id=t.id) AS questions_count,
      (SELECT COUNT(*)::int FROM attempts a WHERE a.test_id=t.id) AS attempts_count
    FROM tests t
    WHERE t.deleted_at IS NOT NULL
    ORDER BY t.deleted_at DESC`)).rows;
  res.json([...testRows, ...userRows].sort((a, b) => new Date(b.deleted_at) - new Date(a.deleted_at)));
}));

app.post('/api/recycle-bin/:id/restore', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  if (req.query.type === 'test') {
    const r = await q(
      "UPDATE tests SET deleted_at=NULL, deleted_by=NULL WHERE id=$1 AND deleted_at IS NOT NULL AND deleted_at >= now() - interval '30 days' RETURNING id, title AS name",
      [req.params.id]
    );
    if (!r.rowCount) return res.status(404).json({ error: 'Test not found or 30-day window expired' });
    return res.json({ ok: true, restored: { ...r.rows[0], role: 'test' } });
  }
  if (!['director', 'admin'].includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  const roles = req.user.role === 'admin' ? "('student','teacher','director')" : "('student','teacher')";
  const r = await q(
    `UPDATE users SET deleted_at=NULL, deleted_by=NULL, active=true
     WHERE id=$1 AND deleted_at IS NOT NULL AND deleted_at >= now() - interval '30 days' AND role IN ${roles}
     RETURNING id,name,role`,
    [req.params.id]
  );
  if (!r.rowCount) return res.status(404).json({ error: 'Item not found or 30-day window expired' });
  res.json({ ok: true, restored: r.rows[0] });
}));

app.delete('/api/recycle-bin/:id', teacher, wrap(async (req, res) => {
  await ensureLatestSchema();
  if (req.query.type === 'test') {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return bad(res, 'Invalid test ID');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM attempts WHERE test_id=$1', [id]);
      await client.query('DELETE FROM questions WHERE test_id=$1', [id]);
      await client.query('DELETE FROM test_assignments WHERE test_id=$1', [id]);
      const r = await client.query('DELETE FROM tests WHERE id=$1 AND deleted_at IS NOT NULL RETURNING id', [id]);
      await client.query('COMMIT');
      if (!r.rowCount) return res.status(404).json({ error: 'Test not found in Recycle Bin' });
      return res.json({ ok: true });
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }
  if (!['director', 'admin'].includes(req.user.role)) return res.status(403).json({ error: 'Not allowed' });
  const roles = req.user.role === 'admin' ? "('student','teacher','director')" : "('student','teacher')";
  const r = await q(`DELETE FROM users WHERE id=$1 AND deleted_at IS NOT NULL AND role IN ${roles} RETURNING id`, [req.params.id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Item not found in Recycle Bin' });
  res.json({ ok: true });
}));

// ---------- ADMIN ----------
const admin = [auth, role('admin')];

app.get('/api/admin/overview', admin, wrap(async (req, res) => {
  const [students, teachers, courses, tests, attempts] = await Promise.all([
    getStudentRecords(),
    q("SELECT COUNT(*)::int AS count FROM users WHERE role IN ('teacher','director') AND deleted_at IS NULL"),
    q('SELECT c.id, c.name, COUNT(e.user_id)::int AS students FROM courses c LEFT JOIN enrollments e ON e.course_id=c.id LEFT JOIN users u ON u.id=e.user_id AND u.deleted_at IS NULL WHERE c.active GROUP BY c.id, c.name ORDER BY c.id'),
    q('SELECT COUNT(*)::int AS count FROM tests WHERE deleted_at IS NULL'),
    q('SELECT COUNT(*)::int AS count FROM attempts a JOIN tests t ON t.id=a.test_id WHERE t.deleted_at IS NULL')
  ]);
  const feesCollected = students.reduce((s, x) => s + (Number(x.fees_paid) || 0), 0);
  const feesTotal = students.reduce((s, x) => s + (Number(x.fees_total) || 0), 0);
  const attStudents = students.filter(s => s.att_total > 0);
  const avgAtt = attStudents.length ? Math.round(attStudents.reduce((s, x) => s + x.att_pct, 0) / attStudents.length) : 0;
  res.json({
    counts: {
      students: students.length,
      teachers: teachers.rows[0].count,
      courses: courses.rows.length,
      tests: tests.rows[0].count,
      attempts: attempts.rows[0].count
    },
    feesCollected,
    feesDue: Math.max(0, feesTotal - feesCollected),
    avgAtt,
    studentsPerCourse: courses.rows
  });
}));

app.get('/api/admin/students', admin, wrap(async (req, res) =>
  res.json(await getStudentRecords({ search: req.query.search || '', courseId: req.query.course_id || null }))));

app.post('/api/admin/students', admin, wrap(async (req, res) => {
  const { name, email, phone, reg_no, roll_no, batch, password, course_id, fees_total, fees_paid } = req.body;
  if (!name) return bad(res, 'Student name is required');
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const reg = reg_no ? normReg(reg_no) : await nextRegNo(client);
    const numPart = reg.replace(/\D/g, '') || '100';
    const rawPass = password && String(password).trim() ? String(password).trim() : `GACC@${numPart}`;
    if (rawPass.length < 6) { await client.query('ROLLBACK'); return bad(res, 'Password must be at least 6 characters'); }

    let totalFee = Number(fees_total) || 0;
    if (!totalFee && course_id) {
      const c = (await client.query('SELECT fees FROM courses WHERE id=$1', [Number(course_id)])).rows[0];
      if (c) totalFee = Number(c.fees) || 0;
    }
    const r = await client.query(
      "INSERT INTO users(name,email,phone,reg_no,roll_no,batch,password_hash,role,fees_total,fees_paid) VALUES($1,$2,$3,$4,$5,$6,$7,'student',$8,$9) RETURNING id,name,email,reg_no,roll_no,batch,fees_total,fees_paid",
      [name.trim(), email ? email.toLowerCase() : null, phone || null, reg, roll_no || null, batch || null, await bcrypt.hash(rawPass, 12), totalFee, Number(fees_paid) || 0]
    );
    const stu = r.rows[0];
    if (course_id) {
      await client.query('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [stu.id, Number(course_id)]);
    }
    await client.query('COMMIT');
    res.json({ ...stu, default_password: rawPass });
  } catch (e) {
    await client.query('ROLLBACK');
    if (e.code === '23505') return bad(res, 'Registration number or email already exists');
    throw e;
  } finally {
    client.release();
  }
}));

app.patch('/api/admin/students/:id', admin, wrap(async (req, res) => {
  const { add_payment, mark_full_paid, roll_no, batch, phone, fees_total } = req.body;
  if (mark_full_paid) {
    const r = await q("UPDATE users SET fees_paid = fees_total WHERE id=$1 AND role='student' RETURNING id,fees_paid,fees_total", [req.params.id]);
    return res.json(r.rows[0] || {});
  }
  if (add_payment !== undefined) {
    const amt = Number(add_payment);
    if (!(amt > 0)) return bad(res, 'Payment amount must be positive');
    const r = await q("UPDATE users SET fees_paid = fees_paid + $1 WHERE id=$2 AND role='student' RETURNING id,fees_paid,fees_total", [amt, req.params.id]);
    return res.json(r.rows[0] || {});
  }
  const r = await q(
    "UPDATE users SET roll_no=COALESCE($1,roll_no), batch=COALESCE($2,batch), phone=COALESCE($3,phone), fees_total=COALESCE($4,fees_total) WHERE id=$5 AND role='student' RETURNING id,name,roll_no,batch,phone,fees_total,fees_paid",
    [roll_no ?? null, batch ?? null, phone ?? null, fees_total !== undefined ? Number(fees_total) : null, req.params.id]
  );
  res.json(r.rows[0] || {});
}));

app.post('/api/admin/payments/mark-all-paid', admin, wrap(async (req, res) => {
  await q("UPDATE users SET fees_paid = fees_total WHERE role='student'");
  res.json({ ok: true });
}));

app.delete('/api/admin/students/:id', admin, wrap(async (req, res) => {
  await ensureLatestSchema();
  await q("UPDATE users SET deleted_at=now(), deleted_by=$2, active=false WHERE id=$1 AND role='student' AND deleted_at IS NULL", [req.params.id, req.user.id]);
  res.json({ ok: true, recycleBinDays: 30 });
}));

app.get('/api/admin/users', admin, wrap(async (req, res) =>
  res.json((await q('SELECT id,name,email,phone,reg_no,teacher_code,roll_no,role,created_at FROM users WHERE deleted_at IS NULL ORDER BY id DESC')).rows)));

app.get('/api/admin/teachers', admin, wrap(async (req, res) => {
  await ensureLatestSchema();
  res.json((await q("SELECT id,name,teacher_code,role,designation,qualification,subject_specialty,dob,email,phone,address,created_at FROM users WHERE role IN ('teacher','director') AND deleted_at IS NULL ORDER BY CASE WHEN role='director' THEN 0 ELSE 1 END, id DESC")).rows);
}));

app.post('/api/admin/teachers', admin, wrap(async (req, res) => {
  await ensureLatestSchema();
  const { name, teacher_code, email, phone, password, role: userRole, designation, qualification, subject_specialty, dob, address } = req.body;
  const targetRole = userRole === 'director' ? 'director' : 'teacher';
  if (!name || !teacher_code || !password || password.length < 6) {
    return bad(res, 'Code, name and 6+ char password required');
  }
  if (email && !okEmail(email)) return bad(res, 'Invalid email format');
  try {
    res.json((await q(
      'INSERT INTO users(name,teacher_code,email,phone,password_hash,role,designation,qualification,subject_specialty,dob,address) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id,name,teacher_code,role,designation,qualification,subject_specialty,dob,email,phone,address,created_at',
      [name.trim(), normCode(teacher_code), email ? email.toLowerCase() : null, phone || null, await bcrypt.hash(password, 10), targetRole, designation ? designation.trim() : null, qualification || null, subject_specialty || null, dob || null, address || null]
    )).rows[0]);
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Code or email already exists');
    throw e;
  }
}));

app.delete('/api/admin/teachers/:id', admin, wrap(async (req, res) => {
  await ensureLatestSchema();
  await q("UPDATE users SET deleted_at=now(), deleted_by=$2, active=false WHERE id=$1 AND role IN ('teacher','director') AND deleted_at IS NULL", [req.params.id, req.user.id]);
  res.json({ ok: true, recycleBinDays: 30 });
}));

app.get('/api/admin/courses', admin, wrap(async (req, res) =>
  res.json((await q('SELECT * FROM courses ORDER BY id DESC')).rows)));

app.post('/api/admin/courses', admin, wrap(async (req, res) => {
  const c = req.body;
  if (!c.name) return bad(res, 'Course name required');
  res.json((await q(
    'INSERT INTO courses(name,target,duration,subjects,timings,mode,fees) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *',
    [c.name.trim(), c.target || '', c.duration || '', c.subjects || '', c.timings || '', c.mode || 'Offline', Number(c.fees) || 0]
  )).rows[0]);
}));

app.delete('/api/admin/courses/:id', admin, wrap(async (req, res) => {
  await q('DELETE FROM courses WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

app.post('/api/admin/enroll', admin, wrap(async (req, res) => {
  await q('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [Number(req.body.user_id), Number(req.body.course_id)]);
  res.json({ ok: true });
}));

app.get('/api/admin/notices', admin, wrap(async (req, res) =>
  res.json((await q('SELECT * FROM notices ORDER BY id DESC')).rows)));

app.post('/api/admin/notices', admin, wrap(async (req, res) => {
  if (!req.body.title) return bad(res, 'Notice text required');
  res.json((await q('INSERT INTO notices(title) VALUES($1) RETURNING *', [req.body.title.trim()])).rows[0]);
}));

app.delete('/api/admin/notices/:id', admin, wrap(async (req, res) => {
  await q('DELETE FROM notices WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

// ---------- local static preview (Vercel serves frontend via vercel.json) ----------
if (!process.env.VERCEL) {
  const fe = path.join(__dirname, '..', 'frontend');
  app.get('/', (req, res) => res.sendFile(path.join(fe, 'public-website', 'index.html')));
  app.get('/student', (req, res) => res.sendFile(path.join(fe, 'student-portal', 'index.html')));
  app.get('/teacher', (req, res) => res.sendFile(path.join(fe, 'teacher-panel', 'index.html')));
  app.get('/admin', (req, res) => res.sendFile(path.join(fe, 'admin-panel', 'index.html')));
  app.use(express.static(fe));
}

// ---------- errors ----------
app.use((err, req, res, next) => {
  console.error(err);
  if (!process.env.DATABASE_URL) return res.status(500).json({ error: 'DATABASE_URL is not configured' });
  if (!process.env.JWT_SECRET) return res.status(500).json({ error: 'JWT_SECRET is not configured' });
  if (err.code === '28P01') return res.status(500).json({ error: 'Database authentication failed (28P01) - check DATABASE_URL password' });
  if (err.code === '42703' || err.code === '42P01') return res.status(500).json({ error: 'Database schema needs update (run schema.sql)' });
  if (err.code === '22P02') return res.status(400).json({ error: 'Invalid input format' });
  if (err.code === '23503' || err.code === '23502') return res.status(400).json({ error: 'Missing or invalid required field' });
  if (['ETIMEDOUT', 'ENOTFOUND', 'ECONNREFUSED', 'ECONNRESET', 'EPIPE', '57P01'].includes(err.code) || /connection/i.test(err.message || '')) {
    return res.status(503).json({ error: 'Database temporarily unavailable (' + (err.code || 'conn') + '). Please retry.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Request failed' });
});

if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 4000, () => console.log('API running'));
}

module.exports = app;
