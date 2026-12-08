import Link from "next/link";
import type { Rol } from "@/lib/sesion";

export default function Cabecera({ email, rol }: { email?: string | null; rol?: Rol | null }) {
  const enlaces: [string, string][] = [];
  if (rol === "candidato" || rol === "admin") enlaces.push(["/candidato/perfil", "Mi perfil"], ["/ofertas", "Ofertas"]);
  if (rol === "empleador" || rol === "admin") enlaces.push(["/empleador/buscar", "Buscar"], ["/empleador/ofertas", "Mis ofertas"], ["/empleador/local", "Mi local"]);
  if (rol === "admin") enlaces.push(["/admin", "Admin"]);

  return (
    <header className="bg-vino px-4 text-white sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <Link href="/" className="font-display text-2xl font-extrabold">Brigada</Link>
        <nav className="order-3 flex w-full gap-4 overflow-x-auto text-sm sm:order-2 sm:w-auto">
          {enlaces.map(([href, texto]) => (
            <Link key={href} href={href} className="whitespace-nowrap py-2 opacity-90 hover:opacity-100 hover:underline">
              {texto}
            </Link>
          ))}
        </nav>
        <div className="order-2 flex items-center gap-3 text-sm sm:order-3">
          {email ? (
            <form action="/auth/salir" method="post">
              <button className="rounded-full bg-white px-4 py-2 font-semibold text-vino">Salir</button>
            </form>
          ) : (
            <Link href="/acceso" className="rounded-full bg-white px-4 py-2 font-semibold text-vino">Entrar</Link>
          )}
        </div>
      </div>
    </header>
  );
}
