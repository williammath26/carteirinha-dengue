import { createFileRoute } from "@tanstack/react-router";

import { ExamManager } from "@/components/exam-manager";

export const Route = createFileRoute("/_authenticated/exames")({
  head: () => ({
    meta: [
      { title: "Meus exames | Carteirinha Dengue" },
      { name: "description", content: "Envie, visualize e exclua PDFs e fotos dos seus exames em um espaço privado." },
      { property: "og:title", content: "Meus exames | Carteirinha Dengue" },
      { property: "og:description", content: "Documentos de exames pessoais em armazenamento privado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ExamManager,
});
