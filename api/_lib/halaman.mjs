// Bagian yang dipakai bersama oleh halaman /bisikan, /kiriman, dan cuplikannya di halaman utama.
// Berkas di folder yang namanya diawali garis bawah tidak menjadi alamat sendiri di Vercel.
const LOGO = 'M 1281.320312 1189.539062 L 1050 1810.460938 L 1136.179688 1810.460938 L 1337.390625 1270.300781 L 1738.828125 1270.300781 C 1762.5 1270.300781 1774.058594 1278.679688 1778.550781 1285.550781 C 1783.039062 1292.410156 1785.609375 1301.339844 1774.289062 1320.828125 C 1768.320312 1331.101562 1761.121094 1340.898438 1754.601562 1350.980469 L 1386.890625 1350.929688 L 1215.730469 1810.460938 L 1291.570312 1789.898438 C 1469.828125 1741.550781 1636.308594 1629.339844 1756.46875 1485.578125 L 1646.078125 1485.578125 C 1561.320312 1571.53125 1457.980469 1642.21875 1348.359375 1685.769531 L 1443 1431.691406 L 1798.289062 1431.738281 L 1819.769531 1431.738281 C 1850.449219 1431.738281 1863.441406 1442.101562 1867.351562 1448.960938 C 1871.269531 1455.808594 1873.621094 1467.429688 1855.941406 1491.46875 C 1814.160156 1548.300781 1765.890625 1601.140625 1712.800781 1648.601562 L 1681.910156 1676.230469 L 1808.441406 1810.460938 L 1919.410156 1810.460938 L 1796.109375 1679.640625 C 1841.398438 1636.070312 1883.960938 1589.691406 1921.011719 1539.289062 C 1951.230469 1498.179688 1959.679688 1447.789062 1937.488281 1408.921875 C 1919.511719 1377.421875 1886.109375 1359.570312 1847.429688 1353.691406 C 1866.28125 1316.070312 1867 1273.261719 1846.160156 1241.378906 C 1823.929688 1207.359375 1783.21875 1189.539062 1738.828125 1189.539062 L 1281.320312 1189.539062';
export const DB = 'https://wyrcglvlpvzekqhxieke.supabase.co';
const KUNCI = 'sb_publishable_j5JZtCs4xn3iqkBHhxtrbw_RsmcU9H3'; // kunci publik, sama dengan yang ada di index.html
export const SITUS = 'https://dafenka.com';
export const berkas = path => `${DB}/storage/v1/object/public/kiriman/${encodeURIComponent(path)}`;

const GANTI = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const aman = s => String(s ?? '').replace(/[&<>"']/g, c => GANTI[c]);

/** Membaca tabel lewat pintu yang sama dengan pengunjung, jadi yang belum terbit tidak mungkin ikut terbaca. */
export async function ambil(tabel, q, lain = {}) {
  const r = await fetch(`${DB}/rest/v1/${tabel}?${new URLSearchParams(q)}`, { headers: { apikey: KUNCI, ...lain }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`database menjawab ${r.status}`);
  return { isi: await r.json(), jumlah: Number(r.headers.get('content-range')?.split('/')[1]) || 0 };
}

const KURSOR = /^(\d{4}-\d\d-\d\dT[\d:.]{8,15}(?:Z|[+-]\d\d:\d\d))_([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
/** Saringan "lebih lama dari ini" untuk halaman berikutnya. Kursor yang bentuknya aneh diabaikan. */
export function lanjutan(url, kolom) {
  const m = KURSOR.exec(url.searchParams.get('sebelum') ?? '');
  return m ? { or: `(${kolom}.lt."${m[1]}",and(${kolom}.eq."${m[1]}",id.lt.${m[2]}))` } : {};
}
export const kursor = (baris, kolom) => encodeURIComponent(`${baris[kolom]}_${baris.id}`);

const hari = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
export const tanggal = t => hari.format(new Date(/T/.test(t) ? t : `${t}T12:00:00+07:00`));

const PANAH = '<svg class="pn" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3v4.5A2.5 2.5 0 0 0 6 10h6.5M9.5 7l3 3-3 3"/></svg>';

export function halaman({ judul, ket, jalan, gambar, gelap = false, isi, status = 200, simpan = 'public, max-age=0, s-maxage=10, stale-while-revalidate=20', jenis = 'website', robot }) {
  const bagian = gelap ? 'bisikan' : 'kiriman', warna = gelap ? '#060606' : '#f2f2f0', alamat = SITUS + jalan;
  const tab = (id, nama) => `<a href="/${id}"${bagian === id ? ' aria-current="page"' : ''}>${nama}</a>`;
  const html = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${aman(judul)}</title>
<meta name="description" content="${aman(ket)}">
${robot || status !== 200 ? `<meta name="robots" content="${robot || 'noindex'}">` : `<link rel="canonical" href="${aman(alamat)}">`}
<meta name="theme-color" content="${warna}">
<meta property="og:type" content="${jenis}">
<meta property="og:site_name" content="Dafenka Rythan">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="${aman(judul)}">
<meta property="og:description" content="${aman(ket)}">
<meta property="og:url" content="${aman(alamat)}">
<meta property="og:image" content="${aman(gambar || `${SITUS}/media/og.png`)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/media/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/media/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/v1/inter-tight-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/v1/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/halaman/halaman.css">
<script type="module" src="/halaman/halaman.js"></script>
</head>
<body class="${gelap ? 'malam' : 'siang'}">
<a class="lewati" href="#isi">Lewati ke isi</a>
<header class="atas">
  <a class="cap" href="/" aria-label="Dafenka Rythan, halaman utama"><svg viewBox="1030 1170 928 661" aria-hidden="true"><path fill="currentColor" d="${LOGO}"/></svg></a>
  <nav class="tab" aria-label="Halaman">${tab('kiriman', 'Kiriman')}${tab('bisikan', 'Bisikan')}</nav>
  <a class="ajak" href="/${gelap ? '?dinding' : ''}#bisik" aria-label="Kirim bisikan">${PANAH}<span class="pjg">Kirim bisikan</span><span class="pdk">Bisik</span></a>
</header>
<main id="isi" tabindex="-1">
${isi}
</main>
<footer class="bawah"><a href="/">dafenka.com</a><a href="mailto:hi@dafenka.com">hi@dafenka.com</a><span>© ${new Date().getFullYear()} Dafenka Rythan</span></footer>
</body>
</html>
`;
  return new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': status === 200 ? simpan : 'no-store' } });
}

export const pesan = (judul, teks, tombol = '') => `<div class="pesan"><h1>${judul}</h1><p>${teks}</p>${tombol}</div>`;
export const lama = (alamat, teks) => `<p class="lama"><a class="tbl" href="${alamat}" rel="next">${teks}</a></p>`;
