"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CONTRATOS, TURNOS } from "@/lib/catalogo";
import { exigir } from "@/lib/sesion";

const Oferta = z.object({
  venue_id: z.string().uuid(),
  position_id: z.coerce.number().int().positive(),
  specialty_id: z.coerce.number().int().positive().nullable(),
  tipo_contrato: z.enum(CONTRATOS),
  horas_semana: z.coerce.number().int().min(1).max(40).nullable(),
  turnos: z.array(z.enum(TURNOS)),
  salario_unidad: z.enum(["anual", "hora"]),
  salario_bruto_min: z.coerce.number().positive(),
  salario_bruto_max: z.coerce.number().positive(),
  requisitos: z.string().trim().max(500).optional(),
  descripcion: z.string().trim().max(3000).optional(),
}).refine((o) => o.salario_bruto_max >= o.salario_bruto_min, "El máximo debe ser mayor o igual que el mínimo");

export async function crearOferta(form: FormData) {
  const { supabase } = await exigir("empleador");
  const o = Oferta.parse({
    venue_id: form.get("venue_id"),
    position_id: form.get("position_id"),
    specialty_id: form.get("specialty_id") || null,
    tipo_contrato: form.get("tipo_contrato"),
    horas_semana: form.get("horas_semana") || null,
    turnos: form.getAll("turnos"),
    salario_unidad: form.get("salario_unidad"),
    salario_bruto_min: form.get("salario_bruto_min"),
    salario_bruto_max: form.get("salario_bruto_max"),
    requisitos: form.get("requisitos") || undefined,
    descripcion: form.get("descripcion") || undefined,
  });
  const { error } = await supabase.from("jobs").insert({
    ...o, estado: "publicada", published_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  revalidatePath("/empleador/ofertas");
  redirect("/empleador/ofertas?publicada=1");
}

export async function cambiarEstado(form: FormData) {
  const { supabase } = await exigir("empleador");
  const id = z.string().uuid().parse(form.get("id"));
  const estado = z.enum(["publicada", "cerrada"]).parse(form.get("estado"));
  await supabase.from("jobs").update({ estado }).eq("id", id);
  revalidatePath("/empleador/ofertas");
}
