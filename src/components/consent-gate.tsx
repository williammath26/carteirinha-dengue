import { useEffect, useState, type ReactNode } from "react";
import { Camera, FileLock2, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

const CONSENT_KEY = "carteirinha-dengue-consentimento-v1";

export function ConsentGate({ children }: { children: ReactNode }) {
  const [accepted, setAccepted] = useState<boolean | null>(null);

  useEffect(() => {
    setAccepted(window.localStorage.getItem(CONSENT_KEY) === "aceito");
  }, []);

  function accept() {
    window.localStorage.setItem(CONSENT_KEY, "aceito");
    setAccepted(true);
  }

  if (accepted === null) {
    return <div className="min-h-screen bg-background" aria-label="Carregando aplicativo" />;
  }

  if (accepted) return children;

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md flex-col justify-center">
        <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <ShieldCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">Sua privacidade</p>
        <h1 className="text-3xl font-extrabold tracking-tight">Antes de começar</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          A Carteirinha Dengue guarda somente os dados necessários para você acompanhar seus testes e exames.
        </p>

        <div className="my-7 space-y-4 rounded-3xl border bg-card p-5 shadow-sm">
          <div className="flex gap-3">
            <Camera className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <strong className="font-semibold">Câmera:</strong> usada apenas para ler a cor no aparelho. Não gravamos vídeo.
            </p>
          </div>
          <div className="flex gap-3">
            <FileLock2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <strong className="font-semibold">Seus dados:</strong> e-mail, apelido, cores e resultados dos testes, calibrações e exames enviados.
            </p>
          </div>
          <div className="flex gap-3">
            <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm leading-relaxed">
              <strong className="font-semibold">Seu controle:</strong> exclua sua conta e todos os dados em Configurações. Não pedimos CPF, nome completo ou endereço.
            </p>
          </div>
        </div>

        <p className="mb-5 text-xs leading-relaxed text-muted-foreground">
          Ao continuar, você declara estar ciente deste tratamento de dados, conforme a LGPD. Este é um protótipo acadêmico, não um dispositivo médico.
        </p>
        <Button size="lg" className="h-13 w-full rounded-xl" onClick={accept}>
          Estou ciente e quero continuar
        </Button>
      </div>
    </main>
  );
}
