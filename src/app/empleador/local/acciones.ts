"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigir } from "@/lib/sesion";

const Local = z.object({
  razon_social: z.string().trim().min(2).max(120),
  cif: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{9}$/, "CIF no válido"),
  codigo_invitacion: z.string().trim().max(40).optional(),
  nombre: z.string().trim().min(2).max(120),
  venue_type_id: z.coerce.number().int().positive(),
  zone_id: z.coerce.number().int().positive(),
  cubiertos: z.coerce.number().int().min(0).max(5000).nullable(),
});

export async function guardarLocal(form: FormData) {
  const { supabase, user } = await exigir("empleador");
  const d = Local.parse({
    razon_social: form.get("razon_social"),
    cif: form.get("cif"),
    codigo_invitacion: form.get("codigo_invitacion") || undefined,
    nombre: form.get("nombre"),
    venue_type_id: form.get("venue_type_id"),
    zone_id: form.get("zone_id"),
    cubiertos: form.get("cubiertos") || null,
  });

  let { data: emp } = await supabase.from("employers").select("id").eq("owner_id", user.id).maybeSingle();
  if (emp) {
    await supabase.from("employers").update({ razon_social: d.razon_social, cif: d.cif }).eq("id", emp.id);
  } else {
    const r = await supabase.from("employers").insert({
      owner_id: user.id, razon_social: d.razon_social, cif: d.cif,
      codigo_invitacion: d.codigo_invitacion ?? null,
      origen: d.codigo_invitacion ? "consultoria" : "organico",
    }).select("id").single();
    if (r.error) throw new Error(r.error.message);
    emp = r.data;
  }

  const venueId = form.get("venue_id");
  const venue = { nombre: d.nombre, venue_type_id: d.venue_type_id, zone_id: d.zone_id, cubiertos: d.cubiertos };
  const r = venueId
    ? await supabase.from("venues").update(venue).eq("id", String(venueId))
    : await supabase.from("venues").insert({ ...venue, employer_id: emp.id });
  if (r.error) throw new Error(r.error.message);

  // Quien da de alta un local pasa a ser empleador (el admin conserva su rol).
  revalidatePath("/empleador/local");
  redirect("/empleador/local?guardado=1");
}
