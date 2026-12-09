import { createFileRoute } from "@tanstack/react-router";

import { WalletHistory } from "@/components/wallet-history";

export const Route = createFileRoute("/_authenticated/carteirinha")({
  head: () => ({
    meta: [
      { title: "Minha carteirinha | Carteirinha Dengue" },
      { name: "description", content: "Veja seu apelido e o histórico privado das suas leituras de fita de dengue, do mais recente ao mais antigo." },
      { property: "og:title", content: "Minha carteirinha | Carteirinha Dengue" },
      { property: "og:description", content: "Histórico pessoal e privado de leituras colorimétricas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WalletHistory,
});
