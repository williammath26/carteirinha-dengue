import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Download, LoaderCircle, LogOut, Moon, ShieldCheck, Sun, Trash2 } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/auth-provider";
import { PageHeading } from "@/components/page-heading";
import { useTheme } from "@/components/theme-provider";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { excluirMinhaConta } from "@/lib/account.functions";

export function SettingsPanel() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"sair" | "excluir" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy("sair");
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function deleteAccount() {
    setBusy("excluir");
    setError(null);
    try {
      await excluirMinhaConta();
      await queryClient.cancelQueries();
      queryClient.clear();
      await supabase.auth.signOut({ scope: "local" });
      await navigate({ to: "/auth", replace: true });
    } catch {
      setError("Não foi possível excluir a conta agora. Verifique sua conexão e tente novamente.");
      setBusy(null);
    }
  }

  return (
    <div>
      <PageHeading eyebrow="Preferências e privacidade" title="Configurações" description="Escolha a aparência, instale o aplicativo e controle seus dados pessoais." />
      <div className="space-y-4">
        <section className="flex items-center justify-between gap-4 rounded-3xl border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">{theme === "dark" ? <Moon /> : <Sun />}</span><div><h2 className="font-bold">Tema {theme === "dark" ? "escuro" : "claro"}</h2><p className="mt-1 text-xs text-muted-foreground">Toque para alternar a aparência.</p></div></div>
          <Button variant="outline" size="sm" onClick={toggleTheme}>Alternar</Button>
        </section>

        <section className="flex gap-3 rounded-3xl border bg-card p-5 shadow-sm">
          <Download className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h2 className="font-bold">Instalar no celular</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">No menu do navegador, escolha “Adicionar à tela inicial” ou “Instalar aplicativo”. O recurso offline funciona na versão publicada.</p></div>
        </section>

        <section className="flex gap-3 rounded-3xl border bg-card p-5 shadow-sm">
          <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-primary" /><div><h2 className="font-bold">Seus dados, seu controle</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Guardamos apenas e-mail, apelido, leituras, calibrações e exames enviados. Não pedimos CPF, nome completo ou endereço.</p></div>
        </section>

        {user && <section className="rounded-3xl border bg-card p-5 shadow-sm">
          <h2 className="font-bold">Conta</h2><p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
          <Button variant="outline" className="mt-4 w-full rounded-xl" onClick={signOut} disabled={Boolean(busy)}>{busy === "sair" ? <LoaderCircle className="animate-spin" /> : <LogOut />} Sair da conta</Button>
          <div className="my-5 h-px bg-border" />
          <h3 className="font-bold text-destructive">Excluir conta e dados</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Remove seu acesso, perfil, calibrações, testes e todos os arquivos de exames permanentemente.</p>
          {error && <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</p>}
          <AlertDialog><AlertDialogTrigger asChild><Button variant="destructive" className="mt-4 w-full rounded-xl" disabled={Boolean(busy)}><Trash2 /> Excluir minha conta e todos os meus dados</Button></AlertDialogTrigger><AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl"><AlertDialogHeader><AlertDialogTitle>Excluir tudo permanentemente?</AlertDialogTitle><AlertDialogDescription>Sua conta, o histórico de testes, as calibrações e os arquivos de exames serão apagados. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={deleteAccount}>{busy === "excluir" ? <LoaderCircle className="animate-spin" /> : <Trash2 />} Sim, excluir tudo</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
        </section>}
      </div>
    </div>
  );
}
