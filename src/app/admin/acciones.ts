"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigir } from "@/lib/sesion";

export async function verificarLocal(form: FormData) {
  const { supabase } = await exigir("admin");
  const id = z.string().uuid().parse(form.get("id"));
  await supabase.from("employers").update({ verificado: form.get("valor") === "1" }).eq("id", id);
  revalidatePath("/admin");
}

export async function verificarReferencia(form: FormData) {
  const { supabase } = await exigir("admin");
  const id = z.coerce.number().int().parse(form.get("id"));
  await supabase.from("candidate_experience").update({ referencia_verificada: form.get("valor") === "1" }).eq("id", id);
  revalidatePath("/admin");
}
