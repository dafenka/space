// Dipanggil Vercel Cron sekali sehari (lihat "crons" di vercel.json).
// Supabase paket gratis menjeda proyek yang lama tidak dipakai. Kalau itu terjadi, surat pengunjung tidak bisa terkirim,
// jadi database disapa sekali sehari. heartbeat() hanya membaca jam server, tidak menulis apa pun.
// Kunci di bawah kunci publik, sama dengan yang ada di index.html.
const DB = 'https://wyrcglvlpvzekqhxieke.supabase.co/rest/v1/rpc/heartbeat';
const KUNCI = 'sb_publishable_j5JZtCs4xn3iqkBHhxtrbw_RsmcU9H3';

export async function GET() {
  let status = 0;
  try {
    const r = await fetch(DB, {
      method: 'POST',
      headers: { apikey: KUNCI, 'content-type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(20000),
    });
    status = r.status;
  } catch (e) {
    console.error('denyut:', e && e.message);
  }
  const ok = status >= 200 && status < 300;
  if (!ok) console.error('denyut: database menjawab', status || 'tidak ada');
  return new Response(ok ? 'ok' : 'gagal', {
    status: ok ? 200 : 502,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      // paling banyak satu panggilan ke database per jam, siapa pun yang membuka alamat ini
      'cache-control': ok ? 'public, max-age=0, s-maxage=3600' : 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
