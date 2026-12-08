import { Suspense } from "react";

export default function Confirmar({ searchParams }: PageProps<"/auth/confirmar">) {
  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Ya casi está</h1>
      <p className="mt-2 opacity-80">Pulsa el botón para entrar en tu cuenta.</p>
      <Suspense>
        <Boton searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Boton({ searchParams }: { searchParams: PageProps<"/auth/confirmar">["searchParams"] }) {
  const sp = await searchParams;
  const tokenHash = typeof sp.token_hash === "string" ? sp.token_hash : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  return (
    <form action="/auth/callback" method="post" className="mt-8">
      <input type="hidden" name="token_hash" value={tokenHash} />
      <input type="hidden" name="type" value={type} />
      <button className="min-h-11 w-full rounded-lg bg-vino font-semibold text-white">Entrar</button>
    </form>
  );
}
