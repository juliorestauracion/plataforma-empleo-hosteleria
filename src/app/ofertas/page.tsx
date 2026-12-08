import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { CONTRATO, TURNO, euros } from "@/lib/etiquetas";
import { getSesion } from "@/lib/sesion";
import { tarjeta } from "@/lib/ui";

export default function Pagina() {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido />
    </Suspense>
  );
}

type Oferta = {
  id: string; tipo_contrato: string; turnos: string[]; horas_semana: number | null;
  salario_unidad: string; salario_bruto_min: number; salario_bruto_max: number; requisitos: string | null;
  positions: { nombre: string } | null;
  venues: { nombre: string; zones: { nombre: string } | null; venue_types: { nombre: string } | null } | null;
};

async function Contenido() {
  const { supabase, user, rol } = await getSesion();
  const { data } = await supabase
    .from("jobs")
    .select("id, tipo_contrato, turnos, horas_semana, salario_unidad, salario_bruto_min, salario_bruto_max, requisitos, positions(nombre), venues(nombre, zones(nombre), venue_types(nombre))")
    .eq("estado", "publicada")
    .order("published_at", { ascending: false })
    .limit(100);
  const ofertas = (data ?? []) as unknown as Oferta[];

  return (
    <>
      <Cabecera email={user?.email} rol={rol} />
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Ofertas en Madrid</h1>
        <p className="mt-2 opacity-80">Solo hostelería. Todas con salario visible y de locales verificados.</p>
        {!ofertas.length && <p className={`${tarjeta} mt-6`}>Todavía no hay ofertas publicadas.</p>}
        <ul className="mt-6 grid gap-3">
          {ofertas.map((o) => (
            <li key={o.id} className={tarjeta}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-bold">{o.positions?.nombre}</h2>
                <strong className="whitespace-nowrap">{euros(o.salario_bruto_min, o.salario_unidad)} a {euros(o.salario_bruto_max, o.salario_unidad)}</strong>
              </div>
              <div className="text-sm opacity-80">
                {o.venues?.nombre} · {o.venues?.venue_types?.nombre} · {o.venues?.zones?.nombre}
              </div>
              <div className="mt-1 text-sm">
                {CONTRATO[o.tipo_contrato]}{o.horas_semana ? ` · ${o.horas_semana} h/semana` : ""} · {o.turnos.map((t) => TURNO[t]).join(", ") || "Turno a convenir"}
              </div>
              {o.requisitos && <p className="mt-2 text-sm">{o.requisitos}</p>}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
