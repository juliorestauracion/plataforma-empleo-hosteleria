-- Devuelve el rol del usuario con sesión sin pasar por las políticas de profiles.
create or replace function public.mi_rol()
returns text language sql stable security definer set search_path = public as $$
  select rol::text from public.profiles where id = auth.uid();
$$;
grant execute on function public.mi_rol() to authenticated;
