import { traditional } from '../data/locales/traditional.js';

const key = 'hogwarts.lang';
const languages = [
  ['zh-CN', '简体中文', '简'],
  ['zh-TW', '繁體中文', '繁'],
  ['en', 'English', 'EN'],
];
const english = Object.create(null);

export function register(...tables) {
  Object.assign(english, ...tables);
}

// A shared link may specify the language. Otherwise honour the last explicit
// choice on this device before consulting the browser's preferred languages.
export function resolveLocale(tag) {
  if (/^zh[-_](hant|tw|hk|mo)(?:[-_]|$)/i.test(tag)) return 'zh-TW';
  if (/^zh(?:[-_]|$)/i.test(tag)) return 'zh-CN';
  if (/^en(?:[-_]|$)/i.test(tag)) return 'en';
}

function initialLocale() {
  if (typeof document === 'undefined') return 'zh-CN';
  const requested = resolveLocale(new URL(location.href).searchParams.get('lang'));
  try {
    if (requested) localStorage.setItem(key, requested);
    const stored = resolveLocale(localStorage.getItem(key));
    if (stored) return stored;
  } catch { /* The URL still works with storage disabled. */ }
  return requested || navigator.languages.map(resolveLocale).find(Boolean) || 'zh-CN';
}

export let locale = initialLocale();
export function t(source, ...args) {
  if (typeof source !== 'string') return source;
  const text = locale === 'en' ? english[source] ?? source
    : locale === 'zh-TW' ? traditional(source) : source;
  // Substitute after translation. Never convert something the reader wrote.
  return args.length ? text.replace(/\{(\d+)\}/g, (match, i) => args[i] ?? match) : text;
}

// Only translate authored data. Keys, route destinations and numeric
// coordinates stay stable, and source objects are never modified.
export function localize(value) {
  if (locale === 'zh-CN') return value;
  if (typeof value === 'string') return t(value);
  if (Array.isArray(value)) return value.map(localize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v)]));
  }
  return value;
}

export function installLanguages(onChange) {
  const mount = document.getElementById('language');
  const fields = [];
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const source = el.textContent;
    fields.push(() => { el.textContent = t(source); });
  }
  for (const attr of ['title', 'aria-label', 'placeholder', 'alt']) {
    for (const el of document.querySelectorAll('[' + attr + ']')) {
      const source = el.getAttribute(attr);
      if (source) fields.push(() => el.setAttribute(attr, t(source)));
    }
  }
  const select = document.createElement('select');
  select.id = 'language-select';
  for (const [code, label] of languages) {
    const item = new Option(label, code);
    item.lang = code;
    select.add(item);
  }
  const label = document.createElement('span');
  label.setAttribute('aria-hidden', 'true');
  mount.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/>
    <path d="M2.5 12h19M4 6.8q8 3.4 16 0M4 17.2q8-3.4 16 0"/></svg>`;
  mount.append(label, select);
  function apply() {
    document.documentElement.lang = locale;
    select.value = locale;
    label.textContent = languages.find(([code]) => code === locale)[2];
    select.title = locale === 'en' ? 'Language' : locale === 'zh-TW' ? '語言' : '语言';
    select.setAttribute('aria-label', select.title);
    fields.forEach(render => render());
  }
  apply();
  select.addEventListener('change', () => {
    if (select.value === locale || !resolveLocale(select.value)) return;
    locale = select.value;
    const url = new URL(location.href);
    let needsQuery = url.searchParams.has('lang');
    try { localStorage.setItem(key, locale); } catch { needsQuery = true; }
    if (needsQuery) {
      url.searchParams.set('lang', locale);
      history.replaceState(history.state, '', url);
    }
    apply();
    onChange();
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const next = initialLocale();
    if (next !== locale) {
      locale = next;
      apply();
      onChange();
    }
  });
}
