import type { SupabaseClient } from "@supabase/supabase-js";
import type { Filtros } from "./busqueda";
import { IDIOMA, TURNO, CONTRATO } from "./etiquetas";

export type Criterio = { clave: string; texto: string };
export type Resultado = {
  id: string;
  nombre: string;
  zona: string | null;
  puestoPrincipal: string | null;
  aniosPuesto: number;
  referencias: number;
  ultimaActividad: string;
  cumple: Criterio[];
  noCumple: Criterio[];
};

type Exp = {
  position_id: number; specialty_id: number | null; desde: string; hasta: string | null;
  referencia_verificada: boolean; positions: { slug: string; nombre: string } | null;
  specialties: { slug: string } | null;
};
type Cand = {
  profile_id: string; nombre: string; turnos: string[]; tipos_contrato: string[]; idiomas: string[];
  carnet_manipulador: boolean; ultima_actividad: string;
  zones: { slug: string; nombre: string } | null; candidate_experience: Exp[];
};

const anios = (e: Exp) => {
  const fin = e.hasta ? Date.parse(e.hasta) : Date.now();
  return Math.max(0, (fin - Date.parse(e.desde)) / (365.25 * 864e5));
};

/**
 * Filtra perfiles visibles con criterios explícitos. El puesto es obligatorio si se pide;
 * el resto se cuenta y se muestra (cumple / no cumple). Orden: criterios cumplidos y,
 * a igualdad, actividad más reciente. Sin puntuación de IA.
 */
export async function buscarCandidatos(supabase: SupabaseClient, f: Filtros, nombres: Record<string, string>) {
  const { data, error } = await supabase
    .from("candidates")
    .select("profile_id, nombre, turnos, tipos_contrato, idiomas, carnet_manipulador, ultima_actividad, zones(slug, nombre), candidate_experience(position_id, specialty_id, desde, hasta, referencia_verificada, positions(slug, nombre), specialties(slug))")
    .eq("visible", true)
    .limit(500);
  if (error) throw new Error(error.message);

  const resultados: Resultado[] = [];
  for (const c of (data ?? []) as unknown as Cand[]) {
    const exps = c.candidate_experience ?? [];
    const enPuesto = f.puesto ? exps.filter((e) => e.positions?.slug === f.puesto) : exps;
    if (f.puesto && !enPuesto.length) continue;

    const total = enPuesto.reduce((s, e) => s + anios(e), 0);
    const cumple: Criterio[] = [];
    const noCumple: Criterio[] = [];
    const evalua = (ok: boolean, clave: string, texto: string) => (ok ? cumple : noCumple).push({ clave, texto });

    if (f.puesto) cumple.push({ clave: "puesto", texto: nombres[`p:${f.puesto}`] ?? f.puesto });
    if (f.experiencia_min_anios != null)
      evalua(total >= f.experiencia_min_anios, "experiencia", `${f.experiencia_min_anios}+ años`);
    if (f.especialidad)
      evalua(exps.some((e) => e.specialties?.slug === f.especialidad), "especialidad", nombres[`e:${f.especialidad}`] ?? f.especialidad);
    if (f.zonas.length)
      evalua(!!c.zones && f.zonas.includes(c.zones.slug as never), "zona", f.zonas.map((z) => nombres[`z:${z}`] ?? z).join(" o "));
    for (const t of f.turnos) evalua(c.turnos.includes(t), `turno:${t}`, TURNO[t]);
    for (const i of f.idiomas) evalua(c.idiomas.includes(i), `idioma:${i}`, IDIOMA[i]);
    if (f.contrato) evalua(c.tipos_contrato.includes(f.contrato), "contrato", CONTRATO[f.contrato]);
    if (f.carnet_manipulador) evalua(c.carnet_manipulador, "carnet", "Carnet de manipulador");

    const principal = [...exps].sort((a, b) => anios(b) - anios(a))[0];
    resultados.push({
      id: c.profile_id,
      nombre: c.nombre,
      zona: c.zones?.nombre ?? null,
      puestoPrincipal: (f.puesto ? enPuesto[0] : principal)?.positions?.nombre ?? null,
      aniosPuesto: Math.round(total * 10) / 10,
      referencias: exps.filter((e) => e.referencia_verificada).length,
      ultimaActividad: c.ultima_actividad,
      cumple,
      noCumple,
    });
  }
  resultados.sort((a, b) => b.cumple.length - a.cumple.length || b.ultimaActividad.localeCompare(a.ultimaActividad));
  return resultados;
}
