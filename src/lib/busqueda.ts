import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CONTRATOS, ESPECIALIDADES, IDIOMAS, PUESTOS, TURNOS, ZONAS } from "./catalogo";

// La IA solo traduce la frase del local a filtros del catálogo.
// Nunca recibe datos de candidatos ni puntúa a nadie (AI Act / RGPD).
export const FiltrosSchema = z.object({
  puesto: z.enum(PUESTOS).nullable(),
  experiencia_min_anios: z.number().int().min(0).max(40).nullable(),
  especialidad: z.enum(ESPECIALIDADES).nullable(),
  zonas: z.array(z.enum(ZONAS)),
  turnos: z.array(z.enum(TURNOS)),
  idiomas: z.array(z.enum(IDIOMAS)),
  contrato: z.enum(CONTRATOS).nullable(),
  carnet_manipulador: z.boolean().nullable(),
  criterios_rechazados: z.array(z.string()),
});
export type Filtros = z.infer<typeof FiltrosSchema>;

const SYSTEM = `Traduces peticiones de restaurantes de Madrid que buscan personal a filtros estructurados.
Reglas:
- Usa solo los valores permitidos del esquema. Si algo no encaja en ningún valor, déjalo en null o en una lista vacía.
- No inventes requisitos que la frase no dice.
- Si la frase pide filtrar por edad, sexo, origen, nacionalidad, religión, estado civil, hijos, aspecto físico, salud u otra característica personal protegida, no lo conviertas en filtro: copia esas palabras en criterios_rechazados.
- "finde" o "fines de semana" es el turno fin_de_semana; "extras" es el contrato extra.
- Las zonas son distritos de Madrid; un barrio se asigna a su distrito (Malasaña y Lavapiés: centro).`;

// Decidido por Julio el 8-dic-2026: Haiku 5.5 (tarea simple sobre un catálogo cerrado).
export const MODELO = process.env.CLAUDE_MODEL || "claude-haiku-5-5";
// Haiku no admite fallback en el servidor; los modelos mayores sí.
const CON_FALLBACK = !MODELO.startsWith("claude-haiku");

const client = new Anthropic();

export async function textoAFiltros(texto: string): Promise<Filtros> {
  const response = await client.beta.messages.parse({
    model: MODELO,
    max_tokens: 4000,
    ...(CON_FALLBACK ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    output_config: { effort: "low", format: betaZodOutputFormat(FiltrosSchema) },
    system: SYSTEM,
    messages: [{ role: "user", content: texto }],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("No se pudo interpretar la búsqueda");
  }
  return response.parsed_output;
}
