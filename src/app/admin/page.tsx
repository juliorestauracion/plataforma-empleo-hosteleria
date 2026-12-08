import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { exigir } from "@/lib/sesion";
import { tarjeta } from "@/lib/ui";
import { verificarLocal, verificarReferencia } from "./acciones";

export default function Pagina() {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido />
    </Suspense>
  );
}

type Ref = {
  id: number; local_nombre: string; referencia_verificada: boolean;
  candidates: { nombre: string } | null; positions: { nombre: string } | null;
  candidate_references: { nombre: string; telefono: string | null } | null;
};

async function Contenido() {
  const { supabase, user, rol } = await exigir("admin");
  const [{ data: locales }, { data: refs }] = await Promise.all([
    supabase.from("employers").select("id, razon_social, cif, verificado, origen, created_at, venues(nombre)").order("created_at", { ascending: false }),
    supabase
      .from("candidate_experience")
      .select("id, local_nombre, referencia_verificada, candidates(nombre), positions(nombre), candidate_references!inner(nombre, telefono)")
      .order("id", { ascending: false })
      .limit(100),
  ]);

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-extrabold">Administración</h1>

        <h2 className="mt-8 text-xl font-bold">Locales</h2>
        <ul className="mt-3 grid gap-3">
          {(locales ?? []).map((l) => (
            <li key={l.id} className={`${tarjeta} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <strong>{(l.venues as { nombre: string }[])[0]?.nombre ?? "Sin local"}</strong> · {l.razon_social} · {l.cif}
                <div className="text-sm opacity-80">{l.origen === "consultoria" ? "Viene de la consultoría" : "Alta orgánica"} · {l.verificado ? "Verificado" : "Pendiente"}</div>
              </div>
              <form action={verificarLocal}>
                <input type="hidden" name="id" value={l.id} />
                <input type="hidden" name="valor" value={l.verificado ? "0" : "1"} />
                <button className="underline">{l.verificado ? "Quitar verificación" : "Verificar"}</button>
              </form>
            </li>
          ))}
        </ul>

        <h2 className="mt-10 text-xl font-bold">Referencias de candidatos</h2>
        <ul className="mt-3 grid gap-3">
          {((refs ?? []) as unknown as Ref[]).map((r) => (
            <li key={r.id} className={`${tarjeta} flex flex-wrap items-center justify-between gap-3`}>
              <div>
                <strong>{r.candidates?.nombre}</strong> · {r.positions?.nombre} en {r.local_nombre}
                <div className="text-sm opacity-80">
                  Referencia: {r.candidate_references?.nombre} · <span className="whitespace-nowrap">{r.candidate_references?.telefono ?? "sin teléfono"}</span>
                </div>
              </div>
              <form action={verificarReferencia}>
                <input type="hidden" name="id" value={r.id} />
                <input type="hidden" name="valor" value={r.referencia_verificada ? "0" : "1"} />
                <button className="underline">{r.referencia_verificada ? "Quitar verificación" : "Marcar verificada"}</button>
              </form>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
