# Plataforma de empleo para hostelería (MVP)

Bolsa de empleo solo de hostelería en Madrid. Locales verificados, candidatos con
referencias comprobadas y búsqueda en lenguaje natural que se convierte en filtros
visibles. La IA nunca puntúa ni ordena personas.

## Stack

- Next.js (App Router) desplegado en Vercel
- Supabase (región UE): autenticación con enlace mágico, Postgres con Row Level Security
- API de Claude: solo traduce la frase del local a filtros del catálogo (`src/lib/busqueda.ts`)

## Puesta en marcha

1. Crea el proyecto en Supabase (región Central EU, Frankfurt).
2. En Supabase > SQL Editor, ejecuta `supabase/migrations/20261208000000_esquema_inicial.sql`.
3. En Supabase > Authentication > URL Configuration, pon la URL del sitio de Vercel
   y añade `https://TU-DOMINIO/auth/callback` en Redirect URLs.
4. En Vercel, importa este repositorio y añade las variables de `.env.example`
   en Settings > Environment Variables. Las `NEXT_PUBLIC_*` deben ir como tipo
   **Config**, no "Secret": se incrustan en la web al compilar y, como Secret, llegan
   vacías o inválidas (síntoma: "Invalid API key" al pedir el enlace).
   `ANTHROPIC_API_KEY` sí va como Secret. Tras cambiar variables, hay que hacer Redeploy.

Para dar permisos de administrador a un usuario, desde el SQL Editor de Supabase:

```sql
update public.profiles set rol = 'admin' where email = 'tu@correo.es';
```

Para verificar un local: `update public.employers set verificado = true where cif = 'B12345678';`

## Estructura

- `supabase/migrations/`: esquema, catálogos sectoriales y políticas de seguridad
- `src/lib/catalogo.ts`: valores cerrados que la IA puede devolver (deben coincidir con la base de datos)
- `src/app/api/busqueda`: búsqueda en lenguaje natural; registra cada consulta en `search_logs`
- `src/app/acceso`: alta y acceso con enlace mágico y consentimiento de privacidad

## Plantillas de correo (Supabase > Authentication > Emails > Templates)

En **Magic Link** y en **Confirm signup**, el enlace debe ser:

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email">Entrar</a>
```

Así el enlace funciona aunque se abra en otro navegador, y no lo gastan los
escáneres de enlaces del correo: el acceso se completa al pulsar el botón de
`/auth/confirmar`.

## Datos de demostración

`supabase/demo/datos_demo.sql` crea 14 candidatos ficticios, un local verificado y 3 ofertas
(emails `@demo.invalid`). Para quitarlos: `supabase/demo/borrar_demo.sql`.
