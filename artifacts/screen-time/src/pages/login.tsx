import { useState } from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth } from "@/contexts/auth-context";

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const err = mode === "login"
      ? await login(username, password)
      : await register(username, password);
    setLoading(false);
    if (err) setError(err);
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6 animate-in fade-in zoom-in-95 duration-300">
        <div className="flex items-center justify-center gap-3 text-primary">
          <div className="p-3 bg-primary/10 rounded-2xl">
            <Clock className="w-10 h-10" />
          </div>
          <div>
            <h1 className="text-2xl font-bold leading-none text-foreground">Screen</h1>
            <h1 className="text-2xl font-bold leading-none text-primary">Time</h1>
          </div>
        </div>

        <Card className="rounded-3xl shadow-lg border-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl font-display font-bold">
              {mode === "login" ? "Prijava" : "Novi račun"}
            </CardTitle>
            <CardDescription>
              {mode === "login"
                ? "Upiši korisničko ime i lozinku"
                : "Stvori korisničko ime i lozinku"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="font-bold">Korisničko ime</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  className="h-12 rounded-xl text-base"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="font-bold">Lozinka</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="h-12 rounded-xl text-base"
                  required
                />
              </div>

              {error && (
                <p className="text-sm text-destructive font-medium bg-destructive/10 rounded-xl px-3 py-2">
                  {error === "Invalid username or password" ? "Pogrešno korisničko ime ili lozinka" : error}
                </p>
              )}

              <Button type="submit" className="w-full h-12 rounded-xl font-bold text-base" disabled={loading}>
                {loading ? "Učitavanje..." : mode === "login" ? "Prijavi se" : "Stvori račun"}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm text-muted-foreground">
              {mode === "login" ? (
                <>Nemaš račun?{" "}
                  <button className="font-bold text-primary hover:underline" onClick={() => { setMode("register"); setError(null); }}>
                    Stvori račun
                  </button>
                </>
              ) : (
                <>Već imaš račun?{" "}
                  <button className="font-bold text-primary hover:underline" onClick={() => { setMode("login"); setError(null); }}>
                    Prijavi se
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
