// Cuplikan untuk halaman utama: tiga kiriman terbaru dan jumlah surat di dinding.
import { ambil, berkas } from './_lib/halaman.mjs';

export async function GET() {
  try {
    const [k, b] = await Promise.all([
      ambil('kiriman', { select: 'kode,judul,teks,media,terbit_at', order: 'terbit_at.desc,id.desc', limit: 3 }),
      ambil('bisik', { select: 'id', limit: 1 }, { prefer: 'count=exact' }),
    ]);
    const kiriman = k.isi.map(x => {
      const g = x.media.find(m => m.jenis === 'foto' || m.sampul), rata = x.teks.replace(/\s+/g, ' ').trim();
      return {
        kode: x.kode, terbit_at: x.terbit_at, judul: x.judul, teks: rata.length > 140 ? rata.slice(0, 137).replace(/\s\S*$/, '') + '…' : rata,
        jenis: x.media[0]?.jenis ?? null, gambar: g ? berkas(g.jenis === 'foto' ? g.kecil || g.berkas : g.sampul) : null,
      };
    });
    return Response.json({ kiriman, bisikan: b.jumlah }, { headers: { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=120', 'x-robots-tag': 'noindex' } });
  } catch (e) {
    console.error('cuplikan:', e?.message);
    return Response.json({ kiriman: [], bisikan: 0 }, { status: 503, headers: { 'cache-control': 'no-store' } });
  }
}
