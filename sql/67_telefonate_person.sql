-- 67_telefonate_person.sql  ·  Sales OS · Menü „Telefonate“, Nachträge Abschnitt 12 (30.11.2026)
-- Personenansicht in Box 1 „Telefonate je Mitarbeiter“: die letzten n Arbeitstage (Standard 30) einer Person,
-- je Tag und Stunde (08–18, Berlin; vor 8 Uhr zählt zu 08–09, ab 18 Uhr zu 17–18).
-- Arbeitstag = Tag mit mindestens einem ausgehenden oder angenommenen 800/831-Anruf, bis einschließlich p_bis.
-- Daraus rechnet das Board den eigenen Ø (Rahmen hinter den Säulen) und die Tabelle „Tage je Stunde“.
-- Drei Teile: TEIL A nur LIVE, TEIL B nur DEV, TEIL C in DEV UND LIVE. Kann mehrfach ausgeführt werden.

-- ================================================================ TEIL A · nur LIVE (nhudrbulfyampyyxhosv)
create or replace function telefonie.r_person(p_bis date, p_n int, p_grenze int, p_nst text[])
returns jsonb language sql stable security definer set search_path = '' as $$
  with z as (select telefonie.r_zeit(p_bis - 400) v, telefonie.r_zeit(p_bis + 1) b),
  x as (
    select (a.beginn at time zone 'Europe/Berlin')::date tag, least(greatest(extract(hour from a.beginn at time zone 'Europe/Berlin')::int, 8), 17) std,
           1 wv, (a.angenommen and a.gespraech_sek >= p_grenze)::int err, (a.angenommen and a.gespraech_sek < p_grenze)::int mb,
           (not a.angenommen)::int ne, coalesce(a.gespraech_sek, 0) gz_aus,
           case when a.angenommen and a.gespraech_sek >= p_grenze then a.gespraech_sek else 0 end gz_err, 0 ein_ang, 0 gz_ein
    from telefonie.anrufe a, z
    where a.richtung = 'aus' and a.nebenstelle = any (p_nst) and a.beginn >= z.v and a.beginn < z.b
    union all
    select (e.beginn at time zone 'Europe/Berlin')::date, least(greatest(extract(hour from e.beginn at time zone 'Europe/Berlin')::int, 8), 17),
           0, 0, 0, 0, 0, 0, 1, coalesce(e.gespraech_sek, 0)
    from telefonie.eingehend e, z
    where e.angenommen and e.angenommen_von = any (p_nst) and e.gruppe in (select nummer from telefonie.sales_gruppen)
      and e.beginn >= z.v and e.beginn < z.b),
  d as (select tag from x group by tag order by tag desc limit p_n)
  select jsonb_build_object(
    'tage', coalesce((select jsonb_agg(tag order by tag desc) from d), '[]'::jsonb),
    'z', coalesce((select jsonb_agg(jsonb_build_object('tag', tag, 'std', std, 'wv', wv, 'err', err, 'mb', mb, 'ne', ne,
            'gz_aus', gz_aus, 'gz_err', gz_err, 'ein_ang', ein_ang, 'gz_ein', gz_ein))
          from (select x.tag, x.std, sum(wv) wv, sum(err) err, sum(mb) mb, sum(ne) ne, sum(gz_aus) gz_aus, sum(gz_err) gz_err,
                       sum(ein_ang) ein_ang, sum(gz_ein) gz_ein
                from x join d on d.tag = x.tag group by 1, 2) s), '[]'::jsonb))
$$;
revoke all on function telefonie.r_person(date, int, int, text[]) from public, anon, authenticated;
grant execute on function telefonie.r_person(date, int, int, text[]) to telefonie_dev_leser;

-- ================================================================ TEIL B · nur DEV (kjlkneodyvfqgaukdjvb)
create or replace function telefonie.r_person(p_bis date, p_n int, p_grenze int, p_nst text[]) returns jsonb
language sql security definer set search_path = '' as $$
  select telefonie.r_live(format('select telefonie.r_person(%L::date, %s, %s, %L::text[])', p_bis, p_n, p_grenze, p_nst)) $$;
revoke all on function telefonie.r_person(date, int, int, text[]) from public, anon, authenticated;

-- ================================================================ TEIL C · DEV UND LIVE (Board-Abfrage)
-- param: employee_id (Pflicht), n (Standard 30), grenze (Standard 10). Rechte wie telefonate_stunden.
-- Dazu die CRM-Ticks je Tag und Stunde (Optimiert, nicht erfolgreich, nicht möglich) und der erste Tag mit Ticks.
create or replace function public.telefonate_person(p_bis date, p_param jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  g int := coalesce((p_param->>'grenze')::int, 10);
  n int := least(coalesce((p_param->>'n')::int, 30), 60);
  sdl uuid[] := telefonie.b_sdl_team();
  emp uuid := (p_param->>'employee_id')::uuid;
  r jsonb;
begin
  if not public.is_staff() then raise exception 'Keine Berechtigung'; end if;
  if emp is null then raise exception 'employee_id fehlt'; end if;
  if sdl is not null and not (emp = any (sdl)) then raise exception 'Keine Berechtigung'; end if;
  r := telefonie.r_person(p_bis, n, g, telefonie.b_nst(array[emp], p_bis - 400, p_bis));
  return r || jsonb_build_object(
    'crm', coalesce((select jsonb_agg(jsonb_build_object('tag', tag, 'std', std, 'opt', opt, 'nerf', nerf, 'nm', nm))
      from (select k.date tag, least(greatest(extract(hour from k.ts at time zone 'Europe/Berlin')::int, 8), 17) std,
                   sum(k.d_oem + k.d_ups + k.d_wka) opt,
                   sum(k.d_nicht + coalesce(k.d_nicht_erfolgreich_ups, 0) + coalesce(k.d_nicht_erfolgreich_wka, 0)) nerf,
                   sum(k.d_nicht_moeglich) nm
            from public.performance_ticks k
            where k.employee_id = emp and k.date in (select (x #>> '{}')::date from jsonb_array_elements(r->'tage') x)
            group by 1, 2) s), '[]'::jsonb),
    'ticks_ab', (select min(k.date) from public.performance_ticks k where k.employee_id = emp),
    'crm_neu_ab', (select min(k.date) from public.performance_ticks k where k.d_nicht_moeglich is not null));
end;
$$;
revoke all on function public.telefonate_person(date, jsonb) from public, anon;
grant execute on function public.telefonate_person(date, jsonb) to authenticated;
