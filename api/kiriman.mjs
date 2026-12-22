// dafenka.com/kiriman (semua kiriman) dan dafenka.com/kiriman/<kode> (satu kiriman, dengan pratinjau tautannya sendiri).
import { ambil, aman, berkas, halaman, kursor, lama, lanjutan, pesan, tanggal } from './_lib/halaman.mjs';

const BATAS = 10;
const angka = n => (Number.isFinite(n) && n > 0 ? Math.round(n) : null);
const ukur = m => (angka(m.lebar) && angka(m.tinggi) ? ` width="${angka(m.lebar)}" height="${angka(m.tinggi)}"` : '');
const jam = d => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;

/** Baris kosong memisahkan paragraf, dan alamat web di dalam tulisan menjadi tautan. */
const tulisan = t => aman(t).split(/\n{2,}/).filter(p => p.trim()).map(p => `<p>${p.trim().replace(/\n/g, '<br>')
  .replace(/https?:\/\/(?:(?!&(?:quot|lt|gt|#39);)[^\s<])+/g, u => {
    const ekor = /[.,:!?)\]]+$/.exec(u)?.[0] ?? '', a = u.slice(0, u.length - ekor.length);
    return `<a href="${a}" target="_blank" rel="noopener nofollow">${a.replace(/^https?:\/\/(www\.)?/, '')}</a>${ekor}`;
  })}</p>`).join('\n');

const foto = (m, i, n, awal) => {
  const penuh = berkas(m.berkas), lebar = angka(m.lebar) || 1920, lebarKecil = Math.round(Math.min(1, 960 / Math.max(m.lebar || 1, m.tinggi || 1)) * lebar);
  const kecil = m.kecil && lebarKecil < lebar && !m.berkas.endsWith('.gif') ? berkas(m.kecil) : null; // GIF ditampilkan utuh supaya tetap bergerak
  const set = kecil ? ` srcset="${kecil} ${lebarKecil}w, ${penuh} ${lebar}w" sizes="${n > 1 ? '(min-width:900px) 330px, 50vw' : '(min-width:900px) 660px, 100vw'}"` : '';
  return `<a class="foto" href="${penuh}" data-foto${m.alt ? '' : ` aria-label="${n > 1 ? `Foto ${i + 1} dari ${n}` : 'Foto'}"`}><img src="${kecil || penuh}"${set}${ukur(m)} alt="${aman(m.alt)}" loading="${awal && !i ? 'eager' : 'lazy'}" decoding="async"></a>`;
};
const lain = {
  video: m => `<video controls playsinline preload="${m.sampul ? 'none' : 'metadata'}" src="${berkas(m.berkas)}"${m.sampul ? ` poster="${berkas(m.sampul)}"` : ''}${ukur(m)}${m.alt ? ` aria-label="${aman(m.alt)}"` : ' aria-label="Video"'}></video>`,
  audio: m => `<figure class="suara"${angka(m.durasi) ? ` data-durasi="${Number(m.durasi)}"` : ''}><figcaption>${aman(m.judul || 'Rekaman suara')}${m.durasi ? ` <small>${jam(m.durasi)}</small>` : ''}</figcaption><audio controls preload="none" src="${berkas(m.berkas)}"></audio></figure>`,
  youtube: m => `<a class="yt" href="https://www.youtube.com/watch?v=${aman(m.video)}" data-yt="${aman(m.video)}" target="_blank" rel="noopener">${m.sampul ? `<img src="${berkas(m.sampul)}"${ukur(m)} alt="" loading="lazy" decoding="async">` : ''}<span class="yt-p" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13L19 12z"/></svg></span><span class="yt-j"><b>${aman(m.judul || 'Putar video')}</b> <small>YouTube</small></span></a>`,
  tautan: m => {
    let tuan = '';
    try { tuan = new URL(m.url).hostname.replace(/^www\./, ''); } catch { return ''; }
    return /^https?:/i.test(m.url) ? `<a class="taut" href="${aman(m.url)}" target="_blank" rel="noopener nofollow"><span>${aman(m.judul || tuan)}<small>${aman(tuan)}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>` : '';
  },
};
/** Foto yang berurutan dikumpulkan menjadi satu susunan. */
function lampiran(media, awal) {
  const hasil = [];
  let deret = [];
  const tutup = () => {
    if (deret.length) hasil.push(`<div class="foto-foto n${Math.min(deret.length, 4)}${deret.length % 2 ? ' ganjil' : ''}">${deret.map((m, i) => foto(m, i, deret.length, awal && !hasil.length)).join('')}</div>`);
    deret = [];
  };
  for (const m of media) {
    if (m.jenis === 'foto') deret.push(m);
    else {
      tutup();
      hasil.push(lain[m.jenis]?.(m) ?? '');
    }
  }
  tutup();
  return hasil.join('\n');
}

function kiriman(k, satu, awal = satu) {
  const h = satu ? 'h1' : 'h2', alamat = `/kiriman/${k.kode}`, hari = tanggal(k.terbit_at);
  return `<article class="pos${satu ? ' satu' : ''}">
  <p class="hari">${satu ? '' : `<a href="${alamat}">`}<time datetime="${aman(k.terbit_at)}">${hari}</time>${satu ? '' : '</a>'}</p>
  <div class="isi">
    ${k.judul ? `<${h}>${satu ? aman(k.judul) : `<a href="${alamat}">${aman(k.judul)}</a>`}</${h}>` : `<${h} class="vh">Kiriman ${hari}</${h}>`}
    ${tulisan(k.teks)}
    ${lampiran(k.media, awal)}
    <p class="kaki"><button type="button" class="tbl" data-bagi="${alamat}" hidden>Bagikan</button></p>
  </div>
</article>`;
}

export async function GET(req) {
  const url = new URL(req.url, 'https://dafenka.com'), kode = url.searchParams.get('kode') ?? /^\/kiriman\/([a-z0-9]{8})$/.exec(url.pathname)?.[1];
  const geser = kode ? {} : lanjutan(url, 'terbit_at'), dalam = 'or' in geser;
  const kepala = { jalan: '/kiriman', judul: 'Kiriman · Dafenka Rythan', ket: 'Tulisan, foto, suara, dan video dari Dafenka Rythan.' };
  let baris;
  try {
    ({ isi: baris } = await ambil('kiriman', { select: 'id,kode,judul,teks,media,terbit_at', ...(kode ? { kode: `eq.${/^[a-z0-9]{8}$/.test(kode) ? kode : '-'}`, limit: 1 } : { order: 'terbit_at.desc,id.desc', limit: BATAS + 1, ...geser }) }));
  } catch (e) {
    console.error('kiriman:', e?.message);
    return halaman({ ...kepala, status: 503, isi: pesan('Kirimannya belum bisa dibuka', 'Databasenya sedang tidak menjawab. Coba lagi sebentar lagi.', `<a class="tbl" href="${kode ? `/kiriman/${aman(kode)}` : '/kiriman'}">Coba lagi</a>`) });
  }

  if (kode) {
    const k = baris[0];
    if (!k) return halaman({ ...kepala, status: 404, judul: 'Kiriman tidak ditemukan · Dafenka Rythan', isi: pesan('Kiriman ini tidak ada', 'Mungkin tautannya salah, atau kirimannya sudah saya tarik.', '<a class="tbl" href="/kiriman">Lihat kiriman lain</a>') });
    const g = k.media.map(m => (m.jenis === 'foto' ? m.kecil || m.berkas : m.sampul)).find(Boolean), rata = k.teks.replace(/\s+/g, ' ').trim();
    const ringkas = rata.length > 160 ? rata.slice(0, 157).replace(/\s\S*$/, '') + '…' : rata;
    return halaman({
      jalan: `/kiriman/${k.kode}`, jenis: 'article', gambar: g && berkas(g),
      judul: `${k.judul || (rata ? rata.slice(0, 60).replace(/\s\S*$/, rata.length > 60 ? '…' : '$&') : `Kiriman ${tanggal(k.terbit_at)}`)} · Dafenka Rythan`,
      ket: ringkas || `Kiriman Dafenka Rythan, ${tanggal(k.terbit_at)}.`,
      isi: `${kiriman(k, true)}\n<p class="lama"><a href="/kiriman">Lihat semua kiriman</a></p>`,
    });
  }
  const tampil = baris.slice(0, BATAS);
  return halaman({
    ...kepala,
    robot: dalam ? 'noindex, follow' : undefined,
    isi: `<div class="kepala">
  <h1>Kiriman</h1>
  <p>Tulisan, foto, suara, dan video yang saya simpan di sini.</p>
</div>
${tampil.length ? `<div class="daftar">
${tampil.map((k, i) => kiriman(k, false, !i)).join('\n')}
</div>` : `<div class="kosong"><p>${dalam ? 'Tidak ada lagi kiriman yang lebih lama.' : 'Belum ada kiriman. Nanti yang baru muncul di sini.'}</p>${dalam ? '<a class="tbl" href="/kiriman">Kembali ke yang terbaru</a>' : ''}</div>`}
${baris.length > BATAS ? lama(`/kiriman?sebelum=${kursor(tampil.at(-1), 'terbit_at')}`, 'Kiriman yang lebih lama') : ''}${tampil.length && dalam ? '<p class="lama"><a href="/kiriman">Kembali ke yang terbaru</a></p>' : ''}`,
  });
}
export const HEAD = GET;
