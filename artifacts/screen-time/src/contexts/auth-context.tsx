import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface AuthState {
  loggedIn: boolean;
  username: string | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  register: (username: string, password: string) => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ loggedIn: false, username: null, loading: true });

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include", cache: "no-store" })
      .then((r) => r.json())
      .then((data: { loggedIn: boolean; username?: string }) =>
        setState({ loggedIn: data.loggedIn, username: data.username ?? null, loading: false })
      )
      .catch(() => setState({ loggedIn: false, username: null, loading: false }));
  }, []);

  const login = async (username: string, password: string): Promise<string | null> => {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await r.json() as { loggedIn?: boolean; username?: string; error?: string };
    if (!r.ok) return data.error ?? "Greška pri prijavi";
    setState({ loggedIn: true, username: data.username ?? null, loading: false });
    return null;
  };

  const register = async (username: string, password: string): Promise<string | null> => {
    const r = await fetch("/api/auth/register", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await r.json() as { loggedIn?: boolean; username?: string; error?: string };
    if (!r.ok) return data.error ?? "Greška pri registraciji";
    setState({ loggedIn: true, username: data.username ?? null, loading: false });
    return null;
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setState({ loggedIn: false, username: null, loading: false });
  };

  return <AuthContext.Provider value={{ ...state, login, logout, register }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
