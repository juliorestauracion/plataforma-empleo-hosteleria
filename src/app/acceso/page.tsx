"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Acceso() {
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState<"candidato" | "empleador">("candidato");
  const [privacidad, setPrivacidad] = useState(false);
  const [estado, setEstado] = useState<"idle" | "enviando" | "enviado" | "error">("idle");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!privacidad) return;
    setEstado("enviando");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { rol, acepta_privacidad_at: new Date().toISOString() },
      },
    });
    setEstado(error ? "error" : "enviado");
  }

  if (estado === "enviado") {
    return (
      <main className="mx-auto max-w-md px-4 py-16">
        <h1 className="text-3xl font-bold">Revisa tu correo</h1>
        <p className="mt-3 text-neutral-600">Te hemos enviado un enlace para entrar a {email}.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-bold">Entrar</h1>
      <p className="mt-2 text-neutral-600">Sin contraseñas: te enviamos un enlace al correo.</p>
      <form onSubmit={enviar} className="mt-8 grid gap-5">
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-2 font-medium">Soy</legend>
          {(["candidato", "empleador"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rol === r}
              onClick={() => setRol(r)}
              className="min-h-11 rounded-lg border px-3 aria-pressed:border-[#7b1e2b] aria-pressed:bg-[#7b1e2b] aria-pressed:text-white"
            >
              {r === "candidato" ? "Busco trabajo" : "Busco personal"}
            </button>
          ))}
        </fieldset>
        <label className="grid gap-1 font-medium">
          Email
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-11 rounded-lg border px-3 text-base font-normal"
          />
        </label>
        <label className="flex items-start gap-3 text-sm">
          <input
            id="privacidad"
            type="checkbox"
            checked={privacidad}
            onChange={(e) => setPrivacidad(e.target.checked)}
            className="mt-1 size-5"
          />
          He leído la política de privacidad y acepto el tratamiento de mis datos para el servicio.
        </label>
        <button
          disabled={!privacidad || estado === "enviando"}
          className="min-h-11 rounded-lg bg-[#7b1e2b] font-semibold text-white disabled:opacity-50"
        >
          {estado === "enviando" ? "Enviando…" : "Enviar enlace"}
        </button>
        {estado === "error" && <p className="text-sm text-red-700">No se pudo enviar el enlace. Prueba de nuevo.</p>}
      </form>
    </main>
  );
}
