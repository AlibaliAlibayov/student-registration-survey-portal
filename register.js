'use strict';

const form = document.querySelector('#register-form');
const message = document.querySelector('#register-message');
const cvInput = document.querySelector('#reg-cv');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.hidden = true;
  const file = cvInput.files[0];
  const extension = file?.name.split('.').pop().toLowerCase();
  if (!file || !['pdf', 'doc', 'docx'].includes(extension)) {
    message.textContent = window.portalT('cvTypeError');
    message.hidden = false;
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    message.textContent = window.portalT('cvSizeError');
    message.hidden = false;
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      body: new FormData(form),
      credentials: 'same-origin',
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || window.portalT('registrationFailed'));
    window.location.assign('/');
  } catch (error) {
    message.textContent = error.message || window.portalT('registrationFailed');
    message.hidden = false;
  } finally {
    button.disabled = false;
  }
});
