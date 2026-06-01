export type ThemeKey = "orange" | "blue" | "green" | "purple" | "pink" | "teal";
export type FontSizeKey = "sm" | "md" | "lg";
export type DarkModeKey = "light" | "dark";

export interface AppSettings {
  theme: ThemeKey;
  fontSize: FontSizeKey;
  darkMode: DarkModeKey;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "orange",
  fontSize: "md",
  darkMode: "light",
};

export const STORAGE_KEY = "ekransko-settings";

export const COLOR_THEMES: Record<ThemeKey, { label: string; primary: string; ring: string; accent: string; swatch: string }> = {
  orange: { label: "Narančasta", primary: "9 100% 60%",  ring: "9 100% 60%",   accent: "43 100% 66%",  swatch: "#FF6B35" },
  blue:   { label: "Plava",      primary: "217 91% 55%", ring: "217 91% 55%",  accent: "210 100% 70%", swatch: "#3B82F6" },
  green:  { label: "Zelena",     primary: "142 72% 40%", ring: "142 72% 40%",  accent: "120 60% 55%",  swatch: "#22C55E" },
  purple: { label: "Ljubičasta", primary: "271 81% 58%", ring: "271 81% 58%",  accent: "290 70% 65%",  swatch: "#A855F7" },
  pink:   { label: "Ružičasta",  primary: "328 90% 56%", ring: "328 90% 56%",  accent: "350 80% 68%",  swatch: "#EC4899" },
  teal:   { label: "Tirkizna",   primary: "174 72% 42%", ring: "174 72% 42%",  accent: "180 60% 55%",  swatch: "#14B8A6" },
};

export const FONT_SIZES: Record<FontSizeKey, { label: string; px: number }> = {
  sm: { label: "Malo",    px: 14 },
  md: { label: "Srednje", px: 16 },
  lg: { label: "Veliko",  px: 18 },
};

export function applySettings(settings: AppSettings): void {
  const root = document.documentElement;
  const theme = COLOR_THEMES[settings.theme];
  root.style.setProperty("--primary", theme.primary);
  root.style.setProperty("--ring", theme.ring);
  root.style.setProperty("--accent", theme.accent);
  root.style.setProperty("--sidebar-primary", theme.primary);
  root.style.setProperty("--sidebar-ring", theme.ring);
  root.style.setProperty("--chart-1", theme.primary);
  root.style.fontSize = `${FONT_SIZES[settings.fontSize].px}px`;
  if (settings.darkMode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}
