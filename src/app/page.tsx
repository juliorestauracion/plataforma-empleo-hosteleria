import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

export default function Inicio() {
  return (
    <Suspense fallback={<main className="flex-1"><header className="h-[72px] bg-vino" /></main>}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: perfil } = user
    ? await supabase.from("profiles").select("rol").eq("id", user.id).single()
    : { data: null };
  const rol = perfil?.rol as "candidato" | "empleador" | "admin" | undefined;

  return (
    <main className="flex-1">
      <header className="bg-vino px-4 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <span className="font-display text-2xl font-extrabold">Brigada</span>
          {user ? (
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden opacity-90 sm:inline">{user.email}</span>
              <form action="/auth/salir" method="post">
                <button className="rounded-full bg-white px-4 py-2 font-semibold text-vino">Salir</button>
              </form>
            </div>
          ) : (
            <Link href="/acceso" className="rounded-full bg-white px-4 py-2 font-semibold text-vino">
              Entrar
            </Link>
          )}
        </div>
      </header>

      {user ? (
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-8">
          <h1 className="text-4xl font-extrabold">Hola de nuevo</h1>
          <p className="mt-3 text-lg opacity-80">
            Has entrado como{" "}
            <strong>{rol === "empleador" ? "local" : rol === "admin" ? "administrador" : "candidato"}</strong>.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {rol === "candidato" && (
              <Tarjeta titulo="Completar mi perfil" texto="Puestos, experiencia y disponibilidad. Disponible en la próxima versión." />
            )}
            {(rol === "empleador" || rol === "admin") && (
              <>
                <Tarjeta titulo="Publicar oferta" texto="Disponible en la próxima versión." />
                <Tarjeta titulo="Buscar candidatos" texto="Disponible en la próxima versión." />
              </>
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
            <Link href="/acceso" className="rounded-xl border-2 border-vino p-6 hover:bg-vino/5">
              <span className="block text-xl font-bold">Busco personal</span>
              <span className="opacity-70">Describe a quién necesitas y te mostramos perfiles que encajan.</span>
            </Link>
            <Link href="/acceso" className="rounded-xl border-2 border-current/20 p-6 hover:bg-current/5">
              <span className="block text-xl font-bold">Busco trabajo</span>
              <span className="opacity-70">Crea tu perfil en tres minutos desde el móvil. Gratis.</span>
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

function Tarjeta({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="rounded-xl border-2 border-current/20 p-6">
      <span className="block text-xl font-bold">{titulo}</span>
      <span className="opacity-70">{texto}</span>
    </div>
  );
}
