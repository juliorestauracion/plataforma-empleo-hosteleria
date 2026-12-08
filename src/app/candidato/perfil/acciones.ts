"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { IDIOMAS, TURNOS, CONTRATOS } from "@/lib/catalogo";
import { exigir } from "@/lib/sesion";

const Perfil = z.object({
  nombre: z.string().trim().min(2).max(80),
  telefono: z.string().trim().max(20).optional(),
  zone_id: z.coerce.number().int().positive().nullable(),
  turnos: z.array(z.enum(TURNOS)),
  tipos_contrato: z.array(z.enum(CONTRATOS)),
  idiomas: z.array(z.enum(IDIOMAS)),
  disponible_desde: z.string().optional(),
  carnet_manipulador: z.boolean(),
  visible: z.boolean(),
});

export async function guardarPerfil(form: FormData) {
  const { supabase, user } = await exigir("candidato");
  const p = Perfil.parse({
    nombre: form.get("nombre"),
    telefono: form.get("telefono") || undefined,
    zone_id: form.get("zone_id") || null,
    turnos: form.getAll("turnos"),
    tipos_contrato: form.getAll("tipos_contrato"),
    idiomas: form.getAll("idiomas"),
    disponible_desde: form.get("disponible_desde") || undefined,
    carnet_manipulador: form.get("carnet_manipulador") === "on",
    visible: form.get("visible") === "on",
  });

  const { data: actual } = await supabase
    .from("candidates").select("visible, visible_consent_at").eq("profile_id", user.id).maybeSingle();

  const { error } = await supabase.from("candidates").upsert({
    profile_id: user.id,
    nombre: p.nombre,
    zone_id: p.zone_id,
    turnos: p.turnos,
    tipos_contrato: p.tipos_contrato,
    idiomas: p.idiomas,
    disponible_desde: p.disponible_desde || null,
    carnet_manipulador: p.carnet_manipulador,
    visible: p.visible,
    // Fecha del consentimiento para ser visible (RGPD): se registra al activarlo.
    visible_consent_at: p.visible ? (actual?.visible ? actual.visible_consent_at : new Date().toISOString()) : null,
    ultima_actividad: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  if (p.telefono !== undefined) await supabase.from("profiles").update({ telefono: p.telefono }).eq("id", user.id);

  revalidatePath("/candidato/perfil");
  redirect("/candidato/perfil?guardado=1");
}

const Experiencia = z.object({
  local_nombre: z.string().trim().min(2).max(120),
  position_id: z.coerce.number().int().positive(),
  specialty_id: z.coerce.number().int().positive().nullable(),
  venue_type_id: z.coerce.number().int().positive().nullable(),
  desde: z.string().regex(/^\d{4}-\d{2}$/),
  hasta: z.string().regex(/^\d{4}-\d{2}$/).nullable(),
  ref_nombre: z.string().trim().max(80).optional(),
  ref_telefono: z.string().trim().max(20).optional(),
});

export async function anadirExperiencia(form: FormData) {
  const { supabase, user } = await exigir("candidato");
  const e = Experiencia.parse({
    local_nombre: form.get("local_nombre"),
    position_id: form.get("position_id"),
    specialty_id: form.get("specialty_id") || null,
    venue_type_id: form.get("venue_type_id") || null,
    desde: form.get("desde"),
    hasta: form.get("hasta") || null,
    ref_nombre: form.get("ref_nombre") || undefined,
    ref_telefono: form.get("ref_telefono") || undefined,
  });
  const { data, error } = await supabase.from("candidate_experience").insert({
    candidate_id: user.id,
    local_nombre: e.local_nombre,
    position_id: e.position_id,
    specialty_id: e.specialty_id,
    venue_type_id: e.venue_type_id,
    desde: `${e.desde}-01`,
    hasta: e.hasta ? `${e.hasta}-01` : null,
  }).select("id").single();
  if (error) throw new Error(error.message);
  if (e.ref_nombre) {
    await supabase.from("candidate_references").insert({
      experience_id: data.id, nombre: e.ref_nombre, telefono: e.ref_telefono ?? null,
    });
  }
  revalidatePath("/candidato/perfil");
  redirect("/candidato/perfil#experiencia");
}

export async function borrarExperiencia(form: FormData) {
  const { supabase, user } = await exigir("candidato");
  const id = z.coerce.number().int().parse(form.get("id"));
  await supabase.from("candidate_experience").delete().eq("id", id).eq("candidate_id", user.id);
  revalidatePath("/candidato/perfil");
}
