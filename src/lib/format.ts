import type { ResultadoDengue } from "@/lib/colorUtils";

export const AVISO_ACADEMICO =
  "Protótipo acadêmico. Não substitui exame laboratorial nem avaliação médica. Em caso de sintomas, procure um serviço de saúde.";

export function rotuloResultado(resultado: ResultadoDengue | string): string {
  if (resultado === "negativo") return "Negativo";
  if (resultado === "positivo") return "Positivo";
  return "Inconclusivo";
}

export function formatarDataHora(data: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(data));
}

export function formatarData(data: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${data}T00:00:00Z`));
}

export function corParaCss(cor: { r: number; g: number; b: number }): string {
  return `rgb(${Math.round(cor.r)}, ${Math.round(cor.g)}, ${Math.round(cor.b)})`;
}
