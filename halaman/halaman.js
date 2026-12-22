// Tambahan untuk /bisikan dan /kiriman. Tanpa berkas ini pun kedua halaman tetap bisa dibaca.
const DB = 'https://wyrcglvlpvzekqhxieke.supabase.co/rest/v1/rpc/cek_surat';
const KUNCI = 'sb_publishable_j5JZtCs4xn3iqkBHhxtrbw_RsmcU9H3'; // kunci publik, sama dengan yang ada di index.html
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(nama, atr = {}, ...anak) {
  const n = document.createElement(nama);
  for (const [k, v] of Object.entries(atr)) if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  n.append(...anak.filter(x => x != null && x !== false));
  return n;
}
function gambar(d, isi) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', d);
  s.append(p);
  isi?.replaceChildren(s);
  return s;
}
const hari = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

/* ── dinding: surat disusun rapat, urutannya tetap ── */
const dinding = $('.dinding');
if (dinding) {
  const susun = () => {
    dinding.classList.remove('susun');
    const kolom = getComputedStyle(dinding).gridTemplateColumns.split(' ').length, isi = [...dinding.children];
    if (kolom < 2) return isi.forEach(s => { s.style.gridRowEnd = ''; });
    const tinggi = isi.map(s => s.offsetHeight);
    dinding.classList.add('susun');
    isi.forEach((s, i) => { s.style.gridRowEnd = `span ${Math.ceil((tinggi[i] + 48) / 2)}`; });
  };
  let lebar = 0;
  new ResizeObserver(([e]) => {
    if (Math.abs(e.contentRect.width - lebar) < 1) return;
    lebar = e.contentRect.width;
    susun();
  }).observe(dinding);
  document.fonts?.ready.then(susun);
}

/* ── balasan untuk pemegang tautan rahasia: /bisikan#balas=… ──
   Bagian setelah tanda pagar tidak ikut terkirim ke server situs, jadi tidak tercatat di mana pun. */
const PERIHAL = { pertanyaan: 'Pertanyaan', cerita: 'Cerita', sapaan: 'Sapaan', masukan: 'Masukan' };
async function suratku() {
  const wadah = $('#suratmu'), m = /^#balas=([\w-]{22,64})$/.exec(location.hash);
  if (!wadah || !m) return;
  const tulis = (judul, ket, ...lain) => {
    wadah.replaceChildren(el('h2', { tabindex: '-1' }, judul), el('p', { class: 'ket' }, ket), ...lain);
    wadah.hidden = false;
  };
  tulis('Mencari suratmu', 'Sebentar.');
  scrollTo(0, 0);
  let s;
  try {
    const r = await fetch(DB, { method: 'POST', headers: { 'content-type': 'application/json', apikey: KUNCI }, body: JSON.stringify({ p_tautan: m[1] }), signal: AbortSignal.timeout?.(15000) });
    if (!r.ok) throw new Error(r.status);
    s = await r.json();
  } catch {
    const b = el('button', { type: 'button', class: 'tbl' }, 'Coba lagi');
    b.addEventListener('click', suratku);
    return tulis('Suratmu belum bisa dibuka', 'Sambungannya terputus atau servernya sedang bermasalah.', el('p', { class: 'baris' }, b));
  }
  if (!s) return tulis('Suratnya tidak ditemukan', 'Tautannya mungkin kurang lengkap, atau suratnya sudah dihapus.');
  const kertas = el('div', { class: 'kertas', 'data-pp': s.paper, 'data-ink': s.ink },
    el('p', { class: 'kop' }, el('span', {}, PERIHAL[s.kind] || ''), el('time', { datetime: s.tanggal }, hari.format(new Date(`${s.tanggal}T12:00:00+07:00`)))),
    el('p', { class: 'tulisan' }, s.body), el('p', { class: 'ttd' + (s.sender ? '' : ' tanpa') }, s.sender ? `Salam, ${s.sender}` : 'tanpa nama'));
  const balasan = s.balasan && el('div', { class: 'balasan' }, el('img', { src: '/media/potret-200.webp', alt: '', width: 36, height: 36 }), el('div', {}, el('p', { class: 'oleh' }, 'Dafenka membalas'), el('p', {}, s.balasan)));
  const tampil = s.ditempel ? 'Suratmu tampil di dinding bisikan.' : s.boleh_tampil ? 'Suratmu belum tampil di dinding.' : 'Suratmu hanya bisa dibaca Dafenka.';
  tulis(s.balasan ? 'Suratmu sudah dibalas' : 'Suratmu belum dibalas', s.balasan ? tampil : `${tampil} Simpan tautan halaman ini, lalu buka lagi nanti untuk melihat balasannya.`, el('div', { class: 'surat' }, kertas, balasan));
}
suratku();
addEventListener('hashchange', suratku);

/* ── kiriman ── */
const PUTAR = 'M8 5.5v13L19 12z', JEDA = 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z';
const jam = d => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
for (const f of $$('.suara')) {
  const a = $('audio', f), judul = $('figcaption', f).firstChild.textContent.trim(), waktu = $('small', f) || $('figcaption', f).appendChild(el('small'));
  const b = el('button', { type: 'button', 'aria-label': `Putar ${judul}` }), g = el('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': `Posisi ${judul}` });
  let geser = false;
  const lama = () => (Number.isFinite(a.duration) && a.duration) || Number(f.dataset.durasi) || 0;
  const gambarkan = () => {
    const d = lama(), t = Math.min(a.currentTime, d || a.currentTime);
    if (!geser) g.value = d ? Math.round(t / d * 1000) : 0;
    f.style.setProperty('--maju', `${g.value / 10}%`);
    g.setAttribute('aria-valuetext', `${jam(t)} dari ${jam(d)}`);
    waktu.textContent = t || !a.paused ? `${jam(t)} / ${jam(d)}` : jam(d);
  };
  b.addEventListener('click', () => {
    if (!a.paused) return a.pause();
    for (const x of $$('audio,video')) if (x !== a) x.pause();
    a.play().catch(() => { waktu.textContent = 'tidak bisa diputar'; });
  });
  g.addEventListener('input', () => { geser = true; f.style.setProperty('--maju', `${g.value / 10}%`); });
  g.addEventListener('change', () => { geser = false; if (lama()) a.currentTime = g.value / 1000 * lama(); });
  for (const e of ['timeupdate', 'loadedmetadata', 'seeked']) a.addEventListener(e, gambarkan);
  for (const e of ['play', 'pause', 'ended']) a.addEventListener(e, () => {
    gambar(a.paused ? PUTAR : JEDA, b);
    b.setAttribute('aria-label', `${a.paused ? 'Putar' : 'Jeda'} ${judul}`);
    gambarkan();
  });
  gambar(PUTAR, b);
  a.controls = false;
  a.hidden = true;
  f.prepend(b);
  f.append(g);
  f.classList.add('jadi');
}

for (const a of $$('[data-yt]')) a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  const f = el('iframe', { src: `https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&rel=0`, title: $('.yt-j', a).firstChild.textContent, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  a.replaceWith(f);
  f.focus();
});

for (const b of $$('[data-bagi]')) {
  b.hidden = false;
  b.addEventListener('click', async () => {
    const url = new URL(b.dataset.bagi, location.origin).href, teks = b.textContent;
    if (navigator.share && matchMedia('(pointer:coarse)').matches) return navigator.share({ url }).catch(() => {});
    try {
      await navigator.clipboard.writeText(url);
      b.textContent = 'Tautan tersalin';
    } catch {
      b.textContent = 'Gagal menyalin';
    }
    setTimeout(() => { b.textContent = teks === 'Tautan tersalin' ? 'Bagikan' : teks; }, 2200);
  });
}

/* foto dibuka besar di halaman ini juga */
let jendela, deret = [], ke = 0;
function tunjuk(i) {
  ke = (i + deret.length) % deret.length;
  const a = deret[ke], alt = $('img', a).alt, g = $('img', jendela);
  g.src = a.href;
  g.alt = alt;
  $('figcaption', jendela).textContent = [alt, deret.length > 1 && `${ke + 1} dari ${deret.length}`].filter(Boolean).join(' · ');
}
function buatJendela() {
  const x = el('button', { type: 'button', class: 'x', 'aria-label': 'Tutup foto' }), l = el('button', { type: 'button', class: 'kiri', 'aria-label': 'Foto sebelumnya' }), r = el('button', { type: 'button', class: 'kanan', 'aria-label': 'Foto berikutnya' });
  gambar('M6 6l12 12M18 6 6 18', x);
  gambar('M15 5l-7 7 7 7', l);
  gambar('M9 5l7 7-7 7', r);
  jendela = el('dialog', { class: 'besar', 'aria-label': 'Foto' }, el('figure', {}, el('img', { alt: '' }), el('figcaption', { 'aria-live': 'polite' })), x, l, r);
  document.body.append(jendela);
  x.addEventListener('click', () => jendela.close());
  l.addEventListener('click', () => tunjuk(ke - 1));
  r.addEventListener('click', () => tunjuk(ke + 1));
  jendela.addEventListener('click', e => { if (!e.target.closest('button')) jendela.close(); });
  jendela.addEventListener('keydown', e => { if (deret.length > 1 && /^Arrow(Left|Right)$/.test(e.key)) tunjuk(ke + (e.key === 'ArrowLeft' ? -1 : 1)); });
  let x0 = null;
  jendela.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  jendela.addEventListener('touchend', e => {
    const d = x0 == null ? 0 : e.changedTouches[0].clientX - x0;
    if (deret.length > 1 && Math.abs(d) > 50 && (visualViewport?.scale ?? 1) < 1.05) tunjuk(ke + (d > 0 ? -1 : 1));
  });
}
for (const a of $$('[data-foto]')) a.addEventListener('click', e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.button || !window.HTMLDialogElement) return;
  e.preventDefault();
  if (!jendela) buatJendela();
  deret = $$('[data-foto]', a.closest('.foto-foto'));
  for (const b of $$('.kiri,.kanan', jendela)) b.hidden = deret.length < 2;
  tunjuk(deret.indexOf(a));
  jendela.showModal();
  jendela.addEventListener('close', () => { deret[ke]?.focus(); $('img', jendela).removeAttribute('src'); }, { once: true });
});
