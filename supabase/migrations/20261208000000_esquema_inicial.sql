-- Esquema inicial del MVP: catálogos sectoriales, perfiles, locales, ofertas,
-- candidaturas, mensajes, valoraciones y registro de búsquedas.
-- Seguridad: Row Level Security en todas las tablas.

-- ===================== Catálogos =====================
create table public.positions (
  id smallint generated always as identity primary key,
  slug text unique not null,
  nombre text not null,
  area text not null check (area in ('sala','cocina','barra','office'))
);

create table public.specialties (
  id smallint generated always as identity primary key,
  slug text unique not null,
  nombre text not null
);

create table public.zones (
  id smallint generated always as identity primary key,
  slug text unique not null,
  nombre text not null,
  ciudad text not null default 'Madrid'
);

create table public.venue_types (
  id smallint generated always as identity primary key,
  slug text unique not null,
  nombre text not null
);

-- ===================== Usuarios =====================
create type public.rol_usuario as enum ('candidato','empleador','admin');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null default 'candidato',
  email text,
  telefono text,
  acepta_privacidad_at timestamptz,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rol = 'admin');
$$;

-- Crea el perfil al registrarse. El rol llega en los metadatos del alta;
-- nunca se acepta 'admin' desde el cliente.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data ->> 'rol', 'candidato');
begin
  if r not in ('candidato','empleador') then r := 'candidato'; end if;
  insert into public.profiles (id, rol, email, acepta_privacidad_at)
  values (new.id, r::public.rol_usuario, new.email,
          (new.raw_user_meta_data ->> 'acepta_privacidad_at')::timestamptz);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un usuario no puede cambiarse el rol a sí mismo.
create or replace function public.protect_profile_rol()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() nulo = consola SQL o service role (uso interno).
  if new.rol <> old.rol and auth.uid() is not null and not public.is_admin() then
    raise exception 'Solo un administrador puede cambiar el rol';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_rol
  before update on public.profiles
  for each row execute function public.protect_profile_rol();

-- ===================== Candidatos =====================
create table public.candidates (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  nombre text not null,
  zone_id smallint references public.zones (id),
  radio_km smallint check (radio_km between 0 and 100),
  turnos text[] not null default '{}'
    check (turnos <@ array['manana','tarde','noche','fin_de_semana']),
  tipos_contrato text[] not null default '{}'
    check (tipos_contrato <@ array['indefinido','temporada','extra']),
  disponible_desde date,
  carnet_manipulador boolean not null default false,
  idiomas text[] not null default '{}',
  -- Perfil visible para locales verificados: consentimiento separado y revocable.
  visible boolean not null default false,
  visible_consent_at timestamptz,
  ultima_actividad timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.candidate_experience (
  id bigint generated always as identity primary key,
  candidate_id uuid not null references public.candidates (profile_id) on delete cascade,
  position_id smallint not null references public.positions (id),
  specialty_id smallint references public.specialties (id),
  venue_type_id smallint references public.venue_types (id),
  local_nombre text not null,
  desde date not null,
  hasta date,
  -- Lo marca un administrador tras llamar a la referencia.
  referencia_verificada boolean not null default false,
  check (hasta is null or hasta >= desde)
);

-- Datos de contacto de la referencia: solo los ve el candidato y el admin.
create table public.candidate_references (
  experience_id bigint primary key references public.candidate_experience (id) on delete cascade,
  nombre text not null,
  telefono text,
  notas_admin text
);

-- ===================== Empleadores y locales =====================
create table public.employers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  razon_social text not null,
  cif text not null,
  verificado boolean not null default false,
  origen text not null default 'organico' check (origen in ('consultoria','organico')),
  codigo_invitacion text,
  created_at timestamptz not null default now()
);

create or replace function public.protect_employer_verificado()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- auth.uid() nulo = consola SQL o service role (uso interno).
  if auth.uid() is null or public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.verificado := false;
  elsif new.verificado <> old.verificado then
    raise exception 'Solo un administrador puede verificar un local';
  end if;
  return new;
end;
$$;

create trigger employers_protect_verificado
  before insert or update on public.employers
  for each row execute function public.protect_employer_verificado();

create or replace function public.owns_employer(e uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employers where id = e and owner_id = auth.uid());
$$;

create or replace function public.is_verified_employer()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employers where owner_id = auth.uid() and verificado);
$$;

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.employers (id) on delete cascade,
  nombre text not null,
  venue_type_id smallint references public.venue_types (id),
  zone_id smallint references public.zones (id),
  cubiertos smallint,
  ticket_medio numeric(8,2),
  created_at timestamptz not null default now()
);

create or replace function public.owns_venue(v uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.venues ve join public.employers em on em.id = ve.employer_id
    where ve.id = v and em.owner_id = auth.uid()
  );
$$;

-- ===================== Ofertas =====================
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  position_id smallint not null references public.positions (id),
  specialty_id smallint references public.specialties (id),
  tipo_contrato text not null check (tipo_contrato in ('indefinido','temporada','extra')),
  horas_semana smallint check (horas_semana between 1 and 40),
  turnos text[] not null default '{}'
    check (turnos <@ array['manana','tarde','noche','fin_de_semana']),
  -- Salario obligatorio. Para extras se expresa en euros por hora.
  salario_unidad text not null default 'anual' check (salario_unidad in ('anual','hora')),
  salario_bruto_min numeric(9,2) not null check (salario_bruto_min > 0),
  salario_bruto_max numeric(9,2) not null,
  requisitos text,
  descripcion text,
  estado text not null default 'borrador' check (estado in ('borrador','publicada','cerrada')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  check (salario_bruto_max >= salario_bruto_min)
);

-- ===================== Candidaturas, mensajes y valoraciones =====================
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  job_id uuid references public.jobs (id) on delete set null,
  candidate_id uuid not null references public.candidates (profile_id) on delete cascade,
  iniciado_por text not null check (iniciado_por in ('candidato','empleador')),
  estado text not null default 'nuevo'
    check (estado in ('nuevo','contactado','entrevista','contratado','descartado')),
  contratado_at timestamptz,
  created_at timestamptz not null default now(),
  unique (venue_id, candidate_id, job_id)
);

create or replace function public.is_application_party(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.applications ap
    where ap.id = a and (ap.candidate_id = auth.uid() or public.owns_venue(ap.venue_id))
  );
$$;

create table public.messages (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  autor_id uuid not null references public.profiles (id) on delete cascade,
  texto text not null check (length(texto) between 1 and 4000),
  created_at timestamptz not null default now()
);

-- Valoración breve a los 30 días de una contratación: base de la señal de calidad.
create table public.ratings (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  autor_id uuid not null references public.profiles (id) on delete cascade,
  puntuacion smallint not null check (puntuacion between 1 and 5),
  sigue_trabajando boolean,
  comentario text,
  created_at timestamptz not null default now(),
  unique (application_id, autor_id)
);

-- Auditoría de la búsqueda asistida por IA (AI Act: trazabilidad).
create table public.search_logs (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  texto text not null,
  filtros jsonb not null,
  criterios_rechazados text[] not null default '{}',
  n_resultados integer,
  modelo text,
  created_at timestamptz not null default now()
);

create index on public.candidates (zone_id) where visible;
create index on public.candidate_experience (candidate_id);
create index on public.candidate_experience (position_id);
create index on public.jobs (estado, position_id);
create index on public.applications (candidate_id);
create index on public.applications (venue_id);
create index on public.messages (application_id);

-- ===================== Row Level Security =====================
alter table public.positions enable row level security;
alter table public.specialties enable row level security;
alter table public.zones enable row level security;
alter table public.venue_types enable row level security;
alter table public.profiles enable row level security;
alter table public.candidates enable row level security;
alter table public.candidate_experience enable row level security;
alter table public.candidate_references enable row level security;
alter table public.employers enable row level security;
alter table public.venues enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.messages enable row level security;
alter table public.ratings enable row level security;
alter table public.search_logs enable row level security;

-- Catálogos: lectura pública.
create policy "catalogo lectura" on public.positions for select using (true);
create policy "catalogo lectura" on public.specialties for select using (true);
create policy "catalogo lectura" on public.zones for select using (true);
create policy "catalogo lectura" on public.venue_types for select using (true);

-- Perfiles: cada uno el suyo; el admin todos.
create policy "perfil propio" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "perfil propio editar" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Candidatos.
create policy "candidato propio" on public.candidates for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "candidato visible para locales verificados" on public.candidates for select
  using (visible and public.is_verified_employer());
create policy "candidato admin" on public.candidates for all using (public.is_admin());

create policy "experiencia propia" on public.candidate_experience for all
  using (candidate_id = auth.uid()) with check (candidate_id = auth.uid() and not referencia_verificada);
create policy "experiencia visible" on public.candidate_experience for select
  using (public.is_verified_employer()
         and exists (select 1 from public.candidates c where c.profile_id = candidate_id and c.visible));
create policy "experiencia admin" on public.candidate_experience for all using (public.is_admin());

create policy "referencia propia" on public.candidate_references for all
  using (exists (select 1 from public.candidate_experience e where e.id = experience_id and e.candidate_id = auth.uid()))
  with check (exists (select 1 from public.candidate_experience e where e.id = experience_id and e.candidate_id = auth.uid()));
create policy "referencia admin" on public.candidate_references for all using (public.is_admin());

-- Empleadores y locales.
create policy "empleador propio" on public.employers for all
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "empleador admin" on public.employers for all using (public.is_admin());

create policy "local propio" on public.venues for all
  using (public.owns_employer(employer_id)) with check (public.owns_employer(employer_id));
create policy "local verificado lectura" on public.venues for select
  using (exists (select 1 from public.employers e where e.id = employer_id and e.verificado));
create policy "local admin" on public.venues for all using (public.is_admin());

-- Ofertas: publicadas y de locales verificados, visibles para cualquiera.
create policy "oferta propia" on public.jobs for all
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));
create policy "oferta publicada" on public.jobs for select
  using (estado = 'publicada' and exists (
    select 1 from public.venues v join public.employers e on e.id = v.employer_id
    where v.id = venue_id and e.verificado));
create policy "oferta admin" on public.jobs for all using (public.is_admin());

-- Candidaturas.
create policy "candidatura partes lectura" on public.applications for select
  using (candidate_id = auth.uid() or public.owns_venue(venue_id) or public.is_admin());
create policy "candidatura del candidato" on public.applications for insert
  with check (candidate_id = auth.uid() and iniciado_por = 'candidato');
create policy "candidatura del local" on public.applications for insert
  with check (public.owns_venue(venue_id) and public.is_verified_employer() and iniciado_por = 'empleador');
create policy "candidatura estado local" on public.applications for update
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- Mensajes y valoraciones: solo las dos partes.
create policy "mensajes partes" on public.messages for select using (public.is_application_party(application_id) or public.is_admin());
create policy "mensajes enviar" on public.messages for insert
  with check (autor_id = auth.uid() and public.is_application_party(application_id));

create policy "valoraciones partes" on public.ratings for select using (public.is_application_party(application_id) or public.is_admin());
create policy "valoraciones enviar" on public.ratings for insert
  with check (autor_id = auth.uid() and public.is_application_party(application_id));

-- Registro de búsquedas: cada uno inserta las suyas; solo el admin las lee.
create policy "busqueda registrar" on public.search_logs for insert with check (user_id = auth.uid());
create policy "busqueda admin" on public.search_logs for select using (public.is_admin());

-- ===================== Datos de catálogo =====================
insert into public.positions (slug, nombre, area) values
  ('camarero','Camarero/a','sala'),
  ('jefe-sala','Jefe/a de sala','sala'),
  ('maitre','Maître','sala'),
  ('sumiller','Sumiller','sala'),
  ('runner','Runner','sala'),
  ('hostess','Recepción de sala','sala'),
  ('bartender','Bartender','barra'),
  ('barista','Barista','barra'),
  ('camarero-barra','Camarero/a de barra','barra'),
  ('jefe-cocina','Jefe/a de cocina','cocina'),
  ('segundo-cocina','Segundo/a de cocina','cocina'),
  ('jefe-partida','Jefe/a de partida','cocina'),
  ('cocinero','Cocinero/a','cocina'),
  ('ayudante-cocina','Ayudante de cocina','cocina'),
  ('pastelero','Pastelero/a','cocina'),
  ('pizzero','Pizzero/a','cocina'),
  ('parrillero','Parrillero/a','cocina'),
  ('sushiman','Sushiman','cocina'),
  ('friegaplatos','Friegaplatos / office','office'),
  ('limpieza','Limpieza','office');

insert into public.specialties (slug, nombre) values
  ('mediterranea','Mediterránea'),('tradicional','Tradicional española'),('tapas','Tapas'),
  ('alta-cocina','Alta cocina'),('japonesa','Japonesa'),('italiana','Italiana'),
  ('asiatica','Asiática'),('latinoamericana','Latinoamericana'),('asador','Asador / brasa'),
  ('arroces','Arroces'),('marisqueria','Marisquería'),('pasteleria','Pastelería'),
  ('cocteleria','Coctelería'),('cafe-especialidad','Café de especialidad'),
  ('vegana','Vegetariana / vegana'),('colectividades','Colectividades'),('catering','Catering y eventos');

insert into public.zones (slug, nombre) values
  ('centro','Centro'),('arganzuela','Arganzuela'),('retiro','Retiro'),('salamanca','Salamanca'),
  ('chamartin','Chamartín'),('tetuan','Tetuán'),('chamberi','Chamberí'),('fuencarral','Fuencarral-El Pardo'),
  ('moncloa','Moncloa-Aravaca'),('latina','Latina'),('carabanchel','Carabanchel'),('usera','Usera'),
  ('puente-vallecas','Puente de Vallecas'),('moratalaz','Moratalaz'),('ciudad-lineal','Ciudad Lineal'),
  ('hortaleza','Hortaleza'),('villaverde','Villaverde'),('villa-vallecas','Villa de Vallecas'),
  ('vicalvaro','Vicálvaro'),('san-blas','San Blas-Canillejas'),('barajas','Barajas');

insert into public.venue_types (slug, nombre) values
  ('restaurante','Restaurante'),('bar','Bar / taberna'),('cafeteria','Cafetería'),
  ('hotel','Hotel'),('catering','Catering y eventos'),('cocteleria','Coctelería'),
  ('dark-kitchen','Dark kitchen'),('colectividades','Colectividades'),('grupo','Grupo de restauración');
