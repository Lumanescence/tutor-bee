/* =========================================================
   TUTOR BEE GLOBAL JAVASCRIPT
   All page interactions use the Express API. Passwords are sent
   over HTTP to the server and are never saved in browser storage.
   ========================================================= */
"use strict";
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
let currentUser = null, csrfToken = '';
$$('.current-year').forEach(el => el.textContent = new Date().getFullYear());
$$('.menu-toggle').forEach(button => button.addEventListener('click', () => {
  const nav = button.parentElement.querySelector('.main-nav');
  const open = nav.classList.toggle('open');
  button.setAttribute('aria-expanded',
  String(open));
}));
// Central API helper: includes cookies and CSRF token for every write request.
async function api(url, options = {
}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {
    })
  };
  if (!['GET',
  'HEAD',
  'OPTIONS'].includes(method)) {
    if (!csrfToken) {
      const c = await fetch('/api/csrf',
      {
        credentials: 'same-origin'
      });
      csrfToken = (await c.json()).csrfToken;
    }
    headers['X-CSRF-Token'] = csrfToken;
  }
  const response = await fetch(url,
  {
    ...options,
    method,
    headers,
    credentials: 'same-origin'
  });
  let data = {
  };
  try {
    data = await response.json();
  } catch {
  }
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  if (data.csrfToken) csrfToken = data.csrfToken;
  return data;
}
function showMessage(form, message, isError = false) {
  const target = $('.form-message',
  form);
  if (target) {
    target.textContent = message;
    target.classList.toggle('error',
    isError);
  }
}
function initials(name) {
  return name.split(' ').map(x => x[0]).slice(0,
  2).join('').toUpperCase();
}
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g,
  c => ( {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }
  [c]));
}
function requireRole(role) {
  if (!currentUser) {
    location.href = 'login.html';
    return false;
  }
  if (role && currentUser.role !== role) {
    location.href = currentUser.role === 'tutor'?'tutor-dashboard.html': 'student-dashboard.html';
    return false;
  }
  return true;
}
// Restore the signed-in account from the secure server-side session.
(async() => {
  try {
    const c = await fetch('/api/csrf',
    {
      credentials: 'same-origin'
    });
    csrfToken = (await c.json()).csrfToken;
    const me = await api('/api/auth/me');
    currentUser = me.user;
    $$('[data-demo-profile]').forEach(el => {
      if (currentUser) el.textContent = currentUser.name.split(' ')[0];
    });
    $$('[data-logout]').forEach(el => el.addEventListener('click',
    async() => {
      try {
        await api('/api/auth/logout',
        {
          method: 'POST'
        });
        location.href = 'index.html';
      } catch (e) {
        alert(e.message);
      }
    }));
    const page = document.body.dataset.page;
    if (['student-dashboard',
    'tutor-dashboard',
    'sessions'].includes(page) && !currentUser) location.href = 'login.html';
    if (page === 'student-dashboard' && currentUser?.role !== 'student') location.href = 'tutor-dashboard.html';
    if (page === 'tutor-dashboard' && currentUser?.role !== 'tutor') location.href = 'student-dashboard.html';
    await initializePage(page);
  } catch (e) {
    console.error(e);
  }
})();
// SIGN UP: the server validates details and stores a one-way password hash.
const signupForm = $('#signup-form');
if (signupForm) signupForm.addEventListener('submit', async event => {
  event.preventDefault();
  const d = Object.fromEntries(new FormData(signupForm));
  if (d.password.length < 10) {
    showMessage(signupForm,
    'Use a password with at least 10 characters.',
    true);
    return;
  }
  try {
    const result = await api('/api/auth/signup',
    {
      method: 'POST',
      body: JSON.stringify(d)
    });
    currentUser = result.user;
    showMessage(signupForm,
    'Your account is ready! Opening your dashboard…');
    setTimeout(() => location.href = currentUser.role === 'tutor'?'tutor-dashboard.html': 'student-dashboard.html',
    500);
  } catch (e) {
    showMessage(signupForm,
    e.message,
    true);
  }
});
// LOG IN: account lookup and password verification happen only on the server.
const loginForm = $('#login-form');
if (loginForm) loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const d = Object.fromEntries(new FormData(loginForm));
  try {
    const result = await api('/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify(d)
    });
    currentUser = result.user;
    showMessage(loginForm,
    'Welcome back! Opening your dashboard…');
    setTimeout(() => location.href = currentUser.role === 'tutor'?'tutor-dashboard.html': 'student-dashboard.html',
    450);
  } catch (e) {
    showMessage(loginForm,
    e.message,
    true);
  }
});
async function getTutors() {
  const result = await api('/api/tutors');
  return result.tutors;
}
function tutorCard(tutor, favorites = []) {
  const article = document.createElement('article');
  article.className = 'result-card';
  article.innerHTML = `<div class="avatar ${escapeHTML(tutor.color)}" aria-hidden="true">${escapeHTML(tutor.initials||initials(tutor.name))}</div><div><h3>${escapeHTML(tutor.name)}</h3><p>${escapeHTML(tutor.subjects.join(' · '))}</p><div class="rating">★ ${Number(tutor.rating).toFixed(1)}</div><small class="muted">${escapeHTML(tutor.availability)} · ${escapeHTML(tutor.format.join(' / '))}</small></div><div class="card-actions"><button class="button button-small button-outline" type="button" data-save-tutor="${escapeHTML(tutor.id)}">${favorites.includes(tutor.id)?'♥ Saved':'♡ Save'}</button><a class="button button-small" href="tutor-profile.html?id=${encodeURIComponent(tutor.id)}">View profile</a></div>`;
  return article;
}
async function loadFavorites() {
  if (!currentUser) return[];
  try {
    return(await api('/api/favorites')).favorites;
  } catch {
    return[];
  }
}
async function renderSearch() {
  const results = $('#tutor-results');
  if (!results) return;
  const search = $('#tutor-search');
  const filterIds = ['subject-filter',
  'grade-filter',
  'rating-filter',
  'format-filter',
  'availability-filter',
  'sort-tutors'];
  const filters = Object.fromEntries(filterIds.map(id => [id,
  $('#' + id)]));
  const params = new URLSearchParams(location.search);
  if (params.has('subject')) filters['subject-filter'].value = params.get('subject');
  async function render() {
    try {
      const query = search.value.trim().toLowerCase();
      let tutors = await getTutors();
      tutors = tutors.filter(t => {
        const text = (t.name + ' ' + t.subjects.join(' ')).toLowerCase();
        return(!query || text.includes(query)) && (!filters['subject-filter'].value || t.subjects.some(s => s.toLowerCase().includes(filters['subject-filter'].value.toLowerCase()))) && (!filters['grade-filter'].value || t.grade === filters['grade-filter'].value) && t.rating >= Number(filters['rating-filter'].value || 0) && (!filters['format-filter'].value || t.format.includes(filters['format-filter'].value)) && (!filters['availability-filter'].value || t.availability === filters['availability-filter'].value);
      });
      if (filters['sort-tutors'].value === 'rating') tutors.sort((a,
      b) => b.rating - a.rating);
      if (filters['sort-tutors'].value === 'name') tutors.sort((a,
      b) => a.name.localeCompare(b.name));
      const favs = await loadFavorites();
      results.replaceChildren(...tutors.map(t => tutorCard(t,
      favs)));
      $('#result-count').textContent = `Showing ${tutors.length} tutor${tutors.length===1?'':'s'}`;
      $('#no-results').hidden = tutors.length > 0;
      attachFavoriteButtons();
    } catch (e) {
      results.textContent = e.message;
    }
  }
  $('#tutor-search-form')?.addEventListener('submit',
  e => {
    e.preventDefault();
    render();
  });
  search?.addEventListener('input',
  render);
  Object.values(filters).forEach(el => el?.addEventListener('change',
  render));
  $('[data-apply-filters]')?.addEventListener('click',
  render);
  $('[data-clear-filters]')?.addEventListener('click',
  () => {
    Object.values(filters).forEach(el => {
      if (el) el.value = el.id === 'rating-filter'?'0': '';
    });
    search.value = '';
    render();
  });
  await render();
}
async function attachFavoriteButtons() {
  for (const button of $$('[data-save-tutor]')) {
    if (button.dataset.bound) continue;
    button.dataset.bound = '1';
    button.addEventListener('click',
    async() => {
      if (!currentUser) {
        location.href = 'login.html';
        return;
      }
      try {
        const r = await api('/api/favorites/' + encodeURIComponent(button.dataset.saveTutor),
        {
          method: 'POST',
          body: '{}'
        });
        button.textContent = r.saved?'♥ Saved': '♡ Save';
      } catch (e) {
        alert(e.message);
      }
    });
  }
}
// TUTOR PROFILE: fetches the selected profile from the database.
async function loadProfile() {
  if (document.body.dataset.page !== 'profile') return;
  const id = new URLSearchParams(location.search).get('id') || 'maya';
  try {
    const {
      tutor
    }
    = await api('/api/tutors/' + encodeURIComponent(id));
    $('#profile-avatar').textContent = tutor.initials;
    $('#profile-avatar').className = `avatar avatar-xl ${tutor.color}`;
    $('#profile-name').textContent = tutor.name;
    $('#profile-subjects').textContent = tutor.subjects.join(' · ');
    $('#profile-rating').textContent = Number(tutor.rating).toFixed(1);
    $('#profile-bio').textContent = tutor.bio;
    $('#profile-about').textContent = tutor.bio;
    const fav = $('[data-favorite]');
    fav.dataset.favorite = tutor.id;
    const favs = await loadFavorites();
    fav.textContent = favs.includes(tutor.id)?'♥ Saved': '♡ Save tutor';
    fav.addEventListener('click',
    async() => {
      if (!currentUser) {
        location.href = 'login.html';
        return;
      }
      try {
        const r = await api('/api/favorites/' + encodeURIComponent(tutor.id),
        {
          method: 'POST',
          body: '{}'
        });
        fav.textContent = r.saved?'♥ Saved': '♡ Save tutor';
      } catch (e) {
        alert(e.message);
      }
    });
    const select = $('#session-request-form select[name="tutor"]');
    if (select) select.innerHTML = `<option value="${escapeHTML(tutor.id)}">${escapeHTML(tutor.name)}</option>`;
  } catch (e) {
    $('#profile-name').textContent = e.message;
  }
}
// SESSION REQUEST: students send a real booking request to a tutor.
const requestForm = $('#session-request-form');
if (requestForm) requestForm.addEventListener('submit', async e => {
  e.preventDefault();
  if (!requireRole('student')) return;
  const d = Object.fromEntries(new FormData(requestForm));
  try {
    const r = await api('/api/sessions',
    {
      method: 'POST',
      body: JSON.stringify( {
        tutorId: d.tutor,
        subject: d.subject,
        date: d.date,
        time: d.time,
        format: d.format,
        note: d.note || ''
      })
    });
    showMessage(requestForm,
    r.message);
    requestForm.reset();
  } catch (err) {
    showMessage(requestForm,
    err.message,
    true);
  }
});
// MY SESSIONS: render bookings owned by the logged-in user from SQLite.
async function renderSessions() {
  if (document.body.dataset.page !== 'sessions') return;
  const list = $('#session-list');
  try {
    const {
      sessions
    }
    = await api('/api/sessions');
    list.replaceChildren();
    for (const s of sessions) {
      const row = document.createElement('article');
      row.className = 'session-row';
      row.dataset.status = s.status === 'accepted'?'upcoming': s.status;
      const date = new Date(s.session_date + 'T00:00:00');
      row.innerHTML = `<div class="date-badge"><strong>${date.getDate()}</strong><span>${date.toLocaleString('en-US',{month:'short'}).toUpperCase()}</span></div><div class="session-info"><h3>${escapeHTML(s.subject)} with ${escapeHTML(currentUser.role==='tutor'?s.student_name:s.tutor_name)}</h3><p>${escapeHTML(s.session_date)} · ${escapeHTML(s.session_time)} · ${escapeHTML(s.format)}</p><span class="status ${s.status==='accepted'?'status-confirmed':s.status==='pending'?'status-pending':'status-completed'}">${escapeHTML(s.status)}</span></div>${currentUser.role==='student'&&['pending','accepted'].includes(s.status)?`<button class="button button-small button-outline" data-session-cancel="${escapeHTML(s.id)}">Cancel</button>`:''}`;
      list.append(row);
    }
    $$('[data-session-tab]').forEach(btn => btn.addEventListener('click',
    () => showSessionTab(btn.dataset.sessionTab)));
    showSessionTab('upcoming');
    $$('[data-session-cancel]').forEach(btn => btn.addEventListener('click',
    async() => {
      try {
        await api('/api/sessions/' + btn.dataset.sessionCancel + '/cancel',
        {
          method: 'PATCH',
          body: '{}'
        });
        await renderSessions();
      } catch (e) {
        alert(e.message);
      }
    }));
  } catch (e) {
    list.textContent = e.message;
  }
}
function showSessionTab(tab) {
  const tabs = $$('[data-session-tab]');
  tabs.forEach(b => {
    const active = b.dataset.sessionTab === tab;
    b.classList.toggle('active',
    active);
    b.setAttribute('aria-selected',
    String(active));
  });
  let count = 0;
  $$('#session-list .session-row').forEach(row => {
    const status = row.dataset.status;
    row.hidden = tab === 'upcoming'?status !== 'accepted' && status !== 'upcoming': status !== tab;
    if (!row.hidden) count++;
  });
  $('#sessions-empty').hidden = count > 0;
}
// TUTOR DASHBOARD: tutors can accept or decline real pending requests.
async function renderTutorDashboard() {
  if (document.body.dataset.page !== 'tutor-dashboard') return;
  const profileForm = $('#tutor-profile-form');
  if (profileForm) {
    try {
      const {
        profile
      }
      = await api('/api/my-tutor-profile');
      if (profile) {
        profileForm.elements.subjects.value = profile.subjects.join(', ');
        profileForm.elements.grade.value = profile.grade;
        profileForm.elements.format.value = profile.format.join(',');
        profileForm.elements.availability.value = profile.availability;
        profileForm.elements.bio.value = profile.bio;
      }
    } catch (e) {
      showMessage(profileForm,
      e.message,
      true);
    }
    profileForm.addEventListener('submit',
    async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(profileForm));
      try {
        const r = await api('/api/my-tutor-profile',
        {
          method: 'PUT',
          body: JSON.stringify( {
            ...d,
            subjects: d.subjects.split(',').map(x => x.trim()).filter(Boolean)
          })
        });
        showMessage(profileForm,
        r.message);
      } catch (err) {
        showMessage(profileForm,
        err.message,
        true);
      }
    });
  }
  const list = $('.request-list');
  try {
    const {
      sessions
    }
    = await api('/api/sessions');
    const pending = sessions.filter(s => s.status === 'pending');
    list.replaceChildren();
    for (const s of pending) {
      const card = document.createElement('article');
      card.className = 'request-card';
      card.innerHTML = `<div class="avatar avatar-blue">${escapeHTML(initials(s.student_name))}</div><div class="request-info"><h3>${escapeHTML(s.student_name)}</h3><p>${escapeHTML(s.subject)} · ${escapeHTML(s.session_date)} · ${escapeHTML(s.session_time)}</p><small>${escapeHTML(s.note||'No note provided.')}</small></div><div class="request-actions"><button class="button button-small" data-request-action="accepted" data-id="${escapeHTML(s.id)}">Accept</button><button class="button button-small button-outline" data-request-action="declined" data-id="${escapeHTML(s.id)}">Decline</button></div>`;
      list.append(card);
    }
    if (!pending.length) list.textContent = 'No pending requests right now.';
    $$('[data-request-action][data-id]').forEach(btn => btn.addEventListener('click',
    async() => {
      try {
        await api('/api/sessions/' + btn.dataset.id + '/status',
        {
          method: 'PATCH',
          body: JSON.stringify( {
            status: btn.dataset.requestAction
          })
        });
        await renderTutorDashboard();
      } catch (e) {
        alert(e.message);
      }
    }));
    const count = $('.section-heading .status');
    if (count) count.textContent = `${pending.length} pending`;
  } catch (e) {
    list.textContent = e.message;
  }
}
// Dashboard header actions and profile editing prompt.
$$('[data-availability-edit]').forEach(button => button.addEventListener('click', () => alert('Tutor profile editing is available from the tutor profile settings in the next project milestone.')));
async function initializePage(page) {
  if (page === 'search') await renderSearch();
  if (page === 'profile') await loadProfile();
  if (page === 'sessions') {
    const select = $('#session-request-form select[name="tutor"]');
    if (select) {
      try {
        const tutors = await getTutors();
        select.innerHTML = '<option value="">Choose a tutor</option>' + tutors.map(t => `<option value="${escapeHTML(t.id)}">${escapeHTML(t.name)}</option>`).join('');
      } catch (e) {
        showMessage(requestForm,
        e.message,
        true);
      }
    }
    await renderSessions();
  }
  if (page === 'tutor-dashboard') await renderTutorDashboard();
  if (page === 'student-dashboard' && currentUser) {
    const name = $('.welcome-name');
    if (name) name.textContent = currentUser.name;
  }
}
