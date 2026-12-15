TUTOR BEE - INDEXEDDB + VS CODE LIVE SERVER
=============================================

This folder is the browser-only migration of your TutorBee front end.

WHAT CHANGED
------------
- database.js now creates and seeds a local IndexedDB database.
- global.js now uses IndexedDB instead of fetch('/api/...') Express endpoints.
- The existing HTML pages already load database.js before global.js.
- Tutor dashboard's hard-coded sample request cards were removed.
- Existing HTML/CSS design files were kept.

IMPORTANT LIMITATION
--------------------
IndexedDB stores data only in this browser profile on this computer.
It does not sync accounts between computers or browsers. It is not secure
production authentication. Demo passwords are stored in browser-accessible
storage. Use fictional demo credentials only; never enter real passwords or
sensitive personal information. Do not use this prototype for real student
accounts, real tutoring arrangements, or real personal data.

MIGRATION STEPS
---------------
1. Keep a separate untouched copy of your original project folder.
2. Replace the working folder's database.js and global.js with these versions.
3. Keep all the HTML files and global.css.
4. Remove from the WORKING project:
   - server.js
   - src/database.js (and the now-empty src folder)
   - package.json (no npm packages are needed for this version)
   - .env and .env.example (the static site no longer uses them)
   - node_modules (not needed for Live Server)
   - data/tutorbee.sqlite and the data folder, if they exist
5. Do not delete the original-backup folder.
6. In VS Code, install/use the Live Server extension if it is available.
7. Right-click index.html and choose "Open with Live Server".
8. Use the same browser and browser profile while testing, because the
   IndexedDB data is local to that browser profile.

TEST CHECKLIST
--------------
- Open the home page and confirm demo tutor cards appear.
- Open Search and test the subject, grade, format, availability and sort filters.
- Create a fictional student account and log in.
- Save a tutor, refresh, and confirm the saved state remains.
- Request a session for a future date.
- Log out and create a separate fictional tutor account in the same browser.
- Open the tutor dashboard and confirm the request appears.
- Accept or decline it, then log back into the student account and check My Sessions.

If you want to reset this demo database, use the browser's Developer Tools >
Application (or Storage) > IndexedDB and delete "TutorBeeLocalDemoV2".
