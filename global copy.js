/* =========================================================
   TUTOR BEE GLOBAL JAVASCRIPT
   Shared interactions and sample data for the front-end demo.
   This project uses localStorage for demonstration only.
   A production website needs a secure backend and database.
   ========================================================= */
"use strict";

// Sample tutor profiles used by the search page and tutor profile page.
const tutors = [
  { id: "maya", name: "Maya Johnson", initials: "MJ", subjects: ["Math", "Algebra", "Geometry"], grade: "10th grade", rating: 4.9, format: ["Online", "In person"], availability: "After school", color: "avatar-yellow", bio: "I enjoy making math feel less intimidating. We'll work through examples together and find a learning approach that works for you." },
  { id: "jordan", name: "Jordan Kim", initials: "JK", subjects: ["Science", "Biology", "Chemistry"], grade: "11th grade", rating: 5.0, format: ["Online"], availability: "Weekends", color: "avatar-blue", bio: "Science is all about asking questions. I like using diagrams, examples, and practice to make tough topics click." },
  { id: "alex", name: "Alex Rivera", initials: "AR", subjects: ["English", "Writing", "History"], grade: "12th grade", rating: 4.8, format: ["Online", "In person"], availability: "After school", color: "avatar-purple", bio: "I can help you organize essays, understand readings, and feel more confident sharing your ideas." },
  { id: "sam", name: "Sam Patel", initials: "SP", subjects: ["Math", "Computer Science"], grade: "11th grade", rating: 4.7, format: ["Online"], availability: "Weekends", color: "avatar-yellow", bio: "I enjoy helping students break problems into smaller steps and learn how to solve them independently." },
  { id: "riley", name: "Riley Chen", initials: "RC", subjects: ["Science", "Math"], grade: "12th grade", rating: 4.9, format: ["In person"], availability: "After school", color: "avatar-blue", bio: "Let's make science and math easier with clear explanations and plenty of practice." },
  { id: "avery", name: "Avery Brooks", initials: "AB", subjects: ["Art", "English"], grade: "10th grade", rating: 4.6, format: ["Online", "In person"], availability: "Weekends", color: "avatar-purple", bio: "I love helping students develop creative ideas and express them clearly." }
];

// Small helper for safely selecting elements.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Set the footer year automatically so it does not become outdated.
$$(".current-year").forEach(el => el.textContent = new Date().getFullYear());

// Mobile navigation toggle opens and closes the menu on smaller screens.
$$(".menu-toggle").forEach(button => {
  button.addEventListener("click", () => {
    const nav = button.parentElement.querySelector(".main-nav");
    const isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
  });
});

// Save a small demo account locally. Do not use this pattern for real passwords.
const signupForm = $("#signup-form");
if (signupForm) {
  const roleFromUrl = new URLSearchParams(location.search).get("type");
  if (roleFromUrl === "tutor") $("#signup-role").value = "tutor";
  signupForm.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(signupForm);
    const account = {
      name: data.get("name"),
      email: data.get("email"),
      username: data.get("username"),
      role: data.get("role"),
      // Demo only: real applications must never store plain-text passwords.
      password: data.get("password")
    };
    localStorage.setItem("tutorbeeDemoAccount", JSON.stringify(account));
    const message = $(".form-message", signupForm);
    message.textContent = "Account created for this demo! Taking you to log in…";
    setTimeout(() => location.href = "login.html", 900);
  });
}

// Demo login checks the locally stored account and sends each role to its dashboard.
const loginForm = $("#login-form");
if (loginForm) {
  loginForm.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(loginForm);
    const saved = JSON.parse(localStorage.getItem("tutorbeeDemoAccount") || "null");
    const entered = data.get("username");
    const message = $(".form-message", loginForm);
    if (!saved) {
      message.textContent = "No demo account found. Please create an account first.";
      return;
    }
    if ((entered === saved.username || entered === saved.email) && data.get("password") === saved.password) {
      localStorage.setItem("tutorbeeCurrentUser", JSON.stringify({ name: saved.name, role: saved.role }));
      message.textContent = "Welcome back! Opening your dashboard…";
      setTimeout(() => location.href = saved.role === "tutor" ? "tutor-dashboard.html" : "student-dashboard.html", 700);
    } else {
      message.textContent = "Those details don't match the demo account. Please try again.";
    }
  });
}

// Display the signed-in demo user's first name where a profile chip appears.
$$("[data-demo-profile]").forEach(el => {
  const user = JSON.parse(localStorage.getItem("tutorbeeCurrentUser") || "null");
  if (user) el.textContent = user.name.split(" ")[0];
});

// Build a tutor result card using the shared sample tutor data.
function tutorCard(tutor) {
  const article = document.createElement("article");
  article.className = "result-card";
  article.innerHTML = `
    <div class="avatar ${tutor.color}" aria-hidden="true">${tutor.initials}</div>
    <div>
      <h3>${tutor.name}</h3>
      <p>${tutor.subjects.join(" · ")}</p>
      <div class="rating">★ ${tutor.rating.toFixed(1)}</div>
      <small class="muted">${tutor.availability} · ${tutor.format.join(" / ")}</small>
    </div>
    <div class="card-actions">
      <button class="button button-small button-outline" type="button" data-save-tutor="${tutor.id}">♡ Save</button>
      <a class="button button-small" href="tutor-profile.html?id=${tutor.id}">View profile</a>
    </div>`;
  return article;
}

// Search and filters update results without reloading the page.
const results = $("#tutor-results");
if (results) {
  const searchInput = $("#tutor-search");
  const filters = {
    subject: $("#subject-filter"), grade: $("#grade-filter"), rating: $("#rating-filter"),
    format: $("#format-filter"), availability: $("#availability-filter"), sort: $("#sort-tutors")
  };
  const params = new URLSearchParams(location.search);
  if (params.has("subject")) filters.subject.value = params.get("subject");
  function renderTutors() {
    const query = (searchInput.value || "").trim().toLowerCase();
    let matches = tutors.filter(tutor => {
      const matchesQuery = !query || tutor.name.toLowerCase().includes(query) || tutor.subjects.join(" ").toLowerCase().includes(query);
      const matchesSubject = !filters.subject.value || tutor.subjects.some(subject => subject.toLowerCase().includes(filters.subject.value.toLowerCase()));
      const matchesGrade = !filters.grade.value || tutor.grade === filters.grade.value;
      const matchesRating = tutor.rating >= Number(filters.rating.value || 0);
      const matchesFormat = !filters.format.value || tutor.format.includes(filters.format.value);
      const matchesAvailability = !filters.availability.value || tutor.availability === filters.availability.value;
      return matchesQuery && matchesSubject && matchesGrade && matchesRating && matchesFormat && matchesAvailability;
    });
    if (filters.sort.value === "rating") matches.sort((a,b) => b.rating - a.rating);
    if (filters.sort.value === "name") matches.sort((a,b) => a.name.localeCompare(b.name));
    results.replaceChildren(...matches.map(tutorCard));
    $("#result-count").textContent = `Showing ${matches.length} tutor${matches.length === 1 ? "" : "s"}`;
    $("#no-results").hidden = matches.length !== 0;
    attachSaveButtons();
  }
  $("#tutor-search-form").addEventListener("submit", event => { event.preventDefault(); renderTutors(); });
  [ ...Object.values(filters) ].forEach(control => control.addEventListener("change", renderTutors));
  $("#tutor-search").addEventListener("input", renderTutors);
  $("[data-apply-filters]").addEventListener("click", renderTutors);
  $("[data-clear-filters]").addEventListener("click", () => {
    Object.values(filters).forEach(control => { if (control !== filters.sort) control.value = control === filters.rating ? "0" : ""; });
    searchInput.value = ""; renderTutors();
  });
  renderTutors();
}

// Favorite buttons save tutor IDs in localStorage for the demo.
function attachSaveButtons() {
  $$("[data-save-tutor]").forEach(button => {
    const saved = JSON.parse(localStorage.getItem("tutorbeeFavorites") || "[]");
    if (saved.includes(button.dataset.saveTutor)) button.textContent = "♥ Saved";
    button.addEventListener("click", () => {
      const current = JSON.parse(localStorage.getItem("tutorbeeFavorites") || "[]");
      const id = button.dataset.saveTutor;
      const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id];
      localStorage.setItem("tutorbeeFavorites", JSON.stringify(next));
      button.textContent = next.includes(id) ? "♥ Saved" : "♡ Save";
    }, { once: true });
  });
}

// Tutor profile page uses the profile ID in the query string to display the matching tutor.
if (document.body.dataset.page === "profile") {
  const id = new URLSearchParams(location.search).get("id") || "maya";
  const tutor = tutors.find(item => item.id === id) || tutors[0];
  $("#profile-avatar").textContent = tutor.initials;
  $("#profile-avatar").className = `avatar avatar-xl ${tutor.color}`;
  $("#profile-name").textContent = tutor.name;
  $("#profile-subjects").textContent = tutor.subjects.join(" · ");
  $("#profile-rating").textContent = tutor.rating.toFixed(1);
  $("#profile-bio").textContent = tutor.bio;
  $("#profile-about").textContent = tutor.bio;
  const favorite = $("[data-favorite]");
  favorite.dataset.favorite = tutor.id;
  const saved = JSON.parse(localStorage.getItem("tutorbeeFavorites") || "[]");
  favorite.textContent = saved.includes(tutor.id) ? "♥ Saved" : "♡ Save tutor";
  favorite.addEventListener("click", () => {
    const current = JSON.parse(localStorage.getItem("tutorbeeFavorites") || "[]");
    const next = current.includes(tutor.id) ? current.filter(item => item !== tutor.id) : [...current, tutor.id];
    localStorage.setItem("tutorbeeFavorites", JSON.stringify(next));
    favorite.textContent = next.includes(tutor.id) ? "♥ Saved" : "♡ Save tutor";
  });
}

// Tutor request buttons show an immediate local status change for the prototype.
$$("[data-request-action]").forEach(button => {
  button.addEventListener("click", () => {
    const card = button.closest(".request-card");
    const action = button.dataset.requestAction;
    const status = document.createElement("span");
    status.className = `status ${action === "accept" ? "status-confirmed" : "status-completed"}`;
    status.textContent = action === "accept" ? "Request accepted" : "Request declined";
    card.querySelector(".request-actions").replaceChildren(status);
  });
});

// Demo availability control gives feedback without pretending to save to a server.
$$("[data-availability-edit]").forEach(button => button.addEventListener("click", () => {
  alert("Demo: availability editing would open a weekly calendar here.");
}));

// Session tabs filter the sample bookings by their status.
const sessionTabs = $$("[data-session-tab]");
if (sessionTabs.length) {
  const sessionRows = $$("[data-status]");
  function showSessionTab(tab) {
    sessionTabs.forEach(button => {
      const active = button.dataset.sessionTab === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
    let visible = 0;
    sessionRows.forEach(row => {
      row.hidden = row.dataset.status !== tab;
      if (!row.hidden) visible++;
    });
    $("#sessions-empty").hidden = visible !== 0;
  }
  sessionTabs.forEach(button => button.addEventListener("click", () => showSessionTab(button.dataset.sessionTab)));
  showSessionTab("upcoming");
}

// Cancel buttons remove a demo booking row from the visible page.
$$("[data-session-cancel]").forEach(button => button.addEventListener("click", () => {
  const row = button.closest(".session-row");
  row.querySelector(".status").textContent = "Cancelled";
  row.querySelector(".status").className = "status status-completed";
  button.remove();
}));

// Session request form saves a non-sensitive demo request locally and shows confirmation.
const sessionForm = $("#session-request-form");
if (sessionForm) {
  sessionForm.addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(sessionForm).entries());
    const requests = JSON.parse(localStorage.getItem("tutorbeeRequests") || "[]");
    requests.push(data);
    localStorage.setItem("tutorbeeRequests", JSON.stringify(requests));
    $(".form-message", sessionForm).textContent = "Your demo request has been saved in this browser!";
    sessionForm.reset();
  });
}

// Contact form displays a confirmation; connect it to a server to receive real messages.
const contactForm = $("#contact-form");
if (contactForm) contactForm.addEventListener("submit", event => {
  event.preventDefault();
  $(".form-message", contactForm).textContent = "Thanks! Your demo message has been recorded on this page.";
  contactForm.reset();
});
