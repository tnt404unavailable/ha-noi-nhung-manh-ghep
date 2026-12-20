import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'hp_ui_theme';

export function getStoredTheme() {
  if (typeof window === 'undefined') return 'light';
  const fromDom = document.documentElement.dataset.uiTheme;
  if (fromDom === 'light' || fromDom === 'dark') return fromDom;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function applyUiTheme(nextTheme) {
  if (typeof window === 'undefined') return;
  const resolved = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.uiTheme = resolved;
  try {
    window.localStorage.setItem(STORAGE_KEY, resolved);
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('hp:theme-change', { detail: { theme: resolved } }));
}

export default function ThemeToggle({ compact = false, className = '' }) {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    setTheme(getStoredTheme());

    const onThemeChange = (ev) => {
      const next = ev?.detail?.theme || getStoredTheme();
      setTheme(next);
    };
    const onStorage = (ev) => {
      if (ev.key === STORAGE_KEY && (ev.newValue === 'light' || ev.newValue === 'dark')) {
        document.documentElement.dataset.uiTheme = ev.newValue;
        setTheme(ev.newValue);
      }
    };

    window.addEventListener('hp:theme-change', onThemeChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('hp:theme-change', onThemeChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const isLight = theme === 'light';

  const handleToggle = () => {
    const next = isLight ? 'dark' : 'light';
    applyUiTheme(next);
    setTheme(next);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
      title={isLight ? 'Chuyển sang giao diện tối' : 'Chuyển sang giao diện sáng'}
      data-cursor={isLight ? 'TỐI' : 'SÁNG'}
      className={`hp-theme-toggle inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all duration-200 ${
        compact ? 'w-9 h-9' : 'px-3 h-9 text-[11px] font-bold uppercase tracking-[0.08em]'
      } ${className}`}
    >
      {isLight ? (
        <>
          <Moon className="w-3.5 h-3.5 text-[#B47B00]" strokeWidth={2.2} />
          {!compact && <span>Tối</span>}
        </>
      ) : (
        <>
          <Sun className="w-3.5 h-3.5 text-[#F5C438]" strokeWidth={2.2} />
          {!compact && <span>Sáng</span>}
        </>
      )}
    </button>
  );
}
