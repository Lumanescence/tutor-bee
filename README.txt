TUTOR BEE — FULL-STACK WEBSITE (HTML, CSS, JAVASCRIPT, NODE, SQLITE)
====================================================================

WHAT IS INCLUDED
----------------
HTML pages: index, signup, login, student-dashboard, tutor-dashboard,
search, tutor-profile, my-sessions, help.
Shared front end: global.css and global.js.
Backend: server.js (Express API), src/database.js (SQLite schema + sample tutors).
Database files are created automatically in data/ when the server starts.

REQUIREMENTS
------------
Install Node.js 20 or newer. Use VS Code terminal. Internet is needed once
to install the listed npm packages.

RUN LOCALLY
-----------
1. Extract this ZIP and open the TutorBee-FullStack folder in VS Code.
2. Open Terminal > New Terminal.
3. Run: npm install
4. Copy .env.example to a new file named .env.
5. In .env, replace SESSION_SECRET with a random string at least 32 characters long.
6. Run: npm run dev  (or npm start)
7. Open http://localhost:3000 in your browser.
Do NOT open the HTML file directly or use Live Server: the backend must run.

DATABASE & AUTHENTICATION
-------------------------
- SQLite stores registered users, hashed passwords, tutor profiles, favorites,
  session requests, and session status changes.
- bcryptjs hashes passwords with a work factor of 12. Plain-text passwords are
  never written to localStorage or the database.
- Express sessions use HttpOnly, SameSite cookies and a SQLite session store.
- Mutating API calls require a session-bound CSRF token.
- Helmet adds security headers; login/signup have rate limits.
- Students can request sessions and cancel their own pending/accepted requests.
- Tutors can see requests addressed to them and accept/decline them.
- Tutor accounts can be created and are automatically given a starter profile.
- Sample tutors are seeded into the directory. They are demo profiles, not real people.

DEMO FLOW
----------
1. Create a student account (password must be at least 10 characters).
2. Search tutors, open a profile, and request a session.
3. Create a separate tutor account in another browser/private window.
4. Tutor dashboard displays requests sent to that tutor and allows responses.
5. Student dashboard / My Sessions reflects the updated booking status.

IMPORTANT LIMITATIONS / BEFORE PUBLIC DEPLOYMENT
------------------------------------------------
This is a local full-stack school-project implementation, not a production-ready
commercial tutoring service. It does not include password-reset email, email
verification, live chat, payment processing, calendar integrations, file uploads,
formal tutor identity/background checks, admin moderation, or deployment setup.
It does not send actual emails. The seeded demo tutors are not login accounts.

Because students may be minors, do not collect home addresses, phone numbers,
school schedules, or other sensitive personal details. Keep communications on a
supervised platform; arrange any in-person tutoring only through a parent/guardian
or school-approved process. Do not enable public launch or real-world meetups
without adult/school oversight, privacy review, and appropriate safeguarding.

For a real public launch, use HTTPS, a managed production database, a strong
secret manager, backups, monitoring, email verification, secure password reset,
account deletion/export, abuse reporting, moderation, privacy/terms review, and
security testing. Never commit .env or data/ to GitHub.

COLOR PALETTE & PRESENTATION
----------------------------
Main #FAFBB2 | Secondary #5BA8F6 | Accent #F6D35B
Outline/detail #AA5BF6 | Text #261E03
HTML, CSS, JavaScript, and database files include comments explaining their roles.
