// Usage: npm run seed
require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const MS_PAINT_QS = require('./msPaintLibrary');

const COURSES = [
  { name: 'ADCA', target: 'Computer jobs and diploma', duration: '12 months', subjects: 'Fundamentals, Hardware, Software, OS, Windows, MS Office, Tally', timings: '8-10 AM / 4-6 PM', mode: 'Offline', fees: 8000 },
  { name: 'ADCA & COACHING', target: 'Diploma + school/competitive coaching', duration: '12 months', subjects: 'ADCA + Academic Coaching', timings: 'Morning / Evening', mode: 'Offline', fees: 10000 },
  { name: 'COACHING', target: 'School & foundation coaching', duration: '12 months', subjects: 'Academic Subjects & Regular Tests', timings: 'Morning / Evening', mode: 'Offline', fees: 3000 },
  { name: 'DCA', target: 'Office and basic jobs', duration: '6 months', subjects: 'Basics, MS Office, Internet', timings: '10 AM-12 PM', mode: 'Offline', fees: 4500 },
  { name: 'Tally with GST', target: 'Accounts jobs', duration: '3 months', subjects: 'Vouchers, Reports, GST', timings: '2-4 PM', mode: 'Offline', fees: 3500 },
  { name: 'MS Office', target: 'Skill upgrade', duration: '2 months', subjects: 'Word, Excel, PowerPoint', timings: 'Evening 4-6 PM', mode: 'Practical', fees: 2000 },
  { name: 'Typing (Hindi + English)', target: 'Typing tests', duration: '2 months', subjects: 'Speed, Accuracy', timings: 'Flexible', mode: 'Practical', fees: 1500 }
];

const STUDENTS = [
  ['GACC401', 'Aarohi Kumari', 'ADCA'],
  ['GACC402', 'Manjeet Raj', 'ADCA'],
  ['GACC403', 'Kittu Kumari', 'ADCA'],
  ['GACC404', 'Prachi Kumari', 'ADCA & COACHING'],
  ['GACC405', 'Sanjana Kumari', 'ADCA'],
  ['GACC406', 'Roshni Kumari', 'ADCA'],
  ['GACC407', 'Satyam Kumar', 'ADCA'],
  ['GACC409', 'Anshu Priya', 'ADCA'],
  ['GACC410', 'Sonakshi Chauhan', 'ADCA'],
  ['GACC412', 'Bani Kumari', 'ADCA'],
  ['GACC413', 'Navneet Kumar', 'ADCA'],
  ['GACC416', 'Rajesh Kumar', 'ADCA'],
  ['GACC418', 'Abhiyanshu Raj', 'ADCA & COACHING'],
  ['GACC419', 'Divikaya Roy', 'ADCA'],
  ['GACC420', 'Anushka Upadhyay', 'ADCA'],
  ['GACC421', 'Prachi Kumari', 'ADCA'],
  ['GACC422', 'Pooja Kumari', 'ADCA & COACHING'],
  ['GACC423', 'Diwakar Kumar', 'ADCA'],
  ['GACC424', 'Aman Kumar Thakur', 'ADCA'],
  ['GACC425', 'Karan Kumar', 'ADCA'],
  ['GACC426', 'Akshay Kumar Choudhary', 'ADCA'],
  ['GACC428', 'Kavita Kumari', 'ADCA']
];

const REMOVED_NON_ADCA = ['GACC414', 'GACC429', 'GACC430', 'GACC431', 'GACC432'];

const TEACHERS = [
  ['GAT101', 'Faculty 1 (Computer)', 'GAT@101', 'teacher', 'Computer Faculty', null],
  ['GAT102', 'Faculty 2 (Coaching & Accounts)', 'GAT@102', 'teacher', 'Coaching & Accounts Faculty', null],
  ['GAD101', 'Director (Guidance Academy)', 'GAD@101', 'director', 'Director of Coaching', 'guidanceacademycomputercenter@gmail.com']
];

(async () => {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false }
  });

  try {
    await pool.query("DELETE FROM users WHERE reg_no = ANY($1) AND role='student'", [REMOVED_NON_ADCA]);
    const courseMap = {};
    for (const c of COURSES) {
      let res = await pool.query('SELECT id, fees FROM courses WHERE name=$1', [c.name]);
      if (!res.rowCount) {
        res = await pool.query(
          'INSERT INTO courses(name,target,duration,subjects,timings,mode,fees) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id, fees',
          [c.name, c.target, c.duration, c.subjects, c.timings, c.mode, c.fees]
        );
      }
      courseMap[c.name] = res.rows[0];
    }

    for (const [regNo, name, courseName] of STUDENTS) {
      const c = courseMap[courseName];
      const feeAmt = c ? c.fees : 0;
      let u = (await pool.query('SELECT id FROM users WHERE reg_no=$1', [regNo])).rows[0];
      if (!u) {
        const num = regNo.replace(/\D/g, '');
        const hash = await bcrypt.hash(`GACC@${num}`, 10);
        u = (await pool.query(
          "INSERT INTO users(name,reg_no,password_hash,role,fees_total,fees_paid) VALUES($1,$2,$3,'student',$4,$4) RETURNING id",
          [name, regNo, hash, feeAmt]
        )).rows[0];
      } else {
        await pool.query("UPDATE users SET fees_total=$1, fees_paid=$1 WHERE id=$2 AND role='student'", [feeAmt, u.id]);
      }
      if (u && c) {
        await pool.query('INSERT INTO enrollments(user_id,course_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [u.id, c.id]);
      }
    }

    for (const [code, name, pass, role, designation, email] of TEACHERS) {
      const existing = await pool.query('SELECT id FROM users WHERE teacher_code=$1', [code]);
      if (!existing.rowCount) {
        const hash = await bcrypt.hash(pass, 10);
        await pool.query(
          "INSERT INTO users(name,teacher_code,email,password_hash,role,designation) VALUES($1,$2,$3,$4,$5,$6)",
          [name, code, email, hash, role || 'teacher', designation || null]
        );
      }
    }

    const qbCount = Number((await pool.query('SELECT COUNT(*)::int AS c FROM question_bank')).rows[0].c);
    if (qbCount === 0) {
      for (const item of MS_PAINT_QS) {
        await pool.query(
          'INSERT INTO question_bank(subject,topic,text,options,correct,marks,negative) VALUES($1,$2,$3,$4,$5,$6,$7)',
          [item.subject, item.topic, item.text, JSON.stringify(item.options), item.correct, item.marks, item.negative]
        );
      }
    }

    console.log(`Seeded ${COURSES.length} courses, ${STUDENTS.length} students, ${TEACHERS.length} teachers, and ${MS_PAINT_QS.length} MS Paint library questions.`);
  } finally {
    await pool.end();
  }
})().catch(e => { console.error(e.message); process.exit(1); });
