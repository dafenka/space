// Menyiapkan foto, video, dan suara di perangkat sebelum diunggah.
// Foto digambar ulang (data kamera dan lokasinya hilang) lalu dikecilkan. Di video dan audio MP4, catatan
// lokasi dan keterangan lain dikosongkan tanpa mengubah gambar atau suaranya.
export const MAKS_FILE = 50 * 1024 * 1024;
const FOTO_BESAR = 1920, FOTO_KECIL = 960;

const GANTI_JENIS = {
  'image/jpg': 'image/jpeg', 'video/x-m4v': 'video/mp4', 'audio/mp3': 'audio/mpeg', 'audio/m4a': 'audio/mp4', 'audio/x-aac': 'audio/aac',
  'audio/aacp': 'audio/aac', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'audio/opus': 'audio/ogg', 'application/ogg': 'audio/ogg',
};
const DARI_NAMA = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', heif: 'image/heic', avif: 'image/avif',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', weba: 'audio/webm', wav: 'audio/wav',
};
const AUDIO = ['audio/mpeg', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-wav'];
const VIDEO = ['video/mp4', 'video/webm', 'video/quicktime'];

export class GalatMedia extends Error {}

function jenisFile(file) {
  const asli = (file.type || '').split(';')[0].trim().toLowerCase();
  return GANTI_JENIS[asli] || asli || DARI_NAMA[(file.name || '').split('.').pop().toLowerCase()] || '';
}

const batasWaktu = (janji, ms, pesan) => {
  let t;
  return Promise.race([janji, new Promise((_, gagal) => { t = setTimeout(() => gagal(new GalatMedia(pesan)), ms); })]).finally(() => clearTimeout(t));
};
const kejadian = (n, nama) => new Promise((ya, tidak) => {
  n.addEventListener(nama, ya, { once: true });
  n.addEventListener('error', () => tidak(new GalatMedia('File ini tidak bisa dibuka browser.')), { once: true });
});

/** Mengolah satu file: { jenis, file, kecil|sampul, lebar, tinggi, durasi, judul, catatan } */
export async function olah(file) {
  const jenis = jenisFile(file);
  if (jenis.startsWith('image/')) return olahFoto(file, jenis);
  if (jenis.startsWith('video/')) return olahVideo(file, jenis);
  if (jenis.startsWith('audio/')) return olahAudio(file, jenis);
  throw new GalatMedia('Jenis file ini belum didukung. Pilih foto, video, atau audio.');
}

/* ── foto ── */
function keKanvas(sumber, w, h, maks) {
  const k = Math.min(1, maks / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(sumber, 0, 0, c.width, c.height);
  return c;
}

/** Foto kecil dan sampul video selalu JPEG karena ikut dipakai sebagai gambar pratinjau tautan. */
async function keBlob(c, mutu, jpeg = false) {
  const minta = (t, m) => new Promise(ya => c.toBlob(ya, t, m));
  let b = jpeg ? null : await minta('image/webp', mutu);
  if (b?.type !== 'image/webp') { // Safari belum bisa menulis WebP
    const g = c.getContext('2d');
    g.globalCompositeOperation = 'destination-over'; // JPEG tidak punya transparansi
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    b = await minta('image/jpeg', mutu);
  }
  if (!b) throw new GalatMedia('Fotonya gagal diproses. Coba foto lain.');
  return b;
}

async function olahFoto(file, jenis) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url;
    await batasWaktu(img.decode(), 30000, 'Fotonya terlalu lama dibuka. Coba foto yang lebih kecil.').catch(e => {
      throw e instanceof GalatMedia ? e : new GalatMedia(jenis === 'image/heic'
        ? 'Browser ini tidak bisa membuka foto HEIC. Simpan dulu sebagai JPG, atau unggah dari iPhone.' : 'Foto ini tidak bisa dibuka browser.');
    });
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) throw new GalatMedia('Foto ini tidak punya ukuran, jadi tidak bisa dipakai.');
    const kecil = await keBlob(keKanvas(img, w, h, FOTO_KECIL), .82, true);
    if (jenis === 'image/gif' && file.size <= 10 * 1024 * 1024) // biar tetap bergerak
      return { jenis: 'foto', file: file.slice(0, file.size, 'image/gif'), kecil, lebar: w, tinggi: h };
    const c = keKanvas(img, w, h, FOTO_BESAR);
    return { jenis: 'foto', file: await keBlob(c, .84), kecil, lebar: c.width, tinggi: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ── video dan audio ── */
const MB = n => `${(n / 1048576).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;

async function olahVideo(file, jenis) {
  if (!VIDEO.includes(jenis)) throw new GalatMedia('Format video ini belum didukung. Pakai MP4, MOV, atau WebM.');
  if (file.size > MAKS_FILE) throw new GalatMedia(`Videonya ${MB(file.size)}, padahal batasnya 50 MB. Potong dulu, atau unggah ke YouTube lalu tempel tautannya.`);
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.preload = 'auto';
  try {
    const siap = kejadian(v, 'loadeddata');
    v.src = url;
    v.load();
    await batasWaktu(siap, 20000, 'Videonya terlalu lama dibuka. Coba lagi, atau pakai tautan YouTube.').catch(() => {
      throw new GalatMedia('Browser ini tidak bisa memutar videonya, jadi pengunjung mungkin juga tidak bisa. Coba format MP4 (H.264) atau tautan YouTube.');
    });
    if (!v.videoWidth) throw new GalatMedia('File ini tidak punya gambar yang bisa diputar. Coba format MP4 (H.264).');
    const durasi = Number.isFinite(v.duration) ? v.duration : null;
    let sampul = null;
    try {
      const pindah = kejadian(v, 'seeked');
      v.currentTime = Math.min(1, (durasi || 3) / 3);
      await batasWaktu(pindah, 8000, '');
      sampul = await keBlob(keKanvas(v, v.videoWidth, v.videoHeight, 1280), .8, true);
    } catch { /* tanpa sampul pun videonya tetap bisa diputar */ }
    const bersih = await rapikanMp4(file, jenis);
    return { jenis: 'video', file: bersih.file, sampul, lebar: v.videoWidth, tinggi: v.videoHeight, durasi,
      catatan: bersih.hevc ? 'Video ini memakai format HEVC. Sebagian laptop dan HP tidak bisa memutarnya. Kalau ragu, pakai tautan YouTube.' : null };
  } finally {
    v.removeAttribute('src');
    v.load();
    URL.revokeObjectURL(url);
  }
}

async function durasiAudio(file) {
  const url = URL.createObjectURL(file), a = document.createElement('audio');
  a.preload = 'metadata';
  try {
    const siap = kejadian(a, 'loadedmetadata');
    a.src = url;
    a.load();
    await batasWaktu(siap, 15000, '');
    return Number.isFinite(a.duration) ? a.duration : null;
  } finally {
    a.removeAttribute('src');
    a.load();
    URL.revokeObjectURL(url);
  }
}

async function olahAudio(file, jenis, durasi = null) {
  if (!AUDIO.includes(jenis)) throw new GalatMedia('Format audio ini belum didukung. Pakai MP3, M4A, OGG, atau WAV.');
  if (file.size > MAKS_FILE) throw new GalatMedia(`Audionya ${MB(file.size)}, padahal batasnya 50 MB. Simpan dulu sebagai MP3 atau M4A.`);
  durasi ??= await durasiAudio(file).catch(() => { throw new GalatMedia('Browser ini tidak bisa memutar audionya. Coba simpan sebagai MP3.'); });
  return { jenis: 'audio', file: (await rapikanMp4(file, jenis)).file, durasi, judul: file.name ? file.name.replace(/\.[^.]*$/, '').replace(/_/g, ' ').slice(0, 120) : '' };
}

/* ── isi kotak MP4/MOV/M4A ── */
const nama = (d, p) => String.fromCharCode(d.getUint8(p), d.getUint8(p + 1), d.getUint8(p + 2), d.getUint8(p + 3));

function* kotak(d, p, akhir) {
  while (p + 8 <= akhir) {
    let besar = d.getUint32(p), kop = 8;
    if (besar === 1 && p + 16 <= akhir) {
      besar = Number(d.getBigUint64(p + 8));
      kop = 16;
    } else if (besar === 0) besar = akhir - p;
    if (besar < kop || p + besar > akhir) return;
    yield { jenis: nama(d, p + 4), mulai: p, isi: p + kop, akhir: p + besar };
    p += besar;
  }
}

/** Keterangan (lokasi, judul, nama alat) diganti kotak kosong berukuran sama, jadi letak gambar dan suara tidak bergeser. */
function kosongkan(d, k) {
  for (let i = 0; i < 4; i++) d.setUint8(k.mulai + 4 + i, 'free'.charCodeAt(i));
  new Uint8Array(d.buffer, d.byteOffset + k.isi, k.akhir - k.isi).fill(0);
}

function bersihkanMoov(d, mulai, akhir) {
  let hevc = false;
  const cariKodek = (p, a) => {
    for (const k of kotak(d, p, a)) {
      if (['mdia', 'minf', 'stbl'].includes(k.jenis)) cariKodek(k.isi, k.akhir);
      else if (k.jenis === 'stsd') for (const s of kotak(d, k.isi + 8, k.akhir)) if (/^(hvc1|hev1|dvh1|dvhe)$/.test(s.jenis)) hevc = true;
    }
  };
  for (const k of [...kotak(d, mulai, akhir)]) {
    if (['udta', 'meta', 'uuid'].includes(k.jenis)) kosongkan(d, k);
    else if (k.jenis === 'trak') {
      cariKodek(k.isi, k.akhir);
      for (const t of [...kotak(d, k.isi, k.akhir)]) if (['udta', 'meta', 'uuid'].includes(t.jenis)) kosongkan(d, t);
    }
  }
  return hevc;
}

export async function rapikanMp4(file, jenis) {
  const asli = file.slice(0, file.size, jenis);
  if (!/mp4|quicktime|m4a/.test(jenis)) return { file: asli, hevc: false };
  const bagian = [];
  let p = 0, hevc = false;
  while (p < file.size) {
    const d = new DataView(await file.slice(p, p + 16).arrayBuffer());
    if (d.byteLength < 8) break;
    let besar = d.getUint32(0), kop = 8;
    if (besar === 1 && d.byteLength === 16) {
      besar = Number(d.getBigUint64(8));
      kop = 16;
    } else if (besar === 0) besar = file.size - p;
    if (besar < kop || p + besar > file.size) break; // bukan susunan yang dikenal: sisanya disalin apa adanya
    const j = nama(d, 4);
    if (['moov', 'udta', 'meta', 'uuid'].includes(j)) {
      const isi = new DataView(await file.slice(p, p + besar).arrayBuffer());
      if (j === 'moov') hevc = bersihkanMoov(isi, kop, besar) || hevc;
      else kosongkan(isi, { mulai: 0, isi: kop, akhir: besar });
      bagian.push(isi.buffer);
    } else bagian.push(file.slice(p, p + besar));
    p += besar;
  }
  if (p < file.size) bagian.push(file.slice(p));
  return { file: new Blob(bagian, { type: jenis }), hevc };
}

/* ── rekam suara ── */
export const bisaRekam = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

/** Mulai merekam. Hasilnya { selesai(): Promise<hasil olahAudio>, batal() } */
export async function rekam(saatDetik, saatPutus) {
  let aliran;
  try {
    aliran = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    throw new GalatMedia(e.name === 'NotFoundError' ? 'Mikrofonnya tidak ditemukan.' : 'Izin mikrofonnya ditolak. Izinkan dulu lewat pengaturan browser.');
  }
  const pilihan = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t));
  const r = new MediaRecorder(aliran, { ...(pilihan ? { mimeType: pilihan } : {}), audioBitsPerSecond: 96000 });
  const potong = [], mulai = performance.now();
  let akhir = 0;
  const detik = () => ((akhir || performance.now()) - mulai) / 1000;
  const jam = setInterval(() => saatDetik(detik()), 250);
  const berhenti = new Promise(ya => { r.onstop = ya; });
  const tutup = () => {
    akhir ||= performance.now();
    clearInterval(jam);
    if (r.state !== 'inactive') r.stop();
    for (const t of aliran.getTracks()) t.stop();
  };
  r.ondataavailable = e => { if (e.data.size) potong.push(e.data); };
  aliran.getAudioTracks()[0].addEventListener('ended', () => { if (!akhir) saatPutus?.(); });
  r.start(1000);
  return {
    batal: tutup,
    async selesai() {
      const lama = detik();
      tutup();
      await berhenti;
      const jenis = (r.mimeType || pilihan || potong[0]?.type || 'audio/mp4').split(';')[0];
      const b = new Blob(potong, { type: jenis });
      if (!b.size || lama < .5) throw new GalatMedia('Rekamannya terlalu pendek. Coba lagi.');
      return olahAudio(b, jenis, lama);
    },
  };
}
