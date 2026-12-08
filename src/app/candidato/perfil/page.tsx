import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { CONTRATOS, IDIOMAS, TURNOS } from "@/lib/catalogo";
import { CONTRATO, IDIOMA, TURNO } from "@/lib/etiquetas";
import { catalogos, exigir } from "@/lib/sesion";
import { boton, chip, input, label, tarjeta } from "@/lib/ui";
import { anadirExperiencia, borrarExperiencia, guardarPerfil } from "./acciones";

export default function Pagina({ searchParams }: PageProps<"/candidato/perfil">) {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/candidato/perfil">["searchParams"] }) {
  const { supabase, user, rol } = await exigir("candidato");
  const sp = await searchParams;
  const [{ data: c }, { data: perfil }, { data: exps }, cat] = await Promise.all([
    supabase.from("candidates").select("*").eq("profile_id", user.id).maybeSingle(),
    supabase.from("profiles").select("telefono").eq("id", user.id).single(),
    supabase
      .from("candidate_experience")
      .select("id, local_nombre, desde, hasta, referencia_verificada, positions(nombre), candidate_references(nombre)")
      .eq("candidate_id", user.id)
      .order("desde", { ascending: false }),
    catalogos(),
  ]);
  const marcado = (lista: string[] | undefined, v: string) => lista?.includes(v) ?? false;

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mi perfil</h1>
        <p className="mt-2 opacity-80">Lo que pongas aquí es lo que verán los locales verificados si haces tu perfil visible.</p>
        {sp.guardado && <p className="mt-4 rounded-lg bg-green-600/15 p-3 text-sm">Perfil guardado.</p>}

        <form action={guardarPerfil} className="mt-8 grid gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Nombre y primer apellido
              <input name="nombre" required defaultValue={c?.nombre ?? ""} className={input} />
            </label>
            <label className={label}>Teléfono <span className="text-sm font-normal opacity-70">(solo lo ve el local cuando habláis)</span>
              <input name="telefono" type="tel" defaultValue={perfil?.telefono ?? ""} className={input} />
            </label>
            <label className={label}>Zona donde prefieres trabajar
              <select name="zone_id" defaultValue={c?.zone_id ?? ""} className={input}>
                <option value="">Cualquiera</option>
                {cat.zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
              </select>
            </label>
            <label className={label}>Disponible desde
              <input name="disponible_desde" type="date" defaultValue={c?.disponible_desde ?? ""} className={input} />
            </label>
          </div>

          <Grupo titulo="Turnos que puedes hacer">
            {TURNOS.map((t) => (
              <label key={t} className={chip}><input type="checkbox" name="turnos" value={t} defaultChecked={marcado(c?.turnos, t)} className="sr-only" />{TURNO[t]}</label>
            ))}
          </Grupo>
          <Grupo titulo="Tipo de contrato que buscas">
            {CONTRATOS.map((t) => (
              <label key={t} className={chip}><input type="checkbox" name="tipos_contrato" value={t} defaultChecked={marcado(c?.tipos_contrato, t)} className="sr-only" />{CONTRATO[t]}</label>
            ))}
          </Grupo>
          <Grupo titulo="Idiomas (además del español)">
            {IDIOMAS.map((t) => (
              <label key={t} className={chip}><input type="checkbox" name="idiomas" value={t} defaultChecked={marcado(c?.idiomas, t)} className="sr-only" />{IDIOMA[t]}</label>
            ))}
          </Grupo>

          <label className="flex items-start gap-3">
            <input type="checkbox" name="carnet_manipulador" defaultChecked={c?.carnet_manipulador ?? false} className="mt-1 size-5" />
            Tengo carnet de manipulador de alimentos
          </label>
          <label className={`${tarjeta} flex items-start gap-3`}>
            <input type="checkbox" name="visible" defaultChecked={c?.visible ?? false} className="mt-1 size-5" />
            <span>
              <strong>Quiero que los locales verificados puedan encontrar mi perfil.</strong>
              <span className="block text-sm opacity-80">Puedes desactivarlo cuando quieras. Si no lo activas, solo te verán los locales a cuyas ofertas te apuntes.</span>
            </span>
          </label>
          <div><button className={boton}>Guardar perfil</button></div>
        </form>

        <section id="experiencia" className="mt-14">
          <h2 className="text-2xl font-bold">Experiencia</h2>
          {!c && <p className="mt-2 text-sm opacity-80">Guarda primero tu perfil para añadir experiencia.</p>}
          <ul className="mt-4 grid gap-3">
            {(exps ?? []).map((e) => (
              <li key={e.id} className={`${tarjeta} flex items-start justify-between gap-4`}>
                <div>
                  <strong>{(e.positions as unknown as { nombre: string } | null)?.nombre}</strong> · {e.local_nombre}
                  <div className="text-sm opacity-80">
                    {e.desde.slice(0, 7)} a {e.hasta ? e.hasta.slice(0, 7) : "actualidad"}
                    {" · "}
                    {e.referencia_verificada
                      ? "Referencia verificada"
                      : (e.candidate_references as unknown as { nombre: string } | null)
                        ? "Referencia pendiente de verificar"
                        : "Sin referencia"}
                  </div>
                </div>
                <form action={borrarExperiencia}>
                  <input type="hidden" name="id" value={e.id} />
                  <button className="text-sm underline opacity-80">Quitar</button>
                </form>
              </li>
            ))}
          </ul>

          {c && (
            <form action={anadirExperiencia} className={`${tarjeta} mt-6 grid gap-4`}>
              <h3 className="text-lg font-bold">Añadir un trabajo</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={label}>Nombre del local
                  <input name="local_nombre" required className={input} />
                </label>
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
                <label className={label}>Tipo de local
                  <select name="venue_type_id" className={input}>
                    <option value="">Sin indicar</option>
                    {cat.tipos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                  </select>
                </label>
                <label className={label}>Desde (mes y año)
                  <input name="desde" type="month" required className={input} />
                </label>
                <label className={label}>Hasta <span className="text-sm font-normal opacity-70">(vacío si sigues)</span>
                  <input name="hasta" type="month" className={input} />
                </label>
                <label className={label}>Persona de referencia <span className="text-sm font-normal opacity-70">(opcional)</span>
                  <input name="ref_nombre" placeholder="Encargado o jefe de cocina" className={input} />
                </label>
                <label className={label}>Su teléfono
                  <input name="ref_telefono" type="tel" className={input} />
                </label>
              </div>
              <p className="text-sm opacity-80">Llamaremos a la referencia antes de marcarla como verificada. Su teléfono no lo ve ningún local.</p>
              <div><button className={boton}>Añadir</button></div>
            </form>
          )}
        </section>
      </main>
    </>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">{titulo}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
