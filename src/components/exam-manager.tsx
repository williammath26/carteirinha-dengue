import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Eye, FileImage, FileText, LoaderCircle, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/empty-state";
import { LoadingList } from "@/components/loading-list";
import { PageHeading } from "@/components/page-heading";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { formatarData } from "@/lib/format";

interface PreviewState {
  exam: Tables<"exames">;
  url: string;
}

export function ExamManager() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [tipo, setTipo] = useState("NS1");
  const [dataExame, setDataExame] = useState("");
  const [observacao, setObservacao] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);

  const examsQuery = useQuery({
    queryKey: ["exames", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase.from("exames").select("*").eq("user_id", user.id).order("data_exame", { ascending: false }).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function uploadExam(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    if (!user) return;
    if (!file) { setFormError("Escolha um PDF ou uma foto do exame."); return; }
    if (!dataExame) { setFormError("Informe a data em que o exame foi realizado."); return; }
    if (file.size > 10 * 1024 * 1024) { setFormError("O arquivo deve ter no máximo 10 MB."); return; }
    if (file.type !== "application/pdf" && !file.type.startsWith("image/")) { setFormError("Envie somente um PDF ou uma imagem."); return; }

    setSaving(true);
    const safeName = file.name.normalize("NFD").replace(/[^a-zA-Z0-9._-]/g, "-").slice(-80);
    const path = `${user.id}/${crypto.randomUUID()}-${safeName}`;

    try {
      const { error: storageError } = await supabase.storage.from("exames").upload(path, file, { contentType: file.type, upsert: false });
      if (storageError) throw storageError;
      const { error: databaseError } = await supabase.from("exames").insert({ user_id: user.id, tipo, data_exame: dataExame, arquivo_path: path, observacao: observacao.trim() || null });
      if (databaseError) {
        await supabase.storage.from("exames").remove([path]);
        throw databaseError;
      }
      setFile(null);
      setDataExame("");
      setObservacao("");
      const input = document.getElementById("exam-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await queryClient.invalidateQueries({ queryKey: ["exames", user.id] });
      toast.success("Exame salvo com segurança.");
    } catch {
      setFormError("Não foi possível salvar o exame. Verifique sua conexão e o tamanho do arquivo.");
    } finally {
      setSaving(false);
    }
  }

  async function viewExam(exam: Tables<"exames">) {
    setViewingId(exam.id);
    const { data, error } = await supabase.storage.from("exames").createSignedUrl(exam.arquivo_path, 120);
    setViewingId(null);
    if (error || !data) { toast.error("Não foi possível abrir o arquivo. Tente novamente."); return; }
    setPreview({ exam, url: data.signedUrl });
  }

  async function deleteExam(exam: Tables<"exames">) {
    setDeletingId(exam.id);
    const { error: storageError } = await supabase.storage.from("exames").remove([exam.arquivo_path]);
    if (storageError) { toast.error("Não foi possível excluir o arquivo. Tente novamente."); setDeletingId(null); return; }
    const { error: databaseError } = await supabase.from("exames").delete().eq("id", exam.id).eq("user_id", exam.user_id);
    setDeletingId(null);
    if (databaseError) { toast.error("O arquivo foi removido, mas o registro não. Tente excluir novamente."); return; }
    await queryClient.invalidateQueries({ queryKey: ["exames", exam.user_id] });
    toast.success("Exame excluído.");
  }

  if (!user) return <LoadingList label="Carregando sua sessão" />;
  const exams = examsQuery.data ?? [];

  return (
    <div>
      <PageHeading eyebrow="Documentos privados" title="Meus exames" description="Guarde PDFs e fotos com tipo, data e observações. Somente você pode abrir ou excluir estes arquivos." />

      <form onSubmit={uploadExam} className="mb-8 rounded-3xl border bg-card p-5 shadow-sm">
        <h2 className="font-bold">Adicionar exame</h2>
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed bg-secondary/50 px-4 py-6 text-center hover:bg-secondary">
          <UploadCloud className="mb-2 h-6 w-6 text-primary" />
          <span className="text-sm font-semibold">{file ? file.name : "Escolher PDF ou foto"}</span>
          <span className="mt-1 text-xs text-muted-foreground">Máximo de 10 MB</span>
          <input id="exam-file" type="file" accept="application/pdf,image/*" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        </label>
        <div className="mt-4 grid gap-4 min-[420px]:grid-cols-2">
          <label className="text-sm font-semibold">Tipo de exame
            <select value={tipo} onChange={(event) => setTipo(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-background px-3 text-sm font-normal"><option>NS1</option><option>IgM/IgG</option><option>Hemograma</option><option>PCR</option><option>Outro</option></select>
          </label>
          <label className="text-sm font-semibold">Data do exame
            <input type="date" required value={dataExame} onChange={(event) => setDataExame(event.target.value)} className="mt-2 h-11 w-full rounded-xl border bg-background px-3 text-sm font-normal" />
          </label>
        </div>
        <label className="mt-4 block text-sm font-semibold">Observação <span className="font-normal text-muted-foreground">(opcional)</span>
          <textarea value={observacao} onChange={(event) => setObservacao(event.target.value)} maxLength={500} rows={3} placeholder="Ex.: laboratório, orientação recebida..." className="mt-2 w-full resize-none rounded-xl border bg-background p-3 text-sm font-normal outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
        </label>
        {formError && <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">{formError}</p>}
        <Button type="submit" size="lg" className="mt-4 h-12 w-full rounded-xl" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" /> : <Paperclip />}{saving ? "Salvando exame..." : "Salvar exame"}</Button>
      </form>

      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Exames salvos</h2><span className="text-xs font-semibold text-muted-foreground">{exams.length} arquivos</span></div>
      {examsQuery.isLoading ? <LoadingList label="Carregando exames" /> : examsQuery.isError ? (
        <div className="rounded-2xl border bg-card p-5 text-sm" role="alert"><p>Não foi possível carregar seus exames.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => examsQuery.refetch()}>Tentar novamente</Button></div>
      ) : exams.length === 0 ? <EmptyState icon={FileText} title="Nenhum exame enviado" description="Seus PDFs e fotos de exames aparecerão aqui depois do primeiro envio." /> : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <article key={exam.id} className="rounded-2xl border bg-card p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">{exam.arquivo_path.toLowerCase().endsWith(".pdf") ? <FileText className="h-5 w-5" /> : <FileImage className="h-5 w-5" />}</span>
                <div className="min-w-0 flex-1"><h3 className="font-bold">{exam.tipo}</h3><p className="mt-1 flex items-center gap-1.5 text-xs capitalize text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />{formatarData(exam.data_exame)}</p>{exam.observacao && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{exam.observacao}</p>}</div>
              </div>
              <div className="mt-4 flex gap-2 border-t pt-3">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => viewExam(exam)} disabled={viewingId === exam.id}>{viewingId === exam.id ? <LoaderCircle className="animate-spin" /> : <Eye />} Visualizar</Button>
                <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="text-destructive" disabled={deletingId === exam.id}><Trash2 /> Excluir</Button></AlertDialogTrigger><AlertDialogContent className="w-[calc(100%-2rem)] rounded-3xl"><AlertDialogHeader><AlertDialogTitle>Excluir este exame?</AlertDialogTitle><AlertDialogDescription>O registro e o arquivo serão removidos permanentemente. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteExam(exam)}>Excluir exame</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="flex h-[88vh] w-[calc(100%-1.5rem)] max-w-3xl flex-col rounded-3xl p-4">
          <DialogHeader><DialogTitle>{preview?.exam.tipo}</DialogTitle><DialogDescription>Visualização privada do seu exame.</DialogDescription></DialogHeader>
          {preview && (preview.exam.arquivo_path.toLowerCase().endsWith(".pdf") ? <iframe src={preview.url} title={`Exame ${preview.exam.tipo}`} className="min-h-0 flex-1 rounded-xl border bg-muted" /> : <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto rounded-xl bg-muted"><img src={preview.url} alt={`Exame ${preview.exam.tipo}`} className="max-h-full max-w-full object-contain" /></div>)}
        </DialogContent>
      </Dialog>
    </div>
  );
}
