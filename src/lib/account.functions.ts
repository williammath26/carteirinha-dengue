import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const excluirMinhaConta = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const caminhos: string[] = [];
    const limite = 100;

    for (let offset = 0; ; offset += limite) {
      const { data, error } = await supabase.storage.from("exames").list(userId, {
        limit: limite,
        offset,
        sortBy: { column: "name", order: "asc" },
      });

      if (error) throw new Error("Não foi possível localizar seus arquivos para excluí-los.");
      for (const arquivo of data) caminhos.push(`${userId}/${arquivo.name}`);
      if (data.length < limite) break;
    }

    if (caminhos.length > 0) {
      const { error } = await supabase.storage.from("exames").remove(caminhos);
      if (error) throw new Error("Não foi possível excluir os arquivos dos seus exames.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error("Não foi possível concluir a exclusão da conta. Tente novamente.");

    return { ok: true };
  });
