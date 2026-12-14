// =============================================================
// DATABASE SETUP
// SQLite stores accounts, tutor profiles, favorites, bookings, and reviews.
// The seed accounts are sample tutors only; there are no preset passwords.
// =============================================================
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const dir = path.join(__dirname, '..', 'data');
fs.mkdirSync(dir, {
  recursive: true
});
const db = new Database(path.join(dir, 'tutorbee.sqlite'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 username TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('student','tutor')), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS tutor_profiles (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 subjects TEXT NOT NULL, grade_level TEXT NOT NULL, format TEXT NOT NULL, availability TEXT NOT NULL,
 bio TEXT NOT NULL, hourly_rate REAL NOT NULL DEFAULT 0, avatar_color TEXT NOT NULL DEFAULT 'avatar-blue', is_listed INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS favorites (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 tutor_id TEXT NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(user_id,tutor_id)
);
CREATE TABLE IF NOT EXISTS bookings (
 id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES users(id), tutor_id TEXT NOT NULL REFERENCES tutor_profiles(id),
 subject TEXT NOT NULL, session_date TEXT NOT NULL, session_time TEXT NOT NULL, format TEXT NOT NULL,
 note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','completed','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS reviews (
 id TEXT PRIMARY KEY, booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
 student_id TEXT NOT NULL REFERENCES users(id), tutor_id TEXT NOT NULL REFERENCES tutor_profiles(id),
 rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT NOT NULL DEFAULT ''
);
`);
// Demo tutors appear in search before any students create accounts.
const seeds = [['maya',
'Maya Johnson',
['Math',
'Algebra',
'Geometry'],
'10th grade',
'Online,In person',
'After school',
'I enjoy making math feel less intimidating. We will work through examples together and build confidence.',
'avatar-yellow'],
['jordan',
'Jordan Kim',
['Science',
'Biology',
'Chemistry'],
'11th grade',
'Online',
'Weekends',
'Science is all about asking questions. I use diagrams and practice to make tough topics click.',
'avatar-blue'],
['alex',
'Alex Rivera',
['English',
'Writing',
'History'],
'12th grade',
'Online,In person',
'After school',
'I can help you organize essays, understand readings, and feel more confident sharing your ideas.',
'avatar-purple'],
['sam',
'Sam Patel',
['Math',
'Computer Science'],
'11th grade',
'Online',
'Weekends',
'I help students break problems into smaller steps and learn how to solve them independently.',
'avatar-yellow'],
['riley',
'Riley Chen',
['Science',
'Math'],
'12th grade',
'In person',
'After school',
'Let us make science and math easier with clear explanations and plenty of practice.',
'avatar-blue'],
['avery',
'Avery Brooks',
['Art',
'English'],
'10th grade',
'Online,In person',
'Weekends',
'I love helping students develop creative ideas and express them clearly.',
'avatar-purple']];
const insertUser = db.prepare(`INSERT OR IGNORE INTO users(id,name,email,username,password_hash,role) VALUES(?,?,?,?,?,'tutor')`);
const insertTutor = db.prepare(`INSERT OR IGNORE INTO tutor_profiles(id,user_id,subjects,grade_level,format,availability,bio,hourly_rate,avatar_color,is_listed) VALUES(?,?,?,?,?,?,?,?,?,1)`);
const seedTx = db.transaction(() => seeds.forEach(([id,
name,
subjects,
grade,
format,
availability,
bio,
color]) => {
  const uid = 'seed-' + id;
  insertUser.run(uid,
  name,
  `${id}@tutorbee.demo`,
  `${id}_tutor`,
  '!seed-account-no-login!');
  insertTutor.run(id,
  uid,
  JSON.stringify(subjects),
  grade,
  format,
  availability,
  bio,
  0,
  color);
}));
seedTx();
module.exports = db;
