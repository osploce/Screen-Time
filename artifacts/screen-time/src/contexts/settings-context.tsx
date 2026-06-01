import { createContext, useContext, useState, useLayoutEffect, ReactNode } from "react";
import type { AppSettings, ThemeKey, FontSizeKey, DarkModeKey } from "@/lib/settings";
import { loadSettings, saveSettings, applySettings } from "@/lib/settings";

interface SettingsContextValue {
  settings: AppSettings;
  setTheme: (theme: ThemeKey) => void;
  setFontSize: (size: FontSizeKey) => void;
  setDarkMode: (mode: DarkModeKey) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  useLayoutEffect(() => {
    applySettings(settings);
  }, [settings]);

  const update = (partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      applySettings(next);
      return next;
    });
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setTheme: (theme: ThemeKey) => update({ theme }),
        setFontSize: (fontSize: FontSizeKey) => update({ fontSize }),
        setDarkMode: (darkMode: DarkModeKey) => update({ darkMode }),
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
