'use strict';
const API_URL = '/api/students';

const MAX_CV_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx'];

const form = document.querySelector('.portal-form');
const submitButton = form.querySelector('button[type="submit"]');
const cvInput = form.querySelector('#cv-file');
const nameInputs = [form.querySelector('#name'), form.querySelector('#surname')];
const errorBox = document.createElement('p');
errorBox.setAttribute('role', 'alert');
errorBox.style.cssText = 'color:#b91c1c;font-weight:600;text-align:center;';
errorBox.hidden = true;
submitButton.parentElement.prepend(errorBox);

if (window.location.hash === '#submitted') {
  window.location.replace('#registration');
}

function validateName(input) {
  const onlySpaces = input.value !== '' && input.value.trim() === '';
  input.setCustomValidity(onlySpaces ? 'This field cannot be only spaces.' : '');
}

function validateCv() {
  const file = cvInput.files[0];
  let message = '';

  if (file) {
    const extension = file.name.split('.').pop().toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      message = 'Only PDF, DOC or DOCX files are allowed.';
    } else if (file.size > MAX_CV_SIZE) {
      message = 'The CV must be 5 MB or smaller.';
    }
  }

  cvInput.setCustomValidity(message);
}

nameInputs.forEach((input) => {
  input.addEventListener('input', () => validateName(input));
});

cvInput.addEventListener('change', () => {
  validateCv();
  cvInput.reportValidity();
});

async function sendForm(formData) {
  const response = await fetch(API_URL, {
    method: 'POST',
    body: formData,
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || `Server error (${response.status}).`);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  nameInputs.forEach(validateName);
  validateCv();
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  ['name', 'surname', 'email'].forEach((key) => {
    formData.set(key, formData.get(key).trim());
  });

  errorBox.hidden = true;
  submitButton.disabled = true;
  submitButton.textContent = 'Sending...';

  try {
    await sendForm(formData);
    form.reset();
    window.location.hash = 'submitted';
  } catch (error) {
    if (error.name === 'TimeoutError') {
      errorBox.textContent = 'The server took too long to respond. Please try again.';
    } else if (error instanceof TypeError) {
      errorBox.textContent = 'Could not connect to the server.';
    } else {
      errorBox.textContent = error.message;
    }
    errorBox.hidden = false;
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Submit Form';
  }
});
