# Audit dafenka.com

Putaran 1: 21 Desember 2026, commit `ed5a06e`. Putaran 2: 22 Desember 2026, lihat [Putaran 2](#putaran-2). Putaran 3: 22 Desember 2026, commit `be1c937`, lihat [Putaran 3](#putaran-3).

## Ringkasan

Saya memeriksa halaman dafenka.com, aset, header HTTP, dan fungsi Supabase `send_bisik`, lalu memperbaiki semua masalah nyata yang ditemukan.

**Hasilnya 72 masalah nyata, semuanya sudah diperbaiki dan sudah live.** Targetnya 100+, tetapi angka itu tidak saya kejar dengan temuan yang dibuat-buat. Di luar 72 itu ada 11 catatan yang sengaja tidak diubah dan 15 hal yang terlihat seperti masalah tetapi ternyata bukan bug. Semuanya dijelaskan di bawah.

**Putaran 2 menemukan 21 masalah baru yang terbukti, semuanya juga sudah diperbaiki. Total dua putaran: 93.** Dua catatan putaran 1 (cetak dan keterangan jam) ikut diperbaiki. Satu kesimpulan "bukan bug" putaran 1 (nomor 13) ternyata keliru dan sudah dikoreksi. Rinciannya ada di [Putaran 2](#putaran-2).

**Putaran 3 menemukan 119 masalah baru yang terbukti: 74 di situs utama, Supabase, dan hosting, serta 45 di tiga game (ludo, ular tangga, congklak). Total tiga putaran: 212.** Semuanya sudah diperbaiki. Perbaikan situs utama sudah live. Perbaikan game sudah ada di repo masing-masing, tetapi baru live setelah game-nya diunggah lagi ke Cloudflare Pages. Dua pernyataan lama yang keliru juga dikoreksi. Rinciannya ada di [Putaran 3](#putaran-3).

Tabel di bawah ini hanya untuk putaran 1.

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
| www.dafenka.com | salinan halaman yang sama | 308 ke dafenka.com, **kecuali halaman depan** (baru beres di putaran 3, S70) |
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
| D2 | www.dafenka.com menyajikan salinan halaman yang sama (konten ganda) | Sedang | Vercel | Redirect 308 ke dafenka.com. **Koreksi di putaran 3:** halaman depannya sendiri belum teralihkan, lihat S70 |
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
10. ~~Tautan keluar (subdomain game, kahade.id, patepang.com, Instagram, GitHub, Telegram, LinkedIn) tidak bisa saya cek, karena host-host itu diblokir dari lingkungan audit.~~ Di putaran 3, kahade.id, patepang.com, dan ketiga game sudah dicek dan menjawab 200. Instagram, GitHub, Telegram, dan LinkedIn masih belum bisa dicek dari sini, jadi sebaiknya diklik manual sekali.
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
    - ~~jarak teks (WCAG 1.4.12)~~ (**koreksi di putaran 3:** ini keliru, lihat S50), EXIF foto, JSON-LD, manifest, RLS Supabase, ESLint, dan kompatibilitas browser (ES2017);
    - unduhan kalender, dadu, dan sapaan sesuai jam.

## Putaran 3

22 Desember 2026

Putaran ini memeriksa semua yang berhubungan dengan dafenka.com: situs utama, isi dan filenya, Supabase, hosting dan header, serta tiga game di ludo.dafenka.com, ular-tangga.dafenka.com, dan congklak.dafenka.com.

**Hasilnya 119 masalah baru yang terbukti, semuanya sudah diperbaiki.** Setiap temuan dibuktikan lebih dulu di versi lama: dijalankan, diukur, atau dilihat langsung di server. Dugaan yang tidak terbukti tidak dihitung.

| | Sedang | Rendah | Jumlah | Status |
|---|---|---|---|---|
| Situs utama, Supabase, hosting | 22 | 52 | 74 | live |
| Tiga game | 22 | 23 | 45 | di repo, menunggu diunggah ke Cloudflare |
| Jumlah | 44 | 75 | 119 | |

### Cara memeriksa

- Membaca seluruh kode situs utama dan ketiga game, lalu menguji setiap kecurigaan di browser.
- Jam browser yang dikendalikan: pergantian menit, tengah malam, sore ke malam, dan sebelum sampai sesudah rilis Patepang.
- Zoom 200% sampai 400%, ponsel rebah, putar layar, ubah ukuran jendela, dan jarak teks WCAG 1.4.12.
- Kontras diukur dari piksel yang tampil, termasuk teks di atas foto dan teks yang disembunyikan dari pembaca layar.
- Papan ketik dan pohon aksesibilitas untuk setiap dialog, mode kontras tinggi, mode tenang, dan tanpa JavaScript.
- Surat: server lambat, putus, penuh, dua tab, urungkan, dan tempel teks panjang. Semuanya ke server tiruan, tidak ada surat yang terkirim.
- Game: dimainkan sampai selesai, dimuat ulang di tengah langkah, dibuka offline setelah satu kunjungan (ular tangga dan congklak), dan 7 ukuran layar.
- Semua uji putaran 1 dan 2 dijalankan lagi. Satu regresi buatan saya sendiri (isi ponsel Kahade hilang saat dicetak) ketahuan di sini dan sudah dibetulkan sebelum dirilis.

### Sebelum dan sesudah

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Halaman depan www.dafenka.com | 200, salinan penuh tanpa CSP | **308 ke dafenka.com** |
| Kontras judul "Catatan" | 1,22:1 | **3,09:1** |
| Kontras teks di atas foto | mulai 2,4:1 | **mulai 6,0:1** |
| Kontras label bagian di header | mulai 3,2:1 | **mulai 5,4:1** |
| Kartu catatan yang teksnya keluar kertas | 5 dari 8 | **0** |
| Tanpa JavaScript | beberapa layar kosong | **semua bagian terbaca** |
| Ular tangga dan congklak offline setelah satu kunjungan | tidak bisa | **bisa** (setelah diunggah) |
| Gambar pratinjau ular tangga dan congklak | 1,26 MB dan 910 KB | **207 KB dan 151 KB** (setelah diunggah) |
| Lighthouse di produksi, satu kali ukur | ponsel 85, desktop 87 | ponsel 80, desktop 83; Best Practices 100 dan SEO 100 |

Skor performa berubah-ubah antar pengukuran, jadi versi putaran 2 dan 3 saya ukur bergantian di mesin yang sama. Hasilnya setara: median 59 dan 58,5 (server lokal, jadi lebih rendah daripada di produksi).

### Daftar temuan: situs utama

#### Surat

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S1 | Kalau server lebih lambat dari 15 detik, halaman bilang "Suratmu belum terkirim, sambungan internetnya terputus", padahal suratnya bisa saja sudah tersimpan. Dikirim ulang berarti dobel | Sedang | Pesan sendiri: "Belum pasti suratmu sampai", lengkap dengan risikonya |
| S2 | "Urungkan" setelah membuang kertas menimpa surat baru yang sudah mulai ditulis | Sedang | Surat lama dan baru bertukar tempat, dua-duanya bisa dikembalikan |
| S3 | Teks lebih dari 280 karakter yang ditempel dipotong diam-diam | Sedang | Pesan menyebut berapa karakter yang tidak ikut |
| S4 | Surat yang barisnya lebih dari 7: baris di bawahnya tidak terlihat dan tidak bisa digulir | Sedang | Kertas memanjang sampai 14 baris, sesudah itu bisa digulir |
| S5 | Saat amplop terbang, tombol "Salin" dan "Buang" yang sudah tidak terlihat masih bisa ditekan lewat Tab | Sedang | Tombol dinonaktifkan (`inert`) selama surat dilipat |
| S6 | Setelah "Lipat dan kirim" tidak ada cara membatalkan sebelum surat diserahkan | Rendah | Tombol "Buka lagi suratnya", bisa juga dengan Esc |
| S7 | Dua tab terbuka: draf di tab pertama tertimpa kosong oleh tab kedua | Rendah | Tab yang tidak dipakai mengikuti tab yang sedang menulis |
| S8 | Pancingan surat terpotong di tengah kata kalau surat hampir penuh, dan diam saja kalau sudah penuh | Rendah | Pancingan yang tidak muat ditolak dengan pesan |
| S9 | Ctrl+Z tidak bekerja setelah memakai pancingan | Rendah | Pancingan dimasukkan seperti ketikan biasa |
| S10 | Coretan tanda tangan tertinggal di surat baru sesudah "Tulis lagi" | Rendah | Ikut dibersihkan |
| S11 | Tanggal surat dan cap pos tidak berganti kalau halaman dibiarkan terbuka lewat tengah malam | Rendah | Diperbarui bersama jam |
| S12 | Titik tanda draf di tombol "Kirim bisikan" tidak punya arti bagi pembaca layar | Rendah | Teks tersembunyi "(ada surat yang belum dikirim)" |
| S13 | Huruf terakhir nama pengirim di amplop terpotong | Rendah | Area potongnya dilebarkan |
| S14 | Di gambar surat yang disimpan, nama 40 karakter keluar dari kertas | Rendah | Huruf nama mengecil sampai muat |
| S15 | Surat yang dibagikan memakai judul "Catatan dari dafenka.com" | Rendah | Judulnya "Surat untuk Dafenka Rythan" |
| S16 | Kolom nama melarang isi otomatis (`autocomplete="off"`, WCAG 1.3.5) | Rendah | `autocomplete="name"` |
| S17 | Klik kanan di tali lampu menyalakan lampu, lalu Enter berikutnya tidak bereaksi | Rendah | Hanya klik utama yang dihitung |

#### Papan ketik dan pembaca layar

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S18 | Tombol panah catatan mati tepat saat difokus, jadi fokus jatuh ke `<body>` | Sedang | `aria-disabled`, tombolnya tetap bisa difokus |
| S19 | Alt+panah kiri (kembali di browser) ditelan oleh jalur catatan | Sedang | Kombinasi dengan Alt, Ctrl, Cmd, dan Shift dibiarkan ke browser |
| S20 | Pindah foto di lightbox tidak diumumkan ke pembaca layar | Sedang | Nomor, judul, dan deskripsi fotonya dibacakan |
| S21 | Setelah menit berganti, jam dieja per digit ("1 0 . 0 1") oleh pembaca layar | Sedang | Digit digabung lagi menjadi satu teks |
| S22 | Menu "Siapa saya", pintasan J, dan "Lewati intro" menggulir tanpa memindahkan fokus | Rendah | Fokus menyusul begitu bagiannya terlihat |
| S23 | Menekan B lalu K dengan cepat: layar di Bisik, fokus di paling atas | Rendah | Perintah berikutnya dihitung dari tujuan, bukan dari tengah jalan |
| S24 | Zoom foto tidak bisa lewat papan ketik | Rendah | Tombol +, −, dan 0; panah untuk menggeser |
| S25 | Tombol tur dan slideshow terbaca "Jeda, ditekan", dua status sekaligus | Rendah | Hanya labelnya yang berubah |
| S26 | 8 tombol "Salin" dan 8 tombol "Simpan catatan" bernama sama persis | Rendah | Nama memuat awal catatannya, kartunya juga punya nama |
| S27 | Bagian Catatan tidak punya tombol "Salin tautan" seperti bagian lain | Rendah | Ditambahkan |
| S28 | Enter kedua di hitung mundur Patepang tidak menutup keterangannya | Rendah | Ditutup |
| S29 | Gagal membagikan kartu: tidak ada pesan. Hasil unduh dan bagikan juga tidak terbaca | Rendah | Pesan di dalam dialog (`role="status"`) |
| S30 | "Salin kutipan" yang gagal: tidak ada pesan | Rendah | Pesan terlihat dan dibacakan |
| S31 | Catatan distabilo seolah tersalin walau penyalinannya gagal | Rendah | Stabilo hanya muncul kalau berhasil |
| S32 | "Bagikan situs" yang gagal menyalin: tidak ada pesan | Rendah | Pesan terlihat dan dibacakan |

#### Tampilan dan tata letak

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S33 | Menu di ponsel rebah dan zoom 200% terpotong dan tidak bisa digulir | Sedang | Dua kolom, dan bisa digulir kalau masih tidak muat |
| S34 | Dialog pintasan di zoom 200% ke atas: judul dan tombol tutupnya di luar layar | Sedang | Tingginya dibatasi dan isinya bisa digulir |
| S35 | Memutar ponsel atau mengubah lebar jendela melempar pembaca ke bagian lain | Sedang | Posisi dicatat per bagian, lalu dikembalikan |
| S36 | Ikon "Lihat congklak" dan "Lihat ludo" di hero mendarat di layar penuh ular tangga; congklak dan ludo tidak terlihat | Sedang | Mendarat di tempat ketiga game tampil |
| S37 | 5 dari 8 kartu catatan yang diunduh: teksnya keluar dari tepi kertas (7 sampai 68 px) | Sedang | Diukur dan digambar dengan lebar huruf yang sama |
| S38 | Menyalakan "kurangi gerak" di sistem saat halaman terbuka membuat panggung game kosong | Sedang | Halaman dimuat ulang dalam mode tenang, di tempat yang sama |
| S39 | Tanpa JavaScript: ada 2 sampai 4 layar kosong di beberapa bagian, dan kalimat pembuka tidak tampil | Sedang | Gaya khusus tanpa JavaScript, semua bagian terbaca |
| S40 | Tanpa JavaScript: tombol yang tidak berfungsi tetap tampil | Rendah | Disembunyikan |
| S41 | "Buka kahade.id" terpotong di zoom 200% dan ponsel kecil rebah; logo header menutupi lambang Kahade | Rendah | Tata letak khusus layar rendah |
| S42 | Patepang di zoom 200%: ikonnya tertutup header 47 px, loncengnya terpotong 27 px | Rendah | Sama seperti di atas |
| S43 | Kalimat pembuka terpotong dan ditimpa pita karya di zoom 200% sampai 300% | Rendah | Tingginya dihitung dari ruang yang ada |
| S44 | Mengubah tinggi jendela kurang dari 140 px membuat dinding ubin gepeng | Rendah | Di desktop, setiap perubahan ukuran dihitung |
| S45 | Mode gerak tenang di ponsel: 4 dari 6 karya di pita "Yang saya bangun" berada di luar layar dan tidak bisa digeser | Rendah | Pitanya melipat menjadi beberapa baris |
| S46 | Siput di bawah kalimat pembuka menimpa kaki huruf | Rendah | Berjalan di bawah huruf |
| S47 | Penghitung foto "1 / 7" menyempit jadi "2/7" sejak foto kedua | Rendah | Spasinya dipertahankan |
| S48 | Foto headphone (598 px) dibesarkan 1,2 kali di lightbox desktop, jadi buram | Rendah | Foto tidak pernah tampil lebih besar dari ukuran aslinya. Di layar retina masih agak lembut, karena file aslinya memang kecil |
| S49 | Jam "09.41" di layar ponsel Kahade hilang tertimpa efek kilau | Rendah | Dipindah ke lapisannya sendiri |
| S50 | Dengan jarak teks WCAG 1.4.12, nama "Dafenka Rythan" dan label header terpotong. Ini mengoreksi bukan bug nomor 10 putaran 2 | Rendah | Ukuran nama dan label menyesuaikan |
| S51 | Panah catatan meleset 4 px setiap klik di layar lebar | Rendah | Langkahnya diukur dari jarak kartu yang sebenarnya |
| S52 | Mode gerak tenang: melepas seretan catatan masih bergulir halus | Rendah | Langsung ke tempatnya |
| S53 | Hasil cetak: logo Kahade putih di atas kertas putih, dan gambar ponselnya pudar | Rendah | Logo hitam dan efek kilau dihapus saat mencetak |

#### Kontras

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S54 | Judul "Catatan" 1,22:1 (batas teks besar 3:1) | Sedang | 3,09:1 |
| S55 | Tahun dan hitungan foto di lightbox 2,4 sampai 5,9:1, tergantung fotonya | Sedang | Paling rendah 6,0:1 |
| S56 | Label bagian di header 4,4:1, turun sampai 3,2:1 saat bilah progres lewat di belakangnya | Sedang | Paling rendah 5,4:1 |
| S57 | Mode kontras tinggi Windows: 12 tombol utama dan kertas surat tidak punya garis, jadi tampak seperti teks biasa | Sedang | Diberi garis warna sistem |
| S58 | Mode kontras tinggi: logo Kahade putih di atas putih | Rendah | Memakai warna sistem |
| S59 | Tulisan "tinta" di kertas surat 3,09:1 | Rendah | 5,1:1 |

#### Waktu dan navigasi

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S60 | Jam telat sampai 15 detik setelah menit berganti | Rendah | Berganti tepat di pergantian menit |
| S61 | Tab yang dibuka lagi setelah lama ditinggal menampilkan jam lama sampai 15 detik | Rendah | Langsung diperbarui |
| S62 | Pukul 18.00 sampai 18.29 sapaannya "Selamat malam", tetapi hero menulis "sore di Bogor" | Rendah | Satu aturan jam untuk keduanya |
| S63 | Lonceng pengingat Patepang masih tampil di hari rilis, dan alarm di file kalendernya bisa sudah lewat | Rendah | Lonceng hilang sesudah rilis; alarm yang sudah lewat diganti ke pagi hari-H |
| S64 | Sesudah rilis, hitung mundur tetap berupa tombol yang tidak melakukan apa-apa | Rendah | Menjadi teks biasa |
| S65 | Pengingat seharian menandai kalender sebagai "sibuk" | Rendah | `TRANSP:TRANSPARENT` |
| S66 | Ctrl atau Cmd+klik tautan bagian tidak membuka tab baru | Rendah | Dibiarkan ke browser |
| S67 | Mengubah alamat menjadi `dafenka.com/#siapa` di tab yang sudah terbuka tidak berpindah | Rendah | Perubahan alamat diikuti |
| S68 | Android: tombol Kembali saat menu atau foto terbuka malah meninggalkan halaman | Rendah | Yang terbuka ditutup dulu (`CloseWatcher`) |
| S69 | Menyalin teks Patepang ikut membawa "0 1 2 3 4 5 6 7 8 9" | Rendah | Angka gulir tidak ikut tersalin |

#### Hosting, Supabase, dan kode

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S70 | Halaman depan `www.dafenka.com` menyajikan salinan penuh (200) tanpa CSP; hanya alamat lain yang dialihkan. Ini mengoreksi D2 putaran 1 | Sedang | Pola redirect di `vercel.json` diganti, semua alamat www kini 308 |
| S71 | Supabase paket gratis menjeda proyek yang sekitar seminggu sepi, dan formulir surat akan mati. Fungsi `heartbeat()` sudah ada, tetapi tidak dipanggil siapa pun | Sedang | `/api/denyut` dipanggil Vercel Cron sekali sehari, sekitar pukul 04.23 WIB |
| S72 | Kode khusus pratinjau Claude ikut terkirim ke semua pengunjung | Rendah | Dihapus |
| S73 | Gaya yang tidak pernah terpakai: `.lbl`, `.resp`, `.rb`, `--red`, dan animasi tanda tangan ganda | Rendah | Dihapus |
| S74 | Font "Gaegu" masih dipanggil di 5 gaya dan 3 kanvas, padahal filenya sudah tidak ada | Rendah | Dihapus |

### Daftar temuan: game

#### Ular tangga

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| U1 | Hasil kocokan baru disimpan setelah bidak selesai berjalan, jadi memuat ulang di tengahnya memberi kocokan baru | Sedang | Disimpan lebih dulu, lalu jalannya dilanjutkan setelah dimuat ulang |
| U2 | Kotak Cara Main, Buku Stiker, jeda, dan selesai tidak dikenali sebagai dialog, dan Tab keluar ke tombol di belakangnya | Sedang | `role="dialog"`, isi di belakangnya nonaktif, fokus kembali ke asalnya |
| U3 | Setelah permainan dilanjutkan, pembaca layar menyebut semua bidak di "kotak 0" | Sedang | Posisi sebenarnya |
| U4 | "Ulang dari awal" setelah melanjutkan memakai pengaturan menu: 3 orang jadi 1 orang dan komputer | Sedang | Memakai pemain permainan yang sedang berjalan |
| U5 | Ponsel tegak tidak bisa main sama sekali: layar "Putar HP-mu" tanpa jalan keluar (WCAG 1.3.4) | Sedang | Jadi saran yang bisa ditutup: "Main tegak saja" |
| U6 | Dibuka offline setelah satu kunjungan: halaman galat browser | Sedang | Service worker baru, game jalan offline sejak kunjungan pertama |
| U7 | Alamat yang tidak ada dijawab 200 dengan seluruh game | Sedang | Halaman 404 |
| U8 | Gambar pratinjau tautan 1,26 MB | Sedang | JPEG 207 KB |
| U9 | Tombol KOCOK menulis "ketuk: percepat" padahal tombolnya mati | Rendah | Tombolnya sekarang benar-benar mempercepat |
| U10 | Fokus hilang setelah mengocok, menutup kotak, dan melanjutkan dari jeda | Rendah | Fokus dikembalikan |
| U11 | Esc tidak menutup Buku Stiker | Rendah | Menutup |
| U12 | Pilihan suasana dan dadu yang masih terkunci tidak menjelaskan alasannya | Rendah | Keterangan di bawahnya |
| U13 | Saat dijeda, tombol apa pun menyalakan musik lagi | Rendah | Suara ditahan sampai dilanjutkan |
| U14 | Tes pengembang (300 permainan simulasi) berjalan di HP setiap pengunjung | Rendah | Hanya di localhost atau dengan `?tes` |
| U15 | Teks di tombol terakota 3,80:1 | Rendah | 5,23:1 |
| U16 | `/favicon.ico` dijawab dengan halaman game 303 KB | Rendah | Ikon asli |
| U17 | `_headers` tidak aktif: cache dan header keamanannya tidak berlaku | Rendah | Aktif setelah diunggah dengan cara di bawah |

#### Congklak

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| C1 | "Ulang dari awal", tepat di sebelah Jeda, langsung menghapus permainan | Sedang | Butuh dua ketukan |
| C2 | Lima kotak dialog tidak dikenali sebagai dialog, dan Tab keluar ke tombol di belakangnya | Sedang | `role="dialog"`, isi di belakangnya nonaktif, fokus kembali ke asalnya |
| C3 | Isi lubang, lubang yang dipilih, dan hasil langkah tidak pernah dibacakan | Sedang | Semuanya dibacakan; tombol I membacakan isi papan |
| C4 | three.js diambil dari jsDelivr. Kalau gagal, halaman macet di "melukis papan…" selamanya | Sedang | Disajikan dari situs sendiri; kalau tetap gagal ada pesan dan tombol "Muat ulang" |
| C5 | Halaman 404 yang pernah dibuka menggantikan game saat offline | Sedang | Hanya halaman depan yang disimpan |
| C6 | README menjanjikan bisa offline setelah kunjungan pertama, nyatanya macet | Sedang | Semua file disimpan sejak kunjungan pertama |
| C7 | Gambar pratinjau tautan 910 KB | Sedang | JPEG 151 KB |
| C8 | Fokus hilang setelah dialog ditutup dan setelah mulai main | Rendah | Fokus dikembalikan |
| C9 | Papan bisa difokus dengan Tab, tetapi tanpa penanda | Rendah | Diberi penanda fokus |
| C10 | Ctrl+U membatalkan langkah dan Ctrl+H memunculkan petunjuk | Rendah | Kombinasi itu kembali milik browser |
| C11 | Suara latar tetap jalan saat tab disembunyikan | Rendah | Berhenti |
| C12 | "Lencana baru" kosong terbaca pembaca layar | Rendah | Hanya ada kalau memang ada lencana baru |
| C13 | Tidak ada judul halaman (`h1`) dan landmark `main` | Rendah | Ditambahkan |
| C14 | Di jendela sempit, pita giliran menutupi tombol Ulang dan Petunjuk | Rendah | Tidak bertumpuk lagi |
| C15 | Cara membuka lencana terkunci ditulis dengan kontras 2,8 sampai 3,6:1 | Rendah | 6,5:1 |
| C16 | `/_headers` dan `/README-DEPLOY.md` bisa diunduh siapa pun | Rendah | File situs dipisah ke folder `public/` |
| C17 | `_headers` tidak aktif, jadi tidak ada `X-Frame-Options` dan `Permissions-Policy` | Rendah | Aktif setelah diunggah dengan cara di bawah |

#### Ludo

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| L1 | Di mode 2 sampai 4 pemain, memilih makhluk mengubah pemain lain menjadi bot | Sedang | Kursinya bertukar, jumlah pemain tetap |
| L2 | Hasil lemparan dan langkah baru disimpan setelah animasi, jadi memuat ulang memberi lemparan baru | Sedang | Disimpan lebih dulu |
| L3 | Tab keluar dari kotak jeda dan pengaturan, dan dadu bisa terlempar saat dijeda | Sedang | Isi di belakangnya nonaktif, dadu diam selama jeda |
| L4 | Pilihan tidak bisa digerakkan dengan panah, dan layar awal butuh 20 kali Tab | Sedang | Panah, Home, dan End berfungsi; satu perhentian Tab per kelompok |
| L5 | Angka dadu hanya ada sebagai gambar | Sedang | Angka dan pilihan gundu dibacakan |
| L6 | `/robots.txt` dijawab dengan halaman game, jadi tidak sah | Sedang | robots.txt dan sitemap.xml asli |
| L7 | Alamat yang tidak ada dijawab 200 dengan game | Sedang | Halaman 404 dan favicon asli |
| L8 | Fokus hilang setelah mulai dan setiap habis melempar | Rendah | Fokus tetap di tombol dadu |
| L9 | "Enam! Cepat, keluarkan gundumu!" muncul walau semua gundu sudah keluar | Rendah | Kalimatnya menyesuaikan |
| L10 | Titik jumlah gundu sampai rumah tidak punya arti bagi pembaca layar | Rendah | "1 dari 4 gundu sampai rumah" |
| L11 | `_headers` tidak aktif, jadi file ber-hash tidak di-cache lama | Rendah | Aktif setelah diunggah dengan cara di bawah |

### Supaya perbaikan game ikut live

Ketiga game diunggah langsung ke Cloudflare Pages, dan saya tidak punya akses ke sana. Perbaikannya ada di cabang `claude/beautiful-newton-8senso` di repo `dafenka/ludo`, `dafenka/ular-tangga`, dan `dafenka/congklak`.

1. Buka Cloudflare, Workers & Pages, lalu proyek game-nya.
2. Buat deployment baru dan unggah isi folder yang tepat: `dist/` untuk ludo (setelah `npm ci` dan `npm run build`), `public/` untuk ular tangga dan congklak (setelah `node scripts/restore-assets.mjs`).
3. Buka `/_headers` di alamat game-nya. Kalau yang muncul halaman 404, berarti header-nya aktif. Kalau yang muncul isi filenya, unggahannya belum dibaca Cloudflare.

### Catatan yang tidak diubah

1. `/api/denyut` memperkecil kemungkinan Supabase dijeda, tetapi tidak menjaminnya. Untuk mematikannya, hapus bagian `crons` di `vercel.json`. Paket berbayar Supabase tidak dijeda.
2. Foto headphone hanya 598 px. Supaya tajam di layar retina, ganti dengan foto aslinya yang lebih besar.
3. CSP masih memakai `'unsafe-inline'`, sama seperti catatan 7 putaran 1.

### Diperiksa, ternyata bukan bug

1. Teks yang tampak pudar saat dialog terbuka. Itu isi halaman di balik lapisan gelap dan tidak bisa ditekan.
2. Di zoom 300%, tombol Patepang tampak 4 px di bawah layar. Panggungnya bisa digulir sampai terlihat penuh.
3. Posisi baca tetap sama setelah halaman dimuat ulang, juga di ponsel.
4. Gambar yang gagal dimuat, penyimpanan browser yang rusak atau diblokir, dan WebGL ludo yang hilang lalu pulih tidak menimbulkan galat.
5. Izin tabel dan fungsi Supabase aman, dan kunci di halaman memang kunci publik.
6. Judul menu berbeda antara nama aksesibel dan teksnya menurut axe. Penyebabnya angka hiasan di sebelah judul, bukan teks yang salah.

## Penting untuk ke depan

- **Perbaikan ini ada di repo, bukan di artefak Claude "Prototipe dafenka.com".** Kalau artefak itu disalin lagi ke repo, semua perbaikan ini tertimpa. Edit berikutnya sebaiknya dilakukan di repo, atau perubahan di artefak disalin ke repo dengan hati-hati.
- Kalau nanti menambah layanan luar (analitik, embed YouTube/Spotify, font dari luar), tambahkan host-nya ke CSP di `vercel.json`. Kalau tidak, browser akan memblokirnya.
- Font dan file di `vendor/` di-cache 1 tahun. Kalau isinya diganti, ganti juga nama file atau foldernya (misalnya `fonts/v2/`).
- Gaya cetak ada di akhir blok `<style>` terakhir (`@media print`). Kalau menambah bagian baru dengan efek gulir, cek juga hasil cetaknya (Ctrl+P).
- `sitemap.xml` punya tanggal `lastmod`. Perbarui bila isi halaman berubah banyak (opsional).
- Kalau ada yang salah setelah perubahan ini: Vercel, Deployments, pilih deployment sebelumnya, lalu Instant Rollback.
