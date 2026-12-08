import Link from "next/link";
import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { catalogos, exigir } from "@/lib/sesion";
import { tarjeta } from "@/lib/ui";
import Buscador from "./Buscador";

export default function Pagina() {
  return (
    <Suspense fallback={<Cabecera />}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const { supabase, user, rol } = await exigir("empleador");
  const [{ data: emp }, cat] = await Promise.all([
    supabase.from("employers").select("verificado").eq("owner_id", user.id).maybeSingle(),
    catalogos(),
  ]);
  const nombres: Record<string, string> = {};
  cat.puestos.forEach((p) => (nombres[`p:${p.slug}`] = p.nombre));
  cat.especialidades.forEach((e) => (nombres[`e:${e.slug}`] = e.nombre));
  cat.zonas.forEach((z) => (nombres[`z:${z.slug}`] = z.nombre));
  const puede = rol === "admin" || emp?.verificado;

  return (
    <>
      <Cabecera email={user.email} rol={rol} />
      <main className="mx-auto w-full max-w-4xl px-4 py-10">
        <h1 className="text-3xl font-extrabold sm:text-4xl">¿A quién necesitas?</h1>
        <p className="mt-2 max-w-prose opacity-80">
          Escríbelo como se lo dirías a tu jefe de sala. Lo convertimos en filtros que puedes ver y quitar; nunca puntuamos a nadie a ciegas.
        </p>
        {puede ? (
          <Buscador nombres={nombres} />
        ) : (
          <p className={`${tarjeta} mt-6`}>
            Podrás buscar candidatos cuando verifiquemos tu local. <Link href="/empleador/local" className="underline">Ver Mi local</Link>
          </p>
        )}
      </main>
    </>
  );
}
