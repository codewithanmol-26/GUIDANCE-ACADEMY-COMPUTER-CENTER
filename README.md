# Guidance Academy Platform

```
ga-platform/
├── backend/                  Node.js + Express + PostgreSQL API
│   ├── server.js             All routes: public, auth, student, teacher, admin
│   ├── schema.sql            Database tables (run once in Supabase/Neon)
│   ├── scripts/createAdmin.js  Creates the first admin
│   ├── package.json
│   └── .env.example          Copy to .env and fill in secrets
└── frontend/                 Static pages (sample data for now)
    ├── public-website/       Home, courses, batches, faculty, results, contact
    ├── student-portal/       Dashboard, classes, tests, learn, doubts, fees
    ├── teacher-panel/        Lectures, materials, assignments, tests, doubts, attendance
    └── admin-panel/          Students, teachers, courses, payments, website content
```

## Run the backend
    cd backend
    npm install
    cp .env.example .env        # set DATABASE_URL, JWT_SECRET, CORS_ORIGINS
    # run schema.sql in your PostgreSQL database
    npm run admin -- "Your Name" you@email.com StrongPassword123
    npm run dev                 # http://localhost:4000

## Run the frontend
Open any frontend/*/index.html in a browser. Each page uses sample data saved in the browser.

## Deploy
- Backend: Render or Railway (set the .env variables there, start command `npm start`).
- Frontend: Vercel or Netlify. Main domain for public + student + teacher; admin.yourdomain.com for the admin panel only.

## Roles and login
- Public pages need no login.
- POST /api/auth/login (student, teacher) returns { token, role }. Redirect by role.
- POST /api/auth/admin-login is used only by the admin panel.

## Next steps
1. Add missing backend routes (list/delete for admin, payments, attendance, materials, lectures).
2. Replace sample data in each page with fetch() calls to the API, sending `Authorization: Bearer <token>`.
3. Add Razorpay and file storage (Cloudinary or S3).
