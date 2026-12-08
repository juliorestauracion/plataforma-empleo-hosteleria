import Link from "next/link";
import { Suspense } from "react";
import Cabecera from "@/components/Cabecera";
import { getSesion } from "@/lib/sesion";

export default function Inicio() {
  return (
    <Suspense fallback={<main className="flex-1"><header className="h-[72px] bg-vino" /></main>}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const { user, rol } = await getSesion();

  return (
    <main className="flex-1">
      <Cabecera email={user?.email} rol={rol} />
      {user ? (
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-8">
          <h1 className="text-4xl font-extrabold">Hola de nuevo</h1>
          <p className="mt-3 text-lg opacity-80">
            Has entrado como{" "}
            <strong>{rol === "empleador" ? "local" : rol === "admin" ? "administrador" : "candidato"}</strong>.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {(rol === "candidato" || rol === "admin") && (
              <>
                <Tarjeta href="/candidato/perfil" titulo="Mi perfil de candidato" texto="Puestos, experiencia, referencias y disponibilidad." />
                <Tarjeta href="/ofertas" titulo="Ver ofertas" texto="Ofertas de hostelería en Madrid con salario visible." />
              </>
            )}
            {(rol === "empleador" || rol === "admin") && (
              <>
                <Tarjeta href="/empleador/buscar" titulo="Buscar candidatos" texto="Escribe a quién necesitas; lo convertimos en filtros." />
                <Tarjeta href="/empleador/local" titulo="Mi local" texto="Datos de la empresa y del local para verificarlo." />
                <Tarjeta href="/empleador/ofertas" titulo="Publicar oferta" texto="Puesto, turnos y salario en dos minutos." />
              </>
            )}
            {rol === "admin" && (
              <Tarjeta href="/admin" titulo="Administración" texto="Verificar locales y referencias." />
            )}
          </div>
        </section>
      ) : (
        <section className="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:px-8 md:grid-cols-2">
          <div>
            <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">
              Personal de hostelería con referencias que puedes comprobar
            </h1>
            <p className="mt-4 max-w-prose text-lg opacity-80">
              Solo sala, cocina y barra en Madrid. Experiencia por local, disponibilidad real por turnos
              y valoraciones de quien ya trabajó con cada persona.
            </p>
          </div>
          <div className="grid gap-4 self-center">
            <Tarjeta href="/acceso" titulo="Busco personal" texto="Describe a quién necesitas y te mostramos perfiles que encajan." />
            <Tarjeta href="/acceso" titulo="Busco trabajo" texto="Crea tu perfil en tres minutos desde el móvil. Gratis." />
            <Link href="/ofertas" className="text-center underline opacity-80">Ver ofertas publicadas</Link>
          </div>
        </section>
      )}
    </main>
  );
}

function Tarjeta({ href, titulo, texto }: { href: string; titulo: string; texto: string }) {
  return (
    <Link href={href} className="rounded-xl border-2 border-current/20 p-6 hover:border-vino">
      <span className="block text-xl font-bold">{titulo}</span>
      <span className="opacity-70">{texto}</span>
    </Link>
  );
}
