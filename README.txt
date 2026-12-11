TUTOR BEE WEBSITE — VS CODE PROJECT
===================================

FILES
-----
index.html              Home page
signup.html             Student/tutor account creation page
login.html              Login page
student-dashboard.html  Student dashboard
tutor-dashboard.html    Tutor dashboard
search.html             Tutor search and filters
tutor-profile.html      Individual tutor profile
my-sessions.html        Session list and booking request form
help.html               Help center, FAQs, and contact form
global.css              Shared styles and responsive layouts
global.js               Shared JavaScript and sample demo data

HOW TO RUN IN VS CODE
---------------------
1. Extract the TutorBee folder from the ZIP file.
2. Open VS Code.
3. Choose File > Open Folder and select the TutorBee folder.
4. Open index.html.
5. If you have the Live Server extension, right-click index.html and choose
   "Open with Live Server". Otherwise, you can open index.html in a browser.

DEMO FLOW
---------
1. Open Sign Up and create a sample student or tutor account.
2. Log in with the username/email and password you just created.
3. Student accounts open student-dashboard.html.
4. Tutor accounts open tutor-dashboard.html.
5. Use Find a Tutor to search and filter the sample tutor profiles.
6. Open a tutor profile and save/unsave the tutor.
7. Use My Sessions to switch session tabs and submit a demo session request.
8. On the tutor dashboard, accept or decline sample requests.

IMPORTANT LIMITATIONS
---------------------
This is a front-end prototype for a school project. It uses sample tutor data
and browser localStorage. It does not have a real server, database, secure
authentication, real messaging, real email, or real booking notifications.
The demo sign-up stores the entered password in localStorage for demonstration
only. Never use real personal information or a real password in this prototype.

For a real service, add a secure backend/database, hashed passwords, account
verification, role-based access, tutor approval, moderation/reporting, privacy
protections, and adult/school oversight for users who are minors.

PRESENTATION NOTES
------------------
Each HTML file contains comments describing its major sections.
global.css contains comments for the shared palette and layout sections.
global.js contains comments explaining the interactive behavior.
The CSS uses the requested colors:
Main #FAFBB2 | Secondary #5BA8F6 | Accent #F6D35B
Outline/detail #AA5BF6 | Text #261E03
