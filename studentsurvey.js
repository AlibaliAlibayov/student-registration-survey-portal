'use strict';

const authScreen = document.querySelector('#auth-screen');
const portalScreen = document.querySelector('#portal-screen');
const pageTitle = document.querySelector('#page-title');
const appMessage = document.querySelector('#app-message');
const pageKeys = {
  overview: 'overview',
  grades: 'grades',
  survey: 'survey',
  history: 'history',
  profile: 'profile',
  admin: 'teacherRatings',
  'admin-grades': 'studentGrades',
};
let currentUser = null;
let dashboard = null;
let history = [];
let activeView = 'overview';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'same-origin',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || window.portalT('loadingFailed'));
    error.status = response.status;
    throw error;
  }
  return result;
}

function setMessage(message) {
  appMessage.textContent = message;
  appMessage.hidden = !message;
}

function courseName(code, fallback = '') {
  const translation = window.portalT(`course_${code}`);
  return translation === `course_${code}` ? fallback : translation;
}

function localTerm(term) {
  return term === 'Fall 2026' ? window.portalT('fallTerm') : term;
}

function setActiveView(view) {
  const adminViews = ['admin', 'admin-grades'];
  if (currentUser?.role === 'admin' && !adminViews.includes(view)) view = 'admin';
  if (currentUser?.role === 'student' && adminViews.includes(view)) view = 'overview';
  activeView = view;
  document.querySelectorAll('.nav-link').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === view);
  });
  document.querySelectorAll('.view-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.dataset.panel === view);
  });
  pageTitle.textContent = window.portalT(pageKeys[view] || 'overview');
  setMessage('');
  if (view === 'history') renderHistory();
  if (view === 'profile') loadProfile();
  if (view === 'admin') loadAdminRatings();
  if (view === 'admin-grades') loadAdminGrades();
}

function renderGradeRow(grade) {
  const name = escapeHtml(courseName(grade.subject_code, grade.subject_name));
  const teacher = escapeHtml(grade.teacher_name);
  const sample = grade.is_sample
    ? `<span class="sample-badge">${escapeHtml(window.portalT('sample'))}</span>`
    : '';
  return `<div class="grade-row">
    <div class="grade-subject">${name}${sample}<span class="grade-teacher">${escapeHtml(window.portalT('teacher'))}: ${teacher}</span></div>
    <div class="grade-track" aria-label="${escapeHtml(grade.grade)}"><div class="grade-fill" style="width:${Number(grade.grade)}%"></div></div>
    <div class="grade-value">${escapeHtml(grade.grade)}%</div>
  </div>`;
}

function renderGrades() {
  if (!dashboard) return;
  const term = localTerm(dashboard.term);
  document.querySelector('#current-term').textContent = term;
  document.querySelector('#grades-term').textContent = term;
  document.querySelector('#overview-grades').innerHTML = dashboard.grades.slice(0, 3).map(renderGradeRow).join('')
    || `<div class="empty-state">${escapeHtml(window.portalT('noGrades'))}</div>`;
  document.querySelector('#full-grades').innerHTML = dashboard.grades.map((grade) => {
    const name = escapeHtml(courseName(grade.subject_code, grade.subject_name));
    return `<article class="grade-card">
      <div class="grade-card-top">
        <div><h3>${name}</h3><p>${escapeHtml(window.portalT('teacher'))}: ${escapeHtml(grade.teacher_name)}</p></div>
        <span class="grade-score">${escapeHtml(grade.grade)}%</span>
      </div>
      <div class="grade-track"><div class="grade-fill" style="width:${Number(grade.grade)}%"></div></div>
      <div class="grade-card-bottom"><span>${escapeHtml(term)}</span><span>${grade.is_sample ? escapeHtml(window.portalT('sample')) : ''}</span></div>
    </article>`;
  }).join('') || `<div class="empty-state">${escapeHtml(window.portalT('noGrades'))}</div>`;

  document.querySelector('#pending-count').textContent = dashboard.grades.filter((grade) => !grade.rated).length;
  document.querySelector('#response-count').textContent = history.length;
  renderSurveyOptions();
}

function renderSurveyOptions() {
  const select = document.querySelector('#survey-subject');
  const pending = dashboard?.grades.filter((grade) => !grade.rated) || [];
  const previous = select.value;
  select.innerHTML = `<option value="" disabled ${previous ? '' : 'selected'}>${escapeHtml(window.portalT('chooseSubject'))}</option>`
    + pending.map((grade) =>
      `<option value="${escapeHtml(grade.subject_id)}" ${String(grade.subject_id) === previous ? 'selected' : ''}>${escapeHtml(courseName(grade.subject_code, grade.subject_name))}</option>`
    ).join('');
  select.disabled = pending.length === 0;
  document.querySelector('#survey-form button[type="submit"]').disabled = pending.length === 0;
  const selected = pending.find((grade) => String(grade.subject_id) === previous);
  document.querySelector('#survey-teacher').textContent = selected
    ? `${window.portalT('teacher')}: ${selected.teacher_name}`
    : pending.length ? '' : window.portalT('ratedForTerm');
}

function renderHistory() {
  const list = document.querySelector('#survey-history');
  list.innerHTML = history.map((survey) => {
    const date = new Date(survey.created_at).toLocaleDateString(window.portalLanguage() === 'az' ? 'az-AZ' : 'en');
    const comment = survey.comment
      ? `<p>${escapeHtml(survey.comment)}</p>`
      : `<p class="history-meta">${escapeHtml(window.portalT('noComment'))}</p>`;
    return `<article class="history-card">
      <div class="history-card-head">
        <div><h3>${escapeHtml(courseName(survey.subject_code, survey.subject_name))}</h3>
          <span class="history-meta">${escapeHtml(survey.teacher_name)} · ${escapeHtml(localTerm(survey.term))} · ${escapeHtml(date)}</span></div>
        <span class="rating-score">${escapeHtml(survey.rating)} / 5</span>
      </div>${comment}
    </article>`;
  }).join('') || `<div class="empty-state">${escapeHtml(window.portalT('noSurveys'))}</div>`;
}

async function loadProfile() {
  const target = document.querySelector('#profile-details');
  target.innerHTML = `<div class="empty-state">${escapeHtml(window.portalT('loadingFailed'))}</div>`;
  try {
    const { profile } = await api('/api/profile');
    const fields = [
      [window.portalT('firstName'), profile.name],
      [window.portalT('surname'), profile.surname],
      [window.portalT('profileEmail'), profile.email],
      [window.portalT('gender'), window.portalT(profile.gender)],
      [window.portalT('countryLabel'), window.portalT({ AZ: 'azerbaijan', TR: 'turkey', DE: 'germany', GB: 'uk', US: 'usa', other: 'other' }[profile.country])],
      [window.portalT('primaryCourseLabel'), courseName(profile.primary_course)],
      [window.portalT('hobbiesLabel'), (profile.hobbies || []).map((item) => window.portalT(item)).join(', ') || '—'],
      [window.portalT('electivesLabel'), (profile.electives || []).map((item) => window.portalT({ ui_ux: 'interfaceDesign', cloud: 'cloudSystems', security: 'securityBasics' }[item])).join(', ') || '—'],
      [window.portalT('cvFile'), profile.cv_original_name],
    ];
    target.innerHTML = `${fields.map(([label, value]) => `<div class="profile-item"><span class="profile-label">${escapeHtml(label)}</span><span class="profile-value">${escapeHtml(value || '—')}</span></div>`).join('')}
      <div class="profile-actions"><a class="button button-primary" href="/api/profile/cv">${escapeHtml(window.portalT('cvDownload'))}</a></div>`;
  } catch {
    target.innerHTML = `<div class="empty-state">${escapeHtml(window.portalT('profileLoadFailed'))}</div>`;
  }
}

async function loadAdminRatings() {
  const target = document.querySelector('#admin-ratings');
  target.innerHTML = `<div class="empty-state">${escapeHtml(window.portalT('loadingFailed'))}</div>`;
  try {
    const { ratings } = await api('/api/admin/ratings');
    target.innerHTML = ratings.map((item) => {
      const comments = (item.responses || []).filter((response) => response.comment);
      return `<article class="history-card">
          <div class="history-card-head">
            <div><h3>${escapeHtml(courseName(item.subject_code, item.subject_name))}</h3>
            <span class="history-meta">${escapeHtml(item.teacher_name)} · ${escapeHtml(localTerm(item.term))}</span></div>
          <span class="rating-score">${item.average_rating === null ? '—' : `${escapeHtml(item.average_rating)} / 5`}</span>
        </div>
        <p>${escapeHtml(window.portalT('responses'))}: ${escapeHtml(item.response_count)}</p>
        ${comments.length ? `<div class="teacher-comments"><span class="history-meta">${escapeHtml(window.portalT('comments'))}</span>${comments.map((response) => `<p>“${escapeHtml(response.comment)}” · ${escapeHtml(response.rating)} / 5</p>`).join('')}</div>` : ''}
      </article>`;
    }).join('') || `<div class="empty-state">${escapeHtml(window.portalT('noRatings'))}</div>`;
  } catch (error) {
    target.innerHTML = `<div class="empty-state">${escapeHtml(error.message || window.portalT('loadingFailed'))}</div>`;
  }
}

async function loadAdminGrades() {
  const target = document.querySelector('#admin-grades');
  target.innerHTML = `<tr><td colspan="4" class="grade-missing">${escapeHtml(window.portalT('loadingFailed'))}</td></tr>`;
  try {
    const { grades } = await api('/api/admin/grades');
    target.innerHTML = grades.map((row) => {
      const student = `${row.student_name} ${row.student_surname}`;
      const grade = row.grade === null
        ? `<span class="grade-missing">${escapeHtml(window.portalT('notGenerated'))}</span>`
        : `${escapeHtml(row.grade)}%${row.is_sample ? ` <span class="sample-badge">${escapeHtml(window.portalT('sample'))}</span>` : ''}`;
      return `<tr>
        <td><strong>${escapeHtml(student)}</strong><br><span class="history-meta">${escapeHtml(row.student_email)}</span></td>
        <td>${escapeHtml(courseName(row.subject_code, row.subject_name))}</td>
        <td>${escapeHtml(row.teacher_name)}</td>
        <td>${grade}</td>
      </tr>`;
    }).join('') || `<tr><td colspan="4" class="grade-missing">${escapeHtml(window.portalT('noGrades'))}</td></tr>`;
  } catch (error) {
    target.innerHTML = `<tr><td colspan="4" class="grade-missing">${escapeHtml(error.message || window.portalT('loadingFailed'))}</td></tr>`;
  }
}

async function loadPortal(user) {
  currentUser = user;
  authScreen.hidden = true;
  portalScreen.hidden = false;
  document.querySelector('#account-name').textContent = user.name || user.email;
  document.querySelector('#avatar').textContent = (user.name || user.email).slice(0, 1).toUpperCase();
  document.querySelector('#welcome-name').textContent = (user.name || '').split(' ')[0];

  const adminMode = user.role === 'admin';
  document.querySelectorAll('.admin-nav').forEach((element) => { element.hidden = !adminMode; });
  document.querySelectorAll('.nav-link:not(.admin-nav)').forEach((element) => { element.hidden = adminMode; });
  if (adminMode) {
    setActiveView('admin');
    return;
  }

  try {
    const [dashboardData, historyData] = await Promise.all([api('/api/dashboard'), api('/api/surveys')]);
    dashboard = dashboardData;
    history = historyData.surveys;
    renderGrades();
    setActiveView(activeView === 'admin' ? 'overview' : activeView);
  } catch (error) {
    setMessage(error.message || window.portalT('loadingFailed'));
  }
}

document.querySelectorAll('.nav-link').forEach((button) => {
  button.addEventListener('click', () => setActiveView(button.dataset.view));
});
document.querySelectorAll('[data-open-view]').forEach((button) => {
  button.addEventListener('click', () => setActiveView(button.dataset.openView));
});

document.querySelector('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector('#login-message');
  message.hidden = true;
  try {
    const user = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        email: form.elements.email.value,
        password: form.elements.password.value,
        role: form.elements.role.value,
      }),
    });
    form.reset();
    await loadPortal(user.user);
  } catch (error) {
    message.textContent = error.message || window.portalT('signInFailed');
    message.hidden = false;
  }
});

document.querySelector('#logout-button').addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST', body: '{}' });
    currentUser = null;
    dashboard = null;
    history = [];
    portalScreen.hidden = true;
    authScreen.hidden = false;
    setMessage('');
  } catch (error) {
    setMessage(error.message);
  }
});

document.querySelector('#survey-subject').addEventListener('change', (event) => {
  const subject = dashboard?.grades.find((grade) => String(grade.subject_id) === event.target.value);
  document.querySelector('#survey-teacher').textContent = subject
    ? `${window.portalT('teacher')}: ${subject.teacher_name}`
    : '';
});

document.querySelector('#survey-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = document.querySelector('#survey-message');
  message.hidden = true;
  const rating = form.querySelector('input[name="rating"]:checked');
  try {
    await api('/api/surveys', {
      method: 'POST',
      body: JSON.stringify({
        subjectId: Number(form.elements.subjectId.value),
        rating: Number(rating?.value),
        comment: form.elements.comment.value,
      }),
    });
    form.reset();
    message.textContent = window.portalT('ratingSaved');
    message.classList.add('success-message');
    message.hidden = false;
    const [dashboardData, historyData] = await Promise.all([api('/api/dashboard'), api('/api/surveys')]);
    dashboard = dashboardData;
    history = historyData.surveys;
    renderGrades();
  } catch (error) {
    message.textContent = error.status === 409 ? window.portalT('alreadyRated') : error.message || window.portalT('ratingFailed');
    message.classList.remove('success-message');
    message.hidden = false;
  }
});

document.addEventListener('portal-language-change', () => {
  if (!currentUser) return;
  pageTitle.textContent = window.portalT(pageKeys[activeView] || 'overview');
  renderGrades();
  if (activeView === 'history') renderHistory();
  if (activeView === 'profile') loadProfile();
  if (activeView === 'admin') loadAdminRatings();
  if (activeView === 'admin-grades') loadAdminGrades();
});

document.addEventListener('DOMContentLoaded', async () => {
  try {
    const { user } = await api('/api/session');
    if (user) await loadPortal(user);
    else authScreen.hidden = false;
  } catch {
    authScreen.hidden = false;
    const message = document.querySelector('#login-message');
    message.textContent = window.portalT('loadingFailed');
    message.hidden = false;
  }
});
