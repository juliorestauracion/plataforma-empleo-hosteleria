import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Enlace del correo con token_hash: no se canjea en el GET, porque los escáneres
// de enlaces del correo (Gmail, Outlook) lo abrirían antes que la persona y lo
// gastarían. Se muestra una página con un botón que hace POST.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const code = searchParams.get("code");

  if (tokenHash && type) {
    const destino = new URL("/auth/confirmar", origin);
    destino.searchParams.set("token_hash", tokenHash);
    destino.searchParams.set("type", type);
    return NextResponse.redirect(destino);
  }
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/`);
    console.error("exchangeCode", error.code, error.message);
  }
  return NextResponse.redirect(`${origin}/acceso?error=enlace`);
}

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const form = await request.formData();
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "") as EmailOtpType;
  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${origin}/`, { status: 303 });
    console.error("verifyOtp", error.code, error.message);
  }
  return NextResponse.redirect(`${origin}/acceso?error=enlace`, { status: 303 });
}
