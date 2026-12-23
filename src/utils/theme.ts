export type ThemeMode = 'auto' | 'light' | 'dark';
export type AccentTheme = 'ocean' | 'saffron' | 'emerald' | 'indigo';

export const THEME_STORAGE_KEY = 'mauli_theme_mode';
export const ACCENT_STORAGE_KEY = 'mauli_accent_theme';

export const ACCENT_THEMES: Array<{
  id: AccentTheme;
  label: string;
  swatch: string;
}> = [
  { id: 'ocean', label: 'निळा', swatch: '#0284c7' },
  { id: 'emerald', label: 'हिरवा', swatch: '#059669' },
  { id: 'indigo', label: 'जांभळा', swatch: '#4f46e5' },
  { id: 'saffron', label: 'केशरी', swatch: '#d97706' }
];

export function readStoredThemeMode(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'light' || val === 'dark' || val === 'auto') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function readStoredAccentTheme(): AccentTheme {
  try {
    const val = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (val === 'ocean' || val === 'saffron' || val === 'emerald' || val === 'indigo') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'ocean';
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

export function applyThemeMode(mode: ThemeMode): boolean {
  const isDark = resolveIsDark(mode);
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark);
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  return isDark;
}

export function applyAccentTheme(accent: AccentTheme): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-accent', accent);
  }
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  } catch {
    // ignore storage errors
  }
}

export function nextThemeMode(mode: ThemeMode): ThemeMode {
  if (mode === 'auto') return 'light';
  if (mode === 'light') return 'dark';
  return 'auto';
}
