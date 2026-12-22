-- Dinding bisikan, kiriman, dan ruang admin untuk dafenka.com.
-- Fungsi send_bisik yang dipakai halaman lama sengaja tidak disentuh.

-- ── 1. Bisikan: izin pengirim, dinding, balasan ──────────────────────────────

alter table public.bisik
  add column if not exists boleh_tampil boolean not null default false,
  add column if not exists tampil_at    timestamptz,
  add column if not exists balasan      text,
  add column if not exists balasan_at   timestamptz,
  add column if not exists tautan_hash  text,
  add column if not exists tanggal      date generated always as ((created_at at time zone 'Asia/Jakarta')::date) stored;

comment on column public.bisik.boleh_tampil is 'Pilihan pengirim. Surat yang false tidak bisa ditempel di dinding, siapa pun yang mencoba.';
comment on column public.bisik.tampil_at is 'Diisi saat Dafenka menempel surat di dinding. Kosong berarti tidak terlihat pengunjung.';
comment on column public.bisik.tautan_hash is 'Sidik tautan rahasia pengirim untuk melihat balasan. Tautannya sendiri tidak disimpan.';

alter table public.bisik
  add constraint bisik_izin_check    check (tampil_at is null or boleh_tampil),
  add constraint bisik_balasan_check check (balasan is null or char_length(balasan) between 1 and 1000),
  add constraint bisik_balasan_at_check check ((balasan is null) = (balasan_at is null)),
  add constraint bisik_tautan_check  check (tautan_hash is null or tautan_hash ~ '^[0-9a-f]{64}$');

create unique index if not exists bisik_tautan_idx on public.bisik (tautan_hash) where tautan_hash is not null;
create index if not exists bisik_dinding_idx on public.bisik (tampil_at desc, id desc) where tampil_at is not null;

-- Pengunjung hanya bisa membaca surat yang sudah ditempel, dan hanya kolom yang memang untuk umum.
-- Jam persis, tanda dibaca, dan sidik tautan tidak pernah terbuka.
create policy "Surat di dinding boleh dibaca siapa saja" on public.bisik
  for select to anon, authenticated
  using (tampil_at is not null and tampil_at <= now());
grant select (id, kind, body, sender, ink, paper, tanggal, tampil_at, balasan, balasan_at)
  on table public.bisik to anon, authenticated;

-- Pintu masuk surat untuk formulir yang baru: sama dengan send_bisik, ditambah izin dan tautan balasan.
create or replace function public.kirim_bisik(
  p_kind         text,
  p_body         text,
  p_sender       text    default null,
  p_ink          text    default 'biru',
  p_paper        text    default 'garis',
  p_website      text    default null,
  p_boleh_tampil boolean default false,
  p_tautan       text    default null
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
  v_tautan text;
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

  if p_tautan ~ '^[A-Za-z0-9_-]{22,64}$' then
    v_tautan := encode(extensions.digest(p_tautan, 'sha256'), 'hex');
    -- Surat yang sama dikirim ulang karena jawabannya terlambat: sudah sampai, jangan disimpan dua kali.
    if exists (select 1 from public.bisik where tautan_hash = v_tautan) then
      return json_build_object('ok', true);
    end if;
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

  insert into public.bisik (kind, body, sender, ink, paper, boleh_tampil, tautan_hash)
  values (
    p_kind, v_body, v_sender,
    case when p_ink in ('biru', 'hitam', 'merah') then p_ink else 'biru' end,
    case when p_paper in ('garis', 'polos', 'kotak') then p_paper else 'garis' end,
    coalesce(p_boleh_tampil, false),
    v_tautan
  )
  on conflict (tautan_hash) where tautan_hash is not null do nothing;
  insert into private.bisik_hits (hash) values (v_hash);
  return json_build_object('ok', true);
end;
$$;
revoke all on function public.kirim_bisik(text, text, text, text, text, text, boolean, text) from public, anon, authenticated;
grant execute on function public.kirim_bisik(text, text, text, text, text, text, boolean, text) to anon, authenticated;

-- Pengirim yang menyimpan tautan rahasianya bisa melihat apakah suratnya sudah dibalas.
create or replace function public.cek_surat(p_tautan text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'body', b.body, 'kind', b.kind, 'sender', b.sender, 'ink', b.ink, 'paper', b.paper, 'tanggal', b.tanggal,
    'boleh_tampil', b.boleh_tampil, 'ditempel', coalesce(b.tampil_at <= now(), false),
    'balasan', b.balasan, 'balasan_at', b.balasan_at)
  from public.bisik b
  where p_tautan ~ '^[A-Za-z0-9_-]{22,64}$'
    and b.tautan_hash = encode(extensions.digest(p_tautan, 'sha256'), 'hex');
$$;
revoke all on function public.cek_surat(text) from public, anon, authenticated;
grant execute on function public.cek_surat(text) to anon, authenticated;

-- ── 2. Kiriman: teks, foto, audio, video, tautan ─────────────────────────────

create table if not exists public.kiriman (
  id        uuid primary key default gen_random_uuid(),
  kode      text not null unique check (kode ~ '^[a-z0-9]{8}$'),
  judul     text check (judul is null or char_length(judul) between 1 and 120),
  teks      text not null default '' check (char_length(teks) <= 5000),
  media     jsonb not null default '[]'::jsonb check (jsonb_typeof(media) = 'array' and jsonb_array_length(media) <= 10),
  terbit_at timestamptz,
  dibuat_at timestamptz not null default now(),
  diubah_at timestamptz not null default now(),
  constraint kiriman_isi_check check (judul is not null or btrim(teks) <> '' or jsonb_array_length(media) > 0)
);
comment on column public.kiriman.terbit_at is 'Kosong berarti draf. Pengunjung hanya melihat yang waktunya sudah lewat.';
create index if not exists kiriman_terbit_idx on public.kiriman (terbit_at desc, id desc) where terbit_at is not null;
create index if not exists kiriman_dibuat_idx on public.kiriman (dibuat_at desc, id desc);

alter table public.kiriman enable row level security;
revoke all on table public.kiriman from anon, authenticated;
create policy "Kiriman yang terbit boleh dibaca siapa saja" on public.kiriman
  for select to anon, authenticated
  using (terbit_at is not null and terbit_at <= now());
grant select (id, kode, judul, teks, media, terbit_at) on table public.kiriman to anon, authenticated;

-- Tempat file kiriman. Bisa dibaca lewat alamatnya, tetapi tidak bisa didaftar, diunggah, atau dihapus pengunjung.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kiriman', 'kiriman', true, 52428800, array[
  'image/webp', 'image/jpeg', 'image/png', 'image/gif',
  'audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-wav',
  'video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Catatan file yang diunggah, supaya file yang batal dipakai bisa dibersihkan.
create table if not exists private.berkas (
  path       text primary key,
  dibuat_at  timestamptz not null default now(),
  kiriman_id uuid references public.kiriman (id) on delete set null
);
create index if not exists berkas_kiriman_idx on private.berkas (kiriman_id);

-- ── 3. Kunci admin ───────────────────────────────────────────────────────────
-- Yang disimpan hanya kunci publik. Private key dibuat di perangkat pemilik dan tidak pernah dikirim ke sini.

create table if not exists private.admin_kunci (
  id         uuid primary key default gen_random_uuid(),
  publik     text not null unique check (publik ~ '^[A-Za-z0-9_-]{43}$'),
  dibuat_at  timestamptz not null default now(),
  dicabut_at timestamptz
);
create unique index if not exists admin_kunci_satu_aktif on private.admin_kunci ((true)) where dicabut_at is null;

-- Kode sekali pakai untuk mendaftarkan kunci pertama, atau kunci baru kalau yang lama hilang.
create table if not exists private.admin_kode (
  hash       text primary key,
  dibuat_at  timestamptz not null default now(),
  habis_at   timestamptz not null,
  dipakai_at timestamptz
);

create table if not exists private.admin_sesi (
  id         uuid primary key default gen_random_uuid(),
  hash       text not null unique check (hash ~ '^[0-9a-f]{64}$'),
  kunci_id   uuid not null references private.admin_kunci (id) on delete cascade,
  perangkat  text not null default '' check (char_length(perangkat) <= 80),
  ingat      boolean not null default false,
  dibuat_at  timestamptz not null default now(),
  dipakai_at timestamptz not null default now(),
  habis_at   timestamptz not null
);
create index if not exists admin_sesi_kunci_idx on private.admin_sesi (kunci_id);

-- Tantangan yang sudah dijawab, supaya satu tanda tangan tidak bisa dipakai dua kali.
create table if not exists private.admin_terpakai (
  acak     text primary key,
  habis_at timestamptz not null
);

revoke all on all tables in schema private from public, anon, authenticated, service_role;

-- Dipanggil pemilik dari SQL Editor Supabase: select private.buat_kode_admin();
create or replace function private.buat_kode_admin(p_berlaku interval default interval '7 days')
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kode text := encode(extensions.gen_random_bytes(20), 'hex');
begin
  delete from private.admin_kode where dipakai_at is null or dipakai_at < now() - interval '90 days';
  insert into private.admin_kode (hash, habis_at)
  values (encode(extensions.digest(v_kode, 'sha256'), 'hex'), now() + p_berlaku);
  return v_kode;
end;
$$;
revoke all on function private.buat_kode_admin(interval) from public, anon, authenticated, service_role;

create or replace function private.sesi_baru(p_kunci uuid, p_hash text, p_perangkat text, p_ingat boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into private.admin_sesi (kunci_id, hash, perangkat, ingat, habis_at)
  values (p_kunci, p_hash, left(coalesce(p_perangkat, ''), 80), coalesce(p_ingat, false),
          now() + case when p_ingat then interval '30 days' else interval '12 hours' end);
$$;
revoke all on function private.sesi_baru(uuid, text, text, boolean) from public, anon, authenticated, service_role;

-- Benar hanya untuk pemakaian pertama.
create or replace function private.pakai_tantangan(p_acak text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from private.admin_terpakai where habis_at < now();
  insert into private.admin_terpakai (acak, habis_at) values (p_acak, now() + interval '10 minutes')
  on conflict (acak) do nothing;
  return found;
end;
$$;
revoke all on function private.pakai_tantangan(text) from public, anon, authenticated, service_role;

-- ── 4. Fungsi untuk server admin (Edge Function), tidak bisa dipanggil pengunjung ──

create or replace function public.admin_kunci_aktif()
returns text
language sql
stable
security definer
set search_path = ''
as $$ select publik from private.admin_kunci where dicabut_at is null $$;

create or replace function public.admin_siapkan(
  p_kode_hash text, p_publik text, p_sesi_hash text, p_perangkat text, p_ingat boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kunci uuid;
begin
  if exists (select 1 from private.admin_kunci where publik = p_publik) then return 'kunci'; end if;
  update private.admin_kode set dipakai_at = now()
  where hash = p_kode_hash and dipakai_at is null and habis_at > now();
  if not found then return 'kode'; end if;
  update private.admin_kunci set dicabut_at = now() where dicabut_at is null;
  delete from private.admin_sesi where true; -- lewat API, Supabase menolak DELETE tanpa WHERE
  insert into private.admin_kunci (publik) values (p_publik) returning id into v_kunci;
  perform private.sesi_baru(v_kunci, p_sesi_hash, p_perangkat, p_ingat);
  return 'ok';
end;
$$;

create or replace function public.admin_masuk(
  p_publik text, p_acak text, p_sesi_hash text, p_perangkat text, p_ingat boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kunci uuid;
begin
  if not private.pakai_tantangan(p_acak) then return 'tantangan'; end if;
  select id into v_kunci from private.admin_kunci where publik = p_publik and dicabut_at is null;
  if not found then return 'kunci'; end if;
  delete from private.admin_sesi where habis_at < now();
  perform private.sesi_baru(v_kunci, p_sesi_hash, p_perangkat, p_ingat);
  return 'ok';
end;
$$;

-- Mengganti kunci: hanya dengan tanda tangan kunci lama (diperiksa server admin) dan sesi yang masih berlaku.
create or replace function public.admin_kunci_ganti(
  p_lama text, p_baru text, p_acak text, p_sesi_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kunci uuid;
begin
  if not private.pakai_tantangan(p_acak) then return 'tantangan'; end if;
  if exists (select 1 from private.admin_kunci where publik = p_baru) then return 'kunci'; end if;
  update private.admin_kunci set dicabut_at = now() where publik = p_lama and dicabut_at is null;
  if not found then return 'kunci'; end if;
  insert into private.admin_kunci (publik) values (p_baru) returning id into v_kunci;
  delete from private.admin_sesi where hash <> p_sesi_hash;
  update private.admin_sesi set kunci_id = v_kunci where hash = p_sesi_hash;
  return 'ok';
end;
$$;

-- Memeriksa sesi. Sesi "ingat perangkat ini" diperpanjang selama masih dipakai.
create or replace function public.admin_sesi_cek(p_hash text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  s private.admin_sesi%rowtype;
begin
  select a.* into s from private.admin_sesi a
  join private.admin_kunci k on k.id = a.kunci_id and k.dicabut_at is null
  where a.hash = p_hash and a.habis_at > now();
  if not found then return null; end if;
  if s.dipakai_at < now() - interval '10 minutes' then
    update private.admin_sesi
    set dipakai_at = now(), habis_at = case when ingat then now() + interval '30 days' else habis_at end
    where id = s.id returning * into s;
  end if;
  return json_build_object('id', s.id, 'ingat', s.ingat, 'habis_at', s.habis_at);
end;
$$;

create or replace function public.admin_sesi_daftar(p_hash text)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object(
    'id', id, 'perangkat', perangkat, 'ingat', ingat, 'dibuat_at', dibuat_at, 'dipakai_at', dipakai_at, 'ini', hash = p_hash)
    order by (hash = p_hash) desc, dipakai_at desc), '[]'::json)
  from private.admin_sesi where habis_at > now();
$$;

-- p_id kosong: keluarkan semua perangkat selain yang sedang dipakai.
create or replace function public.admin_sesi_hapus(p_hash text, p_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  delete from private.admin_sesi where case when p_id is null then hash <> p_hash else id = p_id end;
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function public.admin_keluar(p_hash text)
returns void
language sql
security definer
set search_path = ''
as $$ delete from private.admin_sesi where hash = p_hash $$;

create or replace function public.admin_ringkas()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'baru',      (select count(*) from public.bisik where read_at is null),
    'dinding',   (select count(*) from public.bisik where tampil_at is not null),
    'surat',     (select count(*) from public.bisik),
    'terbit',    (select count(*) from public.kiriman where terbit_at is not null),
    'draf',      (select count(*) from public.kiriman where terbit_at is null),
    'terpakai',  (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o where o.bucket_id = 'kiriman'),
    'kunci_at',  (select dibuat_at from private.admin_kunci where dicabut_at is null),
    'yatim',     (select coalesce(json_agg(y.path), '[]'::json) from (
                    select b.path from private.berkas b
                    where b.kiriman_id is null and b.dibuat_at < now() - interval '1 day'
                    order by b.dibuat_at limit 50) y));
$$;

-- Surat untuk ruang admin. Sidik tautan pengirim tidak ikut, cukup tanda apakah tautannya ada.
create or replace function private.surat_json(b public.bisik)
returns json
language sql
immutable
set search_path = ''
as $$
  select json_build_object(
    'id', b.id, 'created_at', b.created_at, 'kind', b.kind, 'body', b.body, 'sender', b.sender, 'ink', b.ink, 'paper', b.paper,
    'read_at', b.read_at, 'boleh_tampil', b.boleh_tampil, 'tampil_at', b.tampil_at,
    'balasan', b.balasan, 'balasan_at', b.balasan_at, 'punya_tautan', b.tautan_hash is not null);
$$;
revoke all on function private.surat_json(public.bisik) from public, anon, authenticated, service_role;

-- p_saring: baru, dinding, atau semua. p_waktu dan p_id menunjuk surat terakhir di halaman sebelumnya.
create or replace function public.admin_surat_daftar(
  p_saring text default 'semua', p_waktu timestamptz default null, p_id uuid default null, p_batas integer default 30)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(private.surat_json(x.b) order by x.t desc, (x.b).id desc), '[]'::json)
  from (
    select b, case when p_saring = 'dinding' then b.tampil_at else b.created_at end as t
    from public.bisik b
    where (p_saring <> 'baru' or b.read_at is null)
      and (p_saring <> 'dinding' or b.tampil_at is not null)
      and (p_waktu is null or (case when p_saring = 'dinding' then b.tampil_at else b.created_at end, b.id) < (p_waktu, p_id))
    order by 2 desc, b.id desc
    limit least(greatest(coalesce(p_batas, 30), 1), 100)
  ) x;
$$;

-- Yang kosong tidak diubah. p_balasan berisi teks kosong berarti balasannya dihapus.
create or replace function public.admin_surat_ubah(
  p_id uuid, p_dibaca boolean default null, p_tampil boolean default null, p_balasan text default null)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.bisik%rowtype;
  v_balasan text := btrim(p_balasan);
begin
  update public.bisik s set
    read_at    = case when p_dibaca is null then s.read_at when p_dibaca then coalesce(s.read_at, now()) end,
    tampil_at  = case when p_tampil is null then s.tampil_at when p_tampil then coalesce(s.tampil_at, now()) end,
    balasan    = case when p_balasan is null then s.balasan else nullif(v_balasan, '') end,
    balasan_at = case when p_balasan is null then s.balasan_at when v_balasan = '' then null
                      when v_balasan = s.balasan then s.balasan_at else now() end
  where s.id = p_id returning * into b;
  if not found then return null; end if;
  return private.surat_json(b);
end;
$$;

create or replace function public.admin_surat_dibaca(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.bisik set read_at = now() where id = any (p_ids) and read_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

create or replace function public.admin_surat_hapus(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.bisik where id = p_id;
  return found;
end;
$$;

create or replace function public.admin_kiriman_daftar(
  p_waktu timestamptz default null, p_id uuid default null, p_batas integer default 20)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(to_json(x.k) order by (x.k).dibuat_at desc, (x.k).id desc), '[]'::json)
  from (
    select k from public.kiriman k
    where p_waktu is null or (k.dibuat_at, k.id) < (p_waktu, p_id)
    order by k.dibuat_at desc, k.id desc
    limit least(greatest(coalesce(p_batas, 20), 1), 100)
  ) x;
$$;

create or replace function public.admin_berkas_catat(p_path text)
returns void
language sql
security definer
set search_path = ''
as $$ insert into private.berkas (path) values (p_path) $$;

-- Mengembalikan file yang benar-benar boleh dihapus: tercatat, dan tidak dipakai kiriman mana pun.
create or replace function public.admin_berkas_bebas(p_paths text[])
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(path), '[]'::json) from private.berkas where path = any (p_paths) and kiriman_id is null;
$$;

create or replace function public.admin_berkas_lupakan(p_paths text[])
returns void
language sql
security definer
set search_path = ''
as $$ delete from private.berkas where path = any (p_paths) and kiriman_id is null $$;

-- Menyimpan kiriman dan mengaitkan file-filenya dalam satu langkah.
create or replace function public.admin_kiriman_simpan(
  p_id uuid, p_kode text, p_judul text, p_teks text, p_media jsonb, p_berkas text[], p_terbit boolean)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.kiriman%rowtype;
  v_berkas text[] := coalesce(p_berkas, '{}');
  v_lepas  text[];
begin
  if (select count(*) from private.berkas where path = any (v_berkas) and (kiriman_id is null or kiriman_id = p_id))
     <> (select count(distinct x) from unnest(v_berkas) x) then
    raise exception 'berkas' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.kiriman (kode, judul, teks, media, terbit_at)
    values (p_kode, p_judul, p_teks, p_media, case when p_terbit then now() end)
    returning * into k;
  else
    update public.kiriman
    set judul = p_judul, teks = p_teks, media = p_media, diubah_at = now(),
        terbit_at = case when p_terbit then coalesce(terbit_at, now()) end
    where id = p_id returning * into k;
    if not found then return null; end if;
  end if;
  with lepas as (
    update private.berkas set kiriman_id = null where kiriman_id = k.id and path <> all (v_berkas) returning path)
  select coalesce(array_agg(path), '{}') into v_lepas from lepas;
  update private.berkas set kiriman_id = k.id where path = any (v_berkas);
  return json_build_object('kiriman', to_json(k), 'lepas', to_json(v_lepas));
end;
$$;

create or replace function public.admin_kiriman_hapus(p_id uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lepas text[];
begin
  select coalesce(array_agg(path), '{}') into v_lepas from private.berkas where kiriman_id = p_id;
  delete from public.kiriman where id = p_id;
  if not found then return null; end if;
  return json_build_object('lepas', to_json(v_lepas));
end;
$$;

do $$
declare
  f text;
begin
  for f in
    select p.oid::regprocedure::text from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

notify pgrst, 'reload schema';
