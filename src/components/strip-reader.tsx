import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Droplets,
  LoaderCircle,
  LogIn,
  RotateCcw,
  ScanLine,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { ResultCard } from "@/components/result-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import {
  classificarCor,
  corrigirPorBranco,
  mediaPixelsRgba,
  mediaRgb,
  rgbParaLab,
  type ClassificacaoCor,
  type LAB,
  type RGB,
} from "@/lib/colorUtils";
import { cn } from "@/lib/utils";

const QUANTIDADE_QUADROS = 10;
const INTERVALO_QUADROS_MS = 60;
const WHITE_SESSION_KEY = "carteirinha-dengue-branco";

type BusyAction = "fita" | "branco" | "negativo" | "positivo" | null;

interface Measurement {
  cor: RGB;
  classificacao: ClassificacaoCor;
}

function readCenterRgb(source: CanvasImageSource, width: number, height: number, canvas: HTMLCanvasElement): RGB {
  if (width <= 0 || height <= 0) throw new Error("A imagem ainda não está pronta para leitura.");
  const side = Math.max(1, Math.floor(Math.min(width, height) * 0.25));
  const x = Math.floor((width - side) / 2);
  const y = Math.floor((height - side) / 2);
  canvas.width = side;
  canvas.height = side;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Não foi possível processar a imagem neste navegador.");
  context.drawImage(source, x, y, side, side, 0, 0, side, side);
  return mediaPixelsRgba(context.getImageData(0, 0, side, side).data);
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "A permissão da câmera foi negada. Libere o acesso nas configurações do navegador ou envie uma foto.";
    }
    if (error.name === "NotFoundError" || error.name === "OverconstrainedError") {
      return "Nenhuma câmera traseira foi encontrada. Você pode enviar uma foto da fita.";
    }
    if (error.name === "NotReadableError") {
      return "A câmera está ocupada por outro aplicativo. Feche-o e tente novamente ou envie uma foto.";
    }
  }
  return "Não foi possível abrir a câmera. Verifique a permissão ou envie uma foto da fita.";
}

export function StripReader() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [progress, setProgress] = useState(0);
  const [branco, setBranco] = useState<RGB | null>(null);
  const [measurement, setMeasurement] = useState<Measurement | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const calibracoesQuery = useQuery({
    queryKey: ["calibracoes", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [] as Tables<"calibracoes">[];
      const { data, error } = await supabase.from("calibracoes").select("*").eq("user_id", user.id);
      if (error) throw error;
      return data;
    },
  });

  const calibracoes = calibracoesQuery.data ?? [];
  const referenciaNegativa = calibracoes.find((item) => item.tipo === "negativo");
  const referenciaPositiva = calibracoes.find((item) => item.tipo === "positivo");
  const labNegativo: LAB | null = referenciaNegativa
    ? { l: referenciaNegativa.lab_l, a: referenciaNegativa.lab_a, b: referenciaNegativa.lab_b }
    : null;
  const labPositivo: LAB | null = referenciaPositiva
    ? { l: referenciaPositiva.lab_l, a: referenciaPositiva.lab_a, b: referenciaPositiva.lab_b }
    : null;

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(WHITE_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<RGB>;
        if (typeof parsed.r === "number" && typeof parsed.g === "number" && typeof parsed.b === "number") {
          setBranco({ r: parsed.r, g: parsed.g, b: parsed.b });
        }
      }
    } catch {
      window.sessionStorage.removeItem(WHITE_SESSION_KEY);
    }
  }, []);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Este navegador não oferece acesso à câmera. Envie uma foto da fita para continuar.");
      return;
    }

    setCameraStarting(true);
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Vídeo indisponível");
      video.srcObject = stream;
      await video.play();
      setCameraActive(true);
    } catch (error) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraActive(false);
      setCameraError(cameraErrorMessage(error));
    } finally {
      setCameraStarting(false);
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }

  async function captureTenFrames(): Promise<RGB> {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !cameraActive || video.readyState < 2) {
      throw new Error("Abra a câmera e aguarde a imagem aparecer antes de medir.");
    }

    const samples: RGB[] = [];
    setProgress(0);
    for (let frame = 0; frame < QUANTIDADE_QUADROS; frame += 1) {
      samples.push(readCenterRgb(video, video.videoWidth, video.videoHeight, canvas));
      setProgress(frame + 1);
      if (frame < QUANTIDADE_QUADROS - 1) {
        await new Promise((resolve) => window.setTimeout(resolve, INTERVALO_QUADROS_MS));
      }
    }
    return mediaRgb(samples);
  }

  async function saveMeasuredStrip(raw: RGB) {
    const cor = corrigirPorBranco(raw, branco);
    const lab = rgbParaLab(cor);
    const classificacao = classificarCor(lab, labNegativo, labPositivo);
    setMeasurement({ cor, classificacao });
    setSaveStatus("idle");

    if (!user || !classificacao.resultado) return;

    setSaveStatus("saving");
    const { error } = await supabase.from("testes_dengue").insert({
      user_id: user.id,
      r: cor.r,
      g: cor.g,
      b: cor.b,
      lab_l: lab.l,
      lab_a: lab.a,
      lab_b: lab.b,
      resultado: classificacao.resultado,
      branco_calibrado: Boolean(branco),
    });

    if (error) {
      setSaveStatus("error");
      return;
    }
    setSaveStatus("saved");
    await queryClient.invalidateQueries({ queryKey: ["testes_dengue", user.id] });
  }

  async function measureStrip() {
    if (busy) return;
    setCameraError(null);
    setBusy("fita");
    try {
      const raw = await captureTenFrames();
      await saveMeasuredStrip(raw);
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : "Não foi possível medir a fita. Tente novamente.");
    } finally {
      setBusy(null);
      setProgress(0);
    }
  }

  async function measureUploadedPhoto(file: File) {
    if (busy) return;
    setCameraError(null);
    setBusy("fita");
    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error("Não foi possível processar a foto.");
      const bitmap = await createImageBitmap(file);
      try {
        const raw = readCenterRgb(bitmap, bitmap.width, bitmap.height, canvas);
        await saveMeasuredStrip(raw);
      } finally {
        bitmap.close();
      }
    } catch {
      setCameraError("Não foi possível ler esta foto. Tente uma imagem nítida, bem iluminada e em formato comum.");
    } finally {
      setBusy(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function calibrateWhite() {
    if (busy) return;
    setCameraError(null);
    setBusy("branco");
    try {
      const measured = await captureTenFrames();
      setBranco(measured);
      window.sessionStorage.setItem(WHITE_SESSION_KEY, JSON.stringify(measured));
      toast.success("Branco calibrado nesta sessão.");
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : "Não foi possível calibrar o branco.");
    } finally {
      setBusy(null);
      setProgress(0);
    }
  }

  function clearWhite() {
    setBranco(null);
    window.sessionStorage.removeItem(WHITE_SESSION_KEY);
    toast("Calibração do branco removida.");
  }

  async function calibrateReference(tipo: "negativo" | "positivo") {
    if (!user || busy) return;
    setCameraError(null);
    setBusy(tipo);
    try {
      const raw = await captureTenFrames();
      const cor = corrigirPorBranco(raw, branco);
      const lab = rgbParaLab(cor);
      const { error } = await supabase.from("calibracoes").upsert(
        {
          user_id: user.id,
          tipo,
          r: cor.r,
          g: cor.g,
          b: cor.b,
          lab_l: lab.l,
          lab_a: lab.a,
          lab_b: lab.b,
        },
        { onConflict: "user_id,tipo" },
      );
      if (error) throw error;
      await calibracoesQuery.refetch();
      toast.success(`Referência ${tipo} salva.`);
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : `Não foi possível salvar a referência ${tipo}.`);
    } finally {
      setBusy(null);
      setProgress(0);
    }
  }

  const busyLabel =
    busy === "branco"
      ? "Calibrando o branco"
      : busy === "negativo" || busy === "positivo"
        ? `Medindo referência ${busy}`
        : "Medindo a fita";

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
          <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
          Leitura colorimétrica
        </div>
        <h1 className="max-w-md text-3xl font-extrabold leading-tight tracking-tight">Leia a cor da sua fita de dengue</h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Centralize a fita no quadrado, mantenha a iluminação estável e evite sombras durante a medição.
        </p>
      </section>

      <section className="overflow-hidden rounded-3xl border bg-card shadow-sm" aria-label="Captura da fita">
        <div className="capture-stage relative aspect-[4/3] overflow-hidden bg-muted">
          <video ref={videoRef} className={cn("h-full w-full object-cover", !cameraActive && "opacity-0")} muted playsInline autoPlay aria-label="Imagem da câmera traseira" />
          {!cameraActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
              <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                <Camera className="h-7 w-7" aria-hidden="true" />
              </span>
              <p className="font-bold">Sua fita aparece aqui</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">Abra a câmera traseira ou envie uma foto já capturada.</p>
            </div>
          )}
          {cameraActive && <div className="capture-frame" aria-hidden="true" />}
          {busy && (
            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-background/95 p-3 shadow-lg backdrop-blur-sm" role="status">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <LoaderCircle className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                {busyLabel}
                {busy && <span className="ml-auto font-mono">{progress}/{QUANTIDADE_QUADROS}</span>}
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${progress * 10}%` }} />
              </div>
            </div>
          )}
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        </div>

        <div className="p-4">
          {cameraError && (
            <div className="mb-4 flex gap-3 rounded-2xl bg-result-inconclusive-soft p-3 text-sm text-result-inconclusive-foreground" role="alert">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p className="leading-relaxed">{cameraError}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {cameraActive ? (
              <Button variant="outline" className="h-11 rounded-xl" onClick={stopCamera} disabled={Boolean(busy)}>
                <CameraOff /> Fechar câmera
              </Button>
            ) : (
              <Button variant="outline" className="h-11 rounded-xl" onClick={startCamera} disabled={cameraStarting || Boolean(busy)}>
                {cameraStarting ? <LoaderCircle className="animate-spin" /> : <Camera />}
                {cameraStarting ? "Abrindo..." : "Abrir câmera"}
              </Button>
            )}
            <label className={cn(buttonVariants({ variant: "outline" }), "h-11 rounded-xl", busy && "pointer-events-none opacity-50")}>
              <Upload /> Enviar foto
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="sr-only"
                disabled={Boolean(busy)}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void measureUploadedPhoto(file);
                }}
              />
            </label>
          </div>
          <Button size="lg" className="mt-2 h-13 w-full rounded-xl text-base" onClick={measureStrip} disabled={!cameraActive || Boolean(busy)}>
            {busy === "fita" ? <LoaderCircle className="animate-spin" /> : <ScanLine />}
            Medir fita agora
          </Button>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">O quadrado central usa 25% do menor lado da imagem. Cada leitura pela câmera reúne 10 quadros.</p>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">Calibrar branco</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Posicione um papel branco no quadrado. A correção vale apenas nesta sessão.</p>
          </div>
          {branco && (
            <Button variant="ghost" size="icon" onClick={clearWhite} aria-label="Remover calibração do branco">
              <X />
            </Button>
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <Button variant="secondary" className="h-10 flex-1 rounded-xl" onClick={calibrateWhite} disabled={!cameraActive || Boolean(busy)}>
            {busy === "branco" ? <LoaderCircle className="animate-spin" /> : <RotateCcw />}
            {branco ? "Refazer branco" : "Calibrar branco"}
          </Button>
          <span className={cn("inline-flex items-center gap-1.5 text-xs font-semibold", branco ? "text-result-negative-foreground" : "text-muted-foreground")}>
            {branco ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {branco ? "Calibrado" : "Não calibrado"}
          </span>
        </div>
      </section>

      <section className="rounded-3xl border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">Referências da fita</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Meça uma fita conhecida de cada resultado. Elas ficam salvas na sua conta.</p>
          </div>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold text-secondary-foreground">{Number(Boolean(referenciaNegativa)) + Number(Boolean(referenciaPositiva))}/2</span>
        </div>

        {!user ? (
          <div className="mt-4 rounded-2xl bg-secondary p-4">
            <p className="text-sm font-semibold">Entre para calibrar e guardar seu histórico</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Você ainda pode medir e visualizar a cor sem uma conta.</p>
            <Button asChild variant="outline" size="sm" className="mt-3 rounded-full">
              <Link to="/auth" search={{ redirect: "/" }}><LogIn /> Entrar ou criar conta</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="outline" className="h-auto min-h-11 whitespace-normal rounded-xl py-2" onClick={() => calibrateReference("negativo")} disabled={!cameraActive || Boolean(busy)}>
              {busy === "negativo" ? <LoaderCircle className="animate-spin" /> : referenciaNegativa ? <Check /> : <Droplets />}
              {referenciaNegativa ? "Refazer negativa" : "Salvar negativa"}
            </Button>
            <Button variant="outline" className="h-auto min-h-11 whitespace-normal rounded-xl py-2" onClick={() => calibrateReference("positivo")} disabled={!cameraActive || Boolean(busy)}>
              {busy === "positivo" ? <LoaderCircle className="animate-spin" /> : referenciaPositiva ? <Check /> : <Droplets />}
              {referenciaPositiva ? "Refazer positiva" : "Salvar positiva"}
            </Button>
          </div>
        )}
        {calibracoesQuery.isLoading && <p className="mt-3 text-xs text-muted-foreground" role="status">Carregando referências...</p>}
        {calibracoesQuery.isError && <p className="mt-3 text-xs text-destructive" role="alert">Não foi possível carregar as referências. Verifique sua conexão.</p>}
      </section>

      {measurement && (
        <div className="space-y-3">
          <ResultCard cor={measurement.cor} classificacao={measurement.classificacao} />
          {user && measurement.classificacao.resultado && (
            <p className={cn("flex items-center justify-center gap-2 text-center text-xs", saveStatus === "error" ? "text-destructive" : "text-muted-foreground")} role="status">
              {saveStatus === "saving" && <LoaderCircle className="h-4 w-4 animate-spin" />}
              {saveStatus === "saved" && <CheckCircle2 className="h-4 w-4 text-result-negative" />}
              {saveStatus === "error" && <AlertCircle className="h-4 w-4" />}
              {saveStatus === "saving" && "Salvando no histórico..."}
              {saveStatus === "saved" && "Leitura salva na sua carteirinha."}
              {saveStatus === "error" && "A leitura foi feita, mas não foi salva. Verifique sua conexão."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
