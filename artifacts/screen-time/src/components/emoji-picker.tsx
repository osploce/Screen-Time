import { useRef, useState } from "react";
import { Upload, Search } from "lucide-react";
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
    "🏠", "🧹", "🧺", "🧽", "🛁", "🪣", "🪴", "🌿",
    "🍽", "🥘", "🧹", "🛏", "🗑", "🪥", "🧴", "🧼",
    "🐕", "🐈", "🌱", "💧", "🪟", "♻", "🔧", "🔑",
    "🛒", "🧆", "🥗", "🥕", "🍳", "🥦", "🌮", "🍜",
  ],
  "Škola": [
    "📚", "📖", "✏", "📝", "📐", "📏", "🎒", "🖊",
    "🔬", "🔭", "🧪", "💡", "🖥", "📓", "📒", "📌",
    "🎓", "🏫", "🧠", "💭", "📊", "📈", "🗂", "📎",
    "🖍", "📋", "📄", "🗃", "🗒", "📑", "🔍", "🧮",
  ],
  "Sport": [
    "⚽", "🏀", "🎾", "🏊", "🚴", "🤸", "🏋", "🎯",
    "🎳", "🏓", "🥊", "🎿", "🏄", "🧗", "🤾", "🏇",
    "🛹", "🤿", "🥋", "🎭", "💃", "🕺", "🏈", "⛸",
    "🎣", "🏌", "🤺", "🥅", "🎽", "🏅", "🥈", "🥉",
  ],
  "Kazne": [
    "😤", "😠", "😡", "🚫", "⛔", "🛑", "❌", "⚠",
    "🔇", "📵", "🚷", "🙅", "🤦", "😒", "😔", "😞",
    "💢", "🌩", "😿", "🙁", "😦", "😧", "🙈", "🙉",
    "😤", "🥴", "😵", "😓", "😟", "🌧", "☁", "🌪",
  ],
};

interface EmojiPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function EmojiPicker({ value, onChange }: EmojiPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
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

          <TabsContent value="upload" className="mt-2">
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
            <Button
              type="button"
              variant="outline"
              className="w-full h-20 rounded-2xl border-dashed border-2 flex flex-col gap-1 hover:border-primary hover:bg-primary/5"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-5 h-5 text-muted-foreground" />
              <span className="font-bold text-sm">Odaberi sliku</span>
            </Button>
            {isImage && (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl mt-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={value} alt="icon" className="w-full h-full object-cover" />
                </div>
                <p className="font-bold text-sm flex-1">Prilagođena slika</p>
                <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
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
