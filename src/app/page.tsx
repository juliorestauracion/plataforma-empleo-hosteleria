import Link from "next/link";

export default function Inicio() {
  return (
    <main className="flex-1">
      <header className="bg-vino px-4 py-4 text-white sm:px-8">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span className="font-display text-2xl font-extrabold">Brigada</span>
          <Link href="/acceso" className="rounded-full bg-white px-4 py-2 font-semibold text-vino">
            Entrar
          </Link>
        </div>
      </header>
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
    </main>
  );
}
