import { createFileRoute } from "@tanstack/react-router";

import { StripReader } from "@/components/strip-reader";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Leitor de fita | Carteirinha Dengue" },
      { name: "description", content: "Leia a cor de uma fita colorimétrica de dengue pela câmera, com calibração e histórico pessoal privado." },
      { property: "og:title", content: "Leitor de fita | Carteirinha Dengue" },
      { property: "og:description", content: "Leitura colorimétrica pela câmera em um protótipo acadêmico de carteirinha de saúde." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StripReader,
});
