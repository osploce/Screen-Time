import { useRef, useState } from "react";
import { Upload, Search, Link, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const EMOJI_CATEGORIES: Record<string, string[]> = {
  "Nagrade": [
    "⭐", "🌟", "✨", "💫", "🏆", "🥇", "🎖", "🎗",
    "🎉", "🎊", "🎁", "🎀", "🌈", "🦄", "🚀", "💎",
    "👑", "🍀", "🌺", "🌸", "🦋", "🐝", "🌻", "🍭",
    "🍦", "🍕", "🍩", "🎮", "📚", "🎨", "🎵", "⚽",
  ],
  "Kućanski": [
    "🏠", "🧹", "🧺", "🧽", "🛁", "🚿", "🌿", "🍃",
    "🍽️", "🥘", "🛏️", "🗑️", "🧴", "🧼", "💧", "🫧",
    "🐕", "🐈", "🌱", "🚪", "🌍", "🔧", "🔑", "🛒",
    "🥗", "🥕", "🍳", "🥦", "🌮", "🍜", "🥫", "🧆",
  ],
  "Škola": [
    "📚", "📖", "✏", "📝", "📐", "📏", "🎒", "🖊",
    "🔬", "🔭", "🧪", "💡", "🖥", "📓", "📒", "📌",
    "🎓", "🏫", "🧠", "💭", "📊", "📈", "🗂", "📎",
    "🖍", "📋", "📄", "🗃", "🗒", "📑", "🔍", "🧮",
  ],
  "Sport": [
    "⚽", "🏀", "🎾", "🏊", "🚴", "🤸", "🏋️", "🎯",
    "🎳", "🏓", "🥊", "🎿", "🏄", "🧗", "🥋", "🎭",
    "💃", "🕺", "🏈", "⛸️", "🎣", "🏌️", "🥅", "🎽",
    "🏅", "🥈", "🥉", "🛹", "🏂", "🎽", "🧘", "🏇",
  ],
  "Kazne": [
    "😤", "😠", "😡", "🚫", "⛔", "🛑", "❌", "⚠",
    "🔇", "📵", "🚷", "🙅", "🤦", "😒", "😔", "😞",
    "💢", "🌩", "😿", "🙁", "😦", "😧", "🙈", "🙉",
    "🥴", "😵", "😓", "😟", "🌧", "☁", "🌪", "🌫",
  ],
};

interface EmojiPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function EmojiPicker({ value, onChange }: EmojiPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [urlInput, setUrlInput] = useState("");
  const [urlError, setUrlError] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleUrlApply = () => {
    const url = urlInput.trim();
    if (!url) return;
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      setUrlError(true);
      return;
    }
    setUrlError(false);
    onChange(url);
  };

  const allEntries = Object.entries(EMOJI_CATEGORIES);
  const isImage = value.startsWith("data:") || value.startsWith("http");

  const searchResults = search
    ? allEntries.flatMap(([cat, emojis]) =>
        cat.toLowerCase().includes(search.toLowerCase()) ? emojis : []
      )
    : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-sm font-bold text-muted-foreground">Odabrano:</span>
        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-2xl overflow-hidden">
          {isImage ? (
            <img src={value} alt="icon" className="w-full h-full object-cover" />
          ) : (
            value || "—"
          )}
        </div>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")} className="text-xs">
            Ukloni
          </Button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Pretraži kategoriju..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-10 rounded-xl"
        />
      </div>

      {searchResults ? (
        <div className="border rounded-2xl p-3 max-h-44 overflow-y-auto">
          {searchResults.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">Nema rezultata.</p>
          ) : (
            <div className="grid grid-cols-8 gap-1">
              {searchResults.map((emoji, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onChange(emoji)}
                  className={`text-2xl p-1 rounded-lg transition-all hover:bg-muted text-center leading-none ${
                    value === emoji ? "bg-primary/10 ring-2 ring-primary" : ""
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <Tabs defaultValue="Nagrade">
          <TabsList className="w-full rounded-xl h-auto grid grid-cols-3 gap-1 p-1">
            {Object.keys(EMOJI_CATEGORIES).map((cat) => (
              <TabsTrigger key={cat} value={cat} className="rounded-lg text-xs">
                {cat}
              </TabsTrigger>
            ))}
            <TabsTrigger value="upload" className="rounded-lg text-xs col-start-3">
              Slika
            </TabsTrigger>
          </TabsList>

          {Object.entries(EMOJI_CATEGORIES).map(([cat, emojis]) => (
            <TabsContent key={cat} value={cat} className="mt-2">
              <div className="border rounded-2xl p-3 max-h-44 overflow-y-auto">
                <div className="grid grid-cols-8 gap-1">
                  {emojis.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => onChange(emoji)}
                      className={`text-2xl p-1 rounded-lg transition-all hover:bg-muted text-center leading-none ${
                        value === emoji ? "bg-primary/10 ring-2 ring-primary" : ""
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </TabsContent>
          ))}

          <TabsContent value="upload" className="mt-2 space-y-3">
            {/* Galerija */}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
            <Button
              type="button"
              variant="outline"
              className="w-full h-16 rounded-2xl border-dashed border-2 flex items-center gap-3 px-4 hover:border-primary hover:bg-primary/5"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              <div className="text-left">
                <p className="font-bold text-sm">Slika iz galerije</p>
                <p className="text-xs text-muted-foreground">JPG, PNG, WEBP s uređaja</p>
              </div>
            </Button>

            {/* URL s interneta */}
            <div className="space-y-2">
              <p className="text-sm font-bold flex items-center gap-2">
                <Link className="w-4 h-4 text-muted-foreground" />
                Slika s interneta
              </p>
              <div className="flex gap-2">
                <Input
                  value={urlInput}
                  onChange={(e) => { setUrlInput(e.target.value); setUrlError(false); }}
                  onKeyDown={(e) => e.key === "Enter" && handleUrlApply()}
                  placeholder="https://primjer.com/slika.png"
                  className={`h-10 rounded-xl flex-1 text-sm ${urlError ? "border-destructive" : ""}`}
                />
                <Button type="button" size="sm" className="h-10 px-3 rounded-xl" onClick={handleUrlApply}>
                  <Check className="w-4 h-4" />
                </Button>
              </div>
              {urlError && <p className="text-xs text-destructive">URL mora počinjati s https://</p>}
            </div>

            {/* Pregled odabrane slike */}
            {isImage && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={value} alt="icon" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
                </div>
                <p className="font-bold text-sm flex-1">Prilagođena slika</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => { onChange(""); setUrlInput(""); }}>
                  Ukloni
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
