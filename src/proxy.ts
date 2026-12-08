import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refresca la sesión de Supabase en cada petición.
export async function proxy(request: NextRequest) {
  // Si Supabase devuelve el enlace a otra ruta (p. ej. la portada con ?code=),
  // lo reenviamos al callback para crear la sesión.
  const url = request.nextUrl;
  if (
    !url.pathname.startsWith("/auth/") &&
    (url.searchParams.has("code") || url.searchParams.has("token_hash"))
  ) {
    const destino = url.clone();
    destino.pathname = "/auth/callback";
    return NextResponse.redirect(destino);
  }

  let response = NextResponse.next({ request });
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
