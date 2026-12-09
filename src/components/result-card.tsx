import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

import { AVISO_ACADEMICO, corParaCss, rotuloResultado } from "@/lib/format";
import type { ClassificacaoCor, RGB, ResultadoDengue } from "@/lib/colorUtils";
import { cn } from "@/lib/utils";

const resultStyles: Record<ResultadoDengue, { card: string; band: string; label: string }> = {
  negativo: {
    card: "bg-result-negative-soft border-result-negative/20",
    band: "bg-result-negative",
    label: "text-result-negative-foreground",
  },
  positivo: {
    card: "bg-result-positive-soft border-result-positive/20",
    band: "bg-result-positive",
    label: "text-result-positive-foreground",
  },
  inconclusivo: {
    card: "bg-result-inconclusive-soft border-result-inconclusive/20",
    band: "bg-result-inconclusive",
    label: "text-result-inconclusive-foreground",
  },
};

interface ResultCardProps {
  cor: RGB;
  classificacao: ClassificacaoCor;
}

export function ResultCard({ cor, classificacao }: ResultCardProps) {
  const { resultado, distanciaNegativo, distanciaPositivo } = classificacao;

  if (!resultado) {
    return (
      <section className="overflow-hidden rounded-3xl border bg-card shadow-sm" aria-live="polite">
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Cor medida</p>
          <div className="mt-4 flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 rounded-2xl border shadow-inner" style={{ backgroundColor: corParaCss(cor) }} aria-label={`Amostra ${corParaCss(cor)}`} />
            <div>
              <h2 className="text-xl font-bold">Calibração necessária</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Meça e salve uma referência negativa e uma positiva para classificar esta cor.</p>
            </div>
          </div>
          <p className="mt-4 font-mono text-xs text-muted-foreground">RGB {Math.round(cor.r)} · {Math.round(cor.g)} · {Math.round(cor.b)}</p>
        </div>
      </section>
    );
  }

  const styles = resultStyles[resultado];
  const Icon = resultado === "negativo" ? CheckCircle2 : resultado === "positivo" ? XCircle : AlertTriangle;

  return (
    <section className={cn("relative overflow-hidden rounded-3xl border pl-5 shadow-sm", styles.card)} aria-live="polite" aria-label={`Resultado ${rotuloResultado(resultado)}`}>
      <span className={cn("absolute inset-y-0 left-0 w-2", styles.band)} aria-hidden="true" />
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Resultado da leitura</p>
            <div className={cn("mt-2 flex items-center gap-2", styles.label)}>
              <Icon className="h-7 w-7" aria-hidden="true" />
              <h2 className="text-3xl font-extrabold tracking-tight">{rotuloResultado(resultado)}</h2>
            </div>
          </div>
          <div className="h-16 w-16 shrink-0 rounded-2xl border bg-background shadow-inner" style={{ backgroundColor: corParaCss(cor) }} aria-label={`Amostra ${corParaCss(cor)}`} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-background/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Distância ao negativo</p>
            <p className="mt-1 font-mono text-lg font-bold">ΔE {distanciaNegativo?.toFixed(2)}</p>
          </div>
          <div className="rounded-xl bg-background/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Distância ao positivo</p>
            <p className="mt-1 font-mono text-lg font-bold">ΔE {distanciaPositivo?.toFixed(2)}</p>
          </div>
        </div>
        <p className="mt-4 font-mono text-xs text-muted-foreground">RGB {Math.round(cor.r)} · {Math.round(cor.g)} · {Math.round(cor.b)}</p>
        <p className="mt-4 border-t pt-4 text-xs leading-relaxed text-muted-foreground">{AVISO_ACADEMICO}</p>
      </div>
    </section>
  );
}
