// =============================================================
// TUTOR BEE SERVER
// Express serves the static HTML/CSS/JS and provides secure API routes.
// Passwords are hashed; sessions are stored server-side in SQLite.
// =============================================================
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const crypto = require('crypto');
const db = require('./src/database');
const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
  console.error('Set SESSION_SECRET to a random value at least 32 characters long in .env');
  process.exit(1);
}
if (isProduction) app.set('trust proxy', 1);
// Security headers. Inline scripts/styles are allowed because the supplied
// school-project pages use inline snippets; remove unsafe-inline for a stricter CSP.
app.use(helmet( {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'",
      "'unsafe-inline'"],
      styleSrc: ["'self'",
      "'unsafe-inline'"],
      imgSrc: ["'self'",
      'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.json( {
  limit: '20kb'
}));
app.use(express.urlencoded( {
  extended: false,
  limit: '20kb'
}));
app.use(session( {
  store: new SQLiteStore( {
    db: 'sessions.sqlite',
    dir: path.join(__dirname,
    'data')
  }),
  name: 'tutorbee.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 8
  }
}));
const authLimiter = rateLimit( {
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many attempts. Please wait a little before trying again.'
  }
});
const requireAuth = (req, res, next) => req.session.userId?next(): res.status(401).json( {
  error: 'Please log in to continue.'
});
const requireRole = role => (req, res, next) => {
  if (!req.session.userId) return res.status(401).json( {
    error: 'Please log in to continue.'
  });
  const user = db.prepare('SELECT role FROM users WHERE id = ?').get(req.session.userId);
  if (!user || user.role !== role) return res.status(403).json( {
    error: 'You do not have permission to do that.'
  });
  next();
};
// SameSite cookies plus an unpredictable session-bound token protect write requests.
app.get('/api/csrf', (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.json( {
    csrfToken: req.session.csrfToken
  });
});
app.use('/api', (req, res, next) => {
  if (['GET',
  'HEAD',
  'OPTIONS'].includes(req.method)) return next();
  if (!req.session.csrfToken || req.get('x-csrf-token') !== req.session.csrfToken) return res.status(403).json( {
    error: 'Security check failed. Refresh the page and try again.'
  });
  next();
});
// Public tutor directory. Only approved/active tutor profiles are listed.
app.get('/api/tutors', (req, res) => {
  const {
    q = '',
    subject = '',
    grade = '',
    format = '',
    availability = ''
  }
  = req.query;
  const query = `%${String(q).slice(0, 80)}%`;
  let rows = db.prepare(`SELECT t.id, u.name, t.subjects, t.grade_level AS grade, t.format, t.availability,
    t.bio, t.hourly_rate AS hourlyRate, t.avatar_color AS color,
    COALESCE(AVG(r.rating), 0) AS rating, COUNT(r.id) AS reviewCount
    FROM tutor_profiles t JOIN users u ON u.id=t.user_id LEFT JOIN reviews r ON r.tutor_id=t.id
    WHERE t.is_listed=1 AND (u.name LIKE ? OR t.subjects LIKE ?)
    GROUP BY t.id ORDER BY rating DESC, u.name ASC`).all(query,
  query);
  rows = rows.filter(t => (!subject || t.subjects.toLowerCase().includes(String(subject).toLowerCase())) && (!grade || t.grade === grade) && (!format || t.format.split(',').includes(format)) && (!availability || t.availability === availability));
  res.json( {
    tutors: rows.map(t => ( {
      ...t,
      subjects: JSON.parse(t.subjects),
      format: t.format.split(','),
      initials: t.name.split(' ').map(x => x[0]).slice(0,
      2).join('').toUpperCase()
    }))
  });
});
app.get('/api/tutors/:id', (req, res) => {
  const t = db.prepare(`SELECT t.id,u.name,t.subjects,t.grade_level AS grade,t.format,t.availability,t.bio,
    t.hourly_rate AS hourlyRate,t.avatar_color AS color,COALESCE(AVG(r.rating),0) AS rating,COUNT(r.id) AS reviewCount
    FROM tutor_profiles t JOIN users u ON u.id=t.user_id LEFT JOIN reviews r ON r.tutor_id=t.id
    WHERE t.id=? AND t.is_listed=1 GROUP BY t.id`).get(req.params.id);
  if (!t) return res.status(404).json( {
    error: 'Tutor not found.'
  });
  res.json( {
    tutor: {
      ...t,
      subjects: JSON.parse(t.subjects),
      format: t.format.split(','),
      initials: t.name.split(' ').map(x => x[0]).slice(0,
      2).join('').toUpperCase()
    }
  });
});
// Account creation: validate inputs, hash password, and create optional tutor profile.
app.post('/api/auth/signup', authLimiter, async(req, res) => {
  const {
    name,
    email,
    username,
    password,
    role
  }
  = req.body || {
  };
  if (!name || !email || !username || !password || !['student',
  'tutor'].includes(role)) return res.status(400).json( {
    error: 'Complete all required fields.'
  });
  if (String(name).trim().length > 80 || String(username).trim().length < 3 || String(username).length > 30 || !/^[a-zA-Z0-9_.-]+$/.test(username) || !/^\S+@\S+\.\S+$/.test(email) || String(password).length < 10 || String(password).length > 72) return res.status(400).json( {
    error: 'Use a valid email, a 3–30 character username, and a password with at least 10 characters.'
  });
  const exists = db.prepare('SELECT id FROM users WHERE lower(email)=lower(?) OR lower(username)=lower(?)').get(email.trim(),
  username.trim());
  if (exists) return res.status(409).json( {
    error: 'That email or username is already registered.'
  });
  try {
    const id = crypto.randomUUID();
    const hash = await require('bcryptjs').hash(password,
    12);
    db.prepare('INSERT INTO users (id,name,email,username,password_hash,role) VALUES (?,?,?,?,?,?)').run(id,
    name.trim(),
    email.trim().toLowerCase(),
    username.trim(),
    hash,
    role);
    if (role === 'tutor') {
      const profileId = 't-' + id;
      db.prepare(`INSERT INTO tutor_profiles (id,user_id,subjects,grade_level,format,availability,bio,hourly_rate,avatar_color,is_listed)
        VALUES (?,?,?,?,?,?,?,?,?,1)`).run(profileId,
      id,
      '["General homework help"]',
      'High school',
      'Online',
      'After school',
      'New TutorBee tutor. Profile details can be updated as the project grows.',
      0,
      'avatar-blue');
    }
    req.session.userId = id;
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.status(201).json( {
      user: {
        id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        username: username.trim(),
        role
      },
      csrfToken: req.session.csrfToken
    });
  } catch (e) {
    console.error(e);
    res.status(500).json( {
      error: 'Could not create the account. Please try again.'
    });
  }
});
app.post('/api/auth/login', authLimiter, async(req, res) => {
  const {
    username,
    password
  }
  = req.body || {
  };
  if (!username || !password) return res.status(400).json( {
    error: 'Enter your username/email and password.'
  });
  const user = db.prepare('SELECT * FROM users WHERE lower(username)=lower(?) OR lower(email)=lower(?)').get(String(username),
  String(username));
  const valid = user && await require('bcryptjs').compare(String(password),
  user.password_hash);
  if (!valid) return res.status(401).json( {
    error: 'The username/email or password is incorrect.'
  });
  req.session.regenerate(err => {
    if (err) return res.status(500).json( {
      error: 'Could not start your session. Try again.'
    });
    req.session.userId = user.id;
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.json( {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role
      },
      csrfToken: req.session.csrfToken
    });
  });
});
app.post('/api/auth/logout', requireAuth, (req, res) => req.session.destroy(() => {
  res.clearCookie('tutorbee.sid');
  res.json( {
    message: 'You are logged out.'
  });
}));
app.get('/api/auth/me', (req, res) => {
  if (!req.session.userId) return res.json( {
    user: null
  });
  const user = db.prepare('SELECT id,name,email,username,role FROM users WHERE id=?').get(req.session.userId);
  if (!user) return res.json( {
    user: null
  });
  res.json( {
    user
  });
});
// Favorites belong to the signed-in student and are stored in the database.
app.get('/api/favorites', requireAuth, (req, res) => res.json( {
  favorites: db.prepare('SELECT tutor_id FROM favorites WHERE user_id=?').all(req.session.userId).map(x => x.tutor_id)
}));
app.post('/api/favorites/:tutorId', requireAuth, (req, res) => {
  const id = req.params.tutorId;
  if (!db.prepare('SELECT id FROM tutor_profiles WHERE id=?').get(id)) return res.status(404).json( {
    error: 'Tutor not found.'
  });
  const exists = db.prepare('SELECT 1 FROM favorites WHERE user_id=? AND tutor_id=?').get(req.session.userId,
  id);
  if (exists) db.prepare('DELETE FROM favorites WHERE user_id=? AND tutor_id=?').run(req.session.userId,
  id);
  else db.prepare('INSERT INTO favorites(user_id,tutor_id) VALUES(?,?)').run(req.session.userId,
  id);
  res.json( {
    saved: !exists
  });
});
// Students create requests. Tutors can only respond to requests addressed to them.
app.get('/api/sessions', requireAuth, (req, res) => {
  const user = db.prepare('SELECT role FROM users WHERE id=?').get(req.session.userId);
  const sql = user.role === 'tutor'?`SELECT b.*,s.name AS student_name,t.name AS tutor_name FROM bookings b JOIN users s ON s.id=b.student_id JOIN tutor_profiles p ON p.id=b.tutor_id JOIN users t ON t.id=p.user_id WHERE p.user_id=? ORDER BY b.session_date,b.session_time`: `SELECT b.*,s.name AS student_name,t.name AS tutor_name FROM bookings b JOIN users s ON s.id=b.student_id JOIN tutor_profiles p ON p.id=b.tutor_id JOIN users t ON t.id=p.user_id WHERE b.student_id=? ORDER BY b.session_date,b.session_time`;
  const rows = db.prepare(sql).all(req.session.userId);
  res.json( {
    sessions: rows
  });
});
app.post('/api/sessions', requireRole('student'), (req, res) => {
  const {
    tutorId,
    subject,
    date,
    time,
    format,
    note = ''
  }
  = req.body || {
  };
  if (!tutorId || !subject || !date || !time || !['Online',
  'In person'].includes(format)) return res.status(400).json( {
    error: 'Complete all session details.'
  });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < new Date().toISOString().slice(0,
  10) || !/^\d{2}:\d{2}$/.test(time) || subject.length > 80 || note.length > 500) return res.status(400).json( {
    error: 'Check the date, time, subject, and note.'
  });
  const tutor = db.prepare('SELECT id FROM tutor_profiles WHERE id=? AND is_listed=1').get(tutorId);
  if (!tutor) return res.status(404).json( {
    error: 'Tutor not found.'
  });
  const id = crypto.randomUUID();
  db.prepare(`INSERT INTO bookings(id,student_id,tutor_id,subject,session_date,session_time,format,note,status)
    VALUES(?,?,?,?,?,?,?,?, 'pending')`).run(id,
  req.session.userId,
  tutorId,
  subject,
  date,
  time,
  format,
  note);
  res.status(201).json( {
    message: 'Your request has been sent to the tutor.',
    id
  });
});
app.patch('/api/sessions/:id/status', requireRole('tutor'), (req, res) => {
  const {
    status
  }
  = req.body || {
  };
  if (!['accepted',
  'declined',
  'completed'].includes(status)) return res.status(400).json( {
    error: 'Invalid session status.'
  });
  const result = db.prepare(`UPDATE bookings SET status=? WHERE id=? AND tutor_id IN (SELECT id FROM tutor_profiles WHERE user_id=?) AND status='pending'`).run(status,
  req.params.id,
  req.session.userId);
  if (!result.changes) return res.status(404).json( {
    error: 'Request not found or already handled.'
  });
  res.json( {
    message: `Request ${status}.`
  });
});
app.patch('/api/sessions/:id/cancel', requireAuth, (req, res) => {
  const result = db.prepare(`UPDATE bookings SET status='cancelled' WHERE id=? AND student_id=? AND status IN ('pending','accepted')`).run(req.params.id,
  req.session.userId);
  if (!result.changes) return res.status(404).json( {
    error: 'Session could not be cancelled.'
  });
  res.json( {
    message: 'Session cancelled.'
  });
});
// A simple profile endpoint lets tutors edit public details without exposing account data.
app.get('/api/my-tutor-profile', requireRole('tutor'), (req, res) => {
  const p = db.prepare('SELECT id,subjects,grade_level AS grade,format,availability,bio,hourly_rate AS hourlyRate FROM tutor_profiles WHERE user_id=?').get(req.session.userId);
  res.json( {
    profile: p? {
      ...p,
      subjects: JSON.parse(p.subjects),
      format: p.format.split(',')
    }
    : null
  });
});
app.put('/api/my-tutor-profile', requireRole('tutor'), (req, res) => {
  const {
    subjects,
    grade,
    format,
    availability,
    bio
  }
  = req.body || {
  };
  if (!Array.isArray(subjects) || !subjects.length || subjects.length > 8 || !['Online',
  'In person',
  'Online,In person',
  'In person,Online'].includes(format) || !grade || !availability || !bio || bio.length > 700) return res.status(400).json( {
    error: 'Complete your profile with valid subjects, format, grade, availability, and a short bio.'
  });
  db.prepare('UPDATE tutor_profiles SET subjects=?,grade_level=?,format=?,availability=?,bio=? WHERE user_id=?').run(JSON.stringify(subjects),
  grade,
  format,
  availability,
  bio,
  req.session.userId);
  res.json( {
    message: 'Tutor profile updated.'
  });
});
// Keep the static site routes after the API routes.
app.use(express.static(path.join(__dirname), {
  extensions: ['html']
}));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json( {
    error: 'Something went wrong. Please try again.'
  });
});
app.listen(PORT, () => console.log(`TutorBee is running at http://localhost:${PORT}`));
