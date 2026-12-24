"use strict";

const FORM_ENDPOINT = "";

const DEFAULT_LANGUAGE = "fa";

const messages = {
  fa: {
    submit: "خبرم کن",
    sending: "در حال ثبت…",
    nameRequired: "اسمتان را بنویسید.",
    emailRequired: "ایمیلتان را بنویسید.",
    emailInvalid: "ایمیل کامل نیست. نمونه‌ی درست: name@example.com",
    success: "ثبت شد. روز لانچ به شما ایمیل می‌زنم.",
    failed: "ثبت نشد. اینترنت را بررسی کنید و دوباره بفرستید.",
    notConnected: "فرم هنوز به سرویس دریافت ایمیل وصل نشده و اطلاعات شما ثبت نشد.",
    previewName: "نام شما",
  },
  en: {
    submit: "Notify me",
    sending: "Saving…",
    nameRequired: "Enter your name.",
    emailRequired: "Enter your email.",
    emailInvalid: "This email looks incomplete. Example: name@example.com",
    success: "You’re on the list. I’ll email you on launch day.",
    failed: "That didn’t go through. Check your connection and try again.",
    notConnected: "This form isn’t connected to an email service yet, so your details were not saved.",
    previewName: "Your Name",
  },
};

const TRANSLATED_ATTRIBUTES = ["content", "aria-label", "title"];
const langButton = document.querySelector("#lang-button");
let language = DEFAULT_LANGUAGE;

const translatedTexts = [...document.querySelectorAll("[data-en]")].map((element) => ({
  element,
  fa: element.textContent,
  en: element.dataset.en,
}));

const translatedAttributes = TRANSLATED_ATTRIBUTES.flatMap((attribute) =>
  [...document.querySelectorAll(`[data-en-${attribute}]`)].map((element) => ({
    element,
    attribute,
    fa: element.getAttribute(attribute),
    en: element.getAttribute(`data-en-${attribute}`),
  }))
);

function getInitialLanguage() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (Object.hasOwn(messages, fromUrl ?? "")) return fromUrl;

  try {
    const saved = localStorage.getItem("language");
    if (Object.hasOwn(messages, saved ?? "")) return saved;
  } catch {  }
  return DEFAULT_LANGUAGE;
}

function setLanguage(newLanguage) {
  language = newLanguage;
  document.documentElement.lang = language;
  document.documentElement.dir = language === "fa" ? "rtl" : "ltr";

  translatedTexts.forEach((item) => {
    item.element.textContent = item[language];
  });
  translatedAttributes.forEach((item) => {
    item.element.setAttribute(item.attribute, item[language]);
  });

  renderForm();
  renderPreview();
}

langButton.addEventListener("click", () => {
  setLanguage(language === "fa" ? "en" : "fa");
  try {
    localStorage.setItem("language", language);
  } catch {  }
});

const demoName = document.querySelector("#demo-name");
const previewName = document.querySelector("#preview-name");

function renderPreview() {
  previewName.textContent = demoName.value.trim() || messages[language].previewName;
}

demoName.addEventListener("input", renderPreview);


const form = document.querySelector("#notify-form");
const submitButton = document.querySelector("#submit-button");
const formStatus = document.querySelector("#form-status");
const fields = {
  name: document.querySelector("#name"),
  email: document.querySelector("#email"),
};

const formState = { name: null, email: null, status: null, sending: false };

function renderForm() {
  const text = messages[language];

  for (const [key, input] of Object.entries(fields)) {
    const error = formState[key];
    document.querySelector(`#${key}-error`).textContent = error ? text[error] : "";
    input.setAttribute("aria-invalid", String(Boolean(error)));
  }

  submitButton.disabled = formState.sending;
  submitButton.textContent = formState.sending ? text.sending : text.submit;

  formStatus.dataset.type = formState.status === "success" ? "success" : "error";
  formStatus.textContent = formState.status ? text[formState.status] : "";
}

function getEmailError(email) {
  if (!email) return "emailRequired";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : "emailInvalid";
}

for (const [key, input] of Object.entries(fields)) {
  input.addEventListener("input", () => {
    formState[key] = null;
    formState.status = null;
    renderForm();
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (formState.sending) return;

  formState.name = fields.name.value.trim() ? null : "nameRequired";
  formState.email = getEmailError(fields.email.value.trim());
  formState.status = null;
  renderForm();

  if (formState.name) return fields.name.focus();
  if (formState.email) return fields.email.focus();

  if (!FORM_ENDPOINT) {
    formState.status = "notConnected";
    renderForm();
    return;
  }

  const data = new FormData(form);
  data.append("language", language);
  formState.sending = true;
  renderForm();

  try {
    const response = await fetch(FORM_ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: data,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    form.reset();
    formState.status = "success";
  } catch {
    formState.status = "failed";
  } finally {
    formState.sending = false;
    renderForm();
  }
});


// start
setLanguage(getInitialLanguage());