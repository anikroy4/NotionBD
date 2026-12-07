// Follows Modern Web Guidance dark-mode-toggle:
// - Stores only explicit overrides ('light' | 'dark') in localStorage under 'color-scheme'
// - Removes storage entry when reverting to 'system' ('light dark')
// - Syncs <meta name="color-scheme"> so CSS light-dark() and native UI adapt immediately

const STORAGE_KEY = 'color-scheme';

export function getStoredTheme() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // Ignore blocked storage
  }
  return 'system';
}

export function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyThemePreference(theme) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const valid = theme === 'light' || theme === 'dark' ? theme : 'system';

  if (meta) {
    meta.setAttribute('content', valid === 'system' ? 'light dark' : valid);
  }

  try {
    if (valid === 'system') {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, valid);
    }
  } catch {
    // Still applied to DOM even if storage fails
  }

  return valid;
}

export function subscribeThemeStorage(onChange) {
  const handler = (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      const next = getStoredTheme();
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) {
        meta.setAttribute('content', next === 'system' ? 'light dark' : next);
      }
      onChange(next);
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}
