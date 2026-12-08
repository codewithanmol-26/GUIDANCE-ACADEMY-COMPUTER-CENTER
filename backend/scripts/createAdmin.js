// Usage: npm run admin -- "Name" admin@email.com StrongPassword
require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
(async () => {
  const [name, email, pass] = process.argv.slice(2);
  if (!name || !email || !pass || pass.length < 8) return console.log('Usage: npm run admin -- "Name" email password(8+ chars)');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: false }
  });
  await pool.query("INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'admin') ON CONFLICT (email) DO NOTHING",
    [name, email.toLowerCase(), await bcrypt.hash(pass, 12)]);
  console.log('Admin ready');
  await pool.end();
})().catch(e => { console.error(e.message); process.exit(1); });
