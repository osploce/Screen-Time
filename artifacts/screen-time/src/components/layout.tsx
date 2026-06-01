import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Clock, Users, ListTodo, History, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Clock, label: "Nadzorna ploča" },
    { href: "/children", icon: Users, label: "Djeca" },
    { href: "/tasks", icon: ListTodo, label: "Zadaci i pravila" },
    { href: "/history", icon: History, label: "Povijest" },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-background">
      {/* Mobile Nav */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t shadow-[0_-4px_20px_rgba(0,0,0,0.05)] pb-safe">
        <nav className="flex justify-around items-center p-3">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className="flex-1">
                <div
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 p-2 rounded-2xl transition-all duration-300",
                    isActive ? "text-primary scale-110" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                >
                  <item.icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
                  <span className="text-[10px] font-bold tracking-wide">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex flex-col w-64 bg-card border-r shadow-sm p-6 sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-10 text-primary">
          <div className="p-2.5 bg-primary/10 rounded-2xl">
            <Clock className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight leading-none text-foreground">Ekransko</h1>
            <h1 className="text-xl font-bold tracking-tight leading-none text-primary">Vrijeme</h1>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={cn(
                    "flex items-center gap-4 px-4 py-4 rounded-2xl transition-all font-bold text-base",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 translate-x-1"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground hover:translate-x-1"
                  )}
                >
                  <item.icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-0 overflow-y-auto">
        <div className="max-w-4xl mx-auto p-4 md:p-8 pt-8 md:pt-12">
          {children}
        </div>
      </main>
    </div>
  );
}
