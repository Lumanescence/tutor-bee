TUTOR BEE — CODE ORGANIZATION
=============================

This copy keeps the same website pages, design, database, and features. The
changes are focused on making the source easier to read in Visual Studio Code.

HOW THE FILES ARE ORGANIZED
---------------------------
- Each page has its own HTML file.
- global.css contains the shared colors, layout, and responsive styling.
- global.js contains the browser interactions and API requests.
- server.js contains the Express server, authentication, and API routes.
- src/database.js creates the SQLite tables and adds the sample tutor profiles.
- README.txt explains how to install and run the project.
- ARCHITECTURE.md explains how the browser, server, and database work together.

READING THE CODE
----------------
- HTML comments identify the main sections of each page.
- CSS comments identify the color palette and major style groups.
- JavaScript comments identify the major features and server sections.
- Indentation shows which elements, rules, and code blocks belong together.

No new framework or extra package was added for formatting.
