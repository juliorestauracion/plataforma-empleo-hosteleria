-- Las políticas que consultaban employers desde jobs/venues quedaban bloqueadas
-- por el RLS de employers para visitantes sin sesión. Se usa una función
-- security definer que solo responde si el local está verificado.
create or replace function public.venue_verificada(v uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.venues ve join public.employers em on em.id = ve.employer_id
    where ve.id = v and em.verificado
  );
$$;

create or replace function public.employer_verificado(e uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.employers where id = e and verificado);
$$;

drop policy if exists "local verificado lectura" on public.venues;
create policy "local verificado lectura" on public.venues for select
  using (public.employer_verificado(employer_id));

drop policy if exists "oferta publicada" on public.jobs;
create policy "oferta publicada" on public.jobs for select
  using (estado = 'publicada' and public.venue_verificada(venue_id));
