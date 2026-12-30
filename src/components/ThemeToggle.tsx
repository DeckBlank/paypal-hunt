import { useEffect, useState } from 'preact/hooks';

type Theme = 'light' | 'dark';
const KEY = 'pmm.theme';

/** Alterna claro/oscuro. Sin elección guardada se sigue la preferencia del sistema (ver script en Base.astro). */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const sync = () => setTheme((document.documentElement.dataset.theme as Theme) ?? 'light');
    sync();
    document.addEventListener('pmm:theme', sync);
    return () => document.removeEventListener('pmm:theme', sync);
  }, []);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      class="theme-toggle"
      aria-label={next === 'dark' ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
      title={next === 'dark' ? 'Modo oscuro' : 'Modo claro'}
      onClick={() => {
        localStorage.setItem(KEY, next);
        (window as unknown as { pmmApplyTheme: () => void }).pmmApplyTheme();
      }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
