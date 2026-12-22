-- Bisik di dafenka.com: tempat surat dari pengunjung disimpan.

create extension if not exists pgcrypto with schema extensions;

-- 1. Surat-suratnya
create table if not exists public.bisik (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  kind        text not null check (kind in ('pertanyaan', 'cerita', 'sapaan', 'masukan')),
  body        text not null check (char_length(body) between 1 and 280),
  sender      text check (sender is null or char_length(sender) <= 40),
  ink         text not null default 'biru' check (ink in ('biru', 'hitam', 'merah')),
  paper       text not null default 'garis' check (paper in ('garis', 'polos', 'kotak')),
  read_at     timestamptz
);
create index if not exists bisik_created_at_idx on public.bisik (created_at desc);

-- Pengunjung tidak bisa membaca, mengubah, atau menghapus surat.
-- RLS menyala tanpa policy, jadi surat hanya bisa masuk lewat fungsi send_bisik.
alter table public.bisik enable row level security;
revoke all on table public.bisik from anon, authenticated;

-- 2. Pembatas kiriman, di skema yang tidak terbuka ke API
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.settings (
  key   text primary key,
  value text not null
);
insert into private.settings (key, value)
values ('salt', encode(extensions.gen_random_bytes(16), 'hex'))
on conflict (key) do nothing;

-- Hanya sidik acak dari alamat IP (bukan IP-nya), disimpan paling lama sehari.
create table if not exists private.bisik_hits (
  hash text not null,
  at   timestamptz not null default now()
);
create index if not exists bisik_hits_hash_at_idx on private.bisik_hits (hash, at);

-- 3. Satu-satunya pintu masuk surat
create or replace function public.send_bisik(
  p_kind    text,
  p_body    text,
  p_sender  text default null,
  p_ink     text default 'biru',
  p_paper   text default 'garis',
  p_website text default null
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_body   text := btrim(coalesce(p_body, ''));
  v_sender text := nullif(btrim(coalesce(p_sender, '')), '');
  v_hdr    json := coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json);
  v_ip     text;
  v_salt   text;
  v_hash   text;
begin
  -- Kolom tersembunyi yang terisi berarti robot: jawab seolah berhasil, tanpa menyimpan.
  if coalesce(p_website, '') <> '' then
    return json_build_object('ok', true);
  end if;

  if p_kind is null or p_kind not in ('pertanyaan', 'cerita', 'sapaan', 'masukan') then
    raise exception 'bad_kind' using errcode = '22023';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 280 then
    raise exception 'bad_body' using errcode = '22023';
  end if;
  if v_sender is not null and char_length(v_sender) > 40 then
    raise exception 'bad_sender' using errcode = '22023';
  end if;

  v_ip := coalesce(
    nullif(v_hdr ->> 'cf-connecting-ip', ''),
    nullif(btrim(split_part(coalesce(v_hdr ->> 'x-forwarded-for', ''), ',', 1)), ''),
    nullif(v_hdr ->> 'x-real-ip', ''),
    'unknown');
  select value into v_salt from private.settings where key = 'salt';
  v_hash := encode(extensions.digest(v_ip || ':' || coalesce(v_salt, ''), 'sha256'), 'hex');

  delete from private.bisik_hits where at < now() - interval '1 day';

  -- Paling banyak 3 surat per 10 menit dan 20 surat per hari dari satu alamat.
  if (select count(*) from private.bisik_hits where hash = v_hash and at > now() - interval '10 minutes') >= 3
     or (select count(*) from private.bisik_hits where hash = v_hash) >= 20 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  -- Paling banyak 300 surat per hari untuk semua pengunjung.
  if (select count(*) from public.bisik where created_at > now() - interval '1 day') >= 300 then
    raise exception 'full' using errcode = 'P0001';
  end if;

  insert into private.bisik_hits (hash) values (v_hash);
  insert into public.bisik (kind, body, sender, ink, paper)
  values (
    p_kind, v_body, v_sender,
    case when p_ink in ('biru', 'hitam', 'merah') then p_ink else 'biru' end,
    case when p_paper in ('garis', 'polos', 'kotak') then p_paper else 'garis' end
  );
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.send_bisik(text, text, text, text, text, text) from public;
grant execute on function public.send_bisik(text, text, text, text, text, text) to anon, authenticated;

-- 4. Denyut kecil untuk ping harian, supaya proyek gratis tidak tertidur
create or replace function public.heartbeat()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now() $$;

revoke all on function public.heartbeat() from public;
grant execute on function public.heartbeat() to anon, authenticated;

notify pgrst, 'reload schema';
