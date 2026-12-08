"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Filtros } from "@/lib/busqueda";
import { CONTRATO, IDIOMA, TURNO } from "@/lib/etiquetas";
import { boton, tarjeta } from "@/lib/ui";
import { buscarConFiltros, interpretarYBuscar, type Respuesta } from "./acciones";

const EJEMPLOS = [
  "cocinero con 3 años en cocina mediterránea, Chamberí, turno de noche",
  "camarero con inglés para fines de semana, extra",
  "ayudante de cocina por la mañana con carnet de manipulador",
];

type Chip = { etiqueta: string; valor: string; quitar: (f: Filtros) => Filtros };

function chips(f: Filtros, n: Record<string, string>): Chip[] {
  const c: Chip[] = [];
  if (f.puesto) c.push({ etiqueta: "Puesto", valor: n[`p:${f.puesto}`] ?? f.puesto, quitar: (x) => ({ ...x, puesto: null }) });
  if (f.experiencia_min_anios != null)
    c.push({ etiqueta: "Experiencia", valor: `${f.experiencia_min_anios}+ años`, quitar: (x) => ({ ...x, experiencia_min_anios: null }) });
  if (f.especialidad) c.push({ etiqueta: "Cocina", valor: n[`e:${f.especialidad}`] ?? f.especialidad, quitar: (x) => ({ ...x, especialidad: null }) });
  f.zonas.forEach((z) => c.push({ etiqueta: "Zona", valor: n[`z:${z}`] ?? z, quitar: (x) => ({ ...x, zonas: x.zonas.filter((v) => v !== z) }) }));
  f.turnos.forEach((t) => c.push({ etiqueta: "Turno", valor: TURNO[t], quitar: (x) => ({ ...x, turnos: x.turnos.filter((v) => v !== t) }) }));
  f.idiomas.forEach((i) => c.push({ etiqueta: "Idioma", valor: IDIOMA[i], quitar: (x) => ({ ...x, idiomas: x.idiomas.filter((v) => v !== i) }) }));
  if (f.contrato) c.push({ etiqueta: "Contrato", valor: CONTRATO[f.contrato], quitar: (x) => ({ ...x, contrato: null }) });
  if (f.carnet_manipulador) c.push({ etiqueta: "Carnet", valor: "Manipulador", quitar: (x) => ({ ...x, carnet_manipulador: null }) });
  return c;
}

const actividad = (iso: string) => {
  const d = Math.floor((Date.now() - Date.parse(iso)) / 864e5);
  return d <= 0 ? "activo hoy" : d === 1 ? "activo ayer" : `activo hace ${d} días`;
};

export default function Buscador({ nombres }: { nombres: Record<string, string> }) {
  const [texto, setTexto] = useState(EJEMPLOS[0]);
  const [r, setR] = useState<Respuesta>({});
  const [pendiente, start] = useTransition();

  const buscar = (t: string) => start(async () => setR(await interpretarYBuscar(t)));
  const quitar = (ch: Chip) => r.filtros && start(async () => setR(await buscarConFiltros(ch.quitar(r.filtros!))));
  const lista = r.filtros ? chips(r.filtros, nombres) : [];
  const total = lista.length;

  return (
    <div className="mt-6">
      <form onSubmit={(e) => { e.preventDefault(); buscar(texto); }} className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <textarea
          id="busqueda"
          aria-label="Describe el perfil que buscas"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); buscar(texto); } }}
          rows={2}
          className="min-h-14 rounded-xl border-2 border-vino bg-transparent px-4 py-3 text-base"
        />
        <button disabled={pendiente} className={boton}>{pendiente ? "Buscando…" : "Buscar"}</button>
      </form>
      <div className="mt-2 flex flex-wrap gap-2 text-sm opacity-80">
        Prueba:
        {EJEMPLOS.map((e) => (
          <button key={e} type="button" onClick={() => { setTexto(e); buscar(e); }} className="rounded-full border border-dashed border-current/40 px-3 py-1">
            {e}
          </button>
        ))}
      </div>

      {r.error && <p className="mt-4 rounded-lg bg-red-600/15 p-3 text-sm">{r.error}</p>}

      {r.filtros && (
        <div className="mt-6 rounded-xl border-t-4 border-dashed border-current/20 bg-current/5 p-4">
          <h2 className="font-bold">Así hemos entendido tu búsqueda</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {lista.length ? lista.map((ch) => (
              <span key={ch.etiqueta + ch.valor} className="inline-flex items-center gap-1 rounded-lg border-2 border-vino px-3 py-1 text-sm">
                <b className="text-vino dark:text-white">{ch.etiqueta}</b> {ch.valor}
                <button type="button" aria-label={`Quitar ${ch.valor}`} onClick={() => quitar(ch)} className="ml-1 min-h-7 min-w-7 opacity-70">×</button>
              </span>
            )) : <span className="text-sm opacity-80">Sin filtros: se muestran todos los perfiles visibles.</span>}
          </div>
          {r.filtros.criterios_rechazados.length > 0 && (
            <p className="mt-3 rounded-lg bg-red-600/15 p-3 text-sm">
              Hemos ignorado «{r.filtros.criterios_rechazados.join(", ")}»: no se puede filtrar por edad, sexo, origen ni otras características personales.
            </p>
          )}
        </div>
      )}

      {r.resultados && (
        <section className="mt-6">
          <p className="text-sm opacity-80">
            {r.resultados.length} perfiles. Orden: criterios que cumple y, a igualdad, actividad más reciente.
          </p>
          {!r.resultados.length && (
            <p className={`${tarjeta} mt-3`}>Nadie encaja con el puesto. Quita algún filtro o publica una oferta para que te encuentren.</p>
          )}
          <ul className="mt-3 grid gap-3">
            {r.resultados.map((c) => (
              <li key={c.id}>
                <Link href={`/empleador/candidato/${c.id}`} className={`${tarjeta} block hover:border-vino`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <strong className="text-lg">{c.nombre}</strong>
                    <span className="text-sm opacity-70">{actividad(c.ultimaActividad)}</span>
                  </div>
                  <div className="text-sm opacity-80">
                    {[c.puestoPrincipal, c.aniosPuesto ? `${c.aniosPuesto} años` : null, c.zona].filter(Boolean).join(" · ")}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {total > 0 && <span className="rounded bg-current/10 px-2 py-1">Cumple {c.cumple.length} de {total}</span>}
                    {c.noCumple.map((n) => <span key={n.clave} className="rounded bg-red-600/15 px-2 py-1">No: {n.texto}</span>)}
                    {c.referencias > 0 && (
                      <span className="rounded border border-amber-500 bg-amber-400/20 px-2 py-1">
                        {c.referencias} referencia{c.referencias > 1 ? "s" : ""} verificada{c.referencias > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
