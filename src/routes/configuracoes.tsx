import { createFileRoute } from "@tanstack/react-router";

import { SettingsPanel } from "@/components/settings-panel";

export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações | Carteirinha Dengue" },
      { name: "description", content: "Altere o tema, saiba como instalar o aplicativo e controle sua conta e seus dados pessoais." },
      { property: "og:title", content: "Configurações | Carteirinha Dengue" },
      { property: "og:description", content: "Preferências, instalação e privacidade da sua carteirinha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPanel,
});
