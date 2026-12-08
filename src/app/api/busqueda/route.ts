import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import { z } from "zod";
import { MODELO, textoAFiltros } from "@/lib/busqueda";
import { createClient } from "@/lib/supabase/server";

const Body = z.object({ texto: z.string().trim().min(3).max(500) });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión" }, { status: 401 });

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Texto no válido" }, { status: 400 });

  try {
    const filtros = await textoAFiltros(body.data.texto);
    await supabase.from("search_logs").insert({
      user_id: user.id,
      texto: body.data.texto,
      filtros,
      criterios_rechazados: filtros.criterios_rechazados,
      modelo: MODELO,
    });
    return NextResponse.json({ filtros });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: "Demasiadas búsquedas, prueba en un minuto" }, { status: 429 });
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API", err.status, err.message);
      return NextResponse.json({ error: "El buscador no está disponible" }, { status: 502 });
    }
    console.error(err);
    return NextResponse.json({ error: "No se pudo interpretar la búsqueda" }, { status: 422 });
  }
}
