// Private key ruang admin: 32 byte acak untuk tanda tangan Ed25519.
// Bentuk teksnya "dafenka_" lalu 58 huruf dan angka (base32 Crockford, tanpa i, l, o, dan u supaya tidak tertukar).
// Empat byte terakhir dipakai untuk memeriksa salah ketik. Kunci ini tidak pernah dikirim ke server.
const ABJAD = '0123456789abcdefghjkmnpqrstvwxyz';
const PANJANG = 58;
const KEPALA_PKCS8 = [0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20];
const byte = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function pemeriksa(benih) {
  const isi = new Uint8Array([...byte.encode('dafenka-kunci'), ...benih]);
  return new Uint8Array(await crypto.subtle.digest('SHA-256', isi)).slice(0, 4);
}

function keTeks(data) {
  let n = 0, bit = 0, hasil = '';
  for (const x of data) {
    n = (n << 8) | x;
    for (bit += 8; bit >= 5; bit -= 5) hasil += ABJAD[(n >> (bit - 5)) & 31];
    n &= (1 << bit) - 1;
  }
  return hasil + ABJAD[(n << (5 - bit)) & 31];
}

function dariTeks(teks) {
  const hasil = [];
  let n = 0, bit = 0;
  for (const h of teks) {
    n = (n << 5) | ABJAD.indexOf(h);
    bit += 5;
    if (bit >= 8) {
      bit -= 8;
      hasil.push(n >> bit);
      n &= (1 << bit) - 1;
    }
  }
  return new Uint8Array(hasil);
}

/** Kunci baru: { teks, publik, tanda } */
export async function buatKunci() {
  const benih = crypto.getRandomValues(new Uint8Array(32));
  return { teks: 'dafenka_' + keTeks([...benih, ...await pemeriksa(benih)]), ...await pasang(benih) };
}

/** Membaca kunci dari teks yang ditempel atau dari isi file unduhan. Galatnya 'pendek' atau 'salah'. */
export async function bacaKunci(teks) {
  const rapat = teks.replace(/[\s\u200b\ufeff-]/g, '').toLowerCase();
  const isi = /dafenka_([0-9a-z]{58})/.exec(rapat)?.[1] ?? (/^[0-9a-z]{58}$/.test(rapat) ? rapat : '');
  if (isi.length !== PANJANG) throw new Error('pendek');
  const data = dariTeks(isi.replace(/o/g, '0').replace(/[il]/g, '1').replace(/u/g, 'v'));
  const benih = data.slice(0, 32), cek = await pemeriksa(benih);
  if (cek.some((x, i) => x !== data[32 + i])) throw new Error('salah');
  return pasang(benih);
}

async function pasang(benih) {
  try {
    const k = await crypto.subtle.importKey('pkcs8', new Uint8Array([...KEPALA_PKCS8, ...benih]), 'Ed25519', true, ['sign']);
    const { x } = await crypto.subtle.exportKey('jwk', k);
    return { publik: x, tanda: async isi => b64(new Uint8Array(await crypto.subtle.sign('Ed25519', k, isi))) };
  } catch {
    // browser lama belum punya Ed25519 bawaan
    const ed = await import('./pustaka/noble-ed25519-3.3.0.js');
    return { publik: b64(await ed.getPublicKeyAsync(benih)), tanda: async isi => b64(await ed.signAsync(isi, benih)) };
  }
}

/** Tanda tangan untuk satu permintaan. Alamat situs ikut ditandatangani, jadi hasilnya tidak berlaku untuk situs lain. */
export const tandatangani = (kunci, aksi, tantangan, ...lain) =>
  kunci.tanda(byte.encode(['dafenka-admin', aksi, location.origin, tantangan, ...lain].join('\n')));
