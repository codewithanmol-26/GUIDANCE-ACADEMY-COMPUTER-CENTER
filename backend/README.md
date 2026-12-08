# Guidance Academy backend (Node.js + PostgreSQL)

## 1. Database
Create a free PostgreSQL on Supabase or Neon, copy its connection string, then run `schema.sql` in its SQL editor.

## 2. Run locally
    npm install
    cp .env.example .env      # fill DATABASE_URL, JWT_SECRET, CORS_ORIGINS
    npm run admin -- "Your Name" you@email.com StrongPassword123
    npm run dev

## 3. Deploy
Push to GitHub, create a Web Service on Render or Railway, set the same variables from .env, start command `npm start`.

## 4. Frontend usage
- Public: GET /api/courses, GET /api/notices (no login)
- Student/teacher login: POST /api/auth/login -> { token, role }. Send `Authorization: Bearer <token>`. Redirect by role.
- Admin login (admin site only): POST /api/auth/admin-login
