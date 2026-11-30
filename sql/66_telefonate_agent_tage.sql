-- 66_telefonate_agent_tage.sql  ·  Sales OS · Menü „Telefonate“, Nachträge Abschnitt 11 (30.11.2026)
-- Werte je Nebenstelle und Kalendertag (Berlin) für Box 1 „Telefonate je Mitarbeiter“:
--   Teamansicht „Ø je Einsatztag“ (Einsatztag = Tag mit mindestens einem ausgehenden oder angenommenen 800/831-Anruf),
--   Personenansicht Woche/Monat (eine Säule je Tag) und Team-Ø je Agent und Tag.
-- Drei Teile: TEIL A nur LIVE, TEIL B nur DEV, TEIL C in DEV UND LIVE. Kann mehrfach ausgeführt werden.

-- ================================================================ TEIL A · nur LIVE (nhudrbulfyampyyxhosv)
create or replace function telefonie.r_agent_tage(p_von date, p_bis date, p_grenze int default 10)
returns jsonb language sql stable security definer set search_path = '' as $$
  with z as (select telefonie.r_zeit(p_von) v, telefonie.r_zeit(p_bis + 1) b),
  aus as (
    select a.nebenstelle nst, (a.beginn at time zone 'Europe/Berlin')::date tag, count(*) wv,
      count(*) filter (where a.angenommen and a.gespraech_sek >= p_grenze) err,
      count(*) filter (where a.angenommen and a.gespraech_sek <  p_grenze) mb,
      count(*) filter (where not a.angenommen) ne,
      coalesce(sum(a.klingel_sek) filter (where not a.angenommen and a.ende_grund = 'cancelled'), 0) kl_sum,
      count(*) filter (where not a.angenommen and a.ende_grund = 'cancelled') kl_n,
      coalesce(sum(a.gespraech_sek), 0) gz_aus
    from telefonie.anrufe a, z
    where a.richtung = 'aus' and a.beginn >= z.v and a.beginn < z.b
    group by 1, 2),
  ein as (
    select e.angenommen_von nst, (e.beginn at time zone 'Europe/Berlin')::date tag, count(*) ein_ang, coalesce(sum(e.gespraech_sek), 0) gz_ein
    from telefonie.eingehend e, z
    where e.angenommen and e.gruppe in (select nummer from telefonie.sales_gruppen) and e.beginn >= z.v and e.beginn < z.b
    group by 1, 2)
  select coalesce(jsonb_agg(jsonb_build_object('nst', coalesce(aus.nst, ein.nst), 'tag', coalesce(aus.tag, ein.tag),
    'wv', coalesce(aus.wv, 0), 'err', coalesce(aus.err, 0), 'mb', coalesce(aus.mb, 0), 'ne', coalesce(aus.ne, 0),
    'kl_sum', coalesce(aus.kl_sum, 0), 'kl_n', coalesce(aus.kl_n, 0), 'gz_aus', coalesce(aus.gz_aus, 0),
    'ein_ang', coalesce(ein.ein_ang, 0), 'gz_ein', coalesce(ein.gz_ein, 0))), '[]'::jsonb)
  from aus full join ein on ein.nst = aus.nst and ein.tag = aus.tag
$$;
revoke all on function telefonie.r_agent_tage(date, date, int) from public, anon, authenticated;
grant execute on function telefonie.r_agent_tage(date, date, int) to telefonie_dev_leser;

-- ================================================================ TEIL B · nur DEV (kjlkneodyvfqgaukdjvb)
create or replace function telefonie.r_agent_tage(p_von date, p_bis date, p_grenze int default 10) returns jsonb
language sql security definer set search_path = '' as $$
  select telefonie.r_live(format('select telefonie.r_agent_tage(%L::date, %L::date, %s)', p_von, p_bis, p_grenze)) $$;
revoke all on function telefonie.r_agent_tage(date, date, int) from public, anon, authenticated;

-- ================================================================ TEIL C · DEV UND LIVE (Board-Abfrage)
-- Je Mitarbeiter und Tag; Rechte wie telefonate_daten (nur Staff, SDL nur eigenes Team).
create or replace function public.telefonate_agent_tage(p_von date, p_bis date, p_param jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  g int := coalesce((p_param->>'grenze')::int, 10);
  sdl uuid[] := telefonie.b_sdl_team();
  r jsonb;
begin
  if not public.is_staff() then raise exception 'Keine Berechtigung'; end if;
  with m as (
    select m.nebenstelle, m.employee_id id, m.gueltig_ab, m.gueltig_bis from public.telefonie_nebenstellen m
    where m.gueltig_ab <= p_bis and (m.gueltig_bis is null or m.gueltig_bis >= p_von)
      and (sdl is null or m.employee_id = any (sdl))),
  z as (
    select m.id, (j->>'tag')::date tag, sum((j->>'wv')::int) wv, sum((j->>'err')::int) err, sum((j->>'mb')::int) mb,
           sum((j->>'ne')::int) ne, sum((j->>'kl_sum')::int) kl_sum, sum((j->>'kl_n')::int) kl_n, sum((j->>'gz_aus')::int) gz_aus,
           sum((j->>'ein_ang')::int) ein_ang, sum((j->>'gz_ein')::int) gz_ein
    from jsonb_array_elements(telefonie.r_agent_tage(p_von, p_bis, g)) j
    join m on m.nebenstelle = j->>'nst' and (j->>'tag')::date >= m.gueltig_ab and (m.gueltig_bis is null or (j->>'tag')::date <= m.gueltig_bis)
    group by 1, 2)
  select coalesce(jsonb_agg(jsonb_build_object('employee_id', id, 'tag', tag, 'wv', wv, 'err', err, 'mb', mb, 'ne', ne,
           'kl_sum', kl_sum, 'kl_n', kl_n, 'gz_aus', gz_aus, 'ein_ang', ein_ang, 'gz_ein', gz_ein) order by tag), '[]'::jsonb) into r
  from z;
  return r;
end;
$$;
revoke all on function public.telefonate_agent_tage(date, date, jsonb) from public, anon;
grant execute on function public.telefonate_agent_tage(date, date, jsonb) to authenticated;
