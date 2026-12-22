// Server ruang admin dafenka.com (Supabase Edge Function, tanpa pustaka luar).
//
// Halaman admin memanggilnya lewat admin.dafenka.com/api/… (lihat admin/vercel.json), jadi cookie sesinya
// milik admin.dafenka.com dan tidak bisa dibaca JavaScript.
//
// Cara masuk: server memberi tantangan acak, browser menandatanganinya dengan private key (Ed25519),
// lalu server mencocokkan tanda tangannya dengan kunci publik yang tersimpan. Private key-nya tidak pernah dikirim.
//
// Fungsi ini di-deploy dengan verify_jwt mati karena pemeriksaan aksesnya dilakukan di sini.

type Data = Record<string, unknown>;

const DB = Deno.env.get('SUPABASE_URL') ?? '';
const LOKAL = !DB.startsWith('https://');
const RAHASIA = (() => {
  try {
    const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    const v = k.default ?? Object.values(k)[0];
    if (v) return String(v);
  } catch { /* proyek yang masih memakai kunci lama */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
})();
// kunci jenis baru (sb_secret_…) hanya boleh dikirim di header apikey
const KEPALA: Record<string, string> = RAHASIA.startsWith('ey')
  ? { apikey: RAHASIA, authorization: `Bearer ${RAHASIA}` }
  : { apikey: RAHASIA };

const ASAL = new Set(['https://admin.dafenka.com', 'https://dafenka-admin.vercel.app', ...(LOKAL ? ['https://localhost:8911'] : [])]);
const COOKIE = '__Host-dafenka-admin';
const WADAH = 'kiriman';
const MAKS_FILE = 50 * 1024 * 1024;
const UMUR_TANTANGAN = 3 * 60 * 1000;
const EKSTENSI: Record<string, string> = {
  'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif',
  'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg',
  'audio/webm': 'weba', 'audio/wav': 'wav', 'audio/x-wav': 'wav',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov',
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const GAMBAR = /^[0-9a-f-]{36}\.(webp|jpg|png|gif)$/;
const VIDEO = /^[0-9a-f-]{36}\.(mp4|webm|mov)$/;
const AUDIO = /^[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|weba|wav)$/;

class Galat extends Error {
  constructor(public status: number, public kode: string) {
    super(kode);
  }
}

/* ── alat kecil ── */
const enc = new TextEncoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dariB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const acak = (n: number) => b64(crypto.getRandomValues(new Uint8Array(n)));
const sidik = async (s: string) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (x) => x.toString(16).padStart(2, '0')).join('');
const teks = (v: unknown, maks: number): string | null => {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim();
  if (s.length > maks * 2 || [...s].length > maks) throw new Galat(400, 'terlalu_panjang');
  return s || null;
};
const angka = (v: unknown, maks: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(Math.round(v * 10) / 10, maks) : null;

function jawab(status: number, isi: unknown, cookie?: string): Response {
  const h = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  if (cookie) h.append('set-cookie', cookie);
  return new Response(JSON.stringify(isi), { status, headers: h });
}

/* ── database dan penyimpanan ── */
async function rpc<T>(nama: string, isi: Data = {}): Promise<T> {
  const r = await fetch(`${DB}/rest/v1/rpc/${nama}`, {
    method: 'POST',
    headers: { ...KEPALA, 'content-type': 'application/json' },
    body: JSON.stringify(isi),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const g = await r.json().catch(() => ({})) as { code?: string; message?: string };
    if (g.code === '23514' && /bisik_izin_check/.test(g.message ?? '')) throw new Galat(409, 'tanpa_izin');
    if (g.code === '23514') throw new Galat(400, 'isi');
    if (g.message === 'berkas') throw new Galat(409, 'berkas');
    console.error('rpc', nama, r.status, g.code, g.message);
    throw new Galat(502, 'database');
  }
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}

async function hapusBerkas(paths: string[]): Promise<void> {
  if (!paths.length) return;
  const bebas = await rpc<string[]>('admin_berkas_bebas', { p_paths: paths });
  if (!bebas.length) return;
  const r = await fetch(`${DB}/storage/v1/object/${WADAH}`, {
    method: 'DELETE',
    headers: { ...KEPALA, 'content-type': 'application/json' },
    body: JSON.stringify({ prefixes: bebas }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    console.error('hapus file', r.status, await r.text());
    return; // tetap tercatat, jadi dicoba lagi saat bersih-bersih berikutnya
  }
  await r.body?.cancel();
  await rpc('admin_berkas_lupakan', { p_paths: bebas });
}

/* ── tantangan dan tanda tangan ── */
const kunciHmac = crypto.subtle.importKey('raw', enc.encode(`dafenka-admin|${RAHASIA}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);

async function buatTantangan(): Promise<string> {
  const isi = `${Date.now().toString(36)}.${acak(18)}`;
  return `${isi}.${b64(new Uint8Array(await crypto.subtle.sign('HMAC', await kunciHmac, enc.encode(isi))))}`;
}

/** Mengembalikan bagian acaknya kalau tantangan ini buatan server dan masih baru. */
async function periksaTantangan(t: unknown): Promise<string> {
  const m = typeof t === 'string' ? /^([0-9a-z]{6,12})\.([A-Za-z0-9_-]{24})\.([A-Za-z0-9_-]{43})$/.exec(t) : null;
  if (!m) throw new Galat(400, 'tantangan');
  const asli = await crypto.subtle.verify('HMAC', await kunciHmac, dariB64(m[3]), enc.encode(`${m[1]}.${m[2]}`));
  const umur = Date.now() - parseInt(m[1], 36);
  if (!asli || umur < -5000 || umur > UMUR_TANTANGAN) throw new Galat(400, 'tantangan');
  return m[2];
}

async function sah(publik: string, tanda: unknown, baris: string[]): Promise<boolean> {
  if (typeof tanda !== 'string' || !/^[A-Za-z0-9_-]{86}$/.test(tanda)) return false;
  try {
    const k = await crypto.subtle.importKey('raw', dariB64(publik), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, k, dariB64(tanda), enc.encode(['dafenka-admin', ...baris].join('\n')));
  } catch {
    return false;
  }
}
const publikSah = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]{43}$/.test(v);

/* ── sesi ── */
const cookieSesi = (token: string, ingat: boolean) =>
  `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict${ingat ? '; Max-Age=2592000' : ''}`;
const cookieHapus = `${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0`;

function tokenDari(req: Request): string | null {
  for (const c of (req.headers.get('cookie') ?? '').split(';')) {
    const i = c.indexOf('=');
    if (i > 0 && c.slice(0, i).trim() === COOKIE) {
      const v = c.slice(i + 1).trim();
      return /^[A-Za-z0-9_-]{43}$/.test(v) ? v : null;
    }
  }
  return null;
}

function perangkat(req: Request): string {
  const u = req.headers.get('user-agent') ?? '';
  const apa = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows'
    : /Mac OS X/.test(u) ? 'Mac' : /CrOS/.test(u) ? 'Chromebook' : /Linux/.test(u) ? 'Linux' : 'perangkat lain';
  const lewat = /SamsungBrowser/.test(u) ? 'Samsung Internet' : /OPR\/|Opera/.test(u) ? 'Opera' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox'
    : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Browser';
  return `${lewat} di ${apa}`;
}

/* ── kiriman ── */
function rapikanMedia(v: unknown): { media: Data[]; berkas: string[] } {
  if (!Array.isArray(v) || v.length > 10) throw new Galat(400, 'media');
  const berkas: string[] = [];
  const file = (p: unknown, pola: RegExp, wajib = true): string | null => {
    if ((p === null || p === undefined) && !wajib) return null;
    if (typeof p !== 'string' || !pola.test(p)) throw new Galat(400, 'media');
    berkas.push(p);
    return p;
  };
  const media = v.map((m: Data): Data => {
    const ukur = { lebar: angka(m?.lebar, 10000), tinggi: angka(m?.tinggi, 10000) };
    switch (m?.jenis) {
      case 'foto':
        return { jenis: 'foto', berkas: file(m.berkas, GAMBAR), kecil: file(m.kecil, GAMBAR, false), ...ukur, alt: teks(m.alt, 300) };
      case 'video':
        return { jenis: 'video', berkas: file(m.berkas, VIDEO), sampul: file(m.sampul, GAMBAR, false), ...ukur, durasi: angka(m.durasi, 86400), alt: teks(m.alt, 300) };
      case 'audio':
        return { jenis: 'audio', berkas: file(m.berkas, AUDIO), durasi: angka(m.durasi, 86400), judul: teks(m.judul, 120) };
      case 'youtube':
        if (typeof m.video !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(m.video)) throw new Galat(400, 'media');
        return { jenis: 'youtube', video: m.video, sampul: file(m.sampul, GAMBAR, false), ...ukur, judul: teks(m.judul, 200) };
      case 'tautan': {
        let u: URL;
        try {
          u = new URL(String(m.url));
        } catch {
          throw new Galat(400, 'tautan');
        }
        if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.href.length > 2000) throw new Galat(400, 'tautan');
        return { jenis: 'tautan', url: u.href, judul: teks(m.judul, 200) };
      }
    }
    throw new Galat(400, 'media');
  });
  return { media, berkas };
}

const HURUF = 'abcdefghijkmnpqrstuvwxyz23456789';
const kodeKiriman = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => HURUF[x % 32]).join('');

async function simpanKiriman(id: string | null, isi: Data): Promise<Response> {
  const judul = teks(isi.judul, 120), tulisan = teks(isi.teks, 5000) ?? '';
  const { media, berkas } = rapikanMedia(isi.media ?? []);
  if (!judul && !tulisan && !media.length) throw new Galat(400, 'kosong');
  const r = await rpc<{ kiriman: Data; lepas: string[] } | null>('admin_kiriman_simpan', {
    p_id: id, p_kode: kodeKiriman(), p_judul: judul, p_teks: tulisan, p_media: media, p_berkas: berkas, p_terbit: isi.terbit === true,
  });
  if (!r) throw new Galat(404, 'tidak_ada');
  await hapusBerkas(r.lepas);
  return jawab(200, { kiriman: r.kiriman });
}

/** Judul dan gambar sampul diambil di sini, supaya halaman publik tidak perlu menghubungi YouTube sebelum videonya diputar. */
async function youtube(isi: Data): Promise<Response> {
  const id = isi.video;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(id)) throw new Galat(400, 'tautan');
  const o = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(8000) })
    .catch(() => null);
  if (o && [400, 401, 403, 404].includes(o.status)) throw new Galat(404, 'youtube');
  const info = o?.ok ? await o.json().catch(() => ({})) as Data : {};
  let sampul: string | null = null, lebar = 480, tinggi = 360;
  for (const [nama, w, h] of [['maxresdefault', 1280, 720], ['hqdefault', 480, 360]] as const) {
    const g = await fetch(`https://i.ytimg.com/vi/${id}/${nama}.jpg`, { signal: AbortSignal.timeout(8000) }).catch(() => null);
    if (!g?.ok || !/^image\/jpeg/.test(g.headers.get('content-type') ?? '')) continue;
    const path = `${crypto.randomUUID()}.jpg`;
    await rpc('admin_berkas_catat', { p_path: path });
    const s = await fetch(`${DB}/storage/v1/object/${WADAH}/${path}`, {
      method: 'POST',
      headers: { ...KEPALA, 'content-type': 'image/jpeg', 'cache-control': 'max-age=31536000' },
      body: await g.arrayBuffer(),
      signal: AbortSignal.timeout(15000),
    });
    if (s.ok) [sampul, lebar, tinggi] = [path, w, h];
    break;
  }
  return jawab(200, { jenis: 'youtube', video: id, judul: teks(info.title, 200), sampul, lebar, tinggi });
}

async function izinUnggah(isi: Data): Promise<Response> {
  const ext = EKSTENSI[String(isi.jenis)];
  if (!ext) throw new Galat(415, 'jenis_file');
  if (typeof isi.ukuran !== 'number' || !(isi.ukuran > 0)) throw new Galat(400, 'isi');
  if (isi.ukuran > MAKS_FILE) throw new Galat(413, 'file_besar');
  const path = `${crypto.randomUUID()}.${ext}`;
  await rpc('admin_berkas_catat', { p_path: path });
  const r = await fetch(`${DB}/storage/v1/object/upload/sign/${WADAH}/${path}`, {
    method: 'POST', headers: { ...KEPALA, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(15000),
  });
  const u = await r.json().catch(() => ({})) as { url?: string };
  const token = r.ok && u.url ? new URL(u.url, 'http://x').searchParams.get('token') : null;
  if (!token) {
    console.error('izin unggah', r.status);
    throw new Galat(502, 'penyimpanan');
  }
  return jawab(200, { path, token });
}

/* ── pintu masuk ── */
async function tangani(req: Request): Promise<Response> {
  const url = new URL(req.url), cara = req.method;
  const jalan = url.pathname.replace(/^.*?\/admin(?=\/|$)/, '').replace(/\/+$/, '');
  const asal = req.headers.get('origin');

  // Permintaan yang mengubah sesuatu hanya diterima dari halaman adminnya sendiri.
  if (cara !== 'GET') {
    if (!asal || !ASAL.has(asal)) throw new Galat(403, 'asal');
    const sfs = req.headers.get('sec-fetch-site');
    if (sfs && sfs !== 'same-origin') throw new Galat(403, 'asal');
  }
  let isi: Data = {};
  if (cara !== 'GET' && cara !== 'DELETE') {
    if (!/^application\/json\b/.test(req.headers.get('content-type') ?? '')) throw new Galat(415, 'isi');
    const t = await req.text();
    if (t.length > 100_000) throw new Galat(413, 'isi');
    try {
      isi = JSON.parse(t || '{}');
    } catch {
      throw new Galat(400, 'isi');
    }
    if (!isi || typeof isi !== 'object' || Array.isArray(isi)) throw new Galat(400, 'isi');
  }
  const token = tokenDari(req), hash = token ? await sidik(token) : '';

  /* tanpa sesi */
  if (jalan === '/keadaan' && cara === 'GET') {
    const [sesi, publik] = await Promise.all([hash ? rpc<Data | null>('admin_sesi_cek', { p_hash: hash }) : null, rpc<string | null>('admin_kunci_aktif')]);
    return jawab(200, { masuk: !!sesi, siap: !!publik }, sesi?.ingat ? cookieSesi(token!, true) : undefined);
  }
  if (jalan === '/tantangan' && cara === 'POST') return jawab(200, { tantangan: await buatTantangan() });

  if (jalan === '/masuk' && cara === 'POST') {
    const n = await periksaTantangan(isi.tantangan), publik = await rpc<string | null>('admin_kunci_aktif');
    if (!publik) throw new Galat(409, 'belum_siap');
    if (!(await sah(publik, isi.tanda, ['masuk', asal!, String(isi.tantangan)]))) throw new Galat(401, 'kunci');
    const t = acak(32), ingat = isi.ingat === true;
    const h = await rpc<string>('admin_masuk', { p_publik: publik, p_acak: n, p_sesi_hash: await sidik(t), p_perangkat: perangkat(req), p_ingat: ingat });
    if (h !== 'ok') throw new Galat(h === 'kunci' ? 401 : 400, h);
    if (hash) await rpc('admin_keluar', { p_hash: hash });
    return jawab(200, { ok: true }, cookieSesi(t, ingat));
  }
  if (jalan === '/siapkan' && cara === 'POST') {
    await periksaTantangan(isi.tantangan);
    if (typeof isi.kode !== 'string' || !/^[0-9a-f]{40}$/.test(isi.kode)) throw new Galat(400, 'kode');
    if (!publikSah(isi.publik)) throw new Galat(400, 'isi');
    if (!(await sah(isi.publik, isi.tanda, ['siapkan', asal!, String(isi.tantangan), isi.kode, isi.publik]))) throw new Galat(401, 'kunci');
    const t = acak(32), ingat = isi.ingat === true;
    const h = await rpc<string>('admin_siapkan', { p_kode_hash: await sidik(isi.kode), p_publik: isi.publik, p_sesi_hash: await sidik(t), p_perangkat: perangkat(req), p_ingat: ingat });
    if (h !== 'ok') throw new Galat(h === 'kode' ? 403 : 409, h);
    return jawab(200, { ok: true }, cookieSesi(t, ingat));
  }
  if (jalan === '/keluar' && cara === 'POST') {
    if (hash) await rpc('admin_keluar', { p_hash: hash });
    return jawab(200, { ok: true }, cookieHapus);
  }

  /* mulai dari sini harus sudah masuk */
  const sesi = hash ? await rpc<Data | null>('admin_sesi_cek', { p_hash: hash }) : null;
  if (!sesi) return jawab(401, { galat: 'sesi' }, token ? cookieHapus : undefined);
  const [, bagian, id = '', lebih] = jalan.split('/');
  if (lebih !== undefined) throw new Galat(404, 'jalan');
  const perluId = () => {
    if (!UUID.test(id)) throw new Galat(404, 'tidak_ada');
    return id;
  };
  const kursor = () => {
    const m = /^(\d{4}-\d\d-\d\dT[\d:.]{8,15}(?:Z|[+-]\d\d:\d\d))_([0-9a-f-]{36})$/.exec(url.searchParams.get('sebelum') ?? '');
    return m && UUID.test(m[2]) ? { p_waktu: m[1], p_id: m[2] } : {};
  };

  if (bagian === 'ringkas' && cara === 'GET' && !id) {
    const { yatim, ...r } = await rpc<Data & { yatim: string[] }>('admin_ringkas');
    if (yatim.length) {
      const p = hapusBerkas(yatim).catch((e) => console.error('bersih-bersih', e?.message));
      // deno-lint-ignore no-explicit-any
      const er = (globalThis as any).EdgeRuntime;
      if (er?.waitUntil) er.waitUntil(p);
      else await p;
    }
    return jawab(200, r);
  }

  if (bagian === 'surat') {
    if (cara === 'GET' && !id) {
      const s = url.searchParams.get('saring') ?? 'semua';
      if (!['baru', 'dinding', 'semua'].includes(s)) throw new Galat(400, 'isi');
      const batas = 30, surat = await rpc<Data[]>('admin_surat_daftar', { p_saring: s, ...kursor(), p_batas: batas + 1 });
      return jawab(200, { surat: surat.slice(0, batas), lagi: surat.length > batas });
    }
    if (cara === 'POST' && id === 'dibaca') {
      const ids = Array.isArray(isi.ids) ? isi.ids.filter((x): x is string => typeof x === 'string' && UUID.test(x)).slice(0, 100) : [];
      return jawab(200, { jumlah: ids.length ? await rpc<number>('admin_surat_dibaca', { p_ids: ids }) : 0 });
    }
    if (cara === 'PATCH') {
      const u: Data = { p_id: perluId() };
      if (typeof isi.dibaca === 'boolean') u.p_dibaca = isi.dibaca;
      if (typeof isi.tampil === 'boolean') u.p_tampil = isi.tampil;
      if (isi.balasan === null || typeof isi.balasan === 'string') u.p_balasan = teks(isi.balasan, 1000) ?? '';
      const s = await rpc<Data | null>('admin_surat_ubah', u);
      if (!s) throw new Galat(404, 'tidak_ada');
      return jawab(200, { surat: s });
    }
    if (cara === 'DELETE') {
      if (!(await rpc<boolean>('admin_surat_hapus', { p_id: perluId() }))) throw new Galat(404, 'tidak_ada');
      return jawab(200, { ok: true });
    }
  }

  if (bagian === 'kiriman') {
    if (cara === 'GET' && !id) {
      const batas = 20, k = await rpc<Data[]>('admin_kiriman_daftar', { ...kursor(), p_batas: batas + 1 });
      return jawab(200, { kiriman: k.slice(0, batas), lagi: k.length > batas });
    }
    if (cara === 'POST' && !id) return await simpanKiriman(null, isi);
    if (cara === 'PUT') return await simpanKiriman(perluId(), isi);
    if (cara === 'DELETE') {
      const r = await rpc<{ lepas: string[] } | null>('admin_kiriman_hapus', { p_id: perluId() });
      if (!r) throw new Galat(404, 'tidak_ada');
      await hapusBerkas(r.lepas);
      return jawab(200, { ok: true });
    }
  }

  if (bagian === 'berkas' && cara === 'POST' && !id) return await izinUnggah(isi);
  if (bagian === 'berkas' && cara === 'POST' && id === 'batal') {
    const p = Array.isArray(isi.paths) ? isi.paths.filter((x): x is string => typeof x === 'string' && x.length < 60).slice(0, 30) : [];
    await hapusBerkas(p);
    return jawab(200, { ok: true });
  }
  if (bagian === 'youtube' && cara === 'POST' && !id) return await youtube(isi);

  if (bagian === 'perangkat') {
    if (cara === 'GET' && !id) return jawab(200, { perangkat: await rpc('admin_sesi_daftar', { p_hash: hash }) });
    if (cara === 'DELETE') return jawab(200, { jumlah: await rpc('admin_sesi_hapus', { p_hash: hash, p_id: id === 'lain' ? null : perluId() }) });
  }

  // Mengganti kunci tetap meminta kunci lama, jadi sesi yang dicuri saja tidak cukup.
  if (bagian === 'kunci' && cara === 'POST' && !id) {
    const n = await periksaTantangan(isi.tantangan), lama = await rpc<string | null>('admin_kunci_aktif');
    if (!lama || !publikSah(isi.publik)) throw new Galat(400, 'isi');
    const baris = ['ganti', asal!, String(isi.tantangan), isi.publik];
    if (!(await sah(lama, isi.tanda, baris)) || !(await sah(isi.publik, isi.tanda_baru, baris))) throw new Galat(401, 'kunci');
    const h = await rpc<string>('admin_kunci_ganti', { p_lama: lama, p_baru: isi.publik, p_acak: n, p_sesi_hash: hash });
    if (h !== 'ok') throw new Galat(409, h);
    return jawab(200, { ok: true });
  }
  throw new Galat(404, 'jalan');
}

Deno.serve(async (req) => {
  try {
    return await tangani(req);
  } catch (e) {
    if (e instanceof Galat) return jawab(e.status, { galat: e.kode });
    console.error('galat', e instanceof Error ? `${e.name}: ${e.message}` : e);
    return jawab(e instanceof Error && e.name === 'TimeoutError' ? 504 : 500, { galat: 'server' });
  }
});
