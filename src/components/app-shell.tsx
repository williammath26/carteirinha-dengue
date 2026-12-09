import { Link, useLocation } from "@tanstack/react-router";
import {
  CloudOff,
  FileText,
  Moon,
  ScanLine,
  Settings2,
  ShieldPlus,
  Sun,
  UserRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { useAuth } from "@/components/auth-provider";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { AVISO_ACADEMICO } from "@/lib/format";
import { cn } from "@/lib/utils";

const navigation = [
  { to: "/", label: "Ler fita", icon: ScanLine },
  { to: "/carteirinha", label: "Carteirinha", icon: WalletCards },
  { to: "/exames", label: "Exames", icon: FileText },
  { to: "/configuracoes", label: "Ajustes", icon: Settings2 },
] as const satisfies readonly { to: string; label: string; icon: LucideIcon }[];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-17 w-full max-w-3xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Carteirinha Dengue — início">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ShieldPlus className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-extrabold leading-tight tracking-tight">Carteirinha Dengue</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Protótipo acadêmico</span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Usar tema claro" : "Usar tema escuro"}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
            {!loading && (
              <Button asChild variant={user ? "secondary" : "outline"} size="sm" className="rounded-full">
                <Link to={user ? "/carteirinha" : "/auth"}>
                  <UserRound />
                  <span className="hidden min-[380px]:inline">{user ? "Minha carteirinha" : "Entrar"}</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
        {!online && (
          <div className="flex items-center justify-center gap-2 bg-result-inconclusive-soft px-4 py-2 text-center text-xs font-medium text-result-inconclusive-foreground" role="status">
            <CloudOff className="h-4 w-4" aria-hidden="true" />
            Sem conexão. A leitura funciona, mas os dados não serão salvos agora.
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 pb-52 pt-6 sm:px-6">{children}</main>

      <footer className="fixed inset-x-0 bottom-0 z-40 border-t bg-background shadow-[0_-8px_30px_-20px_var(--foreground)]">
        <p className="mx-auto max-w-3xl px-5 py-2 text-center text-[10px] leading-tight text-muted-foreground">
          {AVISO_ACADEMICO}
        </p>
        <nav className="mx-auto grid h-19 max-w-3xl grid-cols-4 border-t pb-[env(safe-area-inset-bottom)]" aria-label="Navegação principal">
          {navigation.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors",
                  active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("flex h-8 w-12 items-center justify-center rounded-full", active && "bg-secondary")}>
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} aria-hidden="true" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </footer>
    </div>
  );
}
