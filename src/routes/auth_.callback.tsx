import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth_/callback")({
  head: () => ({
    meta: [
      { title: "Concluindo acesso | Carteirinha Dengue" },
      { name: "description", content: "Concluindo seu acesso seguro à Carteirinha Dengue." },
      { property: "og:title", content: "Concluindo acesso | Carteirinha Dengue" },
      { property: "og:description", content: "Concluindo seu acesso seguro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const stored = window.sessionStorage.getItem("carteirinha-dengue-auth-redirect");
      window.sessionStorage.removeItem("carteirinha-dengue-auth-redirect");
      const destination = stored?.startsWith("/") && !stored.startsWith("//") ? stored : "/carteirinha";
      void navigate({ to: data.user ? destination : "/auth", replace: true });
    });
  }, [navigate]);

  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center text-center" role="status">
      <LoaderCircle className="h-8 w-8 animate-spin text-primary" />
      <h1 className="mt-4 text-xl font-bold">Concluindo seu acesso</h1>
      <p className="mt-2 text-sm text-muted-foreground">Só mais um instante.</p>
    </div>
  );
}
