/*
 * TUTOR BEE - GLOBAL JAVASCRIPT (INDEXEDDB EDITION)
 * All demo data is stored locally in this browser using database.js.
 * This is a school-project prototype, not secure production login.
 */
"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let currentUser = null;

$$(".current-year").forEach(el => el.textContent = new Date().getFullYear());

$$(".menu-toggle").forEach(button => button.addEventListener("click", () => {
  const nav = button.parentElement.querySelector(".main-nav");
  const isOpen = nav.classList.toggle("open");
  button.setAttribute("aria-expanded", String(isOpen));
}));

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function initials(name = "") {
  return name.split(" ").map(part => part[0] || "").slice(0, 2)
    .join("").toUpperCase();
}

function showMessage(form, message, isError = false) {
  const target = $(".form-message", form);
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("error", isError);
}

function goToDashboard(role) {
  location.href = role === "tutor" ? "tutor-dashboard.html" : "student-dashboard.html";
}

function requireRole(role) {
  if (!currentUser) {
    location.href = "login.html";
    return false;
  }
  if (role && currentUser.role !== role) {
    goToDashboard(currentUser.role);
    return false;
  }
  return true;
}

async function getTutors() {
  return TutorBeeDB.all("tutors");
}

async function getTutor(id) {
  return TutorBeeDB.get("tutors", id);
}

async function getMyTutorProfile() {
  if (!currentUser) return null;
  const profiles = await TutorBeeDB.byIndex("tutors", "userId", currentUser.id);
  return profiles[0] || null;
}

async function getFavorites() {
  if (!currentUser) return [];
  const records = await TutorBeeDB.byIndex("favorites", "studentId", currentUser.id);
  return records.map(record => record.tutorId);
}

async function toggleFavorite(tutorId) {
  if (!requireRole("student")) return false;
  const key = `${currentUser.id}::${tutorId}`;
  const existing = await TutorBeeDB.get("favorites", key);
  if (existing) {
    await TutorBeeDB.remove("favorites", key);
    return false;
  }
  await TutorBeeDB.put("favorites", {
    id: key, studentId: currentUser.id, tutorId,
    createdAt: new Date().toISOString()
  });
  return true;
}

function tutorCard(tutor, favorites = []) {
  const article = document.createElement("article");
  article.className = "result-card";
  article.innerHTML = `
    <div class="avatar ${escapeHTML(tutor.color)}" aria-hidden="true">${escapeHTML(initials(tutor.name))}</div>
    <div>
      <h3>${escapeHTML(tutor.name)}</h3>
      <p>${escapeHTML((tutor.subjects || []).join(" · "))}</p>
      <div class="rating">★ ${Number(tutor.rating || 0).toFixed(1)}</div>
      <small class="muted">${escapeHTML(tutor.availability)} · ${escapeHTML((tutor.format || []).join(" / "))}</small>
    </div>
    <div class="card-actions">
      <button class="button button-small button-outline" type="button" data-save-tutor="${escapeHTML(tutor.id)}">${favorites.includes(tutor.id) ? "♥ Saved" : "♡ Save"}</button>
      <a class="button button-small" href="tutor-profile.html?id=${encodeURIComponent(tutor.id)}">View profile</a>
    </div>`;
  return article;
}

function attachFavoriteButtons(root = document) {
  $$("[data-save-tutor]", root).forEach(button => {
    if (button.dataset.bound) return;
    button.dataset.bound = "true";
    button.addEventListener("click", async () => {
      if (!currentUser) {
        location.href = "login.html";
        return;
      }
      try {
        const saved = await toggleFavorite(button.dataset.saveTutor);
        button.textContent = saved ? "♥ Saved" : "♡ Save";
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

async function renderHome() {
  const container = $("#featured-tutors");
  if (!container) return;
  const tutors = await getTutors();
  const favorites = await getFavorites();
  container.replaceChildren(...tutors.slice(0, 3).map(tutor => {
    const card = document.createElement("article");
    card.className = "tutor-card";
    card.innerHTML = `
      <div class="avatar ${escapeHTML(tutor.color)}">${escapeHTML(initials(tutor.name))}</div>
      <div class="tutor-card-body">
        <h3>${escapeHTML(tutor.name)}</h3>
        <p>${escapeHTML((tutor.subjects || []).slice(0, 2).join(" · "))} · ★ ${Number(tutor.rating || 0).toFixed(1)}</p>
        <a class="text-link" href="tutor-profile.html?id=${encodeURIComponent(tutor.id)}">View profile →</a>
      </div>`;
    return card;
  }));
}

async function renderSearch() {
  const results = $("#tutor-results");
  if (!results) return;

  const search = $("#tutor-search");
  const filterIds = ["subject-filter", "grade-filter", "rating-filter",
    "format-filter", "availability-filter", "sort-tutors"];
  const filters = Object.fromEntries(filterIds.map(id => [id, $("#" + id)]));
  const params = new URLSearchParams(location.search);
  if (params.has("subject") && filters["subject-filter"]) {
    filters["subject-filter"].value = params.get("subject");
  }

  async function render() {
    try {
      const query = (search?.value || "").trim().toLowerCase();
      let tutors = await getTutors();
      tutors = tutors.filter(tutor => {
        const searchable = `${tutor.name} ${(tutor.subjects || []).join(" ")}`.toLowerCase();
        return (!query || searchable.includes(query))
          && (!filters["subject-filter"]?.value || tutor.subjects.some(subject =>
            subject.toLowerCase().includes(filters["subject-filter"].value.toLowerCase())))
          && (!filters["grade-filter"]?.value || tutor.grade === filters["grade-filter"].value)
          && Number(tutor.rating || 0) >= Number(filters["rating-filter"]?.value || 0)
          && (!filters["format-filter"]?.value || tutor.format.includes(filters["format-filter"].value))
          && (!filters["availability-filter"]?.value || tutor.availability === filters["availability-filter"].value);
      });

      if (filters["sort-tutors"]?.value === "rating") tutors.sort((a, b) => b.rating - a.rating);
      if (filters["sort-tutors"]?.value === "name") tutors.sort((a, b) => a.name.localeCompare(b.name));

      const favorites = await getFavorites();
      results.replaceChildren(...tutors.map(tutor => tutorCard(tutor, favorites)));
      if ($("#result-count")) {
        $("#result-count").textContent = `Showing ${tutors.length} tutor${tutors.length === 1 ? "" : "s"}`;
      }
      if ($("#no-results")) $("#no-results").hidden = tutors.length > 0;
      attachFavoriteButtons(results);
    } catch (error) {
      results.textContent = error.message;
    }
  }

  $("#tutor-search-form")?.addEventListener("submit", event => {
    event.preventDefault();
    render();
  });
  search?.addEventListener("input", render);
  Object.values(filters).forEach(element => element?.addEventListener("change", render));
  $("[data-apply-filters]")?.addEventListener("click", render);
  $("[data-clear-filters]")?.addEventListener("click", () => {
    Object.values(filters).forEach(element => {
      if (element) element.value = element.id === "rating-filter" ? "0" : "";
    });
    if (search) search.value = "";
    render();
  });
  await render();
}

async function loadProfile() {
  if (document.body.dataset.page !== "profile") return;
  const id = new URLSearchParams(location.search).get("id") || "maya";
  const tutor = await getTutor(id);
  if (!tutor) {
    $("#profile-name").textContent = "Tutor not found";
    return;
  }

  $("#profile-avatar").textContent = initials(tutor.name);
  $("#profile-avatar").className = `avatar avatar-xl ${escapeHTML(tutor.color)}`;
  $("#profile-name").textContent = tutor.name;
  $("#profile-subjects").textContent = (tutor.subjects || []).join(" · ");
  $("#profile-rating").textContent = Number(tutor.rating || 0).toFixed(1);
  $("#profile-bio").textContent = tutor.bio;
  $("#profile-about").textContent = tutor.bio;

  const favoriteButton = $("[data-favorite]");
  if (favoriteButton) {
    favoriteButton.dataset.favorite = tutor.id;
    const favorites = await getFavorites();
    favoriteButton.textContent = favorites.includes(tutor.id) ? "♥ Saved" : "♡ Save tutor";
    favoriteButton.addEventListener("click", async () => {
      if (!currentUser) {
        location.href = "login.html";
        return;
      }
      const saved = await toggleFavorite(tutor.id);
      favoriteButton.textContent = saved ? "♥ Saved" : "♡ Save tutor";
    });
  }

  const tutorSelect = $('#session-request-form select[name="tutor"]');
  if (tutorSelect) {
    tutorSelect.innerHTML = `<option value="${escapeHTML(tutor.id)}">${escapeHTML(tutor.name)}</option>`;
  }
}

async function renderSessions() {
  if (document.body.dataset.page !== "sessions") return;
  const list = $("#session-list");
  if (!list || !currentUser) return;

  const allSessions = await TutorBeeDB.all("sessions");
  const sessions = allSessions.filter(session =>
    currentUser.role === "student"
      ? session.studentId === currentUser.id
      : session.tutorUserId === currentUser.id
  ).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

  list.replaceChildren();
  for (const session of sessions) {
    const tutor = await getTutor(session.tutorId);
    const student = await TutorBeeDB.get("users", session.studentId);
    const otherName = currentUser.role === "tutor" ? (student?.name || "Student") : (tutor?.name || "Tutor");
    const date = new Date(`${session.date}T00:00:00`);
    const row = document.createElement("article");
    row.className = "session-row";
    row.dataset.status = session.status === "accepted" ? "upcoming" : session.status;
    row.innerHTML = `
      <div class="date-badge"><strong>${date.getDate()}</strong><span>${date.toLocaleString("en-US", { month: "short" }).toUpperCase()}</span></div>
      <div class="session-info">
        <h3>${escapeHTML(session.subject)} with ${escapeHTML(otherName)}</h3>
        <p>${escapeHTML(session.date)} · ${escapeHTML(session.time)} · ${escapeHTML(session.format)}</p>
        <span class="status ${
          session.status === "accepted" ? "status-confirmed" :
          session.status === "pending" ? "status-pending" :
          session.status === "cancelled" ? "status-cancelled" :
          "status-completed"
        }">${escapeHTML(session.status)}</span>
      </div>
      ${currentUser.role === "student" && ["pending", "accepted"].includes(session.status)
        ? `<button class="button button-small button-outline" data-session-cancel="${escapeHTML(session.id)}">Cancel</button>` : ""}`;
    list.append(row);
  }

  $$("[data-session-tab]").forEach(button => {
    button.onclick = () => showSessionTab(button.dataset.sessionTab);
  });
  $$("[data-session-cancel]").forEach(button => {
    button.addEventListener("click", async () => {
      const session = await TutorBeeDB.get("sessions", button.dataset.sessionCancel);
      if (!session || session.studentId !== currentUser.id) return;
      session.status = "cancelled";
      await TutorBeeDB.put("sessions", session);
      await renderSessions();
    });
  });
  showSessionTab("upcoming");
}

function showSessionTab(tab) {
  $$("[data-session-tab]").forEach(button => {
    const active = button.dataset.sessionTab === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  let count = 0;
  $$("#session-list .session-row").forEach(row => {
    const status = row.dataset.status;
    row.hidden = tab === "upcoming"
      ? status !== "accepted" && status !== "upcoming"
      : status !== tab;
    if (!row.hidden) count++;
  });
  if ($("#sessions-empty")) $("#sessions-empty").hidden = count > 0;
}

async function renderTutorDashboard() {
  if (document.body.dataset.page !== "tutor-dashboard" || !currentUser) return;

  const profileForm = $("#tutor-profile-form");
  const profile = await getMyTutorProfile();
  if (profileForm && profile) {
    profileForm.elements.subjects.value = profile.subjects.join(", ");
    profileForm.elements.grade.value = profile.grade;
    profileForm.elements.format.value = profile.format.join(",");
    profileForm.elements.availability.value = profile.availability;
    profileForm.elements.bio.value = profile.bio;
  }

  if (profileForm) {
    profileForm.addEventListener("submit", async event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(profileForm));
      const subjects = data.subjects.split(",").map(item => item.trim()).filter(Boolean);
      if (!subjects.length) {
        showMessage(profileForm, "Enter at least one subject.", true);
        return;
      }
      const updated = {
        ...(profile || {}),
        id: profile?.id || `tutor-${currentUser.id}`,
        userId: currentUser.id,
        name: currentUser.name,
        subjects,
        grade: data.grade,
        format: data.format.split(","),
        availability: data.availability,
        bio: data.bio,
        color: profile?.color || "avatar-blue",
        rating: profile?.rating || 0,
        reviewCount: profile?.reviewCount || 0
      };
      await TutorBeeDB.put("tutors", updated);
      showMessage(profileForm, "Your tutor profile has been saved!");
    });
  }

  const requestList = $(".request-list");
  if (!requestList) return;
  const requests = (await TutorBeeDB.byIndex("sessions", "tutorId", profile?.id || `tutor-${currentUser.id}`))
    .filter(session => session.status === "pending");
  requestList.replaceChildren();

  for (const session of requests) {
    const student = await TutorBeeDB.get("users", session.studentId);
    const card = document.createElement("article");
    card.className = "request-card";
    card.innerHTML = `
      <div class="avatar avatar-blue">${escapeHTML(initials(student?.name || "Student"))}</div>
      <div class="request-info">
        <h3>${escapeHTML(student?.name || "Student")}</h3>
        <p>${escapeHTML(session.subject)} · ${escapeHTML(session.date)} · ${escapeHTML(session.time)}</p>
        <small>${escapeHTML(session.note || "No note provided.")}</small>
      </div>
      <div class="request-actions">
        <button class="button button-small" data-request-action="accepted" data-id="${escapeHTML(session.id)}">Accept</button>
        <button class="button button-small button-outline" data-request-action="declined" data-id="${escapeHTML(session.id)}">Decline</button>
      </div>`;
    requestList.append(card);
  }
  if (!requests.length) requestList.textContent = "No pending requests right now.";

  $$("[data-request-action][data-id]").forEach(button => {
    button.addEventListener("click", async () => {
      const session = await TutorBeeDB.get("sessions", button.dataset.id);
      if (!session || session.tutorUserId !== currentUser.id || session.status !== "pending") return;
      session.status = button.dataset.requestAction;
      await TutorBeeDB.put("sessions", session);
      await renderTutorDashboard();
    });
  });
  const pendingBadge = $(".section-heading .status");
  if (pendingBadge) pendingBadge.textContent = `${requests.length} pending`;
}

async function renderStudentDashboard() {
  if (document.body.dataset.page !== "student-dashboard" || !currentUser) return;
  const allSessions = await TutorBeeDB.byIndex("sessions", "studentId", currentUser.id);
  const completed = allSessions.filter(session => session.status === "completed").length;
  const completedCount = $("#completed-count");
  if (completedCount) completedCount.textContent = String(completed);

  const feature = $("#student-upcoming");
  if (!feature) return;
  const nextSession = allSessions
    .filter(session => ["accepted", "pending"].includes(session.status))
    .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];

  if (!nextSession) {
    feature.innerHTML = '<p class="muted">You do not have any upcoming sessions yet. <a href="search.html">Find a tutor</a> to get started.</p>';
    return;
  }

  const tutor = await getTutor(nextSession.tutorId);
  const date = new Date(`${nextSession.date}T00:00:00`);
  feature.innerHTML = `
    <div class="date-badge"><strong>${date.getDate()}</strong><span>${date.toLocaleString("en-US", { month: "short" }).toUpperCase()}</span></div>
    <div class="session-info">
      <h3>${escapeHTML(nextSession.subject)} with ${escapeHTML(tutor?.name || "Tutor")}</h3>
      <p>${escapeHTML(nextSession.date)} · ${escapeHTML(nextSession.time)} · ${escapeHTML(nextSession.format)}</p>
      <span class="status ${nextSession.status === "accepted" ? "status-confirmed" : "status-pending"}">${escapeHTML(nextSession.status)}</span>
    </div>
    <a class="button button-small button-outline" href="my-sessions.html">Details</a>`;
}

async function initializePage(page) {
  if (page === "home") await renderHome();
  if (page === "search") await renderSearch();
  if (page === "profile") await loadProfile();

  if (page === "sessions") {
    const select = $('#session-request-form select[name="tutor"]');
    if (select) {
      const tutors = await getTutors();
      select.innerHTML = '<option value="">Choose a tutor</option>' +
        tutors.map(tutor => `<option value="${escapeHTML(tutor.id)}">${escapeHTML(tutor.name)}</option>`).join("");
    }
    await renderSessions();
  }

  if (page === "tutor-dashboard") await renderTutorDashboard();

  if (page === "student-dashboard" && currentUser) {
    const welcome = $(".welcome-name");
    if (welcome) welcome.textContent = currentUser.name;
    await renderStudentDashboard();
  }
}

// SIGN UP: local demo account creation. Do not use real credentials.
const signupForm = $("#signup-form");
signupForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(signupForm));
  const name = (data.name || "").trim();
  const email = (data.email || "").trim().toLowerCase();
  const username = (data.username || "").trim().toLowerCase();
  if (!name || !email || username.length < 3 || (data.password || "").length < 10) {
    showMessage(signupForm, "Enter your name, a valid email, a username (at least 3 characters), and a demo password with at least 10 characters.", true);
    return;
  }
  try {
    const users = await TutorBeeDB.all("users");
    if (users.some(user => user.email === email || user.username === username)) {
      showMessage(signupForm, "That email or username is already registered in this browser.", true);
      return;
    }
    const user = {
      id: `user-${crypto.randomUUID()}`, name, email, username,
      password: data.password, role: data.role,
      createdAt: new Date().toISOString()
    };
    await TutorBeeDB.add("users", user);
    if (user.role === "tutor") {
      await TutorBeeDB.add("tutors", {
        id: `tutor-${user.id}`, userId: user.id, name,
        subjects: ["General homework help"], grade: "High school",
        format: ["Online"], availability: "After school",
        bio: "New TutorBee tutor. Update your profile from your dashboard.",
        color: "avatar-blue", rating: 0, reviewCount: 0
      });
    }
    sessionStorage.setItem("tutorbeeUserId", user.id);
    currentUser = user;
    showMessage(signupForm, "Your demo account is ready! Opening your dashboard…");
    setTimeout(() => goToDashboard(user.role), 500);
  } catch (error) {
    showMessage(signupForm, "Could not create this account: " + error.message, true);
  }
});

// LOG IN: local-only comparison for the school-project prototype.
const loginForm = $("#login-form");
loginForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(loginForm));
  const loginName = (data.username || "").trim().toLowerCase();
  const users = await TutorBeeDB.all("users");
  const user = users.find(item => item.username === loginName || item.email === loginName);
  if (!user || user.password !== data.password) {
    showMessage(loginForm, "The username/email or password is incorrect.", true);
    return;
  }
  sessionStorage.setItem("tutorbeeUserId", user.id);
  currentUser = user;
  showMessage(loginForm, "Welcome back! Opening your dashboard…");
  setTimeout(() => goToDashboard(user.role), 450);
});

// SESSION REQUEST FORM
const requestForm = $("#session-request-form");
requestForm?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!requireRole("student")) return;
  const data = Object.fromEntries(new FormData(requestForm));
  const sessionDate = new Date(`${data.date}T00:00:00`);
  if (!data.date || Number.isNaN(sessionDate.getTime()) || sessionDate < new Date(new Date().toDateString())) {
    showMessage(requestForm, "Choose today or a future date.", true);
    return;
  }
  const tutor = await getTutor(data.tutor);
  if (!tutor) {
    showMessage(requestForm, "Please choose a valid tutor.", true);
    return;
  }
  const session = {
    id: `session-${crypto.randomUUID()}`,
    studentId: currentUser.id,
    tutorId: tutor.id,
    tutorUserId: tutor.userId,
    subject: data.subject.trim(),
    date: data.date,
    time: data.time,
    format: data.format,
    note: (data.note || "").trim(),
    status: "pending",
    createdAt: new Date().toISOString()
  };
  await TutorBeeDB.add("sessions", session);
  showMessage(requestForm, "Your request has been saved in this browser.");
  requestForm.reset();
  await renderSessions();
});

// LOG OUT: clears this tab's demo sign-in.
$$("[data-logout]").forEach(button => button.addEventListener("click", () => {
  sessionStorage.removeItem("tutorbeeUserId");
  currentUser = null;
  location.href = "index.html";
}));

// Help page contact form is a local demo confirmation only.
$("#contact-form")?.addEventListener("submit", event => {
  event.preventDefault();
  showMessage(event.currentTarget, "Thanks! This demo form does not send or store messages.");
  event.currentTarget.reset();
});

$$("[data-availability-edit]").forEach(button => button.addEventListener("click", () => {
  $("#tutor-profile-settings")?.scrollIntoView({ behavior: "smooth" });
}));

// Restore the current tab's demo login, initialize IndexedDB, then load the page.
(async function startTutorBee() {
  try {
    await TutorBeeDB.initialize();
    const savedId = sessionStorage.getItem("tutorbeeUserId");
    currentUser = savedId ? await TutorBeeDB.get("users", savedId) : null;

    $$("[data-demo-profile]").forEach(element => {
      if (currentUser) element.textContent = currentUser.name.split(" ")[0];
    });

    const page = document.body.dataset.page;
    const protectedPages = ["student-dashboard", "tutor-dashboard", "sessions"];
    if (protectedPages.includes(page) && !currentUser) {
      location.href = "login.html";
      return;
    }
    if (page === "student-dashboard" && currentUser?.role !== "student") {
      goToDashboard(currentUser?.role);
      return;
    }
    if (page === "tutor-dashboard" && currentUser?.role !== "tutor") {
      goToDashboard(currentUser?.role);
      return;
    }

    await initializePage(page);
  } catch (error) {
    console.error("TutorBee could not start:", error);
    const message = $(".page-main") || $("main");
    if (message) {
      const warning = document.createElement("p");
      warning.className = "form-message error";
      warning.textContent = "TutorBee could not open its local database. Try refreshing the page in Live Server.";
      message.prepend(warning);
    }
  }
})();
