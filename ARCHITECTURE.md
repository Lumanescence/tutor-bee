# TutorBee architecture

```text
Browser (separate HTML pages + global.css + global.js)
                 | fetch('/api/...') + session cookie + CSRF token
                 v
          Express server (server.js)
                 | bcrypt password verification / authorization
                 v
       SQLite database (data/tutorbee.sqlite)
       users | tutor_profiles | favorites | bookings | reviews
```

## Request lifecycle example
1. A student signs in. The server verifies the bcrypt password hash.
2. Express creates a server-side session and sends an HttpOnly cookie.
3. The student submits a session request from the tutor profile.
4. The server checks the session, student role, request fields, and tutor ID.
5. The booking is inserted into SQLite with `pending` status.
6. The tutor signs in and sees only bookings addressed to their tutor profile.
7. Accepting or declining updates that booking's status in SQLite.

## Security decisions
- Password hashes, never raw passwords, are stored in the users table.
- The browser cannot choose another user's account ID for a booking.
- Server-side role checks protect tutor-only and student-only actions.
- Session cookies are HttpOnly and SameSite=Strict. Production mode enables Secure cookies.
- CSRF tokens are required on state-changing API calls.
- Helmet security headers and authentication rate limits are enabled.
