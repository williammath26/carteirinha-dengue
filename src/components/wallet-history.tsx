import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Check, LoaderCircle, ScanLine, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/empty-state";
import { LoadingList } from "@/components/loading-list";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { corParaCss, formatarDataHora, rotuloResultado } from "@/lib/format";
import { cn } from "@/lib/utils";

const statusStyle = {
  negativo: "border-l-result-negative",
  positivo: "border-l-result-positive",
  inconclusivo: "border-l-result-inconclusive",
} as const;

export function WalletHistory() {
  const { user } = useAuth();
  const [apelido, setApelido] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["profile", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const testsQuery = useQuery({
    queryKey: ["testes_dengue", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("testes_dengue").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    setApelido(profileQuery.data?.apelido ?? "");
  }, [profileQuery.data]);

  async function saveProfile() {
    if (!user || !apelido.trim()) return;
    setSavingProfile(true);
    const { error } = await supabase.from("profiles").upsert({ id: user.id, apelido: apelido.trim() });
    setSavingProfile(false);
    if (error) {
      toast.error("Não foi possível salvar o apelido. Verifique sua conexão.");
      return;
    }
    await profileQuery.refetch();
    toast.success("Apelido atualizado.");
  }

  if (!user) return <LoadingList label="Carregando sua sessão" />;
  const tests = testsQuery.data ?? [];

  return (
    <div>
      <PageHeading eyebrow="Meu acompanhamento" title={`Olá${profileQuery.data?.apelido ? `, ${profileQuery.data.apelido}` : ""}!`} description="Sua carteirinha pessoal reúne as leituras salvas, da mais recente para a mais antiga." />

      <section className="mb-6 rounded-3xl bg-primary p-5 text-primary-foreground shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/15"><WalletCards className="h-6 w-6" /></span>
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider opacity-80">Carteirinha Dengue</p><p className="truncate text-sm opacity-90">{user.email}</p></div>
        </div>
        <div className="mt-5 flex flex-col gap-2 min-[420px]:flex-row">
          <label className="sr-only" htmlFor="apelido">Seu apelido</label>
          <input id="apelido" value={apelido} onChange={(event) => setApelido(event.target.value)} maxLength={40} placeholder="Escolha seu apelido" className="h-11 min-w-0 flex-1 rounded-xl border border-primary-foreground/25 bg-primary-foreground/10 px-3 text-sm text-primary-foreground outline-none placeholder:text-primary-foreground/65 focus:border-primary-foreground" />
          <Button variant="secondary" className="h-11 rounded-xl" onClick={saveProfile} disabled={savingProfile || !apelido.trim()}>{savingProfile ? <LoaderCircle className="animate-spin" /> : <Check />} Salvar apelido</Button>
        </div>
      </section>

      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Histórico de testes</h2><span className="text-xs font-semibold text-muted-foreground">{tests.length} registros</span></div>
      {testsQuery.isLoading ? <LoadingList label="Carregando histórico de testes" /> : testsQuery.isError ? (
        <div className="rounded-2xl border bg-card p-5 text-sm" role="alert"><p>Não foi possível carregar o histórico.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => testsQuery.refetch()}>Tentar novamente</Button></div>
      ) : tests.length === 0 ? (
        <EmptyState icon={ScanLine} title="Nenhum teste salvo ainda" description="Faça as duas calibrações e meça uma fita no leitor. O resultado classificado aparecerá aqui." />
      ) : (
        <div className="space-y-3">
          {tests.map((test) => {
            const resultado = test.resultado as keyof typeof statusStyle;
            return (
              <article key={test.id} className={cn("flex gap-4 rounded-2xl border border-l-4 bg-card p-4 shadow-sm", statusStyle[resultado] ?? statusStyle.inconclusivo)}>
                <div className="h-12 w-12 shrink-0 rounded-xl border" style={{ backgroundColor: corParaCss(test) }} aria-label={`Cor medida ${corParaCss(test)}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{rotuloResultado(resultado)}</h3><span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", test.branco_calibrado ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground")}>{test.branco_calibrado ? "Branco calibrado" : "Sem branco"}</span></div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{formatarDataHora(test.created_at)}</p>
                  <p className="mt-2 font-mono text-[11px] text-muted-foreground">RGB {Math.round(test.r)} · {Math.round(test.g)} · {Math.round(test.b)}</p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
