export type ThemeMode = 'auto' | 'light' | 'dark';
export type AccentTheme =
  | 'mauli'
  | 'royal'
  | 'obsidian'
  | 'peacock'
  | 'ocean'
  | 'emerald'
  | 'indigo'
  | 'rosewood'
  | 'saffron'
  | 'crimson'
  | 'slate-pro';

export const THEME_STORAGE_KEY = 'mauli_theme_mode';
export const ACCENT_STORAGE_KEY = 'mauli_accent_theme';

export const ACCENT_THEMES: Array<{
  id: AccentTheme;
  label: string;
  swatch: string;
  heroPreview: string;
}> = [
  { id: 'mauli', label: 'माऊली नेव्ही-ऑरेंज', swatch: '#f97316', heroPreview: 'linear-gradient(135deg,#081426,#f97316)' },
  { id: 'royal', label: 'सह्याद्री रॉयल', swatch: '#1d4ed8', heroPreview: 'linear-gradient(135deg,#0a1628,#1d4ed8)' },
  { id: 'obsidian', label: 'ओब्सिडियन गोल्ड', swatch: '#ca8a04', heroPreview: 'linear-gradient(135deg,#09090b,#713f12)' },
  { id: 'peacock', label: 'मोरपंखी टील', swatch: '#0d9488', heroPreview: 'linear-gradient(135deg,#042f2e,#0f766e)' },
  { id: 'emerald', label: 'कोकण एमराल्ड', swatch: '#059669', heroPreview: 'linear-gradient(135deg,#05221a,#047857)' },
  { id: 'indigo', label: 'रॉयल इंडिगो', swatch: '#4f46e5', heroPreview: 'linear-gradient(135deg,#120f2b,#4338ca)' },
  { id: 'rosewood', label: 'वेलव्हेट प्लम', swatch: '#9333ea', heroPreview: 'linear-gradient(135deg,#1e0a2c,#7e22ce)' },
  { id: 'ocean', label: 'आकाशी स्यान', swatch: '#0284c7', heroPreview: 'linear-gradient(135deg,#082032,#0369a1)' },
  { id: 'saffron', label: 'केशरी स्टुडिओ', swatch: '#ea580c', heroPreview: 'linear-gradient(135deg,#1f1108,#c2410c)' },
  { id: 'crimson', label: 'रूबी क्रिमसन', swatch: '#e11d48', heroPreview: 'linear-gradient(135deg,#1f0a12,#be123c)' },
  { id: 'slate-pro', label: 'ग्रेफाइट प्रो', swatch: '#475569', heroPreview: 'linear-gradient(135deg,#090d16,#334155)' }
];

const VALID_ACCENTS: AccentTheme[] = [
  'mauli',
  'royal',
  'obsidian',
  'peacock',
  'ocean',
  'emerald',
  'indigo',
  'rosewood',
  'saffron',
  'crimson',
  'slate-pro'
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
    const val = localStorage.getItem(ACCENT_STORAGE_KEY) as AccentTheme | null;
    if (val && VALID_ACCENTS.includes(val)) {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'mauli';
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
