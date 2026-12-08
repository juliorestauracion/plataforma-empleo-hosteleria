import Link from "next/link";
import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { CONTRATOS, TURNOS } from "@/lib/catalogo";
import { CONTRATO, TURNO, euros } from "@/lib/etiquetas";
import { catalogos, exigir } from "@/lib/sesion";
import { boton, chip, input, label, tarjeta } from "@/lib/ui";
import { cambiarEstado, crearOferta } from "./acciones";

export default function Pagina({ searchParams }: PageProps<"/empleador/ofertas">) {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

type Oferta = {
  id: string; estado: string; tipo_contrato: string; turnos: string[];
  salario_unidad: string; salario_bruto_min: number; salario_bruto_max: number;
  positions: { nombre: string } | null; venues: { nombre: string } | null;
};

async function Contenido({ searchParams }: { searchParams: PageProps<"/empleador/ofertas">["searchParams"] }) {
  const { supabase, user, rol } = await exigir("empleador");
  const sp = await searchParams;
  const [{ data: emp }, cat] = await Promise.all([
    supabase.from("employers").select("id, verificado, venues(id, nombre)").eq("owner_id", user.id).maybeSingle(),
    catalogos(),
  ]);
  const venues = (emp?.venues ?? []) as { id: string; nombre: string }[];
  const { data: ofertas } = venues.length
    ? await supabase
        .from("jobs")
        .select("id, estado, tipo_contrato, turnos, salario_unidad, salario_bruto_min, salario_bruto_max, positions(nombre), venues(nombre)")
        .in("venue_id", venues.map((v) => v.id))
        .order("created_at", { ascending: false })
    : { data: [] };

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mis ofertas</h1>
        {!venues.length ? (
          <p className={`${tarjeta} mt-6`}>
            Primero da de alta tu local. <Link href="/empleador/local" className="underline">Ir a Mi local</Link>
          </p>
        ) : (
          <>
            {sp.publicada && <p className="mt-4 rounded-lg bg-green-600/15 p-3 text-sm">Oferta publicada.</p>}
            {!emp?.verificado && (
              <p className={`${tarjeta} mt-4 text-sm`}>Tu local está pendiente de verificación: las ofertas no serán visibles hasta entonces.</p>
            )}
            <ul className="mt-6 grid gap-3">
              {((ofertas ?? []) as unknown as Oferta[]).map((o) => (
                <li key={o.id} className={`${tarjeta} flex flex-wrap items-center justify-between gap-3`}>
                  <div>
                    <strong>{o.positions?.nombre}</strong> · {o.venues?.nombre}
                    <div className="text-sm opacity-80">
                      {CONTRATO[o.tipo_contrato]} · {o.turnos.map((t) => TURNO[t]).join(", ") || "Turno a convenir"} ·{" "}
                      <span className="whitespace-nowrap">{euros(o.salario_bruto_min, o.salario_unidad)} a {euros(o.salario_bruto_max, o.salario_unidad)}</span>
                    </div>
                  </div>
                  <form action={cambiarEstado} className="flex items-center gap-3 text-sm">
                    <span className="opacity-80">{o.estado === "publicada" ? "Publicada" : "Cerrada"}</span>
                    <input type="hidden" name="id" value={o.id} />
                    <input type="hidden" name="estado" value={o.estado === "publicada" ? "cerrada" : "publicada"} />
                    <button className="underline">{o.estado === "publicada" ? "Cerrar" : "Reabrir"}</button>
                  </form>
                </li>
              ))}
            </ul>

            <form action={crearOferta} className={`${tarjeta} mt-10 grid gap-5`}>
              <h2 className="text-2xl font-bold">Nueva oferta</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {venues.length > 1 ? (
                  <label className={label}>Local
                    <select name="venue_id" className={input}>{venues.map((v) => <option key={v.id} value={v.id}>{v.nombre}</option>)}</select>
                  </label>
                ) : (
                  <input type="hidden" name="venue_id" value={venues[0].id} />
                )}
                <label className={label}>Puesto
                  <select name="position_id" required className={input}>
                    {cat.puestos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </label>
                <label className={label}>Tipo de cocina
                  <select name="specialty_id" className={input}>
                    <option value="">No aplica</option>
                    {cat.especialidades.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </label>
                <label className={label}>Contrato
                  <select name="tipo_contrato" className={input}>
                    {CONTRATOS.map((c) => <option key={c} value={c}>{CONTRATO[c]}</option>)}
                  </select>
                </label>
                <label className={label}>Horas por semana
                  <input name="horas_semana" type="number" min="1" max="40" defaultValue="40" className={input} />
                </label>
              </div>
              <fieldset>
                <legend className="mb-2 font-medium">Turnos</legend>
                <div className="flex flex-wrap gap-2">
                  {TURNOS.map((t) => (
                    <label key={t} className={chip}><input type="checkbox" name="turnos" value={t} className="sr-only" />{TURNO[t]}</label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className={label}>Salario en
                  <select name="salario_unidad" className={input}>
                    <option value="anual">€ brutos al año</option>
                    <option value="hora">€ brutos por hora</option>
                  </select>
                </label>
                <label className={label}>Mínimo
                  <input name="salario_bruto_min" type="number" step="0.01" min="1" required className={input} />
                </label>
                <label className={label}>Máximo
                  <input name="salario_bruto_max" type="number" step="0.01" min="1" required className={input} />
                </label>
              </div>
              <label className={label}>Requisitos clave
                <input name="requisitos" placeholder="2 años en cocina mediterránea, carnet de manipulador" className={input} />
              </label>
              <label className={label}>Descripción
                <textarea name="descripcion" rows={5} className={`${input} py-2`} />
              </label>
              <div><button className={boton}>Publicar oferta</button></div>
            </form>
          </>
        )}
      </main>
    </>
  );
}
