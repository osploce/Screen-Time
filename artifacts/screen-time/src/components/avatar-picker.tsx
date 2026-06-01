import { useRef } from "react";
import { Upload, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SOLID_COLORS = [
  "#FF6B35", "#FF4757", "#FF6B81", "#FF8C94",
  "#FFD166", "#FFA502", "#FF7F50", "#FFBE76",
  "#06D6A0", "#26de81", "#20bf6b", "#0be881",
  "#4ECDC4", "#00cec9", "#55efc4", "#00b894",
  "#118AB2", "#0984e3", "#6c5ce7", "#a29bfe",
  "#EF476F", "#fd79a8", "#e84393", "#b71540",
  "#636e72", "#2d3436", "#74b9ff", "#81ecec",
];

const GRADIENTS = [
  "linear-gradient(135deg, #FF6B35, #FFD166)",
  "linear-gradient(135deg, #EF476F, #FF6B35)",
  "linear-gradient(135deg, #06D6A0, #118AB2)",
  "linear-gradient(135deg, #4ECDC4, #06D6A0)",
  "linear-gradient(135deg, #6c5ce7, #a29bfe)",
  "linear-gradient(135deg, #fd79a8, #e84393)",
  "linear-gradient(135deg, #0984e3, #6c5ce7)",
  "linear-gradient(135deg, #FFD166, #06D6A0)",
  "linear-gradient(135deg, #FF6B81, #4ECDC4)",
  "linear-gradient(135deg, #ffd32a, #0652DD)",
  "linear-gradient(135deg, #ff4d4d, #f9ca24)",
  "linear-gradient(135deg, #6D214F, #B33771)",
];

const PATTERNS = [
  { label: "Zvjezdice", value: "pattern-stars", style: { background: "#FFD166", backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.4) 2px, transparent 2px)", backgroundSize: "12px 12px" } },
  { label: "Srca", value: "pattern-hearts", style: { background: "#EF476F", backgroundImage: "radial-gradient(circle at 25% 25%, rgba(255,255,255,0.3) 3px, transparent 3px), radial-gradient(circle at 75% 25%, rgba(255,255,255,0.3) 3px, transparent 3px)", backgroundSize: "16px 16px" } },
  { label: "Pruge", value: "pattern-stripes", style: { background: "repeating-linear-gradient(45deg, #06D6A0, #06D6A0 5px, #4ECDC4 5px, #4ECDC4 15px)" } },
  { label: "Točkice", value: "pattern-dots", style: { background: "#118AB2", backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.5) 2px, transparent 2px)", backgroundSize: "10px 10px" } },
  { label: "Kvadrati", value: "pattern-squares", style: { background: "#6c5ce7", backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 8px, rgba(255,255,255,0.15) 8px, rgba(255,255,255,0.15) 9px), repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.15) 8px, rgba(255,255,255,0.15) 9px)" } },
  { label: "Valovi", value: "pattern-waves", style: { background: "linear-gradient(135deg, #4ECDC4, #118AB2)", backgroundImage: "repeating-radial-gradient(circle at 0 0, transparent 0, #118AB2 10px), repeating-linear-gradient(rgba(255,255,255,.1), rgba(255,255,255,.1))" } },
];

export function getAvatarStyle(avatar: string): React.CSSProperties {
  if (avatar.startsWith("data:") || avatar.startsWith("http")) {
    return {
      backgroundImage: `url(${avatar})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (avatar.startsWith("linear-gradient")) {
    return { background: avatar };
  }
  if (avatar.startsWith("pattern-")) {
    const pattern = PATTERNS.find(p => p.value === avatar);
    if (pattern) return pattern.style;
  }
  return { backgroundColor: avatar };
}

interface AvatarDisplayProps {
  avatar: string;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function AvatarDisplay({ avatar, name, size = "md", className = "" }: AvatarDisplayProps) {
  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-12 h-12 text-xl",
    lg: "w-16 h-16 text-2xl",
  };
  const isImage = avatar.startsWith("data:") || avatar.startsWith("http");
  return (
    <div
      className={`rounded-2xl flex items-center justify-center font-bold text-white shadow-inner overflow-hidden ${sizeClasses[size]} ${className}`}
      style={getAvatarStyle(avatar)}
    >
      {!isImage && name.charAt(0).toUpperCase()}
    </div>
  );
}

interface AvatarPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      onChange(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const isSelected = (v: string) => value === v;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-sm font-bold text-muted-foreground">Pregled:</span>
        <AvatarDisplay avatar={value} name="A" size="lg" />
      </div>

      <Tabs defaultValue="colors">
        <TabsList className="w-full rounded-xl">
          <TabsTrigger value="colors" className="flex-1 rounded-lg text-sm">Boje</TabsTrigger>
          <TabsTrigger value="gradients" className="flex-1 rounded-lg text-sm">Gradijenti</TabsTrigger>
          <TabsTrigger value="patterns" className="flex-1 rounded-lg text-sm">Uzorci</TabsTrigger>
          <TabsTrigger value="photo" className="flex-1 rounded-lg text-sm">Slika</TabsTrigger>
        </TabsList>

        <TabsContent value="colors" className="mt-3">
          <div className="grid grid-cols-7 gap-2">
            {SOLID_COLORS.map(color => (
              <button
                key={color}
                type="button"
                onClick={() => onChange(color)}
                className={`w-9 h-9 rounded-full transition-all duration-150 ${
                  isSelected(color) ? "scale-110 ring-4 ring-offset-2 ring-primary" : "hover:scale-110"
                }`}
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="gradients" className="mt-3">
          <div className="grid grid-cols-4 gap-2">
            {GRADIENTS.map(grad => (
              <button
                key={grad}
                type="button"
                onClick={() => onChange(grad)}
                className={`h-14 rounded-xl transition-all duration-150 ${
                  isSelected(grad) ? "scale-105 ring-4 ring-offset-2 ring-primary" : "hover:scale-105"
                }`}
                style={{ background: grad }}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="patterns" className="mt-3">
          <div className="grid grid-cols-3 gap-2">
            {PATTERNS.map(pattern => (
              <button
                key={pattern.value}
                type="button"
                onClick={() => onChange(pattern.value)}
                className={`h-14 rounded-xl transition-all duration-150 flex items-end p-1 ${
                  isSelected(pattern.value) ? "scale-105 ring-4 ring-offset-2 ring-primary" : "hover:scale-105"
                }`}
                style={pattern.style}
              >
                <span className="text-white text-xs font-bold drop-shadow">{pattern.label}</span>
              </button>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="photo" className="mt-3">
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              type="button"
              variant="outline"
              className="w-full h-24 rounded-2xl border-dashed border-2 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-6 h-6 text-muted-foreground" />
              <span className="font-bold">Odaberi sliku iz galerije</span>
              <span className="text-xs text-muted-foreground">JPG, PNG, WEBP — do 5MB</span>
            </Button>

            {value.startsWith("data:") && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                <AvatarDisplay avatar={value} name="A" size="md" className="flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm">Slika odabrana</p>
                  <p className="text-xs text-muted-foreground truncate">Prilagođena slika profila</p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => onChange("#FF6B35")}>
                  Ukloni
                </Button>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
