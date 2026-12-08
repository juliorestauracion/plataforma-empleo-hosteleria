import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { CONTRATO, IDIOMA, TURNO } from "@/lib/etiquetas";
import { exigir } from "@/lib/sesion";
import { tarjeta } from "@/lib/ui";

type P = PageProps<"/empleador/candidato/[id]">;

export default function Pagina({ params }: P) {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido params={params} />
    </Suspense>
  );
}

type Exp = {
  id: number; local_nombre: string; desde: string; hasta: string | null; referencia_verificada: boolean;
  positions: { nombre: string } | null; specialties: { nombre: string } | null; venue_types: { nombre: string } | null;
};

const mes = (d: string) => {
  const [y, m] = d.split("-");
  return `${["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"].at(Number(m) - 1)} ${y}`;
};

async function Contenido({ params }: { params: P["params"] }) {
  const { supabase, user, rol } = await exigir("empleador");
  const { id } = await params;
  const { data: c } = await supabase
    .from("candidates")
    .select("profile_id, nombre, turnos, tipos_contrato, idiomas, carnet_manipulador, disponible_desde, ultima_actividad, zones(nombre), candidate_experience(id, local_nombre, desde, hasta, referencia_verificada, positions(nombre), specialties(nombre), venue_types(nombre))")
    .eq("profile_id", id)
    .eq("visible", true)
    .maybeSingle();
  if (!c) notFound();
  const exps = ((c.candidate_experience ?? []) as unknown as Exp[]).sort((a, b) => b.desde.localeCompare(a.desde));
  const refs = exps.filter((e) => e.referencia_verificada).length;
  const zona = (c.zones as unknown as { nombre: string } | null)?.nombre;

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <Link href="/empleador/buscar" className="text-sm underline opacity-80">Volver a la búsqueda</Link>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{c.nombre}</h1>
        <p className="mt-1 opacity-80">{[exps[0]?.positions?.nombre, zona].filter(Boolean).join(" · ")}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm">
          {refs > 0
            ? <span className="rounded border border-amber-500 bg-amber-400/20 px-2 py-1">{refs} referencia{refs > 1 ? "s" : ""} verificada{refs > 1 ? "s" : ""} por llamada</span>
            : <span className="rounded bg-current/10 px-2 py-1">Sin referencias verificadas aún</span>}
        </div>

        <h2 className="mt-8 text-xl font-bold">Experiencia</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="opacity-70"><tr><th className="py-2 pr-4">Local</th><th className="py-2 pr-4">Puesto</th><th className="py-2 pr-4">Periodo</th><th className="py-2">Referencia</th></tr></thead>
            <tbody>
              {exps.map((e) => (
                <tr key={e.id} className="border-t border-current/15 align-top">
                  <td className="py-2 pr-4">{e.local_nombre}<div className="opacity-70">{[e.venue_types?.nombre, e.specialties?.nombre].filter(Boolean).join(" · ")}</div></td>
                  <td className="py-2 pr-4">{e.positions?.nombre}</td>
                  <td className="whitespace-nowrap py-2 pr-4">{mes(e.desde)} a {e.hasta ? mes(e.hasta) : "hoy"}</td>
                  <td className="py-2">{e.referencia_verificada ? "Verificada" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className={`${tarjeta} mt-8 grid gap-3 sm:grid-cols-2`}>
          <Dato t="Turnos" v={c.turnos.map((x: string) => TURNO[x]).join(", ") || "Sin indicar"} />
          <Dato t="Contrato" v={c.tipos_contrato.map((x: string) => CONTRATO[x]).join(", ") || "Sin indicar"} />
          <Dato t="Idiomas" v={["Español", ...c.idiomas.map((x: string) => IDIOMA[x])].join(", ")} />
          <Dato t="Carnet de manipulador" v={c.carnet_manipulador ? "Sí" : "No"} />
          <Dato t="Disponible desde" v={c.disponible_desde ? new Date(c.disponible_desde).toLocaleDateString("es-ES") : "Ya"} />
        </dl>
        <p className="mt-6 text-sm opacity-80">El teléfono y el email se muestran cuando la persona responde a tu mensaje. El contacto llega en la próxima versión.</p>
      </main>
    </>
  );
}

function Dato({ t, v }: { t: string; v: string }) {
  return <div><dt className="text-sm opacity-70">{t}</dt><dd>{v}</dd></div>;
}
