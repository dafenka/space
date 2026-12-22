import { buatKunci, bacaKunci, tandatangani } from './kunci.js';
import { olah, rekam, bisaRekam, GalatMedia } from './media.js';

const SB = 'https://wyrcglvlpvzekqhxieke.supabase.co';
const SITUS = 'https://dafenka.com';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ── alat kecil ── */
function el(nama, atr = {}, ...anak) {
  const n = document.createElement(nama);
  for (const [k, v] of Object.entries(atr)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...anak.flat().filter(x => x != null && x !== false));
  return n;
}
function ikon(nama) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('aria-hidden', 'true');
  u.setAttribute('href', '#i-' + nama);
  s.append(u);
  return s;
}
const tombol = (teks, gbr, saat, kelas = '') => {
  const b = el('button', { type: 'button', class: `tbl ${kelas}`.trim() }, gbr && ikon(gbr), el('span', {}, teks));
  b.addEventListener('click', () => jalankan(b, () => saat(b)));
  return b;
};
const tombolIkon = (label, gbr, saat) => {
  const b = el('button', { type: 'button', class: 'ik', 'aria-label': label }, ikon(gbr));
  b.addEventListener('click', () => jalankan(b, () => saat(b)));
  return b;
};
const waktu = (t, lengkap) => new Date(t).toLocaleString('id-ID', {
  day: 'numeric', month: 'short', ...(new Date(t).getFullYear() !== new Date().getFullYear() || lengkap ? { year: 'numeric' } : {}), hour: '2-digit', minute: '2-digit',
});
const tanggal = t => new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const jam = d => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
const publik = path => `${SB}/storage/v1/object/public/kiriman/${path}`;

const PESAN = {
  sambungan: 'Tidak tersambung. Periksa internetmu, lalu coba lagi.',
  kunci: 'Private key ini bukan kunci yang terdaftar.',
  tantangan: 'Waktunya habis. Coba sekali lagi.',
  belum_siap: 'Private key-nya belum dibuat. Buka tautan penyiapan dulu.',
  kode: 'Tautan penyiapan ini sudah dipakai atau kedaluwarsa.',
  tanpa_izin: 'Pengirimnya memilih surat ini hanya untuk kamu, jadi tidak bisa ditampilkan.',
  tidak_ada: 'Yang ini sudah tidak ada. Muat ulang daftarnya.',
  terlalu_panjang: 'Tulisannya terlalu panjang.',
  kosong: 'Isi dulu judul, tulisan, atau lampirannya.',
  berkas: 'Salah satu lampiran sudah tidak ada di penyimpanan. Hapus dari daftar, lalu tambahkan lagi.',
  file_besar: 'Filenya lebih dari 50 MB.',
  jenis_file: 'Jenis file ini belum didukung.',
  tautan: 'Tautannya belum benar. Contoh: https://contoh.com',
  youtube: 'Videonya tidak ditemukan, atau pemiliknya melarang video itu ditaruh di situs lain.',
  asal: 'Ruang admin hanya bisa dipakai dari admin.dafenka.com.',
  sesi: 'Sesinya sudah berakhir. Masuk lagi, ya.',
  pendek: 'Private key-nya belum lengkap. Salin semuanya, dari dafenka_ sampai huruf terakhir.',
  salah: 'Ada huruf yang salah di private key ini. Salin ulang dari tempat kamu menyimpannya.',
};
class Gagal extends Error {}
const pesan = e => PESAN[e?.message] || (e instanceof GalatMedia ? e.message : 'Servernya sedang bermasalah. Coba lagi sebentar lagi.');

let jamKabar = 0;
function kabar(teks, salah = false, ...lain) {
  const k = $('#kabar');
  (($$('dialog[open]').pop()) || document.body).append(k); // di atas jendela yang sedang terbuka
  k.replaceChildren(el('span', {}, teks), ...lain);
  k.classList.toggle('galat', salah);
  requestAnimationFrame(() => k.classList.add('tampil'));
  clearTimeout(jamKabar);
  jamKabar = setTimeout(() => k.classList.remove('tampil'), salah ? 7000 : 4500);
}

/** Menjalankan pekerjaan sebuah tombol sekali saja sampai selesai, dan menampilkan galatnya. */
async function jalankan(b, kerja) {
  if (b.getAttribute('aria-disabled') === 'true') return;
  b.setAttribute('aria-disabled', 'true');
  const t = setTimeout(() => b.classList.add('jalan'), 150);
  try {
    return await kerja();
  } catch (e) {
    if (e?.message !== 'sesi') kabar(pesan(e), true);
    if (!(e instanceof Gagal || e instanceof GalatMedia)) console.error(e);
  } finally {
    clearTimeout(t);
    b.removeAttribute('aria-disabled');
    b.classList.remove('jalan');
  }
}

async function api(cara, jalan, isi) {
  let r;
  try {
    r = await fetch('/api' + jalan, {
      method: cara,
      headers: isi === undefined ? {} : { 'content-type': 'application/json' },
      body: isi === undefined ? undefined : JSON.stringify(isi),
      signal: AbortSignal.timeout?.(30000),
    });
  } catch {
    throw new Gagal('sambungan');
  }
  const d = await r.json().catch(() => null);
  if (r.ok && d) return d;
  if (r.status === 401 && d?.galat === 'sesi') sesiHabis();
  throw new Gagal(d?.galat || 'server');
}

async function salin(teks, b) {
  try {
    await navigator.clipboard.writeText(teks);
  } catch {
    throw new GalatMedia('Browser ini menolak menyalin. Tekan lama teksnya, lalu salin.');
  }
  const s = $('span', b), lama = s.textContent;
  if (lama === 'Tersalin') return;
  s.textContent = 'Tersalin';
  setTimeout(() => { s.textContent = lama; }, 2000);
}

/** Pertanyaan ya/tidak. Mengembalikan nilai tombol yang dipilih, atau null kalau ditutup. */
function tanya(judul, isi, pilihan) {
  const d = $('#tanya');
  $('#tanyaJudul').textContent = judul;
  $('#tanyaIsi').textContent = isi;
  $('#tanyaTombol').replaceChildren(...pilihan.map(([nilai, teks, kelas]) => el('button', { type: 'submit', value: nilai, class: `tbl ${kelas || ''}`.trim() }, teks)));
  d.returnValue = '';
  d.showModal();
  return new Promise(ya => d.addEventListener('close', () => ya(d.returnValue || null), { once: true }));
}

/* ── pintu masuk ── */
const PINTU = ['fMasuk', 'fSiapkan', 'belumSiap', 'tidakTersambung'];
function bukaPintu(id) {
  $('#muat').hidden = true;
  $('#ruang').hidden = true;
  $('#pintu').hidden = false;
  for (const p of PINTU) $('#' + p).hidden = p !== id;
  document.title = 'Ruang admin · Dafenka';
}
function sesiHabis() {
  if ($('#ruang').hidden) return;
  simpanNaskah();
  for (const d of $$('dialog[open]')) d.close();
  bukaPintu('fMasuk');
  $('#kunciGalat').textContent = PESAN.sesi;
}
const isiFile = teks => `Private key untuk admin.dafenka.com\n\n${teks}\n\nDibuat ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}. Siapa pun yang memegang kunci ini bisa masuk, jadi jangan dibagikan.\n`;
function unduhTeks(teks) {
  const url = URL.createObjectURL(new Blob([isiFile(teks)], { type: 'text/plain' })), a = el('a', { href: url, download: 'private-key-admin-dafenka.txt' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

let kodeSiap = null, kunciSiap = null;
async function mulai() {
  $('#pintu').hidden = true;
  $('#muat').hidden = false;
  const m = /^#siapkan=([0-9a-f]{40})$/.exec(location.hash);
  if (m) {
    sessionStorage.setItem('siapkan', m[1]);
    history.replaceState(null, '', '/'); // kodenya tidak perlu tertinggal di alamat
  }
  kodeSiap = sessionStorage.getItem('siapkan');
  let k;
  try {
    k = await api('GET', '/keadaan');
  } catch (e) {
    $('#putusSebab').textContent = pesan(e);
    return bukaPintu('tidakTersambung');
  }
  if (kodeSiap) {
    kunciSiap = await buatKunci();
    $('#kunciTeks').textContent = $('#kunciBaru').value = kunciSiap.teks;
    return bukaPintu('fSiapkan');
  }
  if (k.masuk) return masukRuang();
  bukaPintu(k.siap ? 'fMasuk' : 'belumSiap');
}

$('#cobaLagi').addEventListener('click', mulai);
$('#lihat').addEventListener('click', () => {
  const b = $('#lihat'), tampil = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', tampil);
  $('#kunci').type = tampil ? 'text' : 'password';
});
$('#kunci').addEventListener('input', () => { $('#kunciGalat').textContent = ''; });
$('#pilihFile').addEventListener('click', () => $('#fileKunci').click());
$('#fileKunci').addEventListener('change', async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const teks = f.size < 10000 ? await f.text() : '';
  $('#kunci').value = /dafenka_[0-9a-z]{58}/i.exec(teks)?.[0] || '';
  $('#kunciGalat').textContent = $('#kunci').value ? '' : 'Di file itu tidak ada private key.';
  if ($('#kunci').value) $('#fMasuk').requestSubmit();
});
$('#fMasuk').addEventListener('submit', e => {
  e.preventDefault();
  const g = $('#kunciGalat');
  g.textContent = '';
  jalankan($('#fMasuk [type=submit]'), async () => {
    try {
      const k = await bacaKunci($('#kunci').value), { tantangan } = await api('POST', '/tantangan', {});
      await api('POST', '/masuk', { tantangan, tanda: await tandatangani(k, 'masuk', tantangan), ingat: $('#ingat').checked });
      $('#kunci').value = '';
      await masukRuang();
    } catch (x) {
      g.textContent = pesan(x);
      if (/pendek|salah|kunci/.test(x.message)) $('#kunci').focus();
    }
  });
});

$('#salinKunci').addEventListener('click', () => jalankan($('#salinKunci'), () => salin(kunciSiap.teks, $('#salinKunci'))));
$('#unduhKunci').addEventListener('click', () => unduhTeks(kunciSiap.teks));
$('#fSiapkan').addEventListener('submit', e => {
  e.preventDefault();
  const g = $('#siapkanGalat');
  g.textContent = $('#sudahSimpan').checked ? '' : 'Simpan dulu kuncinya, lalu centang kotak di atas.';
  if (g.textContent) return $('#sudahSimpan').focus();
  jalankan($('#fSiapkan [type=submit]'), async () => {
    try {
      const { tantangan } = await api('POST', '/tantangan', {});
      await api('POST', '/siapkan', { kode: kodeSiap, publik: kunciSiap.publik, tantangan, tanda: await tandatangani(kunciSiap, 'siapkan', tantangan, kodeSiap, kunciSiap.publik), ingat: true });
      sessionStorage.removeItem('siapkan');
      kodeSiap = kunciSiap = null;
      $('#kunciTeks').textContent = $('#kunciBaru').value = '';
      await masukRuang();
      kabar('Private key-mu aktif. Kamu sudah masuk.');
    } catch (x) {
      if (x.message === 'kode') {
        sessionStorage.removeItem('siapkan');
        const k = await api('GET', '/keadaan').catch(() => null);
        bukaPintu(k?.siap ? 'fMasuk' : 'belumSiap');
        return kabar(PESAN.kode, true);
      }
      g.textContent = pesan(x);
    }
  });
});

/* ── ruang admin ── */
let ringkas = null, dicekPada = 0;
async function masukRuang() {
  await segarkanRingkas();
  $('#muat').hidden = $('#pintu').hidden = true;
  $('#ruang').hidden = false;
  daftarSurat.saring = ringkas.baru ? 'baru' : 'semua';
  daftarSurat.dimuat = daftarKiriman.dimuat = false;
  buka();
}
async function segarkanRingkas() {
  ringkas = await api('GET', '/ringkas');
  dicekPada = Date.now();
  gambarRingkas();
}
function gambarRingkas() {
  const l = $('#lencana');
  l.hidden = !ringkas.baru;
  l.replaceChildren(String(ringkas.baru), el('span', { class: 'vh' }, ' baru'));
  $('[data-saring=baru] b').textContent = ringkas.baru;
  $('[data-saring=dinding] b').textContent = ringkas.dinding;
  $('[data-saring=semua] b').textContent = ringkas.surat;
  $('#kirimanKet').textContent = ringkas.terbit || ringkas.draf
    ? [ringkas.terbit && `${ringkas.terbit} terbit`, ringkas.draf && `${ringkas.draf} draf`].filter(Boolean).join(', ') + '.' : 'Tulisan, foto, audio, dan video untuk dafenka.com.';
  const mb = ringkas.terpakai / 1048576;
  $('#ruangKet').textContent = `${mb < 10 ? mb.toLocaleString('id-ID', { maximumFractionDigits: 1 }) : Math.round(mb)} MB terpakai dari 1 GB.` + (mb > 850 ? ' Hampir penuh: hapus kiriman lama, atau pakai tautan YouTube untuk video.' : '');
  $('#ruangBar').value = Math.min(100, mb / 10.24);
  $('#kunciKet').textContent = ringkas.kunci_at ? `Dibuat ${tanggal(ringkas.kunci_at)}. Ganti kalau kamu curiga ada yang melihatnya.` : '';
}

const BAGIAN = { bisikan: 'Bisikan', kiriman: 'Kiriman', kunci: 'Kunci' };
let bagian = '';
function buka() {
  if ($('#ruang').hidden) return;
  const b = BAGIAN[location.hash.slice(1)] ? location.hash.slice(1) : 'bisikan', pindah = bagian && b !== bagian;
  bagian = b;
  for (const n of Object.keys(BAGIAN)) {
    $('#v-' + n).hidden = n !== b;
    const a = $(`.tab [href="#${n}"]`);
    if (n === b) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${BAGIAN[b]} · Ruang admin Dafenka`;
  if (pindah) scrollTo(0, 0);
  if (b === 'bisikan' && !daftarSurat.dimuat) muatSurat();
  if (b === 'kiriman' && !daftarKiriman.dimuat) muatKiriman();
  if (b === 'kunci') muatPerangkat();
}
addEventListener('hashchange', () => (/^#siapkan=/.test(location.hash) ? mulai() : buka()));
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || $('#ruang').hidden || Date.now() - dicekPada < 60000) return;
  const lama = ringkas.surat;
  await segarkanRingkas().catch(() => {});
  // surat baru langsung dimuat, kecuali kamu sedang membalas atau sudah menggulir jauh
  if (ringkas.surat !== lama && !$('.balas') && scrollY < 200) muatSurat();
});

/* ── daftar yang dimuat sehalaman demi sehalaman ── */
async function muatDaftar(d, lanjut) {
  const wadah = $(d.wadah), lagi = $(d.lagi), putaran = lanjut ? d.putaran : ++d.putaran;
  wadah.setAttribute('aria-busy', 'true');
  try {
    const h = await api('GET', d.alamat(lanjut ? d.akhir : null));
    if (putaran !== d.putaran) return; // pilihannya sudah diganti sebelum jawabannya datang
    const isi = h[d.nama];
    d.akhir = isi.at(-1) || d.akhir;
    d.dimuat = true;
    const kartu = isi.map(d.kartu);
    if (lanjut) {
      wadah.append(...kartu);
      kartu[0]?.focus({ preventScroll: true });
    } else wadah.replaceChildren(...(kartu.length ? kartu : [d.kosong()]));
    lagi.hidden = !h.lagi;
  } catch (e) {
    if (putaran !== d.putaran || e.message === 'sesi') return;
    if (lanjut) return kabar(pesan(e), true);
    lagi.hidden = true;
    wadah.replaceChildren(el('div', { class: 'kosong' }, el('p', {}, pesan(e)), tombol('Coba lagi', 'segar', () => muatDaftar(d))));
  } finally {
    if (putaran === d.putaran) wadah.setAttribute('aria-busy', 'false');
  }
}
function lepasKartu(d, kartu) {
  const sebelah = kartu.nextElementSibling || kartu.previousElementSibling;
  kartu.classList.add('pergi');
  setTimeout(() => {
    kartu.remove();
    if (!$(d.wadah).children.length) $(d.wadah).replaceChildren(d.kosong());
    (sebelah?.isConnected ? sebelah : $('#isi')).focus({ preventScroll: true });
  }, 250);
}

/* ── bisikan ── */
const PERIHAL = { pertanyaan: 'Pertanyaan', cerita: 'Cerita', sapaan: 'Sapaan', masukan: 'Masukan' };
const daftarSurat = {
  nama: 'surat', wadah: '#surat', lagi: '#suratLagi', saring: 'semua', putaran: 0, dimuat: false, akhir: null, kartu: kartuSurat,
  alamat(z) {
    const q = new URLSearchParams({ saring: this.saring });
    if (z) q.set('sebelum', `${this.saring === 'dinding' ? z.tampil_at : z.created_at}_${z.id}`);
    return '/surat?' + q;
  },
  kosong() {
    const teks = {
      baru: 'Tidak ada bisikan baru. Yang masuk akan muncul di sini.',
      dinding: 'Dindingnya masih kosong. Pilih bisikan yang boleh ditampilkan, lalu tekan Tampilkan.',
      semua: 'Belum ada bisikan yang masuk.',
    }[this.saring];
    return el('div', { class: 'kosong' }, el('p', {}, teks), this.saring === 'baru' && ringkas.surat ? tombol('Lihat semua bisikan', null, () => saringSurat('semua')) : null);
  },
};
function muatSurat() {
  for (const b of $$('[data-saring]')) b.setAttribute('aria-pressed', b.dataset.saring === daftarSurat.saring);
  return muatDaftar(daftarSurat);
}
function saringSurat(s) {
  daftarSurat.saring = s;
  $('#surat').replaceChildren();
  return muatSurat();
}
for (const b of $$('[data-saring]')) b.addEventListener('click', () => saringSurat(b.dataset.saring));
$('#suratLagi').addEventListener('click', e => jalankan(e.currentTarget, () => muatDaftar(daftarSurat, true)));
$('#segarkan').addEventListener('click', e => jalankan(e.currentTarget, async () => { await segarkanRingkas(); await muatSurat(); }));

// Surat dianggap sudah dibaca setelah terlihat sebentar di layar.
const antreBaca = new Set();
let jamBaca = 0;
const pengamat = new IntersectionObserver(es => {
  for (const e of es) {
    clearTimeout(e.target.jamLihat);
    if (e.isIntersecting && !document.hidden) e.target.jamLihat = setTimeout(() => {
      pengamat.unobserve(e.target);
      antreBaca.add(e.target.dataset.id);
      clearTimeout(jamBaca);
      jamBaca = setTimeout(tandaiDibaca, 600);
    }, 1200);
  }
}, { threshold: .6 });
async function tandaiDibaca() {
  const ids = [...antreBaca];
  antreBaca.clear();
  if (!ids.length) return;
  try {
    const { jumlah } = await api('POST', '/surat/dibaca', { ids });
    ringkas.baru = Math.max(0, ringkas.baru - jumlah);
    gambarRingkas();
  } catch { /* tetap dihitung baru, dan ditandai lagi lain kali */ }
}

function kartuSurat(s) {
  const kertas = el('div', { class: 'kertas' + (s.tampil_at ? ' ditempel' : ''), 'data-pp': s.paper, 'data-ink': s.ink },
    el('header', {}, el('span', {}, PERIHAL[s.kind] || s.kind, !s.read_at && el('b', { class: 'cap-baru' }, 'Baru')), el('time', { datetime: s.created_at }, waktu(s.created_at))),
    el('p', { class: 'tulisan' }, s.body),
    el('p', { class: 'ttd' + (s.sender ? '' : ' tanpa') }, s.sender ? `Salam, ${s.sender}` : 'tanpa nama'));
  const k = el('article', { class: 'surat', 'data-id': s.id, tabindex: '-1', 'aria-label': `${PERIHAL[s.kind]} dari ${s.sender || 'tanpa nama'}` }, kertas);
  const perbarui = (baru, cari) => {
    const n = kartuSurat({ ...baru, read_at: s.read_at }); // tanda "Baru" tetap sampai daftarnya dimuat ulang
    n.getAnimations?.().forEach(a => a.finish());
    k.replaceWith(n);
    ($(cari || '.tbl', n) || n).focus({ preventScroll: true });
    return n;
  };
  const ubah = async isi => (await api('PATCH', '/surat/' + s.id, isi)).surat;
  const tampilkan = async (isi = {}) => {
    const b = await ubah({ tampil: true, ...isi });
    ringkas.dinding += s.tampil_at ? 0 : 1;
    gambarRingkas();
    const n = perbarui(b, '[data-aksi=dinding]'), kt = $('.kertas', n);
    kt.classList.remove('ditempel'); // selotipnya ditempel saat itu juga
    void kt.offsetWidth;
    kt.classList.add('ditempel');
    kabar(isi.balasan ? 'Bisikan dan balasanmu tampil di dinding.' : 'Bisikannya tampil di dinding.');
  };

  const nasib = s.tampil_at ? ['mata', `Tampil di dinding sejak ${waktu(s.tampil_at)}.`]
    : s.boleh_tampil ? ['tutupmata', 'Boleh ditampilkan. Sekarang masih hanya kamu yang bisa membacanya.']
    : ['tutupmata', 'Pengirimnya memilih hanya kamu yang boleh membaca surat ini.'];
  k.append(el('div', { class: 'nasib' }, ikon(nasib[0]), el('p', {}, nasib[1]), tombolIkon('Hapus bisikan', 'hapus', hapus)));
  if (s.balasan) k.append(el('div', { class: 'balasan' }, el('small', {}, `Balasanmu, ${waktu(s.balasan_at)}`), el('p', {}, s.balasan)));

  const aksi = el('div', { class: 'baris' });
  if (s.tampil_at) aksi.append(tombol('Sembunyikan', 'tutupmata', async () => {
    const b = await ubah({ tampil: false });
    ringkas.dinding--;
    gambarRingkas();
    perbarui(b, '[data-aksi=dinding]');
    kabar('Sudah dicabut dari dinding.');
  }));
  else if (s.boleh_tampil) aksi.append(tombol('Tampilkan', 'tempel', () => tampilkan(), 'hitam'));
  if (aksi.firstChild) aksi.firstChild.dataset.aksi = 'dinding';
  const bBalas = tombol(s.balasan ? 'Ubah balasan' : 'Balas', s.balasan ? 'ubah' : 'balas', () => bukaBalas(), s.boleh_tampil ? '' : 'hitam');
  bBalas.dataset.aksi = 'balas';
  aksi.append(bBalas);
  k.append(aksi);

  async function hapus() {
    const isi = `Suratnya hilang selamanya${s.balasan ? ', termasuk balasanmu' : ''}. Ini tidak bisa dibatalkan.`;
    if (await tanya('Hapus bisikan ini?', isi, [['ya', 'Hapus', 'merah'], ['', 'Batal']]) !== 'ya') return;
    await api('DELETE', '/surat/' + s.id);
    ringkas.surat--;
    if (s.tampil_at) ringkas.dinding--;
    lepasKartu(daftarSurat, k);
    kabar('Bisikannya sudah dihapus.');
    segarkanRingkas().catch(() => {});
  }

  function bukaBalas() {
    aksi.hidden = true;
    $('.balasan', k)?.setAttribute('hidden', '');
    const id = 'balas-' + s.id, t = el('textarea', { id, maxlength: 1000, rows: 4, 'aria-describedby': id + '-ket' });
    t.value = s.balasan || '';
    const hitung = el('p', { class: 'hitung', id: id + '-ket' });
    const siapaBaca = s.tampil_at || s.boleh_tampil ? 'Balasan ikut tampil kalau bisikannya tampil di dinding.'
      : s.punya_tautan ? 'Hanya pengirimnya yang bisa membaca balasan ini, lewat tautan rahasia miliknya.'
      : 'Pengirimnya tidak punya tautan balasan, jadi balasan ini tidak akan sampai ke siapa pun.';
    const tulisHitung = () => { hitung.textContent = `${siapaBaca} ${t.value.length}/1000`; };
    tulisHitung();
    t.addEventListener('input', tulisHitung);
    const tutup = () => {
      f.remove();
      aksi.hidden = false;
      $('.balasan', k)?.removeAttribute('hidden');
      bBalas.focus({ preventScroll: true });
    };
    const isi = () => {
      if (t.value.trim()) return t.value.trim();
      t.focus();
      throw new GalatMedia('Tulis dulu balasannya.');
    };
    const simpan = async () => {
      perbarui(await ubah({ balasan: isi() }), '[data-aksi=balas]');
      kabar(s.tampil_at ? 'Balasanmu tampil di dinding.' : 'Balasanmu tersimpan.');
    };
    const f = el('div', { class: 'balas' }, el('label', { class: 'vh', for: id }, 'Balasanmu'), t, hitung, el('div', { class: 'baris' },
      s.boleh_tampil && !s.tampil_at
        ? [tombol('Balas dan tampilkan', 'tempel', () => tampilkan({ balasan: isi() }), 'hitam'), tombol('Simpan saja', null, simpan)]
        : tombol('Simpan balasan', null, simpan, 'hitam'),
      s.balasan && tombol('Hapus balasan', null, async () => { perbarui(await ubah({ balasan: null }), '[data-aksi=balas]'); kabar('Balasannya sudah dihapus.'); }),
      tombol('Batal', null, tutup, 'polos')));
    f.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); tutup(); } });
    k.append(f);
    t.focus();
  }

  if (!s.read_at) pengamat.observe(k);
  return k;
}

/* ── kiriman ── */
const daftarKiriman = {
  nama: 'kiriman', wadah: '#kiriman', lagi: '#kirimanLagi', putaran: 0, dimuat: false, akhir: null, kartu: kartuKiriman,
  alamat: z => '/kiriman' + (z ? '?' + new URLSearchParams({ sebelum: `${z.dibuat_at}_${z.id}` }) : ''),
  kosong: () => el('div', { class: 'kosong' }, el('p', {}, 'Belum ada kiriman. Yang pertama boleh pendek saja.'), tombol('Tulis kiriman', 'tambah', () => bukaTulis(), 'hitam')),
};
const muatKiriman = () => muatDaftar(daftarKiriman);
$('#kirimanLagi').addEventListener('click', e => jalankan(e.currentTarget, () => muatDaftar(daftarKiriman, true)));
const GBR = { foto: 'foto', video: 'video', audio: 'audio', youtube: 'video', tautan: 'tautan' };
const sampulMedia = m => m.kecil || (m.jenis === 'foto' ? m.berkas : m.sampul);

function kartuKiriman(p) {
  const k = el('article', { class: 'pos', 'data-id': p.id, tabindex: '-1', 'aria-label': p.judul || p.teks.slice(0, 60) || 'Kiriman tanpa judul' },
    el('header', {}, el('span', { class: 'lencana' + (p.terbit_at ? ' terbit' : '') }, p.terbit_at ? 'Terbit' : 'Draf'), el('time', { datetime: p.terbit_at || p.diubah_at }, waktu(p.terbit_at || p.diubah_at)), tombolIkon('Hapus kiriman', 'hapus', hapus)),
    p.judul && el('h2', {}, p.judul), p.teks && el('p', { class: 'isi' }, p.teks),
    p.media.length ? el('ul', { class: 'cuplik' }, p.media.map(m => {
      const g = sampulMedia(m);
      return el('li', {}, g ? el('img', { src: publik(g), alt: m.alt || m.judul || '', loading: 'lazy' }) : el('span', { class: 'ganti' }, ikon(GBR[m.jenis])), g && m.jenis !== 'foto' ? el('i', {}, ikon(GBR[m.jenis])) : null);
    })) : null);
  const aksi = el('div', { class: 'baris' }, tombol('Ubah', 'ubah', () => bukaTulis(p)));
  if (p.terbit_at) aksi.append(tombol('Salin tautan', 'salin', b => salin(`${SITUS}/kiriman/${p.kode}`, b)), el('a', { class: 'tbl polos', href: `${SITUS}/kiriman/${p.kode}`, target: '_blank', rel: 'noopener' }, 'Lihat', ikon('luar')));
  k.append(aksi);

  async function hapus() {
    if (await tanya('Hapus kiriman ini?', 'Tulisan dan semua lampirannya hilang selamanya. Kalau hanya ingin menyembunyikannya, pilih Ubah lalu jadikan draf.', [['ya', 'Hapus', 'merah'], ['', 'Batal']]) !== 'ya') return;
    await api('DELETE', '/kiriman/' + p.id);
    lepasKartu(daftarKiriman, k);
    kabar('Kirimannya sudah dihapus.');
    segarkanRingkas().catch(() => {});
  }
  return k;
}

/* ── menulis kiriman ── */
const SIMPANAN = 'dafenka-admin-naskah';
let naskah = null; // { id, terbit, awal, media: [{ no, data, status, maju, pratinjau, galat, catatan, xhr }] }
let nomor = 0, perekam = null;

const isiNaskah = () => ({ judul: $('#tJudul').value.trim(), teks: $('#tTeks').value.trim(), media: naskah.media.filter(m => m.status === 'siap').map(m => m.data) });
const berubah = () => naskah && JSON.stringify(isiNaskah()) !== naskah.awal;
function simpanNaskah() {
  if (!naskah) return;
  try {
    if (berubah()) localStorage.setItem(SIMPANAN, JSON.stringify({ id: naskah.id, waktu: Date.now(), ...isiNaskah() }));
    else localStorage.removeItem(SIMPANAN);
  } catch { /* penyimpanan browser penuh atau dimatikan */ }
}
function naskahTertinggal(id) {
  try {
    const n = JSON.parse(localStorage.getItem(SIMPANAN));
    if (!n || n.id !== id) return null;
    if (Date.now() - n.waktu > 20 * 36e5) n.media = n.media.filter(m => m.jenis === 'tautan'); // file yang tidak dipakai dihapus server setelah sehari
    return n;
  } catch {
    return null;
  }
}

function bukaTulis(p = null) {
  const asal = { judul: p?.judul || '', teks: p?.teks || '', media: p?.media || [] }, sisa = naskahTertinggal(p?.id ?? null), isi = sisa || asal;
  naskah = { id: p?.id ?? null, terbit: !!p?.terbit_at, awal: '', media: [], tersimpan: new Set(asal.media.flatMap(m => [m.berkas, m.kecil, m.sampul]).filter(Boolean)) };
  $('#tJudul').value = asal.judul;
  $('#tTeks').value = asal.teks;
  naskah.media = asal.media.map(m => ({ no: ++nomor, data: m, status: 'siap' }));
  naskah.awal = JSON.stringify(isiNaskah());
  $('#tJudul').value = isi.judul;
  $('#tTeks').value = isi.teks;
  naskah.media = isi.media.map(m => ({ no: ++nomor, data: m, status: 'siap' }));
  $('#tulisJudul').textContent = p ? 'Ubah kiriman' : 'Kiriman baru';
  $('#terbitkan').textContent = naskah.terbit ? 'Simpan' : 'Terbitkan';
  $('#simpanDraf').textContent = naskah.terbit ? 'Jadikan draf' : 'Simpan draf';
  $('#tTautan').hidden = $('#tRekam').hidden = true;
  $('#tautanBuka').setAttribute('aria-expanded', 'false');
  $('#rekamMulai').hidden = !bisaRekam();
  gambarLampiran();
  $('#tulis').showModal();
  tinggiTeks();
  (p ? $('#tTeks') : $('#tJudul')).focus();
  if (sisa && berubah()) kabar('Tulisan terakhirmu dipulihkan.');
}
$('#tulisBaru').addEventListener('click', () => bukaTulis());
function tinggiTeks() {
  const t = $('#tTeks');
  t.style.height = 'auto';
  t.style.height = t.scrollHeight + 'px';
}
let jamSimpan = 0;
const catat = () => { clearTimeout(jamSimpan); jamSimpan = setTimeout(simpanNaskah, 400); };
$('#tTeks').addEventListener('input', () => { tinggiTeks(); catat(); });
$('#tJudul').addEventListener('input', catat);
$('#tJudul').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#tTeks').focus(); } });
$('#fTulis').addEventListener('submit', e => e.preventDefault());

const milik = m => [m.data.berkas, m.data.kecil, m.data.sampul].filter(p => p && !naskah.tersimpan.has(p));
function buangFile(paths) {
  if (paths.length) api('POST', '/berkas/batal', { paths }).catch(() => {}); // kalau gagal, server membersihkannya sendiri setelah sehari
}
function gambarLampiran() {
  $('#tMedia').replaceChildren(...naskah.media.map((m, i) => barisLampiran(m, i)));
}
function gantiBaris(m) {
  const li = $(`#tMedia [data-no="${m.no}"]`);
  if (li) li.replaceWith(barisLampiran(m, naskah.media.indexOf(m)));
}
function barisLampiran(m, i) {
  const d = m.data, siap = m.status === 'siap', g = m.pratinjau || (sampulMedia(d) && publik(sampulMedia(d)));
  const isian = (nama, label, maks, ket = label) => {
    const t = el('input', { type: 'text', maxlength: maks, placeholder: label, 'aria-label': ket });
    t.value = d[nama] || '';
    t.addEventListener('input', () => { d[nama] = t.value; catat(); });
    return t;
  };
  const jenis = { foto: 'Foto', video: 'Video', audio: 'Audio', youtube: 'Video YouTube', tautan: 'Tautan' }[d.jenis] || m.nama || 'File';
  const pindah = (ke, label, gbr) => {
    const b = tombolIkon(label, gbr, () => {
      naskah.media.splice(i, 1);
      naskah.media.splice(ke, 0, m);
      gambarLampiran();
      catat();
      ($(`#tMedia [data-no="${m.no}"] [data-ke="${gbr}"]`) || $(`#tMedia [data-no="${m.no}"] .urus button`)).focus();
    });
    b.dataset.ke = gbr;
    return b;
  };
  return el('li', { 'data-no': m.no },
    g ? el('img', { class: 'gbr', src: g, alt: '' }) : el('span', { class: 'gbr' }, ikon(GBR[d.jenis] || 'foto')),
    el('div', { class: 'rinci' },
      m.status === 'gagal' ? el('p', { class: 'galat' }, m.galat)
        : !siap ? [el('p', { role: 'status' }, m.maju == null ? `Menyiapkan ${m.nama || 'file'}…` : `Mengunggah ${m.nama || 'file'}…`), el('progress', { max: 100, value: m.maju ?? null, 'aria-label': 'Kemajuan unggahan' })]
        : [el('p', {}, [jenis, d.durasi && jam(d.durasi), d.jenis === 'tautan' && new URL(d.url).hostname].filter(Boolean).join(' · ')),
          d.jenis === 'audio' && el('audio', { controls: true, preload: 'none', src: publik(d.berkas) }),
          d.jenis === 'foto' || d.jenis === 'video' ? isian('alt', d.jenis === 'foto' ? 'Isi fotonya apa?' : 'Isi videonya apa?', 300, 'Keterangan untuk orang yang tidak bisa melihatnya') : isian('judul', d.jenis === 'audio' ? 'Judul audio' : 'Judul', d.jenis === 'audio' ? 120 : 200)],
      m.catatan && el('p', {}, m.catatan)),
    el('div', { class: 'urus' },
      m.status === 'gagal' && m.ulang && tombol('Coba lagi', 'segar', () => m.ulang()),
      siap && i > 0 && pindah(i - 1, 'Naikkan', 'naik'), siap && i < naskah.media.length - 1 && pindah(i + 1, 'Turunkan', 'turun'),
      tombolIkon('Buang lampiran', 'hapus', () => {
        m.dibuang = true;
        m.xhr?.abort();
        buangFile(milik(m));
        naskah.media.splice(naskah.media.indexOf(m), 1);
        gambarLampiran();
        catat();
        $('#tTeks').focus({ preventScroll: true });
      })));
}

async function unggah(m, blob, dari, sampai) {
  const { path, token } = await api('POST', '/berkas', { jenis: blob.type, ukuran: blob.size });
  await new Promise((ya, tidak) => {
    const x = m.xhr = new XMLHttpRequest(), f = new FormData();
    x.open('PUT', `${SB}/storage/v1/object/upload/sign/kiriman/${path}?token=${encodeURIComponent(token)}`);
    x.upload.onprogress = e => {
      if (!e.lengthComputable) return;
      m.maju = dari + (sampai - dari) * e.loaded / e.total;
      const p = $(`#tMedia [data-no="${m.no}"] progress`);
      if (p) p.value = m.maju;
    };
    x.onload = () => (x.status < 300 ? ya() : tidak(new Gagal('server')));
    x.onerror = () => tidak(new Gagal('sambungan'));
    x.onabort = () => tidak(new Gagal('batal'));
    f.append('cacheControl', '31536000');
    f.append('', blob);
    x.send(f);
  }).catch(e => {
    buangFile([path]);
    throw e;
  });
  return path;
}

/** Menambah satu file: diolah dulu di perangkat, lalu diunggah. */
async function tambahFile(sumber, namaFile) {
  if (naskah.media.length >= 10) throw new GalatMedia('Paling banyak 10 lampiran di satu kiriman.');
  const n = naskah, m = { no: ++nomor, nama: namaFile, data: {}, status: 'olah', maju: null };
  n.media.push(m);
  gambarLampiran();
  $(`#tMedia [data-no="${m.no}"]`).scrollIntoView({ block: 'nearest' });
  const kerja = async () => {
    m.status = 'olah';
    m.maju = null;
    if (n === naskah) gantiBaris(m);
    let kecil = null, berkas = null;
    try {
      const h = m.hasil ||= await (typeof sumber === 'function' ? sumber() : olah(sumber));
      m.data = { jenis: h.jenis };
      m.catatan = h.catatan;
      const gbr = h.jenis === 'foto' ? h.kecil || h.file : h.sampul;
      if (gbr && !m.pratinjau) m.pratinjau = URL.createObjectURL(gbr);
      m.maju = 0;
      if (m.dibuang) return;
      if (n === naskah) gantiBaris(m);
      const lampir = h.kecil || h.sampul, bagi = lampir ? 15 : 0;
      if (lampir) kecil = await unggah(m, lampir, 0, bagi);
      if (m.dibuang) throw new Gagal('batal');
      berkas = await unggah(m, h.file, bagi, 100);
      if (m.dibuang) throw new Gagal('batal');
      m.data = h.jenis === 'foto' ? { jenis: 'foto', berkas, kecil, lebar: h.lebar, tinggi: h.tinggi, alt: '' }
        : h.jenis === 'video' ? { jenis: 'video', berkas, sampul: kecil, lebar: h.lebar, tinggi: h.tinggi, durasi: h.durasi, alt: '' }
        : { jenis: 'audio', berkas, durasi: h.durasi, judul: h.judul || '' };
      m.status = 'siap';
      m.hasil = m.ulang = null;
    } catch (e) {
      buangFile([kecil, berkas].filter(Boolean));
      if (m.dibuang) return;
      m.status = 'gagal';
      m.galat = pesan(e);
      m.ulang = e instanceof GalatMedia ? null : kerja;
      if (!(e instanceof Gagal || e instanceof GalatMedia)) console.error(e);
    }
    if (n === naskah) {
      gantiBaris(m);
      catat();
    }
  };
  return m.janji = kerja();
}

const PILIH = { foto: 'image/*', video: 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm', audio: 'audio/*,.mp3,.m4a,.aac,.ogg,.opus,.wav' };
for (const b of $$('[data-pilih]')) b.addEventListener('click', () => {
  const i = $('#pilihMedia');
  i.accept = PILIH[b.dataset.pilih];
  i.click();
});
async function tambahBanyak(files) {
  for (const f of files) { // satu per satu supaya memori HP tidak penuh
    try {
      await tambahFile(f, f.name);
    } catch (x) {
      return kabar(pesan(x), true);
    }
    if (!$('#tulis').open) return;
  }
}
$('#pilihMedia').addEventListener('change', e => {
  const files = [...e.target.files];
  e.target.value = '';
  tambahBanyak(files);
});
/* di laptop, file juga bisa ditempel atau diseret. Di luar lembar tulis, file yang jatuh diabaikan supaya halaman ini tidak tertinggalkan */
$('#tulis').addEventListener('paste', e => {
  const files = [...e.clipboardData?.files || []];
  if (!files.length || e.clipboardData.getData('text/plain')) return;
  e.preventDefault();
  tambahBanyak(files);
});
for (const n of ['dragover', 'drop']) addEventListener(n, e => {
  if (!e.dataTransfer?.types.includes('Files')) return;
  e.preventDefault();
  if (n === 'drop' && $('#tulis').open && !$('#tanya').open) tambahBanyak([...e.dataTransfer.files]);
});

/* rekam suara */
function tutupRekam() {
  perekam?.batal();
  perekam = null;
  $('#tRekam').hidden = true;
}
$('#rekamMulai').addEventListener('click', () => jalankan($('#rekamMulai'), async () => {
  if (perekam) return;
  perekam = await rekam(d => { $('#rekamDetik').textContent = jam(d); }, () => $('#rekamSelesai').click());
  if (!$('#tulis').open) return tutupRekam();
  $('#rekamDetik').textContent = '0:00';
  $('#tRekam').hidden = false;
  $('#rekamSelesai').focus();
}));
$('#rekamBatal').addEventListener('click', () => { tutupRekam(); $('#rekamMulai').focus(); });
$('#rekamSelesai').addEventListener('click', () => {
  const p = perekam;
  if (!p) return;
  perekam = null;
  $('#tRekam').hidden = true;
  const hasil = p.selesai();
  hasil.catch(() => {});
  jalankan($('#rekamMulai'), () => tambahFile(() => hasil, 'rekaman'));
});

/* tautan dan YouTube */
$('#tautanBuka').addEventListener('click', () => {
  const buka = $('#tTautan').hidden;
  $('#tTautan').hidden = !buka;
  $('#tautanBuka').setAttribute('aria-expanded', buka);
  if (buka) $('#tAlamat').focus();
});
function idYoutube(u) {
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  const id = h === 'youtu.be' ? u.pathname.slice(1) : /^youtube(-nocookie)?\.com$/.test(h) ? u.searchParams.get('v') || /^\/(?:shorts|live|embed|v)\/([^/]+)/.exec(u.pathname)?.[1] : null;
  return /^[\w-]{11}$/.test(id || '') ? id : null;
}
async function tambahTautan() {
  const t = $('#tAlamat');
  let u;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t.value.trim()) ? t.value.trim() : 'https://' + t.value.trim());
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw 0;
  } catch {
    t.focus();
    throw new Gagal('tautan');
  }
  if (naskah.media.length >= 10) throw new GalatMedia('Paling banyak 10 lampiran di satu kiriman.');
  const n = naskah, yt = idYoutube(u), data = yt ? await api('POST', '/youtube', { video: yt }) : { jenis: 'tautan', url: u.href, judul: '' };
  if (n !== naskah) return;
  n.media.push({ no: ++nomor, data: { ...data, judul: data.judul || '' }, status: 'siap' });
  t.value = '';
  gambarLampiran();
  catat();
  $('#tTautan').hidden = true;
  $('#tautanBuka').setAttribute('aria-expanded', 'false');
  $('#tMedia').lastElementChild.scrollIntoView({ block: 'nearest' });
  $('#tMedia').lastElementChild.querySelector('input')?.focus();
}
$('#tautanTambah').addEventListener('click', () => jalankan($('#tautanTambah'), tambahTautan));
$('#tAlamat').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#tautanTambah').click(); } });

/* menyimpan */
async function simpanKiriman(terbit) {
  if (perekam) throw new GalatMedia('Rekamannya masih jalan. Tekan Selesai atau Batal dulu.');
  if (naskah.media.some(m => m.status === 'olah')) throw new GalatMedia('Tunggu sampai semua lampiran selesai diunggah.');
  if (naskah.media.some(m => m.status === 'gagal')) throw new GalatMedia('Ada lampiran yang gagal. Coba lagi atau buang dulu.');
  const isi = isiNaskah(), sudahTerbit = naskah.terbit;
  if (!isi.judul && !isi.teks && !isi.media.length) throw new Gagal('kosong');
  const { kiriman } = await api(naskah.id ? 'PUT' : 'POST', '/kiriman' + (naskah.id ? '/' + naskah.id : ''), { ...isi, terbit });
  tutupTulis();
  const buka = terbit ? el('a', { href: `${SITUS}/kiriman/${kiriman.kode}`, target: '_blank', rel: 'noopener' }, 'Lihat') : null;
  kabar(!terbit ? 'Tersimpan sebagai draf.' : sudahTerbit ? 'Perubahannya sudah terbit.' : 'Kirimanmu sudah terbit.', false, ...(buka ? [buka] : []));
  segarkanRingkas().catch(() => {});
  daftarKiriman.dimuat = false;
  if (bagian === 'kiriman') muatKiriman();
  else location.hash = 'kiriman';
}
$('#terbitkan').addEventListener('click', () => jalankan($('#terbitkan'), () => simpanKiriman(true)));
$('#simpanDraf').addEventListener('click', () => jalankan($('#simpanDraf'), () => simpanKiriman(false)));
function tutupTulis() {
  tutupRekam();
  clearTimeout(jamSimpan);
  localStorage.removeItem(SIMPANAN);
  for (const m of naskah.media) if (m.pratinjau) URL.revokeObjectURL(m.pratinjau);
  naskah = null;
  $('#tulis').close();
}
async function maulutup() {
  if (!naskah) return;
  if (!berubah() && !perekam && naskah.media.every(m => m.status === 'siap')) return tutupTulis();
  const p = await tanya('Tutup tanpa menyimpan?', 'Tulisan dan lampiran yang belum disimpan akan hilang.', naskah.terbit
    ? [['', 'Lanjut menulis', 'hitam'], ['buang', 'Buang perubahan']] : [['draf', 'Simpan draf', 'hitam'], ['', 'Lanjut menulis'], ['buang', 'Buang']]);
  if (p === 'draf') return jalankan($('#simpanDraf'), () => simpanKiriman(false));
  if (p !== 'buang' || !naskah) return;
  for (const m of naskah.media) {
    m.dibuang = true;
    m.xhr?.abort();
  }
  buangFile(naskah.media.flatMap(milik));
  tutupTulis();
}
$('#tulisTutup').addEventListener('click', maulutup);
$('#tulis').addEventListener('cancel', e => { e.preventDefault(); maulutup(); });
addEventListener('pagehide', simpanNaskah);
addEventListener('beforeunload', e => { if (naskah?.media.some(m => m.status === 'olah')) e.preventDefault(); });

/* ── kunci dan perangkat ── */
async function muatPerangkat() {
  try {
    const { perangkat } = await api('GET', '/perangkat');
    $('#perangkat').replaceChildren(...perangkat.map(p => el('li', {},
      el('div', {}, el('strong', {}, p.perangkat), el('small', {}, p.ini ? 'Perangkat ini' : `Terakhir dipakai ${waktu(p.dipakai_at)}`)),
      !p.ini && tombol('Keluarkan', null, async () => {
        await api('DELETE', '/perangkat/' + p.id);
        await muatPerangkat();
        $('#keluar').focus({ preventScroll: true });
        kabar('Perangkat itu sudah dikeluarkan.');
      }))));
    $('#keluarLain').hidden = perangkat.length < 3;
  } catch (e) {
    if (e.message !== 'sesi') $('#perangkat').replaceChildren(el('li', {}, pesan(e)));
  }
}
$('#keluarLain').addEventListener('click', () => jalankan($('#keluarLain'), async () => {
  await api('DELETE', '/perangkat/lain');
  await muatPerangkat();
  $('#keluar').focus({ preventScroll: true });
  kabar('Semua perangkat lain sudah keluar.');
}));
$('#keluar').addEventListener('click', () => jalankan($('#keluar'), async () => {
  if (await tanya('Keluar dari perangkat ini?', 'Untuk masuk lagi, kamu butuh private key-mu.', [['ya', 'Keluar', 'hitam'], ['', 'Batal']]) !== 'ya') return;
  await api('POST', '/keluar', {});
  $('#surat').replaceChildren();
  $('#kiriman').replaceChildren();
  bukaPintu('fMasuk');
  history.replaceState(null, '', '/');
  bagian = '';
  $('#kunci').focus();
}));

let kunciLama = null, kunciGanti = null;
$('#gantiKunci').addEventListener('click', () => {
  kunciLama = kunciGanti = null;
  $('#kunciLama').value = $('#gantiTeks').textContent = $('#gantiGalat').textContent = '';
  $('#gantiSimpan').checked = false;
  $('#gantiLama').hidden = false;
  $('#gantiBaru').hidden = true;
  $('#gantiLanjut').textContent = 'Lanjut';
  $('#ganti').showModal();
  $('#kunciLama').focus();
});
$('#gantiSalin').addEventListener('click', () => jalankan($('#gantiSalin'), () => salin(kunciGanti.teks, $('#gantiSalin'))));
$('#gantiUnduh').addEventListener('click', () => unduhTeks(kunciGanti.teks));
$('#gantiBatal').addEventListener('click', () => $('#ganti').close());
$('#ganti').addEventListener('close', () => {
  kunciLama = kunciGanti = null;
  $('#kunciLama').value = $('#gantiTeks').textContent = '';
});
$('#fGanti').addEventListener('submit', e => {
  e.preventDefault();
  const g = $('#gantiGalat');
  g.textContent = '';
  jalankan($('#gantiLanjut'), async () => {
    try {
      if (!kunciLama) {
        kunciLama = await bacaKunci($('#kunciLama').value);
        kunciGanti = await buatKunci();
        $('#gantiTeks').textContent = kunciGanti.teks;
        $('#gantiLama').hidden = true;
        $('#gantiBaru').hidden = false;
        $('#gantiLanjut').textContent = 'Pakai kunci baru';
        $('#gantiSalin').focus();
        return;
      }
      if (!$('#gantiSimpan').checked) {
        g.textContent = 'Simpan dulu kuncinya, lalu centang kotak di atas.';
        return $('#gantiSimpan').focus();
      }
      const { tantangan } = await api('POST', '/tantangan', {}), p = kunciGanti.publik;
      await api('POST', '/kunci', { tantangan, publik: p, tanda: await tandatangani(kunciLama, 'ganti', tantangan, p), tanda_baru: await tandatangani(kunciGanti, 'ganti', tantangan, p) });
      $('#ganti').close();
      kabar('Private key-mu sudah diganti. Kunci lama tidak berlaku lagi.');
      segarkanRingkas().catch(() => {});
      muatPerangkat();
    } catch (x) {
      if (x.message === 'kunci') { // kunci lamanya salah: ulang dari awal, kunci baru yang tadi belum terpakai
        kunciLama = kunciGanti = null;
        $('#gantiTeks').textContent = '';
        $('#gantiSimpan').checked = false;
        $('#gantiLama').hidden = false;
        $('#gantiBaru').hidden = true;
        $('#gantiLanjut').textContent = 'Lanjut';
        g.textContent = 'Kunci yang sekarang salah. Kunci baru tadi belum dipakai, jadi abaikan saja.';
        return $('#kunciLama').focus();
      }
      g.textContent = pesan(x);
    }
  });
});

mulai();
