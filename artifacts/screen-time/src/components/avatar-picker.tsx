import { useRef } from "react";
import { Upload } from "lucide-react";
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
  "linear-gradient(135deg, #00b894, #00cec9)",
  "linear-gradient(135deg, #fdcb6e, #e17055)",
  "linear-gradient(135deg, #a29bfe, #fd79a8)",
  "linear-gradient(135deg, #55efc4, #74b9ff)",
];

const STAR_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='26'%3E%3Cpolygon points='13%2C2 15.9%2C10.1 24%2C10.1 17.6%2C15.5 19.9%2C23.6 13%2C18.5 6.1%2C23.6 8.4%2C15.5 2%2C10.1 10.1%2C10.1' fill='rgba(255%2C255%2C255%2C0.5)'/%3E%3C/svg%3E")`;
const HEART_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M11 19S2 13 2 7.5a5 5 0 0 1 9-3 5 5 0 0 1 9 3C20 13 11 19 11 19z' fill='rgba(255%2C255%2C255%2C0.5)'/%3E%3C/svg%3E")`;
const DIAMOND_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpolygon points='11%2C2 20%2C11 11%2C20 2%2C11' fill='rgba(255%2C255%2C255%2C0.45)'/%3E%3C/svg%3E")`;
const MOON_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpath d='M12 3A8 8 0 0 0 5 17.7A8 8 0 0 0 12 21a6.5 6.5 0 1 1 0-18z' fill='rgba(255%2C255%2C255%2C0.45)'/%3E%3C/svg%3E")`;
const BOLT_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22'%3E%3Cpolygon points='14%2C2 5%2C12 11%2C12 8%2C20 17%2C10 11%2C10' fill='rgba(255%2C255%2C255%2C0.5)'/%3E%3C/svg%3E")`;
const FLOWER_SVG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Ccircle cx='12' cy='5' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='19' cy='9' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='19' cy='16' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='12' cy='19' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='5' cy='16' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='5' cy='9' r='3' fill='rgba(255%2C255%2C255%2C0.4)'/%3E%3Ccircle cx='12' cy='12' r='3.5' fill='rgba(255%2C255%2C255%2C0.6)'/%3E%3C/svg%3E")`;

const PATTERNS = [
  {
    label: "Zvjezdice",
    value: "pattern-stars",
    style: {
      background: "#FFD166",
      backgroundImage: STAR_SVG,
      backgroundSize: "26px 26px",
    } as React.CSSProperties,
  },
  {
    label: "Srca",
    value: "pattern-hearts",
    style: {
      background: "#EF476F",
      backgroundImage: HEART_SVG,
      backgroundSize: "22px 22px",
    } as React.CSSProperties,
  },
  {
    label: "Dijamanti",
    value: "pattern-diamonds",
    style: {
      background: "#118AB2",
      backgroundImage: DIAMOND_SVG,
      backgroundSize: "22px 22px",
    } as React.CSSProperties,
  },
  {
    label: "Polumjeseci",
    value: "pattern-moons",
    style: {
      background: "#6c5ce7",
      backgroundImage: MOON_SVG,
      backgroundSize: "22px 22px",
    } as React.CSSProperties,
  },
  {
    label: "Munje",
    value: "pattern-bolts",
    style: {
      background: "#FFA502",
      backgroundImage: BOLT_SVG,
      backgroundSize: "22px 22px",
    } as React.CSSProperties,
  },
  {
    label: "Cvjetovi",
    value: "pattern-flowers",
    style: {
      background: "#06D6A0",
      backgroundImage: FLOWER_SVG,
      backgroundSize: "24px 24px",
    } as React.CSSProperties,
  },
  {
    label: "Pruge",
    value: "pattern-stripes",
    style: {
      background: "repeating-linear-gradient(45deg, #06D6A0, #06D6A0 6px, #4ECDC4 6px, #4ECDC4 18px)",
    } as React.CSSProperties,
  },
  {
    label: "Točkice",
    value: "pattern-dots",
    style: {
      background: "#0984e3",
      backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.55) 2.5px, transparent 2.5px)",
      backgroundSize: "12px 12px",
    } as React.CSSProperties,
  },
  {
    label: "Kvadrati",
    value: "pattern-squares",
    style: {
      background: "#fd79a8",
      backgroundImage:
        "repeating-linear-gradient(0deg, transparent, transparent 10px, rgba(255,255,255,0.2) 10px, rgba(255,255,255,0.2) 11px), repeating-linear-gradient(90deg, transparent, transparent 10px, rgba(255,255,255,0.2) 10px, rgba(255,255,255,0.2) 11px)",
    } as React.CSSProperties,
  },
  {
    label: "Valovi",
    value: "pattern-waves",
    style: {
      background: "linear-gradient(180deg, #0077b6 0%, #0096c7 50%, #00b4d8 100%)",
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='30'%3E%3Cpath d='M0 15 C10 5%2C 20 5%2C 30 15 S50 25%2C 60 15 S70 5%2C 80 15' fill='none' stroke='rgba(255%2C255%2C255%2C0.45)' stroke-width='2.5'/%3E%3Cpath d='M0 23 C10 13%2C 20 13%2C 30 23 S50 33%2C 60 23 S70 13%2C 80 23' fill='none' stroke='rgba(255%2C255%2C255%2C0.25)' stroke-width='2'/%3E%3Cpath d='M0 7 C10 -3%2C 20 -3%2C 30 7 S50 17%2C 60 7 S70 -3%2C 80 7' fill='none' stroke='rgba(255%2C255%2C255%2C0.25)' stroke-width='2'/%3E%3C/svg%3E")`,
      backgroundSize: "80px 30px",
    } as React.CSSProperties,
  },
  {
    label: "Rešetka",
    value: "pattern-grid",
    style: {
      background: "#b71540",
      backgroundImage:
        "linear-gradient(rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.18) 1px, transparent 1px)",
      backgroundSize: "14px 14px",
    } as React.CSSProperties,
  },
  {
    label: "Pikseli",
    value: "pattern-pixels",
    style: {
      background: "#20bf6b",
      backgroundImage:
        "linear-gradient(45deg, rgba(255,255,255,0.15) 25%, transparent 25%), linear-gradient(-45deg, rgba(255,255,255,0.15) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.15) 75%), linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.15) 75%)",
      backgroundSize: "10px 10px",
      backgroundPosition: "0 0, 0 5px, 5px -5px, -5px 0px",
    } as React.CSSProperties,
  },
];

export function getAvatarStyle(avatar: string): React.CSSProperties {
  if (avatar.startsWith("data:") || avatar.startsWith("http")) {
    return { backgroundImage: `url(${avatar})`, backgroundSize: "cover", backgroundPosition: "center" };
  }
  if (avatar.startsWith("linear-gradient") || avatar.startsWith("repeating-linear-gradient")) {
    return { background: avatar };
  }
  if (avatar.startsWith("pattern-")) {
    const pattern = PATTERNS.find((p) => p.value === avatar);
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
  const sizeClasses = { sm: "w-8 h-8 text-sm", md: "w-12 h-12 text-xl", lg: "w-16 h-16 text-2xl" };
  const isImage = avatar.startsWith("data:") || avatar.startsWith("http");
  return (
    <div
      className={`rounded-2xl flex items-center justify-center font-bold text-white shadow-inner overflow-hidden flex-shrink-0 ${sizeClasses[size]} ${className}`}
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
    reader.onloadend = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 mb-1">
        <span className="text-sm font-bold text-muted-foreground">Pregled:</span>
        <AvatarDisplay avatar={value} name="A" size="lg" />
      </div>

      <Tabs defaultValue="colors">
        <TabsList className="w-full rounded-xl grid grid-cols-4">
          <TabsTrigger value="colors" className="rounded-lg text-xs">Boje</TabsTrigger>
          <TabsTrigger value="gradients" className="rounded-lg text-xs">Gradijenti</TabsTrigger>
          <TabsTrigger value="patterns" className="rounded-lg text-xs">Uzorci</TabsTrigger>
          <TabsTrigger value="photo" className="rounded-lg text-xs">Slika</TabsTrigger>
        </TabsList>

        <TabsContent value="colors" className="mt-3">
          <div className="grid grid-cols-7 gap-2">
            {SOLID_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onChange(color)}
                className={`w-9 h-9 rounded-full transition-all duration-150 ${
                  value === color ? "scale-110 ring-4 ring-offset-2 ring-primary" : "hover:scale-110"
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="gradients" className="mt-3">
          <div className="grid grid-cols-4 gap-2">
            {GRADIENTS.map((grad) => (
              <button
                key={grad}
                type="button"
                onClick={() => onChange(grad)}
                className={`h-14 rounded-xl transition-all duration-150 ${
                  value === grad ? "scale-105 ring-4 ring-offset-2 ring-primary" : "hover:scale-105"
                }`}
                style={{ background: grad }}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="patterns" className="mt-3">
          <div className="grid grid-cols-3 gap-2">
            {PATTERNS.map((pattern) => (
              <button
                key={pattern.value}
                type="button"
                onClick={() => onChange(pattern.value)}
                className={`h-16 rounded-xl transition-all duration-150 flex items-end p-1.5 ${
                  value === pattern.value ? "scale-105 ring-4 ring-offset-2 ring-primary" : "hover:scale-105"
                }`}
                style={pattern.style}
              >
                <span className="text-white text-xs font-bold drop-shadow">{pattern.label}</span>
              </button>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="photo" className="mt-3">
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
          <Button
            type="button"
            variant="outline"
            className="w-full h-24 rounded-2xl border-dashed border-2 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-6 h-6 text-muted-foreground" />
            <span className="font-bold">Odaberi sliku iz galerije</span>
            <span className="text-xs text-muted-foreground">JPG, PNG, WEBP</span>
          </Button>
          {value.startsWith("data:") && (
            <div className="flex items-center gap-3 p-3 bg-muted rounded-xl mt-3">
              <AvatarDisplay avatar={value} name="A" size="md" className="flex-shrink-0" />
              <p className="font-bold text-sm flex-1">Slika odabrana</p>
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange("#FF6B35")}>
                Ukloni
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
