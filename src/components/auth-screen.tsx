import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/auth-provider";
import { GoogleButton } from "@/components/google-button";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

function safeRedirect(path: string | undefined): string {
  return path?.startsWith("/") && !path.startsWith("//") ? path : "/carteirinha";
}

export function AuthScreen({ redirectTo }: { redirectTo: string | undefined }) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const destination = safeRedirect(redirectTo);
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apelido, setApelido] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) void navigate({ to: destination, replace: true });
  }, [authLoading, user, navigate, destination]);

  async function submitEmail(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "criar") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { apelido: apelido.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setConfirmationEmail(email);
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      await navigate({ to: destination });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      if (message.includes("Invalid login credentials")) {
        setError("E-mail ou senha incorretos. Confira os dados e tente novamente.");
      } else if (message.includes("User already registered")) {
        setError("Este e-mail já possui uma conta. Escolha “Entrar” para continuar.");
      } else if (message.includes("Password should be")) {
        setError("Use uma senha com pelo menos 6 caracteres.");
      } else {
        setError("Não foi possível continuar. Verifique sua conexão e tente novamente.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function signInWithGoogle() {
    setError(null);
    setLoading(true);
    try {
      window.sessionStorage.setItem("carteirinha-dengue-auth-redirect", destination);
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/auth/callback`,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: destination });
    } catch {
      setError("Não foi possível entrar com o Google. Tente novamente ou use seu e-mail.");
      setLoading(false);
    }
  }

  if (confirmationEmail) {
    return (
      <div className="mx-auto max-w-md py-10 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary text-secondary-foreground"><Mail className="h-7 w-7" /></span>
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight">Confira seu e-mail</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">Enviamos um link de confirmação para <strong className="text-foreground">{confirmationEmail}</strong>. Abra o link para ativar sua conta e depois entre.</p>
        <Button className="mt-6 rounded-xl" onClick={() => { setConfirmationEmail(null); setMode("entrar"); }}>Voltar para o login</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md">
      <Button asChild variant="ghost" size="sm" className="-ml-2 mb-5"><a href="/"><ArrowLeft /> Voltar ao leitor</a></Button>
      <span className="mb-5 flex h-13 w-13 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><ShieldCheck className="h-6 w-6" /></span>
      <h1 className="text-3xl font-extrabold tracking-tight">{mode === "entrar" ? "Acesse sua carteirinha" : "Crie sua carteirinha"}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use somente e-mail e apelido. Seus testes e exames ficam privados.</p>

      <div className="mt-6 grid grid-cols-2 rounded-xl bg-secondary p-1" role="tablist" aria-label="Acesso à conta">
        <button type="button" role="tab" aria-selected={mode === "entrar"} onClick={() => { setMode("entrar"); setError(null); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "entrar" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Entrar</button>
        <button type="button" role="tab" aria-selected={mode === "criar"} onClick={() => { setMode("criar"); setError(null); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${mode === "criar" ? "bg-background shadow-sm" : "text-muted-foreground"}`}>Criar conta</button>
      </div>

      <form onSubmit={submitEmail} className="mt-6 space-y-4">
        {mode === "criar" && (
          <label className="block text-sm font-semibold">Apelido
            <input value={apelido} onChange={(event) => setApelido(event.target.value)} required minLength={2} maxLength={40} autoComplete="nickname" placeholder="Como você quer ser chamado?" className="mt-2 h-12 w-full rounded-xl border bg-background px-3 text-sm font-normal outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
          </label>
        )}
        <label className="block text-sm font-semibold">E-mail
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" placeholder="voce@exemplo.com" className="mt-2 h-12 w-full rounded-xl border bg-background px-3 text-sm font-normal outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
        </label>
        <label className="block text-sm font-semibold">Senha
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={6} autoComplete={mode === "entrar" ? "current-password" : "new-password"} placeholder="Pelo menos 6 caracteres" className="mt-2 h-12 w-full rounded-xl border bg-background px-3 text-sm font-normal outline-none focus:border-ring focus:ring-2 focus:ring-ring/20" />
        </label>
        {error && <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="h-12 w-full rounded-xl" disabled={loading}>{loading && <LoaderCircle className="animate-spin" />}{mode === "entrar" ? "Entrar com e-mail" : "Criar minha conta"}</Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />ou<span className="h-px flex-1 bg-border" /></div>
      <GoogleButton onClick={signInWithGoogle} disabled={loading} />
      <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">Não pedimos nome completo, CPF ou endereço.</p>
    </div>
  );
}
