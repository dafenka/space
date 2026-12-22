// dafenka.com/bisikan: surat yang pengirimnya izinkan tampil dan sudah dipilih Dafenka, lengkap dengan balasannya.
import { ambil, aman, halaman, kursor, lama, lanjutan, pesan, tanggal } from './_lib/halaman.mjs';

const PERIHAL = { pertanyaan: 'Pertanyaan', cerita: 'Cerita', sapaan: 'Sapaan', masukan: 'Masukan' };
const BATAS = 24;

const surat = s => `<article class="surat">
  <div class="kertas" data-pp="${aman(s.paper)}" data-ink="${aman(s.ink)}">
    <p class="kop"><span>${PERIHAL[s.kind] || ''}</span><time datetime="${aman(s.tanggal)}">${tanggal(s.tanggal)}</time></p>
    <p class="tulisan">${aman(s.body)}</p>
    <p class="ttd${s.sender ? '' : ' tanpa'}">${s.sender ? `Salam, ${aman(s.sender)}` : 'tanpa nama'}</p>
  </div>${s.balasan ? `
  <div class="balasan"><img src="/media/potret-200.webp" alt="" width="36" height="36" loading="lazy" decoding="async"><div><p class="oleh">Dafenka membalas</p><p>${aman(s.balasan)}</p></div></div>` : ''}
</article>`;

export async function GET(req) {
  const url = new URL(req.url, 'https://dafenka.com'), geser = lanjutan(url, 'tampil_at');
  const kepala = { gelap: true, jalan: '/bisikan', judul: 'Dinding bisikan · Dafenka Rythan', ket: 'Surat-surat yang dititipkan ke Dafenka dan boleh dibaca semua orang, beserta balasannya.' };
  let baris;
  try {
    ({ isi: baris } = await ambil('bisik', {
      select: 'id,kind,body,sender,ink,paper,tanggal,tampil_at,balasan', order: 'tampil_at.desc,id.desc', limit: BATAS + 1, ...geser,
    }));
  } catch (e) {
    console.error('bisikan:', e?.message);
    return halaman({ ...kepala, status: 503, isi: pesan('Dindingnya belum bisa dibuka', 'Databasenya sedang tidak menjawab. Coba lagi sebentar lagi.', '<a class="tbl" href="/bisikan">Coba lagi</a>') });
  }
  const tampil = baris.slice(0, BATAS), dalam = 'or' in geser;
  return halaman({
    ...kepala,
    robot: dalam ? 'noindex, follow' : undefined,
    isi: `<section id="suratmu" class="suratmu" hidden aria-live="polite"></section>
<div class="kepala">
  <h1>Dinding bisikan</h1>
  <p>Surat yang dititipkan ke saya, dan pengirimnya mengizinkan semua orang ikut membaca.</p>
</div>
${tampil.length ? `<div class="dinding">
${tampil.map(surat).join('\n')}
</div>` : `<div class="kosong"><p>${dalam ? 'Tidak ada lagi surat yang lebih lama.' : 'Dindingnya masih kosong. Suratmu bisa jadi yang pertama.'}</p><a class="tbl terang" href="${dalam ? '/bisikan' : '/?dinding#bisik'}">${dalam ? 'Kembali ke yang terbaru' : 'Tulis surat'}</a></div>`}
${baris.length > BATAS ? lama(`/bisikan?sebelum=${kursor(tampil.at(-1), 'tampil_at')}`, 'Surat yang lebih lama') : ''}${tampil.length && dalam ? '<p class="lama"><a href="/bisikan">Kembali ke yang terbaru</a></p>' : ''}`,
  });
}
export const HEAD = GET;
