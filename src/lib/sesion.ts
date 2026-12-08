import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Rol = "candidato" | "empleador" | "admin";

export async function getSesion() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, rol: null as Rol | null };
  // Preferimos la función mi_rol() (no depende de las políticas de profiles);
  // si aún no existe, leemos la tabla.
  let rol: string | null = null;
  const rpc = await supabase.rpc("mi_rol");
  if (!rpc.error && rpc.data) rol = rpc.data as string;
  else {
    if (rpc.error) console.error("mi_rol", rpc.error.code, rpc.error.message);
    const { data, error } = await supabase.from("profiles").select("rol").eq("id", user.id).maybeSingle();
    if (error) console.error("profiles rol", error.code, error.message);
    rol = data?.rol ?? null;
  }
  return { supabase, user, rol: (rol ?? "candidato") as Rol };
}

/** Exige sesión y uno de los roles; el admin siempre pasa. */
export async function exigir(...roles: Rol[]) {
  const s = await getSesion();
  if (!s.user) redirect("/acceso");
  if (s.rol !== "admin" && !roles.includes(s.rol!)) redirect("/");
  return s as typeof s & { user: NonNullable<typeof s.user>; rol: Rol };
}

export async function catalogos() {
  const supabase = await createClient();
  const [puestos, zonas, especialidades, tipos] = await Promise.all([
    supabase.from("positions").select("id,slug,nombre,area").order("id"),
    supabase.from("zones").select("id,slug,nombre").order("nombre"),
    supabase.from("specialties").select("id,slug,nombre").order("nombre"),
    supabase.from("venue_types").select("id,nombre").order("id"),
  ]);
  return {
    puestos: puestos.data ?? [],
    zonas: zonas.data ?? [],
    especialidades: especialidades.data ?? [],
    tipos: tipos.data ?? [],
  };
}
