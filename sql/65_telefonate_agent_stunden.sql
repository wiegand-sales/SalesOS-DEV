-- 65_telefonate_agent_stunden.sql  ·  Sales OS · Menü „Telefonate“, Nachträge Abschnitt 10 (30.11.2026)
-- 1) Tabelle „Stunden je Mitarbeiter“ in Box 1: Werte je Nebenstelle UND Arbeitsstunde (08–18, Berlin).
--    Anrufe vor 8 Uhr zählen zu 08–09, ab 18 Uhr zu 17–18 (wie bei den CRM-Ticks).
-- 2) performance_ticks: zusätzlich „nicht erfolgreich“ UPS/WKA und „nicht möglich“ je 5-Minuten-Abgleich.
--    Der Abgleich ist der Trigger public.performance_tick() auf public.performance (aus 46_power_hour.sql);
--    der Daten-Sync (scripts/sync_user_activity.py) bleibt unverändert, er liefert die Felder schon.
-- Drei Teile: TEIL A nur LIVE, TEIL B nur DEV, TEIL C in DEV UND LIVE. Kann mehrfach ausgeführt werden.

-- ================================================================ TEIL A · nur LIVE (nhudrbulfyampyyxhosv)
-- Je Nebenstelle und Stunde: Wahlversuche, erreicht, Mailbox, nicht erreicht, Gesprächszeit (gesamt und nur
-- erreichte), angenommene eingehende 800/831; dazu je Nebenstelle die Tage mit ausgehenden Anrufen.
create or replace function telefonie.r_agent_stunden(p_von date, p_bis date, p_grenze int default 10)
returns jsonb language sql stable security definer set search_path = '' as $$
  with z as (select telefonie.r_zeit(p_von) v, telefonie.r_zeit(p_bis + 1) b),
  a as (
    select a.nebenstelle nst, least(greatest(extract(hour from a.beginn at time zone 'Europe/Berlin')::int, 8), 17) std,
           (a.beginn at time zone 'Europe/Berlin')::date tag, a.angenommen, a.gespraech_sek
    from telefonie.anrufe a, z
    where a.richtung = 'aus' and a.beginn >= z.v and a.beginn < z.b),
  aus as (
    select nst, std, count(*) wv,
      count(*) filter (where angenommen and gespraech_sek >= p_grenze) err,
      count(*) filter (where angenommen and gespraech_sek <  p_grenze) mb,
      count(*) filter (where not angenommen) ne,
      coalesce(sum(gespraech_sek), 0) gz_aus,
      coalesce(sum(gespraech_sek) filter (where angenommen and gespraech_sek >= p_grenze), 0) gz_err
    from a group by nst, std),
  ein as (
    select e.angenommen_von nst, least(greatest(extract(hour from e.beginn at time zone 'Europe/Berlin')::int, 8), 17) std,
           count(*) ein_ang, coalesce(sum(e.gespraech_sek), 0) gz_ein
    from telefonie.eingehend e, z
    where e.angenommen and e.gruppe in (select nummer from telefonie.sales_gruppen)
      and e.beginn >= z.v and e.beginn < z.b
    group by 1, 2)
  select jsonb_build_object(
    'z', coalesce((select jsonb_agg(jsonb_build_object('nst', coalesce(aus.nst, ein.nst), 'std', coalesce(aus.std, ein.std),
      'wv', coalesce(aus.wv, 0), 'err', coalesce(aus.err, 0), 'mb', coalesce(aus.mb, 0), 'ne', coalesce(aus.ne, 0),
      'gz_aus', coalesce(aus.gz_aus, 0), 'gz_err', coalesce(aus.gz_err, 0), 'ein_ang', coalesce(ein.ein_ang, 0),
      'gz_ein', coalesce(ein.gz_ein, 0)))
      from aus full join ein on ein.nst = aus.nst and ein.std = aus.std), '[]'::jsonb),
    't', coalesce((select jsonb_agg(jsonb_build_object('nst', nst, 'tag', tag)) from (select distinct nst, tag from a) x), '[]'::jsonb))
$$;
revoke all on function telefonie.r_agent_stunden(date, date, int) from public, anon, authenticated;
grant execute on function telefonie.r_agent_stunden(date, date, int) to telefonie_dev_leser;

-- ================================================================ TEIL B · nur DEV (kjlkneodyvfqgaukdjvb)
-- Stellvertreter: ruft die Live-Funktion über dblink auf (wie 62/64). In DEV die Kommentarzeichen entfernen.
-- create or replace function telefonie.r_agent_stunden(p_von date, p_bis date, p_grenze int default 10) returns jsonb
-- language sql security definer set search_path = '' as $$
--   select telefonie.r_live(format('select telefonie.r_agent_stunden(%L::date, %L::date, %s)', p_von, p_bis, p_grenze)) $$;
-- revoke all on function telefonie.r_agent_stunden(date, date, int) from public, anon, authenticated;

-- ================================================================ TEIL C · DEV UND LIVE
-- C1) performance_ticks: neue Spalten (alte Zeilen bleiben leer = „vor Umstellung“, daran erkennt das Board den Stand)
alter table public.performance_ticks add column if not exists d_nicht_erfolgreich_ups integer;
alter table public.performance_ticks add column if not exists d_nicht_erfolgreich_wka integer;
alter table public.performance_ticks add column if not exists d_nicht_moeglich integer;

-- C2) Abgleich-Trigger: wie bisher, dazu die drei neuen Differenzen.
--     WKA nicht erfolgreich = wka_oem_nicht_erfolgreich + wka_ups_nicht_erfolgreich
--     (geprüft 30.11.2026 in Live: gesamt_nicht_erfolgreich = OEM + UPS + diese beiden, 601 Zeilen ab 01.10., 0 Abweichungen;
--      gesamt_nicht_moeglich = oem_nicht_moeglich + ups_nicht_moeglich, ebenfalls 0 Abweichungen)
create or replace function public.performance_tick() returns trigger
language plpgsql security definer set search_path = public as $$
declare heute date := (now() at time zone 'Europe/Berlin')::date;
  a_oem int; a_my int; a_yes int; a_sy int; a_nicht int; a_ups int; a_wka int; a_om numeric; a_m numeric;
  a_nups int; a_nwka int; a_nm int;
  u boolean := tg_op = 'UPDATE';
begin
  if new.date is distinct from heute then return new; end if;
  a_oem := coalesce(new.oem_gesamt,0)            - case when u then coalesce(old.oem_gesamt,0) else 0 end;
  a_my  := coalesce(new.oem_my,0)                - case when u then coalesce(old.oem_my,0) else 0 end;
  a_yes := coalesce(new.oem_yes,0)               - case when u then coalesce(old.oem_yes,0) else 0 end;
  a_sy  := coalesce(new.oem_sy,0)                - case when u then coalesce(old.oem_sy,0) else 0 end;
  a_nicht := coalesce(new.oem_nicht_erfolgreich,0) - case when u then coalesce(old.oem_nicht_erfolgreich,0) else 0 end;
  a_ups := coalesce(new.ups_yes,0)               - case when u then coalesce(old.ups_yes,0) else 0 end;
  a_wka := coalesce(new.wka_gesamt_yes,0)        - case when u then coalesce(old.wka_gesamt_yes,0) else 0 end;
  a_om  := coalesce(new.oem_margenerhoehung,0)   - case when u then coalesce(old.oem_margenerhoehung,0) else 0 end;
  a_m   := coalesce(new.gesamt_margenerhoehung,0)- case when u then coalesce(old.gesamt_margenerhoehung,0) else 0 end;
  a_nups := coalesce(new.ups_nicht_erfolgreich,0) - case when u then coalesce(old.ups_nicht_erfolgreich,0) else 0 end;
  a_nwka := coalesce(new.wka_oem_nicht_erfolgreich,0) + coalesce(new.wka_ups_nicht_erfolgreich,0)
          - case when u then coalesce(old.wka_oem_nicht_erfolgreich,0) + coalesce(old.wka_ups_nicht_erfolgreich,0) else 0 end;
  a_nm  := coalesce(new.gesamt_nicht_moeglich,0) - case when u then coalesce(old.gesamt_nicht_moeglich,0) else 0 end;
  if a_oem<>0 or a_my<>0 or a_yes<>0 or a_sy<>0 or a_nicht<>0 or a_ups<>0 or a_wka<>0 or a_om<>0 or a_m<>0
     or a_nups<>0 or a_nwka<>0 or a_nm<>0 then
    insert into public.performance_ticks (employee_id, date, d_oem, d_my, d_yes, d_sy, d_nicht, d_ups, d_wka, d_oem_marge, d_marge,
                                          d_nicht_erfolgreich_ups, d_nicht_erfolgreich_wka, d_nicht_moeglich)
    values (new.employee_id, new.date, a_oem, a_my, a_yes, a_sy, a_nicht, a_ups, a_wka, a_om, a_m, a_nups, a_nwka, a_nm);
  end if;
  return new;
exception when others then
  return new; -- der Datenimport darf nie an den Ticks scheitern
end $$;

-- C3) Board-Abfrage: je Mitarbeiter und Stunde (3CX) + CRM-Ticks je Stunde + Tage mit Anrufen.
--     Rechte wie telefonate_daten: nur Staff, SDL nur eigenes Team. param: grenze, employee_ids (optional).
create or replace function public.telefonate_agent_stunden(p_von date, p_bis date, p_param jsonb default '{}'::jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  g int := coalesce((p_param->>'grenze')::int, 10);
  sdl uuid[] := telefonie.b_sdl_team();
  emp uuid[];
  roh jsonb;
  r jsonb;
begin
  if not public.is_staff() then raise exception 'Keine Berechtigung'; end if;
  if p_param ? 'employee_ids' and jsonb_typeof(p_param->'employee_ids') = 'array' then
    emp := array(select x::uuid from jsonb_array_elements_text(p_param->'employee_ids') x);
  end if;
  if sdl is not null then
    emp := case when emp is null then sdl else array(select unnest(emp) intersect select unnest(sdl)) end;
  end if;
  roh := telefonie.r_agent_stunden(p_von, p_bis, g);

  with m as (
    select m.nebenstelle, m.employee_id id from public.telefonie_nebenstellen m
    where m.gueltig_ab <= p_bis and (m.gueltig_bis is null or m.gueltig_bis >= p_von)
      and (emp is null or m.employee_id = any (emp))),
  z as (
    select m.id, (j->>'std')::int std, sum((j->>'wv')::int) wv, sum((j->>'err')::int) err, sum((j->>'mb')::int) mb,
           sum((j->>'ne')::int) ne, sum((j->>'gz_aus')::int) gz_aus, sum((j->>'gz_err')::int) gz_err,
           sum((j->>'ein_ang')::int) ein_ang, sum((j->>'gz_ein')::int) gz_ein
    from jsonb_array_elements(roh->'z') j join m on m.nebenstelle = j->>'nst' group by 1, 2),
  t as (
    select m.id, count(distinct (j->>'tag')::date) n
    from jsonb_array_elements(roh->'t') j join m on m.nebenstelle = j->>'nst' group by 1),
  k as (
    select k.employee_id id, least(greatest(extract(hour from k.ts at time zone 'Europe/Berlin')::int, 8), 17) std,
           sum(k.d_oem + k.d_ups + k.d_wka) opt, sum(k.d_nicht) nerf_oem,
           sum(k.d_nicht + coalesce(k.d_nicht_erfolgreich_ups, 0) + coalesce(k.d_nicht_erfolgreich_wka, 0)) nerf,
           sum(k.d_nicht_moeglich) nm
    from public.performance_ticks k
    where k.date between p_von and p_bis and (emp is null or k.employee_id = any (emp))
    group by 1, 2)
  select jsonb_build_object(
    'z', coalesce((select jsonb_agg(jsonb_build_object('employee_id', id, 'std', std, 'wv', wv, 'err', err, 'mb', mb, 'ne', ne,
            'gz_aus', gz_aus, 'gz_err', gz_err, 'ein_ang', ein_ang, 'gz_ein', gz_ein)) from z), '[]'::jsonb),
    'tage', coalesce((select jsonb_agg(jsonb_build_object('employee_id', id, 'n', n)) from t), '[]'::jsonb),
    'crm', coalesce((select jsonb_agg(jsonb_build_object('employee_id', id, 'std', std, 'opt', opt, 'nerf', nerf,
            'nerf_oem', nerf_oem, 'nm', nm)) from k), '[]'::jsonb),
    -- erster Tag mit den neuen Tick-Spalten (null = Umstellung noch nicht aktiv)
    'crm_neu_ab', (select min(k.date) from public.performance_ticks k where k.d_nicht_moeglich is not null))
  into r;
  return r;
end;
$$;
revoke all on function public.telefonate_agent_stunden(date, date, jsonb) from public, anon;
grant execute on function public.telefonate_agent_stunden(date, date, jsonb) to authenticated;
