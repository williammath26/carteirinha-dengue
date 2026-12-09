import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { AuthScreen } from "@/components/auth-screen";

export const Route = createFileRoute("/auth")({
  validateSearch: z.object({ redirect: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Entrar | Carteirinha Dengue" },
      { name: "description", content: "Acesse sua carteirinha pessoal com e-mail ou Google para salvar testes e exames com privacidade." },
      { property: "og:title", content: "Entrar | Carteirinha Dengue" },
      { property: "og:description", content: "Acesso privado à sua carteirinha pessoal de testes e exames." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthRoute,
});

function AuthRoute() {
  const search = Route.useSearch();
  return <AuthScreen redirectTo={search.redirect} />;
}
