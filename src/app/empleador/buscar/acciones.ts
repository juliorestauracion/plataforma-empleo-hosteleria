"use server";

import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { FiltrosSchema, MODELO, textoAFiltros, type Filtros } from "@/lib/busqueda";
import { buscarCandidatos, type Resultado } from "@/lib/buscarCandidatos";
import { catalogos, exigir } from "@/lib/sesion";

async function nombres() {
  const cat = await catalogos();
  const m: Record<string, string> = {};
  cat.puestos.forEach((p) => (m[`p:${p.slug}`] = p.nombre));
  cat.especialidades.forEach((e) => (m[`e:${e.slug}`] = e.nombre));
  cat.zonas.forEach((z) => (m[`z:${z.slug}`] = z.nombre));
  return m;
}

export type Respuesta = { filtros?: Filtros; resultados?: Resultado[]; error?: string };

export async function interpretarYBuscar(texto: string): Promise<Respuesta> {
  const { supabase, user } = await exigir("empleador");
  const t = z.string().trim().min(3).max(500).safeParse(texto);
  if (!t.success) return { error: "Escribe qué perfil buscas (entre 3 y 500 caracteres)." };
  let filtros: Filtros;
  try {
    filtros = await textoAFiltros(t.data);
  } catch (err) {
    if (err instanceof Anthropic.APIError) console.error("Claude API", err.status, err.message);
    else console.error(err);
    return { error: "El buscador no ha podido interpretar la frase. Prueba a escribirla de otra forma." };
  }
  const resultados = await buscarCandidatos(supabase, filtros, await nombres());
  await supabase.from("search_logs").insert({
    user_id: user.id, texto: t.data, filtros, criterios_rechazados: filtros.criterios_rechazados,
    n_resultados: resultados.length, modelo: MODELO,
  });
  return { filtros, resultados };
}

export async function buscarConFiltros(filtros: Filtros): Promise<Respuesta> {
  const { supabase } = await exigir("empleador");
  const f = FiltrosSchema.parse(filtros);
  return { filtros: f, resultados: await buscarCandidatos(supabase, f, await nombres()) };
}
