// Apply saved or system theme immediately before paint to avoid FOUC
(function () {
  function getPreferredDark() {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function setTheme(isDark, { instant = false, persist = false } = {}) {
    const root = document.documentElement;
    if (instant) {
      root.classList.add('theme-switching');
    }
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    if (persist) {
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
    }
    if (instant) {
      // Force synchronous style recalc so theme changes apply on the current frame
      void root.offsetHeight;
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    }
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
    });
  }

  // Initial theme application
  setTheme(getPreferredDark(), { instant: false, persist: false });

  document.addEventListener('DOMContentLoaded', () => {
    const isDark = document.documentElement.classList.contains('dark');
    document.querySelectorAll('.theme-toggle-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(isDark));
    });
  });

  // Delegated click handler so toggle works for all current and dynamic buttons
  document.addEventListener('click', (event) => {
    const btn = event.target.closest('.theme-toggle-btn');
    if (!btn) return;
    const nextDark = !document.documentElement.classList.contains('dark');
    setTheme(nextDark, { instant: true, persist: true });
  });

  // Sync across tabs instantaneously
  window.addEventListener('storage', (event) => {
    if (event.key === 'theme' && (event.newValue === 'dark' || event.newValue === 'light')) {
      setTheme(event.newValue === 'dark', { instant: true, persist: false });
    }
  });

  window.__portfolioTheme = { setTheme };
})();
