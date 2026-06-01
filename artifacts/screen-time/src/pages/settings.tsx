import { Settings, Palette, Type, Moon, Sun } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/contexts/settings-context";
import { COLOR_THEMES, FONT_SIZES } from "@/lib/settings";
import type { ThemeKey, FontSizeKey, DarkModeKey } from "@/lib/settings";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const { settings, setTheme, setFontSize, setDarkMode } = useSettings();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-foreground mb-2 flex items-center gap-3">
          <Settings className="w-9 h-9 text-primary" />
          Postavke
        </h1>
        <p className="text-muted-foreground text-lg">Prilagodi izgled aplikacije.</p>
      </div>

      {/* Color Theme */}
      <Card className="rounded-3xl border-2 shadow-sm">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Palette className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">Boja teme</h2>
              <p className="text-sm text-muted-foreground">Promijeni glavnu boju aplikacije</p>
            </div>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {(Object.keys(COLOR_THEMES) as ThemeKey[]).map((key) => {
              const t = COLOR_THEMES[key];
              const isActive = settings.theme === key;
              return (
                <button
                  key={key}
                  onClick={() => setTheme(key)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all font-bold text-sm",
                    isActive
                      ? "border-primary bg-primary/10 shadow-md"
                      : "border-transparent hover:border-border hover:bg-muted/50"
                  )}
                >
                  <div
                    className="w-10 h-10 rounded-full shadow-md flex items-center justify-center"
                    style={{ background: t.swatch }}
                  >
                    {isActive && (
                      <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" className="w-5 h-5">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </div>
                  <span className={cn("text-xs", isActive ? "text-primary" : "text-muted-foreground")}>{t.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Font Size */}
      <Card className="rounded-3xl border-2 shadow-sm">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Type className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">Veličina teksta</h2>
              <p className="text-sm text-muted-foreground">Prilagodi veličinu slova</p>
            </div>
          </div>
          <div className="flex gap-3">
            {(Object.keys(FONT_SIZES) as FontSizeKey[]).map((key) => {
              const f = FONT_SIZES[key];
              const isActive = settings.fontSize === key;
              return (
                <Button
                  key={key}
                  variant={isActive ? "default" : "outline"}
                  className={cn("flex-1 h-16 rounded-2xl flex flex-col gap-0.5 font-bold", isActive && "shadow-md")}
                  onClick={() => setFontSize(key)}
                >
                  <span style={{ fontSize: `${f.px * 0.9}px` }}>Aa</span>
                  <span className="text-xs opacity-80">{f.label}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Dark Mode */}
      <Card className="rounded-3xl border-2 shadow-sm">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Moon className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold">Tamni način rada</h2>
              <p className="text-sm text-muted-foreground">Promijeni pozadinu aplikacije</p>
            </div>
          </div>
          <div className="flex gap-3">
            {([
              ["light", Sun, "Svijetlo"],
              ["dark", Moon, "Tamno"],
            ] as const).map(([key, Icon, label]) => {
              const isActive = settings.darkMode === (key as DarkModeKey);
              return (
                <Button
                  key={key}
                  variant={isActive ? "default" : "outline"}
                  className={cn("flex-1 h-14 rounded-2xl font-bold gap-2", isActive && "shadow-md")}
                  onClick={() => setDarkMode(key as DarkModeKey)}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Preview */}
      <Card className="rounded-3xl border-2 shadow-sm overflow-hidden">
        <CardContent className="p-6 space-y-3">
          <h2 className="text-xl font-display font-bold">Pregled</h2>
          <div className="flex items-center gap-4 p-4 bg-muted rounded-2xl">
            <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-lg font-bold">Tv</div>
            <div className="flex-1">
              <p className="font-bold text-foreground">Primjer naslova</p>
              <p className="text-sm text-muted-foreground">Ovako izgleda tekst s ovim postavkama</p>
            </div>
            <span className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-bold">+30 min</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
