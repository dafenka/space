# Audit dafenka.com

Putaran 1: 21 Desember 2026, commit `ed5a06e`. Putaran 2: 22 Desember 2026, lihat [Putaran 2](#putaran-2).

## Ringkasan

Saya memeriksa halaman dafenka.com, aset, header HTTP, dan fungsi Supabase `send_bisik`, lalu memperbaiki semua masalah nyata yang ditemukan.

**Hasilnya 72 masalah nyata, semuanya sudah diperbaiki dan sudah live.** Targetnya 100+, tetapi angka itu tidak saya kejar dengan temuan yang dibuat-buat. Di luar 72 itu ada 11 catatan yang sengaja tidak diubah dan 15 hal yang terlihat seperti masalah tetapi ternyata bukan bug. Semuanya dijelaskan di bawah.

**Putaran 2 menemukan 21 masalah baru yang terbukti, semuanya juga sudah diperbaiki. Total dua putaran: 93.** Dua catatan putaran 1 (cetak dan keterangan jam) ikut diperbaiki. Satu kesimpulan "bukan bug" putaran 1 (nomor 13) ternyata keliru dan sudah dikoreksi. Rinciannya ada di [Putaran 2](#putaran-2).

| Tingkat | Jumlah | Artinya |
|---|---|---|
| Tinggi | 4 | Fungsi utama salah, data ganda, atau pengguna keyboard/pembaca layar tersesat |
| Sedang | 25 | Bermasalah dalam kondisi tertentu, melanggar WCAG AA, atau berdampak terukur pada SEO, keamanan, atau kecepatan |
| Rendah | 43 | Kosmetik, kerapian kode, atau praktik baik |

| Kategori | Jumlah |
|---|---|
| A. Fungsi | 11 |
| B. Aksesibilitas | 26 |
| C. Konten dan mode tanpa JavaScript | 8 |
| D. SEO | 8 |
| E. Keamanan dan privasi | 7 |
| F. Performa | 9 |
| G. Validitas dan kode | 3 |

## Cara memeriksa

- Lighthouse 12.8 (ponsel dan desktop), axe-core, html-validate, ESLint 9.
- Playwright di 6 ukuran layar: desktop, laptop, iPad potret dan landscape, iPhone potret dan landscape. Yang dicek: galat JavaScript, konten meluber, target sentuh terlalu kecil, dan tangkapan layar tiap bagian.
- Pohon aksesibilitas Chromium untuk nama tombol, heading, dan landmark.
- Menelusuri halaman dengan Tab dari awal sampai akhir (70 elemen): apakah setiap elemen terlihat dan cincin fokusnya cukup kontras.
- Mode tanpa JavaScript, mode gerak dikurangi, dan jam yang dimajukan (setelah rilis Patepang, pergantian tahun).
- Pengiriman surat diuji dengan server tiruan. Tidak ada surat sungguhan yang terkirim selama audit. Validasi di halaman saya cocokkan dengan definisi `send_bisik` di Supabase.
- Header HTTP dan file pendukung (robots, sitemap, favicon, 404) di produksi.
- Tangkapan layar sebelum dan sesudah untuk semua bagian di desktop dan iPhone. Hasilnya identik, kecuali bagian yang memang bergerak (jam, kilau ubin, animasi ponsel Kahade).

## Sebelum dan sesudah

Diukur dengan Lighthouse di dafenka.com dari mesin yang sama.

| Ukuran | Sebelum | Sesudah |
|---|---|---|
| Performa ponsel | 64 | **85** |
| First Contentful Paint ponsel | 5,0 s | **1,9 s** |
| Largest Contentful Paint ponsel | 6,0 s | **3,4 s** |
| Speed Index ponsel | 5,7 s | **4,3 s** |
| Total Blocking Time ponsel | 0 ms | 200 ms (lihat catatan 11) |
| Performa desktop | 83 | **87** |
| First Contentful Paint desktop | 1,6 s | **0,4 s** |
| Largest Contentful Paint desktop | 1,7 s | **0,8 s** |
| Best Practices | 96 | **100** |
| SEO | 100 | 100 |
| Aksesibilitas (skor Lighthouse) | 96 / 97 | 96 / 97 (lihat bukan bug 2–3) |
| Domain pihak ketiga saat memuat | 2 (Google Fonts, jsDelivr) | **0** |

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| axe-core setelah halaman digulir | kontras kurang di 5 elemen (desktop) dan 4 (iPhone) | **0** |
| html-validate | 9 galat | **0** |
| ESLint | 4 peringatan | **0** |
| Cincin fokus di bawah 3:1 | 9 dari 86 | **0** |
| Elemen fokus yang tak terlihat saat di-Tab | 2 | **0 dari 70** |
| Header keamanan | hanya HSTS | + CSP, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy |
| robots.txt, sitemap.xml, favicon.ico, manifest | 404 | **200** |
| Halaman yang tidak ada | 404 bawaan Vercel (bahasa Inggris) | 404 berbahasa Indonesia |
| www.dafenka.com | salinan halaman yang sama | **308 ke dafenka.com** |
| Cache gambar | `max-age=0`, dicek ulang tiap kunjungan | 1 hari + 7 hari stale-while-revalidate; font dan vendor 1 tahun |
| Total unduhan saat memuat, ponsel (Lighthouse) | 862 KiB | 813 KiB |
| Ukuran HTML setelah kompresi Brotli | ±115 KB | ±115 KB (tidak bertambah walau `@font-face` kini di dalam HTML) |

Di lingkungan uji saya, cdn.jsdelivr.net diblokir, jadi pengukuran "sebelum" berjalan tanpa Lenis. Pengunjung sungguhan halaman lama juga memuat Lenis dari CDN, jadi angka "sebelum" mereka sedikit lebih buruk dari tabel di atas.

## Daftar temuan

Semua temuan di bawah sudah diperbaiki.

### A. Fungsi

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| A1 | Di mode gerak dikurangi, Ctrl+Enter mengirim surat dua kali: dua panggilan `send_bisik`, dua surat tersimpan, dan jatah 3 surat per 10 menit terpakai dua | Tinggi | Bisik, `#bMsg` dan `#bForm` | Handler Ctrl+Enter ganda dihapus; kirim diabaikan saat surat sedang diantar atau sudah selesai |
| A2 | Pintasan satu huruf (M, J, K, B) tetap jalan saat dialog terbuka: M membuka menu di belakang dialog, J menggulir halaman | Sedang | Skrip pintasan | Pintasan diam selama ada dialog terbuka |
| A3 | Tombol "Salin" melempar TypeError bila `navigator.clipboard` tidak ada (HTTP, webview lama), lalu tidak bereaksi apa pun | Sedang | `copy()` | Ada jalur cadangan; tombol menampilkan "Tidak bisa menyalin" |
| A4 | Tombol salin tautan di judul bagian gagal tanpa kabar saat izin clipboard ditolak | Rendah | `.hl-a` | Kursor dan pembaca layar memberi tahu "Tidak bisa disalin" |
| A5 | Lonceng "Ingatkan saya" Patepang tetap tampil setelah tanggal rilis (8 Januari 2027) | Rendah | Karya, Patepang (`#ptBell`) | Disembunyikan setelah rilis |
| A6 | Tahun di footer ditulis mati "© 2026", basi mulai 1 Januari | Rendah | Footer | Tahun dihitung otomatis (WIB) |
| A7 | Gelembung "Halo" menutupi judul di layar selebar 899 px ke bawah, misalnya ponsel landscape 844×390 | Sedang | Siapa saya, gelembung Halo | Posisi gelembung mengikuti tata letak sempit |
| A8 | Piringan hitam di bagian Suka tetap digambar sekitar 60 kali per detik walau sudah tidak terlihat | Sedang | Suka, `drawLove` | Berhenti saat tidak terlihat; layout saat diam di Catatan turun dari 185 ke 22 per 3 detik |
| A9 | Animasi diam merpati tetap jalan dan memicu layout saat di luar layar | Rendah | Bisik, merpati | Dilewati saat di luar layar; layout di sekitar footer dari 34 ke 0 per 3 detik |
| A10 | Saat di-Tab, "Lempar dadu" dan jendela game pertama mendapat fokus padahal panggungnya masih redup atau di luar layar | Sedang | Karya, game | Saat fokus masuk, panggung game langsung diposisikan aktif |
| A11 | Tidak ada pemberitahuan saat batas 280 karakter tercapai; bagi pembaca layar ketikan berhenti tanpa alasan | Rendah | Bisik, `#bMsg` | Diumumkan lewat live region |

### B. Aksesibilitas

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| B1 | "Lewati ke isi" hanya menggulir; fokus tetap di atas, Tab berikutnya kembali ke header | Tinggi | `a.skip` | Fokus pindah ke bagian Karya |
| B2 | Tautan menu dan tautan dalam halaman juga hanya menggulir, fokus tertinggal | Tinggi | Menu, tautan `#…` | Fokus pindah ke bagian tujuan |
| B3 | Pintasan J, K, dan B menggulir tetapi fokus tertinggal | Sedang | Skrip pintasan | Fokus ikut pindah |
| B4 | "Lewati intro" membuang fokus ke `<body>`, jadi Tab mulai lagi dari awal halaman | Sedang | `#skipBtn` | Fokus pindah ke bagian Siapa saya |
| B5 | Setelah lompat ke Momen di ponsel, iPhone landscape, dan iPad landscape, judulnya tertutup header | Sedang | `anchorY()` | Posisi lompat memperhitungkan header; judul Momen di iPhone kini 86 px dari atas (header 58 px), sebelumnya 46 px |
| B6 | Teks gulir hover dari CSS ikut dibaca pembaca layar, jadi nama 5 tombol terbaca dua kali | Sedang | `.rt::after` | Konten CSS diberi teks alternatif kosong |
| B7 | Nama tombol Menu ikut membaca label bagian aktif ("Menu Siapa saya") | Rendah | `#menuBtn` | Label bagian disembunyikan dari pembaca layar |
| B8 | Nama judul bagian dan region ikut membaca teks tombol salin tautan di dalamnya | Sedang | `h2` dengan `.hl-a` | Judul diberi nama bersih |
| B9 | Judul catatan dibaca diawali tanda kutip | Rendah | `.note h3::before` | Tanda kutip dijadikan dekorasi |
| B10 | Cincin fokus tombol salin tautan di judul hanya 50% terlihat | Sedang | `.hl-a` | Terlihat penuh saat fokus |
| B11 | Cincin fokus di kertas surat praktis tak terlihat (kontras 1,05:1) di 9 kontrol, karena tertimpa aturan untuk latar gelap | Tinggi | Bisik, `.paper` | Garis putus-putus berwarna tinta |
| B12 | Marquee punya `aria-label` tanpa role, jadi labelnya diabaikan | Rendah | `.mq` | `role="group"` |
| B13 | Jalur catatan punya `aria-label` tanpa role | Rendah | `#nTrack` | Dijadikan `<section>` berlabel |
| B14 | Ikon pemisah marquee ikut dibaca | Rendah | `.mq-d` | `aria-hidden` |
| B15 | Dialog "Simpan gambar" dinamai dengan paragraf panjang | Rendah | `#shs` | Nama pendek, paragraf jadi deskripsi |
| B16 | Tombol "Kembali" kosong di HTML awal, tanpa nama sampai JavaScript mengisinya | Rendah | `#rtnGo` | Teks bawaan "Kembali" |
| B17 | Footer tidak punya heading, jadi isinya terbaca sebagai bagian dari Bisik | Rendah | Footer | Heading tersembunyi "Tautan dan kontak" |
| B18 | Kontras label statistik 4,47:1, di bawah batas 4,5:1 | Rendah | `.st-m dt` | Dinaikkan |
| B19 | Kontras label bar game 3,9:1 | Sedang | `.g-bar span` | Dinaikkan |
| B20 | Kontras petunjuk peta 2,52:1 | Sedang | `.map-hint` | Warna diganti, kontras di atas 4,5:1 |
| B21 | Pintasan satu huruf tidak bisa dimatikan (WCAG 2.1.4); mengganggu pengguna kontrol suara | Sedang | Dialog pintasan | Sakelar "Pintasan satu huruf", tersimpan di perangkat |
| B22 | Daftar pintasan hanya bisa dibuka dengan tombol `?`, tidak lewat sentuh atau mouse | Rendah | Menu | Tombol "Pintasan keyboard" di menu |
| B23 | Daftar perjalanan tidak menandai item yang aktif | Rendah | Jalan, `.ri` | `aria-current` |
| B24 | Hasil "Salin" tidak diumumkan | Rendah | `copy()` | Diumumkan lewat live region |
| B25 | Pesan galat untuk surat kosong tidak terhubung ke kolomnya | Sedang | `#bMsg`, `#bErr` | `aria-invalid` dan `aria-describedby` |
| B26 | Kolom nama tanpa `type` | Rendah | `#bName` | `type="text"` |

### C. Konten dan mode tanpa JavaScript

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| C1 | HTML awal berisi "Di pratinjau Claude ini, surat belum benar-benar terkirim." Teks ini tampil bila JavaScript mati dan ikut terbaca mesin pencari | Sedang | `#bNote` | HTML berisi teks situs live; teks pratinjau hanya dipasang saat dibuka di Claude |
| C2 | Hal yang sama untuk pesan "Ini pratinjau di Claude…" di layar selesai | Rendah | `#bDoneP` | Sama seperti C1 |
| C3 | Meta `claude:search` sisa prototipe ikut ke situs | Rendah | `<head>` | Dihapus |
| C4 | Skrip hot-reload artefak Claude ikut ke situs | Rendah | Akhir halaman | Dihapus |
| C5 | Tanpa JavaScript, nama tampil "DafenkaRythan" tanpa spasi | Rendah | Hero | Diberi jarak |
| C6 | Tanpa JavaScript, jam tampil "--.--" | Rendah | Hero, footer | Disembunyikan |
| C7 | Tanpa JavaScript, tombol kirim mengirim isi surat sebagai alamat URL (masuk riwayat browser dan log) | Sedang | `#bForm` | Formulir membuka aplikasi email, dengan catatan penjelas |
| C8 | Tanpa JavaScript, tombol menu, gulir, lonceng, dan salin tampil tetapi tidak berfungsi | Rendah | Beberapa | Disembunyikan saat JavaScript mati |

### D. SEO

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| D1 | Tidak ada `rel=canonical` | Sedang | `<head>` | Ditambahkan |
| D2 | www.dafenka.com menyajikan salinan halaman yang sama (konten ganda) | Sedang | Vercel | Redirect 308 ke dafenka.com |
| D3 | `/robots.txt` tidak ada | Rendah | Root | Ditambahkan |
| D4 | Tidak ada sitemap | Rendah | Root | `sitemap.xml` |
| D5 | Tidak ada data terstruktur | Rendah | `<head>` | JSON-LD Person dan WebSite |
| D6 | `/favicon.ico` tidak ada, padahal browser dan crawler memintanya | Rendah | Root | 16, 32, dan 48 px |
| D7 | Tidak ada web manifest dan ikon Android | Rendah | Root | `site.webmanifest`, ikon 192, 512, dan maskable |
| D8 | Halaman yang tidak ada memakai 404 bawaan Vercel, berbahasa Inggris dan tanpa jalan kembali | Rendah | Root | `404.html` berbahasa Indonesia |

### E. Keamanan dan privasi

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| E1 | Tidak ada Content-Security-Policy | Sedang | Header | CSP di dafenka.com (tidak di preview, supaya toolbar Vercel tetap jalan) |
| E2 | Tidak ada `X-Content-Type-Options` | Rendah | Header | `nosniff` |
| E3 | Situs bisa dipasang di iframe situs lain (clickjacking) | Sedang | Header | `X-Frame-Options: DENY` dan `frame-ancestors 'none'` |
| E4 | Tidak ada `Referrer-Policy` eksplisit | Rendah | Header | `strict-origin-when-cross-origin` |
| E5 | Tidak ada `Permissions-Policy` | Rendah | Header | Kamera, mikrofon, lokasi, pembayaran, dan USB dimatikan |
| E6 | Lenis dimuat dari cdn.jsdelivr.net tanpa SRI; bila CDN disusupi, skripnya bisa diganti | Sedang | `<script>` | Di-host sendiri di `vendor/`, lisensi MIT disertakan |
| E7 | Google Fonts mengirim IP setiap pengunjung ke Google | Rendah | `<head>` | Font di-host sendiri di `fonts/v1/`, lisensi OFL disertakan |

### F. Performa

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| F1 | CSS Google Fonts memblokir tampilan pertama (FCP ponsel 5,0 s) | Sedang | `<head>` | Font lokal dengan `@font-face` langsung di halaman |
| F2 | 125 aturan `@font-face`, termasuk font Gaegu yang tidak dipakai dan subset huruf yang tidak perlu | Rendah | Font | Tinggal 14 aturan (latin dan latin-ext) |
| F3 | Lenis butuh koneksi ke domain lain dan dimuat tanpa `defer` | Rendah | `<script>` | Lokal dengan `defer` |
| F4 | Font utama tidak di-preload | Rendah | `<head>` | Preload 2 font utama |
| F5 | Gambar pratinjau menu, yang hanya tampil di layar lebar, ikut diunduh di ponsel dan tablet | Sedang | Menu | `loading="lazy"` |
| F6 | Potret 768 px (45 KB) dipakai untuk avatar 66 px di surat | Rendah | Bisik, `.b-face` | `potret-200.webp` (7,6 KB) |
| F7 | Ikon marquee dimuat sejak awal walau letaknya jauh di bawah | Rendah | `.mq img` | `loading="lazy"` |
| F8 | Gambar pratinjau ubin tanpa ukuran | Rendah | `#tpv` | `width` dan `height` |
| F9 | Semua gambar `max-age=0`, jadi dicek ulang ke server di setiap kunjungan | Sedang | Header | Gambar 1 hari dan 7 hari stale-while-revalidate; font dan vendor 1 tahun |

### G. Validitas dan kode

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| G1 | 10 blok `<style>` berada di `<body>` | Rendah | `<body>` | Dipindah ke `<head>` dengan urutan yang sama |
| G2 | 3 `<img>` tanpa `src` | Rendah | `#tpv`, `#shsImg`, `#lbImg` | GIF transparan 1×1 sebagai awal |
| G3 | 4 variabel tak terpakai | Rendah | Skrip | Dihapus |

## Catatan yang tidak diubah

1. Tabel `private.bisik_hits` tidak punya primary key (saran Supabase). Aman untuk skala sekarang; database tidak saya ubah.
2. Fungsi `rls_auto_enable()` bisa dipanggil peran anon. Ini fungsi bawaan Supabase dan tidak berbahaya.
3. Tidak ada `/.well-known/security.txt`. Opsional untuk situs pribadi.
4. `Access-Control-Allow-Origin: *` adalah bawaan Vercel untuk file statis; tidak ada data pribadi di sana.
5. ~~Tidak ada gaya khusus untuk cetak.~~ Ternyata hasil cetaknya rusak; diperbaiki di putaran 2 (P17).
6. ~~Keterangan selisih waktu di jam hero hanya muncul saat diarahkan mouse.~~ Diperbaiki di putaran 2 (P7).
7. CSP masih mengizinkan skrip dan gaya inline (`'unsafe-inline'`), karena seluruh situs ada di satu file. Hash akan rusak setiap kali halaman diperbarui.
8. Tanggal rilis Patepang (8 Januari 2027, 00.00 WIB) ditulis langsung di kode. Ubah bila jadwalnya bergeser.
9. Surat uji "Claude (tes)" (`d133b968-…`) masih ada di tabel `bisik`, menunggu konfirmasi untuk dihapus.
10. Tautan keluar (subdomain game, kahade.id, patepang.com, Instagram, GitHub, Telegram, LinkedIn) tidak bisa saya cek, karena host-host itu diblokir dari lingkungan audit. Sebaiknya diklik manual sekali.
11. Saat halaman mulai berjalan ada tugas JavaScript dan layout sekitar 300–400 ms di ponsel (simulasi). Tugas itu sudah ada di versi lama juga. Saya membuktikannya dengan Lighthouse pada versi lama dan baru dengan Lenis aktif di keduanya. Bedanya, dulu tugas itu terjadi sebelum halaman tampil (detik 5,4) sehingga tidak dihitung di Total Blocking Time. Sekarang halaman tampil lebih cepat (detik 1,9 di produksi), jadi tugas yang sama ikut terhitung. Memecah tugas itu butuh merombak animasi gulir, jadi tidak saya kerjakan di audit ini.

## Diperiksa, ternyata bukan bug

1. Validasi di halaman sudah cocok dengan `send_bisik`: 1–280 karakter, nama paling banyak 40, jenis surat, tinta, kertas, honeypot, dan batas 3 surat per 10 menit serta 20 per hari.
2. Kontras rendah pada judul sebelum animasinya muncul. Lighthouse mengukur saat halaman baru dimuat; setelah muncul, kontrasnya cukup (axe: 0 pelanggaran).
3. Panggung game yang redup sebelum aktif. Dekorasi saat transisi; setelah aktif kontrasnya cukup.
4. "Offscreen images": foto Momen juga dipakai dinding ubin di hero, jadi memang perlu dimuat.
5. "Modern image formats": tekstur grain dibuat di perangkat, bukan file gambar.
6. "Responsive images" untuk ikon: ikon yang sama dipakai di beberapa ukuran dan diambil dari cache.
7. JavaScript dan CSS tidak di-minify. Ini konsekuensi situs satu file tanpa proses build; setelah Brotli, HTML-nya 120 KB.
8. Ukuran DOM besar karena banyak elemen dekoratif; tidak menimbulkan masalah dalam uji.
9. LCP tertunda oleh intro pembuka. Desain yang disengaja.
10. Cache gambar 1 hari, padahal Lighthouse menyarankan lebih lama. Nama file gambar tidak berversi, jadi cache panjang membuat gambar yang diganti tidak langsung terlihat. Setelah 1 hari browser hanya mengecek ETag (304), tidak mengunduh ulang.
11. Loop `requestAnimationFrame` terus berjalan. Browser menghentikannya di tab tersembunyi, dan bagian berat sudah berhenti saat di luar layar.
12. Alamat URL tidak berubah (#bagian) saat navigasi. Ini desain URL bersih; setiap judul bagian punya tombol salin tautan.
13. ~~Animasi CSS tanpa akhir semuanya memakai transform/opacity yang dikerjakan GPU.~~ **Koreksi di putaran 2:** kesimpulan ini keliru. Dua animasi tanpa akhir tetap memicu hitung ulang gaya walau elemennya di luar layar. Lihat P12.
14. Angka hitung mundur Patepang terlihat seperti "0123456789…" di teks mentah. Angka gulir itu disembunyikan dari pembaca layar, yang mendapat angka aslinya.
15. Kenaikan Total Blocking Time. Lihat catatan 11.

## Putaran 2

22 Desember 2026

Putaran ini mencari hal yang belum terjangkau putaran 1: mode kontras tinggi Windows, cetak, mode gerak tenang, waktu yang dimajukan, alur keyboard per fitur, sentuh di iPhone, validator W3C, dan beban saat halaman diam.

**Hasilnya 21 masalah baru yang terbukti, semuanya sudah diperbaiki.** Masih jauh dari target 100. Angka itu tidak saya tambah dengan temuan yang dibuat-buat. Pemeriksaan lain yang tidak menemukan masalah tetap saya catat di bawah. Satu dugaan sempat saya hitung, lalu saya cabut setelah dicek ulang (ukuran ikon game, bukan bug nomor 1).

| Tingkat | Jumlah |
|---|---|
| Tinggi | 0 |
| Sedang | 9 |
| Rendah | 12 |

### Cara memeriksa

- Validator W3C (vnu) untuk HTML.
- Emulasi mode kontras tinggi (`forced-colors`) dengan tangkapan layar setiap kontrol.
- Cetak ke PDF A4, lalu tinta diukur per halaman dan per kata. Teks yang hanya ada di lapisan teks PDF tetapi tertutup tidak dihitung tercetak.
- Jam browser yang dikendalikan, untuk melewati tengah malam WIB dan tanggal rilis Patepang.
- Metrik Chrome (`RecalcStyleCount`) untuk beban saat halaman diam.
- Pohon aksesibilitas Chromium untuk role, nama, dan deskripsi.
- iPhone 13 (emulasi sentuh), mode tenang, dan `prefers-reduced-motion`.
- Pengiriman surat tetap ke server tiruan. Tidak ada surat yang terkirim.

Setiap temuan diuji dengan skrip yang sama sebelum dan sesudah diperbaiki, sebagian besar langsung pada versi sebelum putaran ini (commit `1c16928`). Temuan hanya dihitung bila gagal sebelum diperbaiki dan lolos sesudahnya. Pengecualiannya P18, yang dicek dari header produksi, serta P20 dan P21, yang cukup dibuktikan dengan membaca CSS-nya.

### Sebelum dan sesudah

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Validator W3C, galat HTML | 9 | **0** |
| Cetak A4 | 21 halaman, 9 hampir kosong; judul Kahade, Momen, dan Bisik tidak tercetak | **7 halaman**, semua bagian tercetak |
| Hitung ulang gaya saat diam di dekat footer | ±300 per 5 detik | **0** |
| Gerak di mode tenang saat mouse bergerak | ponsel miring sampai 11,5°, cahaya bergeser ±148 px, aura ikut bergeser | **diam** |
| Kontras placeholder surat (teks 27 px) | 2,17:1 | **3,91:1** |
| Kontras penghitung karakter | 2,17:1, peringatan 4,24:1 | **4,73:1**, peringatan **5,20:1** |
| Pilihan kertas, tinta, dan sakelar di mode kontras tinggi | tidak terlihat atau tanpa tanda aktif | **terlihat, yang aktif ditandai** |

Sisa 72 pesan validator W3C semuanya dari validator CSS-nya, yang belum mengenal CSS modern seperti `@property`, `container-type`, `field-sizing`, dan satuan kontainer. Browser memahami semuanya.

### Daftar temuan

| ID | Masalah | Tingkat | Lokasi | Perbaikan |
|---|---|---|---|---|
| P1 | Placeholder surat kontrasnya 2,17:1, di bawah 3:1 untuk teks besar. Penghitung karakter juga 2,17:1, dan warna peringatannya 4,24:1 | Sedang | Bisik, `.paper ::placeholder`, `.cnt` | Warna digelapkan: 3,91:1, 4,73:1, dan 5,20:1 |
| P2 | Nama aksesibel tombol pintasan ("Pintasan keyboard") tidak memuat teks yang terlihat di tombol ("M menu B bisik ? pintasan"). axe menandainya sebagai pelanggaran label-in-name (WCAG 2.5.3) | Rendah | Menu, `#keysB` | `aria-label` dihapus. Nama kini "Lihat semua pintasan keyboard: M menu B bisik ? pintasan", dari awalan tersembunyi ditambah teks yang terlihat |
| P3 | Menu yang terbuka tidak dikenali sebagai dialog. Tombolnya tidak memberi tahu bahwa ia membuka panel, dan axe melaporkan isi menu di luar landmark | Rendah | `#menu`, `#menuBtn` | `role="dialog"`, `aria-label="Menu"`, dan `aria-haspopup="dialog"` |
| P4 | 8 tanggal catatan memakai `<time>` tanpa `datetime` ("Okt 2026" bukan format tanggal yang sah), dan tahun di lightbox berupa `<time>` kosong. Validator W3C mencatat 9 galat | Rendah | Catatan, lightbox | `datetime="2026-10"` dan seterusnya; tahun di lightbox ikut mengisi `dateTime` |
| P5 | Di mode kontras tinggi Windows, pilihan kertas dan tinta tidak terlihat karena warnanya dihapus sistem, dan pilihan yang aktif tidak bisa dibedakan | Sedang | Bisik, `.pp`, `.ink` | Lingkaran diberi garis warna sistem dan pilihan aktif diberi cincin `Highlight`. Cincin penghitung karakter dan tepi keterangan jam juga diberi warna sistem |
| P6 | Di mode kontras tinggi, sakelar "Gerak tenang" dan "Pintasan satu huruf" kehilangan tanda nyala atau mati | Sedang | Menu, dialog pintasan, `.calm-b .sw` | Sakelar digambar dengan warna sistem; posisi nyala memakai `Highlight` |
| P7 | Keterangan selisih waktu di jam hero hanya muncul dengan mouse (catatan 6 putaran 1). Pengguna keyboard dan pembaca layar tidak mendapatkannya | Rendah | Hero, jam | Jam menjadi tombol yang bisa difokus. Keterangan muncul saat fokus keyboard, Enter atau Spasi membuka dan menutupnya, Esc menutupnya, dan isinya dibacakan sebagai deskripsi |
| P8 | Chip di bawah layar ("Kembali", "Urungkan", "Lanjutkan") hilang sendiri setelah beberapa detik walau sedang difokus keyboard. Di mode tenang, chip juga hilang walau sedang ditunjuk mouse. Fokus lalu jatuh ke `<body>` | Sedang | `.rtn` | Waktunya berhenti selama chip difokus atau ditunjuk, di semua mode. Setelah dipakai, fokus pindah ke tujuannya; setelah ditutup, fokus kembali ke asalnya |
| P9 | Saat kertas dibuang lewat keyboard, tombol "Buang kertas ini" ikut hilang dan fokus jatuh ke `<body>`. "Urungkan" ada di akhir halaman, jadi praktis tidak terjangkau sebelum waktunya habis | Sedang | Bisik, `#bToss` | Fokus pindah ke "Urungkan"; setelah diurungkan, isi surat pulih dan fokus kembali ke kertas |
| P10 | Di mode tenang, halaman di belakang dialog pintasan masih bisa digulir | Rendah | `#kbs` | Gulir halaman dikunci selama dialog terbuka |
| P11 | Mode tenang dan pengaturan "kurangi gerak" di sistem tidak menghentikan efek yang mengikuti mouse: ponsel Kahade miring sampai 11,5°, cahayanya bergeser ±148 px, dan aura hero ikut bergeser serta melayang sendiri | Sedang | Hero, Karya | Efek itu mati saat mode tenang atau "kurangi gerak" aktif; di mode biasa tetap seperti semula |
| P12 | Dua animasi tanpa akhir (petunjuk gulir di hero dan titik hitung mundur Patepang) terus berjalan di luar layar, memicu ±300 hitung ulang gaya per 5 detik saat halaman diam. Ini mengoreksi bukan bug nomor 13 putaran 1 | Rendah | `.hero-go`, `.st-cd` | Animasi dijeda saat elemennya tidak terlihat |
| P13 | "Catatan acak" kadang tidak bergerak. Di ujung kanan jalur, ia bisa memilih catatan terakhir yang posisi gulirnya tidak bisa dicapai, jadi tidak ada yang berubah (peluang 1 dari 7 di desktop) | Rendah | Catatan, `#nRnd` | Hanya memilih posisi gulir yang bisa dicapai dan berbeda dari posisi sekarang |
| P14 | Label hitung mundur Patepang diperbarui tiap jam sejak halaman dibuka, jadi setelah pukul 00.00 WIB label lama ("2 hari lagi") bisa bertahan sampai 59 menit | Rendah | Karya, `#ptCd` | Diperbarui tepat setelah tengah malam WIB dan saat tab dibuka kembali |
| P15 | Di gambar surat yang disimpan, kata yang sangat panjang tanpa spasi (misalnya tautan) keluar melewati tepi kertas | Rendah | `letterCard()` | Kata panjang dipatahkan ke baris berikutnya |
| P16 | Di gambar surat yang disimpan, surat yang panjang (16 baris) terpotong di atas dan bawah | Sedang | `letterCard()` | Isi dikecilkan sampai muat seluruhnya |
| P17 | Hasil cetak rusak (catatan 5 putaran 1): 21 halaman, 9 di antaranya hampir kosong, dan judul Kahade, Momen, serta Bisik tidak tercetak | Sedang | Seluruh halaman | Gaya cetak khusus: adegan gulir dibentangkan menjadi dokumen 7 halaman, semua gambar dimuat sebelum mencetak, dan setiap pelajaran di Jalan ikut tercetak |
| P18 | Tidak ada header `Cross-Origin-Opener-Policy`, jadi jendela situs lain yang membuka atau dibuka situs ini tetap bisa saling mereferensikan | Rendah | `vercel.json` | `same-origin` |
| P19 | "Kembali ke atas" di footer hanya menggulir. Fokus keyboard tertinggal di footer, jadi Tab berikutnya tidak dimulai dari atas | Sedang | Footer, `.ft-up` | Fokus ikut pindah ke awal halaman |
| P20 | Deklarasi garis bawah di `.all` tidak pernah berlaku karena tertimpa | Rendah | CSS `.all` | Dihapus |
| P21 | `-webkit-font-smoothing` ditulis dua kali di `body` | Rendah | CSS `body` | Duplikat dihapus |

### Catatan yang tidak diubah

1. Chip "Lanjutkan" (muncul saat kembali berkunjung) letaknya di akhir halaman, jadi pengguna keyboard baru mencapainya setelah semua elemen lain. Tujuan yang sama bisa dicapai lewat menu atau pintasan J dan K. Memindahkannya mengubah urutan baca seluruh halaman, jadi tidak saya ubah.

### Diperiksa, ternyata bukan bug

1. Lighthouse menandai ikon game 256 px (`ic-ular`, `ic-congklak`, `ic-ludo`) terlalu besar. Sempat saya kecilkan, lalu saya kembalikan: ikon yang sama dipakai sampai 68 px di marquee dan di kanvas hero, jadi resolusi itu dibutuhkan di layar retina.
2. axe melaporkan kontras 2:1 pada judul "Yang saya bangun" setelah halaman langsung melompat ke bawah. Itu keadaan sebelum judul muncul (opacity 0,3). Saat digulir kembali ke sana, judul tampil penuh. Ini sudah diuji lewat lompatan dan lewat tautan `#momen`.
3. Kontras panggung game yang dilaporkan Lighthouse di produksi. Dalam keadaan diam, axe tidak menemukan pelanggaran, di desktop maupun iPhone.
4. Alur sentuh di iPhone berjalan semua: geser catatan, geser dan tutup lightbox, geser peta, lampu, pilihan pembuka surat, dan kirim (ke server tiruan).
5. Halaman 404: axe 0 pelanggaran, `noindex`, judul, dan ikon ada.
6. Header dan jenis konten semua file di produksi sesuai.
7. "Forced reflow" saat memuat adalah layout awal dan tidak berulang.
8. Kata besar di footer, merpati, dan penghitung tepat di 280 karakter tampil benar.
9. JavaScript dan CSS tidak di-minify, dan sebagian tidak terpakai saat memuat. Ini konsekuensi situs satu file tanpa proses build, sama seperti di putaran 1.
10. Juga diperiksa ulang tanpa temuan:
    - tata letak di 19 lebar layar;
    - target sentuh (≥24 px) dan font kolom isian (≥16 px, jadi iPhone tidak memperbesar);
    - mendarat langsung di `#bagian`, kembalinya fokus setelah overlay ditutup, dan kunci gulir;
    - jalur galat pengiriman surat (400, 429, 500, offline) dan mode penyimpanan diblokir;
    - jarak teks (WCAG 1.4.12), EXIF foto, JSON-LD, manifest, RLS Supabase, ESLint, dan kompatibilitas browser (ES2017);
    - unduhan kalender, dadu, dan sapaan sesuai jam.

## Penting untuk ke depan

- **Perbaikan ini ada di repo, bukan di artefak Claude "Prototipe dafenka.com".** Kalau artefak itu disalin lagi ke repo, semua perbaikan ini tertimpa. Edit berikutnya sebaiknya dilakukan di repo, atau perubahan di artefak disalin ke repo dengan hati-hati.
- Kalau nanti menambah layanan luar (analitik, embed YouTube/Spotify, font dari luar), tambahkan host-nya ke CSP di `vercel.json`. Kalau tidak, browser akan memblokirnya.
- Font dan file di `vendor/` di-cache 1 tahun. Kalau isinya diganti, ganti juga nama file atau foldernya (misalnya `fonts/v2/`).
- Gaya cetak ada di akhir blok `<style>` terakhir (`@media print`). Kalau menambah bagian baru dengan efek gulir, cek juga hasil cetaknya (Ctrl+P).
- `sitemap.xml` punya tanggal `lastmod`. Perbarui bila isi halaman berubah banyak (opsional).
- Kalau ada yang salah setelah perubahan ini: Vercel, Deployments, pilih deployment sebelumnya, lalu Instant Rollback.
