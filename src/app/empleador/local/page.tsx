import Link from "next/link";
import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { catalogos, exigir } from "@/lib/sesion";
import { boton, input, label, tarjeta } from "@/lib/ui";
import { guardarLocal } from "./acciones";

export default function Pagina({ searchParams }: PageProps<"/empleador/local">) {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenido({ searchParams }: { searchParams: PageProps<"/empleador/local">["searchParams"] }) {
  const { supabase, user, rol } = await exigir("empleador");
  const sp = await searchParams;
  const [{ data: emp }, cat] = await Promise.all([
    supabase.from("employers").select("id, razon_social, cif, verificado, venues(id, nombre, venue_type_id, zone_id, cubiertos)").eq("owner_id", user.id).maybeSingle(),
    catalogos(),
  ]);
  const v = (emp?.venues as { id: string; nombre: string; venue_type_id: number; zone_id: number; cubiertos: number | null }[] | undefined)?.[0];

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Mi local</h1>
        {sp.guardado && <p className="mt-4 rounded-lg bg-green-600/15 p-3 text-sm">Datos guardados.</p>}
        {emp && (
          <p className={`${tarjeta} mt-4`}>
            {emp.verificado ? (
              <>Local <strong>verificado</strong>. Ya puedes ver perfiles y tus ofertas son públicas. <Link href="/empleador/ofertas" className="underline">Publicar oferta</Link></>
            ) : (
              <>Pendiente de verificación. Revisamos el CIF y te llamamos; mientras tanto puedes preparar ofertas, pero no serán públicas.</>
            )}
          </p>
        )}
        <form action={guardarLocal} className="mt-8 grid gap-6">
          <input type="hidden" name="venue_id" value={v?.id ?? ""} />
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 text-lg font-bold">Empresa</legend>
            <label className={label}>Razón social
              <input name="razon_social" required defaultValue={emp?.razon_social ?? ""} className={input} />
            </label>
            <label className={label}>CIF
              <input name="cif" required defaultValue={emp?.cif ?? ""} placeholder="B12345678" className={input} />
            </label>
            {!emp && (
              <label className={label}>Código de invitación <span className="text-sm font-normal opacity-70">(si te lo han dado)</span>
                <input name="codigo_invitacion" className={input} />
              </label>
            )}
          </fieldset>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 text-lg font-bold">Local</legend>
            <label className={label}>Nombre comercial
              <input name="nombre" required defaultValue={v?.nombre ?? ""} className={input} />
            </label>
            <label className={label}>Tipo de local
              <select name="venue_type_id" required defaultValue={v?.venue_type_id ?? ""} className={input}>
                {cat.tipos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
              </select>
            </label>
            <label className={label}>Distrito
              <select name="zone_id" required defaultValue={v?.zone_id ?? ""} className={input}>
                {cat.zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}
              </select>
            </label>
            <label className={label}>Cubiertos aproximados
              <input name="cubiertos" type="number" min="0" defaultValue={v?.cubiertos ?? ""} className={input} />
            </label>
          </fieldset>
          <div><button className={boton}>Guardar</button></div>
        </form>
      </main>
    </>
  );
}
