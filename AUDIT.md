# Audit dafenka.com

Putaran 1: 21 Desember 2026, commit `ed5a06e`. Putaran 2: 22 Desember 2026, lihat [Putaran 2](#putaran-2). Putaran 3: 22 Desember 2026, commit `be1c937`, lihat [Putaran 3](#putaran-3). Putaran 4: 22 Desember 2026, commit `a233673` dan `223b92e`, lihat [Putaran 4](#putaran-4).

## Ringkasan

Saya memeriksa halaman dafenka.com, aset, header HTTP, dan fungsi Supabase `send_bisik`, lalu memperbaiki semua masalah nyata yang ditemukan.

**Hasilnya 72 masalah nyata, semuanya sudah diperbaiki dan sudah live.** Targetnya 100+, tetapi angka itu tidak saya kejar dengan temuan yang dibuat-buat. Di luar 72 itu ada 11 catatan yang sengaja tidak diubah dan 15 hal yang terlihat seperti masalah tetapi ternyata bukan bug. Semuanya dijelaskan di bawah.

**Putaran 2 menemukan 21 masalah baru yang terbukti, semuanya juga sudah diperbaiki. Total dua putaran: 93.** Dua catatan putaran 1 (cetak dan keterangan jam) ikut diperbaiki. Satu kesimpulan "bukan bug" putaran 1 (nomor 13) ternyata keliru dan sudah dikoreksi. Rinciannya ada di [Putaran 2](#putaran-2).

**Putaran 3 menemukan 119 masalah baru yang terbukti: 74 di situs utama, Supabase, dan hosting, serta 45 di tiga game (ludo, ular tangga, congklak). Total tiga putaran: 212.** Semuanya sudah diperbaiki. Perbaikan situs utama sudah live. Perbaikan game sudah ada di repo masing-masing, tetapi baru live setelah game-nya diunggah lagi ke Cloudflare Pages. Dua pernyataan lama yang keliru juga dikoreksi. Rinciannya ada di [Putaran 3](#putaran-3).

**Putaran 4 menemukan 123 masalah baru yang terbukti: 70 di situs utama dan 53 di tiga game. Total empat putaran: 335.** Dari 123 itu, 121 sudah diperbaiki dan dua menunggu kamu: tanggal rilis Patepang (S138) dan satu catatan DNS di Cloudflare (S140). Perbaikan situs utama sudah live. Perbaikan game baru live setelah diunggah ke Cloudflare Pages. Rinciannya ada di [Putaran 4](#putaran-4).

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
| Elemen fokus yang tak terlihat saat di-Tab | 2 | **0 dari 70** (di ukuran layar lain masih ada, beres di putaran 4: S75, S76, S77) |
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
8. Tanggal rilis Patepang (8 Januari 2027, 00.00 WIB) ditulis langsung di kode. Ubah bila jadwalnya bergeser. Putaran 4 menemukan patepang.com menulis tanggalnya belum ditentukan (S138).
9. Surat uji "Claude (tes)" (`d133b968-…`) masih ada di tabel `bisik`, menunggu konfirmasi untuk dihapus.
10. ~~Tautan keluar (subdomain game, kahade.id, patepang.com, Instagram, GitHub, Telegram, LinkedIn) tidak bisa saya cek, karena host-host itu diblokir dari lingkungan audit.~~ Di putaran 3, kahade.id, patepang.com, dan ketiga game sudah dicek dan menjawab 200. Instagram, GitHub, Telegram, dan LinkedIn masih belum bisa dicek dari sini, jadi sebaiknya diklik manual sekali.
11. Saat halaman mulai berjalan ada tugas JavaScript dan layout sekitar 300–400 ms di ponsel (simulasi). Tugas itu sudah ada di versi lama juga. Saya membuktikannya dengan Lighthouse pada versi lama dan baru dengan Lenis aktif di keduanya. Bedanya, dulu tugas itu terjadi sebelum halaman tampil (detik 5,4) sehingga tidak dihitung di Total Blocking Time. Sekarang halaman tampil lebih cepat (detik 1,9 di produksi), jadi tugas yang sama ikut terhitung. Memecah tugas itu butuh merombak animasi gulir, jadi tidak saya kerjakan di audit ini.

## Diperiksa, ternyata bukan bug

1. Validasi di halaman sudah cocok dengan `send_bisik`: 1–280 karakter, nama paling banyak 40, jenis surat, tinta, kertas, honeypot, dan batas 3 surat per 10 menit serta 20 per hari.
2. Kontras rendah pada judul sebelum animasinya muncul. Lighthouse mengukur saat halaman baru dimuat; setelah muncul, kontrasnya cukup (axe: 0 pelanggaran).
3. Panggung game yang redup sebelum aktif. Dekorasi saat transisi; setelah aktif kontrasnya cukup.
4. ~~"Offscreen images": foto Momen juga dipakai dinding ubin di hero, jadi memang perlu dimuat.~~ **Koreksi di putaran 4:** ubinnya cukup memakai file kecil. Lihat S127.
5. "Modern image formats": tekstur grain dibuat di perangkat, bukan file gambar.
6. "Responsive images" untuk ikon: ikon yang sama dipakai di beberapa ukuran dan diambil dari cache.
7. JavaScript dan CSS tidak di-minify. Ini konsekuensi situs satu file tanpa proses build; setelah Brotli, HTML-nya 120 KB.
8. Ukuran DOM besar karena banyak elemen dekoratif; tidak menimbulkan masalah dalam uji.
9. LCP tertunda oleh intro pembuka. Desain yang disengaja.
10. Cache gambar 1 hari, padahal Lighthouse menyarankan lebih lama. Nama file gambar tidak berversi, jadi cache panjang membuat gambar yang diganti tidak langsung terlihat. Setelah 1 hari browser hanya mengecek ETag (304), tidak mengunduh ulang.
11. Loop `requestAnimationFrame` terus berjalan. Browser menghentikannya di tab tersembunyi, dan bagian berat sudah berhenti saat di luar layar. **Koreksi di putaran 4:** ada dua animasi yang ternyata belum berhenti. Lihat S128 dan S129.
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

## Putaran 4

22 Desember 2026

Putaran ini memeriksa dafenka.com dan ketiga game lagi, dengan cara yang belum dipakai sebelumnya: browser Firefox dan WebKit (mesin yang dipakai Safari), HP rebah dan laptop yang di-zoom, urutan baca untuk pembaca layar, unduhan yang putus di tengah jalan, dan ketukan beruntun.

**Hasilnya 123 masalah baru yang terbukti: 70 di situs utama dan 53 di game. 121 sudah diperbaiki. Dua lagi menunggu kamu: S138 menyangkut isi, dan S140 ada di akun Cloudflare yang tidak bisa saya akses.** Setiap temuan dibuktikan dulu di versi lama, dan tidak ada yang mengulang temuan putaran 1 sampai 3.

| | Sedang | Rendah | Jumlah | Status |
|---|---|---|---|---|
| Situs utama, DNS, dan hosting | 23 | 47 | 70 | live, kecuali S138 dan S140 |
| Tiga game | 21 | 32 | 53 | di repo, menunggu diunggah ke Cloudflare |
| Jumlah | 44 | 79 | 123 | |

Tidak ada temuan tingkat Tinggi.

### Cara memeriksa

- Halaman yang sama dibuka di Chromium 158, Firefox, dan WebKitGTK 2.52, lalu dibandingkan bagian demi bagian.
- Ukuran layar dari 320x256 (laptop dengan zoom 400%) sampai 3440 px, HP rebah, tablet tegak, dan HP yang diputar di tengah kegiatan.
- Seluruh halaman ditelusuri dengan Tab dan Shift+Tab, dan setiap yang difokus dicek apakah tertutup sesuatu.
- Pohon aksesibilitas dibaca saat halaman belum digulir, seperti yang dilakukan pembaca layar.
- Klik beruntun, tombol yang masih ditekan saat layar berganti, dialog yang ditumpuk, dan tab yang ditutup saat surat sedang dikirim. Semua surat uji pergi ke server tiruan.
- Game: dimainkan sampai selesai, dijeda, dilanjutkan, dibuka tanpa internet, tanpa WebGL, tanpa JavaScript, dengan unduhan yang gagal, dan di browser tanpa import map.
- Semua uji putaran 1 sampai 3 dijalankan lagi, ditambah pemakaian acak ratusan langkah di situs utama dan ketiga game tanpa satu pun galat.
- Beberapa perbaikan pertama saya sendiri keliru, dan ketahuan sebelum dirilis. Contohnya, perbaikan pertama S127 malah membuat unduhan awal lebih berat, dan perbaikan pertama S124 tidak berpengaruh di WebKit.

Batasnya: Safari asli di iPhone dan Mac tidak bisa dijalankan dari sini. WebKitGTK memakai mesin yang sama, tetapi bukan aplikasi yang sama. Firefox di sini tidak punya WebGL, jadi papan 3D game tidak teruji di Firefox.

### Sebelum dan sesudah

| Pemeriksaan | Sebelum | Sesudah |
|---|---|---|
| Total unduhan saat memuat di produksi, ponsel dan desktop | 821 dan 866 KiB | **521 KiB** |
| Hitung ulang tata letak sesudah "Siapa saya", saat diam | 60 per detik | **0** |
| Bidang foto yang diperbesar, HP rebah 667x375 | 9% layar | **seluruh layar** |
| "Suratmu sudah sampai." di HP rebah | 0% terlihat | **terlihat** |
| Kontras menu yang diredupkan | 1,56:1 | **3,26:1** |
| Ludo saat server Google Fonts menggantung 9 detik | menu muncul sesudah 9,2 detik | **tidak lagi bergantung ke sana** (setelah diunggah) |
| Perintah gambar per detik saat game dijeda | ular tangga 4.216, congklak 696 | **0** (setelah diunggah) |
| Ketajaman gambar congklak sesudah tiga kali jeda | 1,25 kali | **tetap 2 kali** (setelah diunggah) |
| Game tanpa internet setelah satu kunjungan | ular tangga dan congklak | **ketiganya** (setelah diunggah) |

Lighthouse di dafenka.com, diukur tepat sebelum dan sesudah rilis dari mesin yang sama (ponsel 3 kali, desktop 2 kali, yang ditulis angka tengahnya):

| | Sebelum | Sesudah |
|---|---|---|
| Performa ponsel | 83 | 83 |
| Performa desktop | 81,5 | 82 |
| Largest Contentful Paint ponsel | 3,3 s | 3,6 s |
| Total Blocking Time ponsel | 310 ms | 227 ms |
| Aksesibilitas, Best Practices, SEO | 97, 100, 100 | 97, 100, 100 |

Unduhannya jauh lebih ringan, tetapi skornya setara. Selisih beberapa poin dan sepersekian detik masih dalam variasi antar pengukuran.

### Daftar temuan: situs utama

#### Papan ketik dan pembaca layar

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S75 | Tab ke tautan pertama di kaki halaman: fokusnya tertutup penuh oleh bagian Bisik (WCAG 2.4.11) | Sedang | Halaman ikut bergeser sampai yang difokus terlihat |
| S76 | Shift+Tab: tombol catatan, nama nilai, dan pilihan kertas berhenti di bawah header yang menempel | Sedang | Browser diberi tahu tinggi header (`scroll-padding`) |
| S77 | Tab dari kartu game mendarat di "Salin tautan ke bagian Catatan" saat adegan gelap masih menutupi judulnya | Sedang | Digeser ke tempat judulnya sudah terbuka |
| S78 | Kalimat inti "Saya percaya hidup bukan perlombaan…" tidak ada di pohon aksesibilitas sebelum bagian itu digulir, jadi pembaca layar melewatinya | Sedang | Selalu ada |
| S79 | Kartu Kahade dan Patepang hilang dari pohon aksesibilitas begitu tertutup kartu berikutnya. Shift+Tab melompati 4 tombol | Sedang | Tetap terbaca dan tercapai; halamannya bergeser ke kartu itu |
| S80 | Sesudah pindah foto lalu menutup foto besar, fokus ada di foto yang jauh di luar layar (952 px di 1440x900) | Sedang | Foto itu digulir ke layar dulu |
| S81 | Tab ke catatan berikutnya: jejeran kartunya tidak ikut bergeser, tombolnya separuh di luar layar | Rendah | Kartu yang difokus bergeser masuk |
| S82 | Tiga dari empat kalimat "Saya membuat … terasa …" tidak pernah terbaca pembaca layar | Rendah | Kalimat lengkapnya tersedia untuk pembaca layar |
| S83 | Di HP, "Momen lainnya" terbaca sebelum foto terakhir padahal tampil sesudahnya | Rendah | Urutannya mengikuti tampilan |
| S84 | Menu: saat satu tautan ditunjuk, lima lainnya meredup sampai 1,56:1 (huruf besar butuh 3:1) | Rendah | 3,26:1 |
| S85 | Sakelar yang mati hanya 1,35:1 terhadap latarnya (butuh 3:1) | Rendah | 3,09:1 |

#### HP rebah, jendela pendek, dan zoom

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S86 | HP kecil yang direbahkan dan laptop dengan zoom 200 sampai 400%: "Dafenka" keluar dari atas layar, "Rythan" menimpa kalimat pembuka dan tombol gulir | Sedang | Nama satu baris di layar pendek; kalimat pembuka punya baris sendiri |
| S87 | Penjelasan, tahun, dan peran ketiga karya hilang total di layar setinggi 480 px ke bawah | Sedang | Tetap ada, panggungnya yang memanjang |
| S88 | HP rebah: judul bagian pecah jadi 3 sampai 5 baris dan memakan sampai 70% tinggi layar | Sedang | Judul memakai lebar penuh |
| S89 | Sesudah surat dilipat, amplop dan tombolnya bisa di luar layar. Dengan Ctrl+Enter di 1280x593, "Serahkan ke merpati" 0% terlihat | Sedang | Amplop menyesuaikan tinggi layar dan halaman bergeser sampai tombolnya terlihat |
| S90 | HP rebah: kabar "Suratmu sudah sampai." 0% terlihat | Sedang | Halaman bergeser ke kabarnya, kecuali kamu sudah pindah membaca bagian lain |
| S91 | Begitu bilah alamat HP tersembunyi, pita terang setinggi bilah itu muncul di bawah semua adegan gelap | Sedang | Latar adegan setinggi layar terbesar (`100lvh`), isinya tetap di bagian yang selalu terlihat |
| S92 | Memutar HP saat amplop menunggu: 189 dari 320 px amplopnya keluar layar | Rendah | Kembali ke tengah |
| S93 | Halaman 404 di HP rebah: tombol "Kembali ke dafenka.com" terpotong | Rendah | Semuanya muat tanpa menggulir |

#### Tata letak

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S94 | Pita karya kehabisan isi di layar lebar: sampai 470 px kosong di 1920 px dan 1.990 px di 3440 px. Tiap putaran juga melompat 5 px | Sedang | Isinya ditambah sesuai lebar layar, putarannya pas |
| S95 | Tablet tegak: ikon yang mengorbit terpotong tepi layar | Sedang | Ukuran orbit dihitung dari titik terluarnya |
| S96 | HP selebar 360 px ke bawah: nama media sosial tertindih lingkaran panah | Sedang | Huruf dan lingkarannya menyesuaikan |
| S97 | Penutup: bunga, dahan, dan tahun menabrak kata "terburu-buru." 47 sampai 66 px di laptop umum, akarnya menabrak "Belajar" 14 sampai 62 px | Sedang | Tinggi tanaman mengikuti ruang yang tersisa |
| S98 | Tautan ke potongan teks (dipakai hasil pencarian Google dan "Salin link ke sorotan" di Chrome) menggeser isi bagian dari dalam, sampai 320 px, dan pengunjung tidak bisa mengembalikannya | Sedang | Bagian itu tidak bisa lagi tergeser (`overflow: clip`) |
| S99 | Baris ikon buram di belakang nama terpotong lurus di tepi layar saat kursor bergerak | Rendah | Dibuat lebih lebar dari layar |
| S100 | HP: cahaya di belakang nama punya tepi tegak lurus selebar 7 sampai 8 px | Rendah | Dibuat lebih lebar dari layar |
| S101 | Papan ular tangga "layar penuh" menyisakan celah 2 sampai 22 px di tepi | Rendah | Benar-benar penuh sampai kartunya tiba |
| S102 | Di 1280 px, tombol lonceng Patepang jatuh sendirian ke baris kedua | Rendah | Selalu sebaris dengan hitung mundur |
| S103 | Ikon di antara "Dafenka" dan "Rythan" tidak di tengah: 15 px di kiri, 23 px di kanan | Rendah | Di tengah celah yang terlihat |
| S104 | HP: kertas yang sudah dilipat menyembul 8 sampai 13 px di bawah amplop | Rendah | Tetap di dalam amplop |
| S105 | Layar sentuh yang mendatar: sesudah satu usapan, ikon pembuka tertinggal miring 7 sampai 14 px | Rendah | Usapan jari tidak lagi menggeser apa pun |
| S106 | Garis tangan di "Siapa saya" tidak ikut pindah saat ukuran atau jarak huruf diubah pembaca, jadi mencoret kata | Rendah | Digambar ulang di tempat katanya |
| S107 | Jarak huruf longgar: label bagian di header terpotong ("Siapa say") | Rendah | Kalau tidak muat, tombolnya hanya menulis "Menu" |
| S108 | Jarak huruf longgar di 320 px: kalimat penutup terpotong kiri dan kanan | Rendah | Boleh pindah baris |

#### Foto besar dan catatan

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S109 | Memperbesar foto tidak memperluas bidangnya: di HP rebah fotonya tetap terkurung di 9% layar | Sedang | Foto yang diperbesar memakai seluruh layar |
| S110 | Tombol Tutup dan Esc diabaikan kalau ditekan saat foto sedang berganti | Sedang | Menutup kapan saja |
| S111 | Komputer yang bisa berbagi file (Chrome dan Edge di Windows, Safari): "Simpan sebagai gambar" hanya menawarkan "Bagikan", tidak ada cara mengunduh | Sedang | Selalu ada "Unduh gambar"; "Bagikan" jadi pilihan kedua |
| S112 | Klik panah foto beruntun hilang: 3 klik cepat hanya maju 1 foto | Rendah | Semua klik dihitung |
| S113 | Klik panah catatan beruntun hilang: 3 klik cepat hanya maju 1 atau 2 catatan | Rendah | Semua klik dihitung |
| S114 | Memutar HP saat foto diperbesar dan digeser: fotonya hilang dari layar | Rendah | Posisinya dihitung ulang |
| S115 | Menutup dialog simpan gambar lalu cepat membuka kartu lain: kartu baru ikut tertutup sendiri | Rendah | Pewaktu lama dibatalkan |
| S116 | Tombol "?" membuka daftar pintasan di atas dialog lain, lalu halaman di belakangnya bisa digulir | Rendah | Tidak dibuka kalau ada dialog lain |
| S117 | Sesudah menyalin kutipan, memilih kalimat lain dalam 1 detik: tombol "Salin kutipan" yang baru langsung hilang | Rendah | Pewaktu lama dibatalkan |
| S118 | Pilih semua lalu salin: daftar karya di pita terbawa dua kali | Rendah | Salinan hiasannya tidak ikut |

#### Surat

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S119 | Tab ditutup saat merpati baru terbang di jaringan lambat: suratnya tidak pernah dikirim | Rendah | Pengiriman tetap diselesaikan browser, dan kunjungan berikutnya memberi tahu suratnya mungkin sudah sampai |
| S120 | Penghitung 0/280 menimpa petunjuk nama di HP, dan nama panjang di semua layar | Rendah | Punya tempat sendiri |
| S121 | Nama yang diisi otomatis browser menjadi kotak biru di atas kertas, warna tintanya hilang | Rendah | Tetap memakai kertas dan tinta yang dipilih |

#### Safari dan Firefox

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S122 | WebKit: baris ikon di belakang nama tidak buram | Rendah | Dikaburkan dengan cara lain di sana |
| S123 | WebKit: penanda langkah putih di atas latar terang, jadi tidak terlihat | Rendah | Warnanya mengikuti adegan |
| S124 | WebKit: kutipan di kartu catatan memakai huruf yang lebih lebar daripada di browser lain | Rendah | Lebar huruf yang sama |
| S125 | WebKit: menggeser catatan ikut memblok teksnya | Rendah | Aturan versi Safari ditambahkan |
| S126 | Firefox: hampir setiap kata Indonesia di surat digarisbawahi merah | Rendah | Pemeriksa ejaan dimatikan di surat |

#### Kecepatan dan baterai

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S127 | Tujuh foto 640 px (385 KB) diunduh di awal hanya untuk ubin 256 px | Sedang | Ubin punya file kecil sendiri, dan foto pratinjau menu baru diambil saat menunya disentuh |
| S128 | Animasi mata siput menghitung ulang tata letak 60 kali per detik di semua bagian sesudahnya, selamanya | Sedang | Berhenti begitu lewat |
| S129 | Animasi di kartu Kahade dan Patepang terus berjalan walau kartunya tertutup penuh | Rendah | Berhenti selama tertutup |

#### Interaksi kecil

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S130 | Laptop layar sentuh: ketukan jari memunculkan label kursor di tempat mouse terakhir | Rendah | Label hanya untuk mouse |
| S131 | Bulatan di "Gulir ke bawah" melompat setiap kali ditunjuk mouse | Rendah | Hanya warnanya yang berubah |
| S132 | Keterangan jam hilang sesudah diklik walau mouse masih di atasnya (WCAG 1.4.13) | Rendah | Bertahan selama ditunjuk |
| S133 | Gagal menyalin tautan bagian: label "Tidak bisa disalin" menetap | Rendah | Kembali sesudah 1,6 detik |
| S134 | Klik "Salin" dua kali: kabar "Tersalin" kedua hanya tampil 0,2 detik | Rendah | Tampil penuh |
| S135 | Ctrl atau Cmd+klik "Kembali ke atas" tidak membuka tab baru (S66 putaran 3 melewatkan yang ini) | Rendah | Dibiarkan ke browser |
| S136 | "Putar perjalanan" berpindah tiap 3 detik berapa pun panjang teksnya; tiga pelajaran tidak sempat dibaca | Rendah | Lamanya mengikuti jumlah kata, 3,4 sampai 9 detik |
| S137 | Jendela dipindah ke layar yang lebih rapat: ubin, dahan, dan peta tetap buram | Rendah | Digambar ulang sesuai layarnya |

#### Isi, hosting, cetak, dan tanpa JavaScript

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| S138 | dafenka.com menulis "Dibuka untuk umum pada 8 Januari 2027" lengkap dengan hitung mundur, sedangkan patepang.com/id menulis "Hari Patepang dibuka untuk umum belum ditentukan" | Sedang | **Belum diubah, menunggu keputusanmu.** Lihat catatan 1 |
| S139 | Alamat yang tidak ada di `/fonts/v1/` dan `/vendor/` dijawab 404 yang disimpan browser selama setahun | Rendah | Cache setahun hanya untuk file yang memang ada |
| S140 | Subdomain yang tidak pernah dibuat, termasuk salah ketik, tetap terdaftar di DNS lewat catatan `*` dan menampilkan galat Cloudflare 520. Contohnya blog.dafenka.com | Rendah | **Belum diubah, ada di akun Cloudflare-mu.** Lihat catatan 2 |
| S141 | Cetak: judul "Catatan" tertinggal sendirian di bawah halaman 2 | Rendah | Pindah bersama kartunya, tetap 7 halaman |
| S142 | Cetak: hanya satu dari empat kalimat "Saya membuat …" yang tercetak | Rendah | Kalimat lengkapnya tercetak |
| S143 | Tanpa JavaScript: adegan "Belajar tumbuh ke dalam" jadi kotak hitam di tengah halaman putih | Rendah | Selebar layar |
| S144 | Tanpa JavaScript: logo hitam di header hilang di atas bagian gelap, dan "Kirim bisikan" ada di tengah | Rendah | Header tinggal di pembuka, tombolnya di kanan |

### Daftar temuan: game

Perbaikannya ada di cabang `claude/beautiful-newton-8senso` di repo masing-masing.

#### Ular tangga

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| U18 | Nama gamenya patah di tengah kata: "ular tang / ga" di laptop, "ular tangg / a" di HP rebah | Sedang | Hanya boleh patah di antara kata |
| U19 | "Mulai main" menghapus permainan tersimpan tanpa bertanya | Sedang | Butuh dua ketukan kalau ada yang akan hilang |
| U20 | "Ulang dari awal" di layar jeda langsung menghapus permainan | Sedang | Butuh dua ketukan |
| U21 | Pembaca layar tidak diberi tahu kotak tujuan dan kapan gilirannya kembali | Sedang | "Kancil sekarang di kotak 31." dan "Giliranmu." |
| U22 | HP rebah, posisi yang disarankan: cara mendapatkan stiker disembunyikan, yang tampil hanya 14 kali "???" | Sedang | Keterangannya selalu ada |
| U23 | Spasi yang masih ditekan untuk mempercepat langsung menekan "Main Lagi": hasilnya hanya tampil 0,6 detik | Sedang | Layar hasil menunggu ketukan baru |
| U24 | Mesin 3D gagal diunduh: "Menyiapkan rimba…" selamanya, tanpa pesan dan tanpa tombol | Sedang | Ada pesan dan tombol "Muat ulang" |
| U25 | Tombol peta dan suara: nama dan statusnya bertentangan bagi pembaca layar ("Matikan suara, ditekan") | Rendah | Namanya tetap, statusnya yang berubah |
| U26 | "Main tegak saja" berlaku selamanya, tidak ada cara mengembalikannya | Rendah | Pilihan "Main tegak" di menu dan di jeda |
| U27 | Ctrl+C, Ctrl dengan plus atau minus, dan Alt+panah ikut menggerakkan kamera | Rendah | Kombinasi itu milik browser |
| U28 | Mode kontras tinggi: centang dan pilihan aktif tidak terlihat bedanya | Rendah | Terlihat |
| U29 | Layar menang di HP: kabar "Stiker baru!" menutupi nama juara sampai 11 detik | Rendah | Kabarnya ditulis di kartu hasil |
| U30 | Seluruh adegan 3D tetap digambar ulang selama dijeda | Rendah | Berhenti menggambar |
| U31 | "Mulai main" di luar layar pada HP tegak kecil dan HP rebah | Rendah | Selalu terlihat |
| U32 | Saat bermain, papan dan daftar pemain tidak berada di landmark mana pun | Rendah | Ada di dalam `main` |
| U33 | Kartu grafis terputus sebentar lalu pulih, tetapi dialog galatnya tetap menutupi papan | Rendah | Dialognya hilang sendiri dan permainan bisa dilanjutkan |
| U34 | `_headers` tanpa `X-Frame-Options`: game bisa dipasang di dalam situs orang lain | Rendah | Ditambahkan |
| U35 | Tanpa JavaScript: pesannya ada, tetapi tertutup layar memuat | Rendah | Pesannya terlihat |
| U36 | Tombol "Tutup" di Buku Stiker ada 356 sampai 1.176 px di bawah layar | Rendah | Selalu terlihat |

#### Congklak

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| C18 | "Lawan Komputer" dan "Dua Pemain" menghapus permainan tersimpan tanpa bertanya | Sedang | Butuh dua ketukan kalau ada yang akan hilang |
| C19 | HP dan tablet tegak: seluruh layar dimiringkan 90 derajat tanpa pilihan (WCAG 1.3.4) | Sedang | Tombol "Tegakkan layar"; tablet tidak dimiringkan lagi |
| C20 | Cubit dua jari untuk memperbesar diblokir di seluruh halaman (WCAG 1.4.4) | Sedang | Bisa sampai 5 kali |
| C21 | Subjudul "dakon sembilan lubang" nyaris tak terbaca di suasana Malam (1,79:1) | Sedang | Ditulis di atas secarik kertas |
| C22 | Spasi yang masih ditekan langsung menutup layar hasil | Sedang | Layar hasil menunggu ketukan baru |
| C23 | Dialog Jeda di HP: Lanjutkan, Ulang, dan Menu ada di bawah tepi layar | Sedang | Selalu terlihat |
| C24 | Setiap jeda menurunkan ketajaman gambar satu tingkat sampai halaman dimuat ulang (2 menjadi 1,25 kali) | Sedang | Waktu jeda tidak lagi dihitung sebagai lambat |
| C25 | "Ulang dari awal" sesudah melanjutkan memakai tingkat di menu: Mbah Sri (Sulit) berganti jadi Upik (Mudah) | Rendah | Lawannya tetap |
| C26 | Tombol suara: nama dan statusnya bertentangan bagi pembaca layar | Rendah | Namanya tetap, statusnya yang berubah |
| C27 | Adegan 3D tetap digambar ulang selama dijeda | Rendah | Berhenti menggambar |
| C28 | Letak biji emas tidak ikut disimpan, jadi pindah tempat setiap kali dilanjutkan | Rendah | Ikut disimpan |
| C29 | Tanpa JavaScript: "melukis papan…" selamanya, tanpa penjelasan | Rendah | Ada penjelasan |

#### Ludo

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| L12 | Hurufnya diambil dari Google Fonts dengan cara yang menahan tampilan: kalau server itu menggantung 9 detik, menunya baru muncul 9,2 detik | Sedang | Huruf disimpan sendiri |
| L13 | "MULAI MAIN" menghapus permainan tersimpan tanpa bertanya | Sedang | Butuh dua ketukan kalau ada yang akan hilang |
| L14 | Pilihan gundu terdengar sama bagi pembaca layar: "1: maju. 2: maju." | Sedang | Disebut sisa langkah dan akibatnya |
| L15 | MULAI MAIN dan LANJUTKAN tidak terlihat tanpa menggulir di laptop kecil dan semua HP rebah | Sedang | Selalu terlihat |
| L16 | Spasi yang masih ditekan langsung menekan "Main Lagi": hasilnya hanya tampil 0,4 detik | Sedang | Layar hasil menunggu ketukan baru |
| L17 | File utama gagal diunduh: halaman kosong total | Sedang | Ada pesan dan tombol "Muat ulang" |
| L18 | Diam saat harus memilih gundu, maskotnya malah menyuruh melempar dadu | Rendah | Kalimatnya sesuai keadaan |
| L19 | Ctrl, Alt, atau Cmd+1 (pindah tab) ikut menjalankan gundu | Rendah | Kombinasi itu milik browser |
| L20 | "Gerakan: Sedikit" tidak menghentikan animasi menu dan tombol dadu | Rendah | Ikut berhenti |
| L21 | Dialog hasil selalu bernama "Menang" bagi pembaca layar, juga kalau bot yang menang | Rendah | "Hasil permainan" |
| L22 | Nama pemain yang bukan gilirannya 3,4:1, tulisan "bot" 2,2:1 | Rendah | Hanya gambarnya yang meredup |
| L23 | Teks sekunder 4,35 sampai 4,39:1 (butuh 4,5:1) | Rendah | Lebih gelap, lolos 4,5:1 |
| L24 | Tidak punya manifest dan ikon aplikasi, dua game lain punya | Rendah | Bisa dipasang ke layar utama |
| L25 | Tidak punya canonical dan `og:locale` | Rendah | Ditambahkan |
| L26 | Tidak bisa dibuka tanpa internet, dua game lain bisa | Rendah | Bisa sesudah satu kunjungan |
| L27 | Tidak ada cara main, padahal ada aturan khas (6 ketiga hangus, dua gundu setumpuk aman) | Rendah | "Cara main" di menu dan di jeda |
| L28 | `_headers` tanpa `X-Frame-Options` dan `Permissions-Policy` | Rendah | Ditambahkan |
| L29 | Perangkat tanpa 3D: pilihan "3D" bisa diketuk tetapi tidak terjadi apa-apa | Rendah | Ada penjelasannya |
| L30 | Laptop dengan zoom 200%: petunjuk giliran terpotong 5 sampai 16 px | Rendah | Terlihat utuh |
| L31 | Dengan "kurangi gerakan" di HP, kartu besar "Giliran …!" tidak pernah terlihat | Rendah | Terlihat |

#### Beberapa game sekaligus

| ID | Masalah | Tingkat | Perbaikan |
|---|---|---|---|
| G1 | Ular tangga dan congklak tidak pernah terbuka di browser tanpa import map (Safari dan iOS sebelum 16.4, Chrome sebelum 89, Firefox sebelum 108). Ular tangga memuat selamanya; congklak menyalahkan koneksi sesudah 30 detik | Sedang | Mesin 3D dipanggil lewat alamatnya langsung |
| G2 | Ketiga game tidak mengirim `Strict-Transport-Security`, padahal situs utama mengirimnya | Rendah | Ditambahkan di `_headers` |

### Supaya perbaikan game ikut live

Langkahnya sama dengan [putaran 3](#supaya-perbaikan-game-ikut-live). Hasil putaran 4 sudah memuat semua perbaikan putaran 3, jadi cukup unggah sekali. Hasil unggahan putaran 3 tidak perlu dipakai lagi.

### Catatan yang tidak diubah

1. **S138, tanggal Patepang.** Kalau 8 Januari 2027 memang benar, yang perlu diperbarui adalah tulisan di patepang.com/id. Kalau belum pasti, tanggal, hitung mundur, dan pengingat di dafenka.com sebaiknya dilepas dulu. Penting diputuskan sebelum tanggal itu, karena sesudahnya halaman ini otomatis menulis "Sudah dibuka untuk umum".
2. **S140, catatan `*` di DNS.** Di Cloudflare, buka DNS lalu hapus catatan bernama `*`. Pastikan dulu `ludo`, `ular-tangga`, dan `congklak` punya catatan sendiri; kalau ada yang belum, buat dulu supaya game-nya tidak ikut mati.
3. S118 bisa diperdebatkan. Sebagian orang akan menyebutnya perilaku wajar, bukan masalah.
4. Alamat yang tidak ada di `/media/` masih disimpan browser selama sehari. Dampaknya kecil, jadi dibiarkan.
5. Email ke `hi@dafenka.com` diarahkan ke `mailserver.businessidentity.llc`, dan catatan SPF serta DMARC-nya ada. Yang belum bisa dipastikan dari sini adalah apakah kotak suratnya benar-benar ada. Cara paling mudah mengeceknya: kirim satu email percobaan dari akun lain.
6. DNSSEC belum aktif dan tidak ada catatan CAA. Keduanya opsional.

### Diperiksa, ternyata bukan bug

1. Teks tempelan yang terpotong tepat di emoji pada batas 280 karakter: ketiga browser memotong di tempat yang benar.
2. `/api/denyut` bisa dipanggil siapa saja, tetapi jawabannya disimpan Vercel selama satu jam, jadi database tidak ikut terbebani.
3. Pembatas surat tidak bisa ditipu dengan `X-Forwarded-For` palsu, dan alamat IP hanya disimpan sebagai hash bergaram.
4. Halaman yang diterjemahkan browser: jam, menu, salin, penghitung, dan foto tetap jalan.
5. Zona waktu dengan selisih setengah atau seperempat jam dan hari yang berbeda: jamnya benar.
6. Mencetak saat menu, foto, dialog, atau surat terbuka: hasilnya tetap 7 halaman yang rapi.
7. Kembali ke halaman dengan tombol Kembali browser: posisinya dan animasinya pulih.
8. Tidak ada file yang diunduh dua kali dan tidak ada kebocoran memori.

### Koreksi untuk putaran sebelumnya

- "Bukan bug" nomor 4 di putaran 1 (foto Momen memang perlu dimuat di awal) keliru: ubinnya cukup memakai file kecil. Lihat S127.
- "Bukan bug" nomor 11 di putaran 1 (bagian berat sudah berhenti di luar layar) tidak sepenuhnya benar: masih ada dua animasi yang terus berjalan. Lihat S128 dan S129.
- "0 dari 70" elemen fokus yang tidak terlihat di putaran 1 hanya berlaku untuk ukuran layar yang diuji waktu itu dan arah Tab maju. Lihat S75, S76, dan S77.

## Penting untuk ke depan

- **Perbaikan ini ada di repo, bukan di artefak Claude "Prototipe dafenka.com".** Kalau artefak itu disalin lagi ke repo, semua perbaikan ini tertimpa. Edit berikutnya sebaiknya dilakukan di repo, atau perubahan di artefak disalin ke repo dengan hati-hati.
- Kalau nanti menambah layanan luar (analitik, embed YouTube/Spotify, font dari luar), tambahkan host-nya ke CSP di `vercel.json`. Kalau tidak, browser akan memblokirnya.
- Font dan file di `vendor/` di-cache 1 tahun. Kalau isinya diganti, ganti juga nama file atau foldernya (misalnya `fonts/v2/`), lalu tulis nama barunya di daftar cache `vercel.json` (S139).
- Tujuh foto Momen punya dua file: fotonya sendiri dan `media/ubin-*.webp` (256 px) untuk dinding ubin di pembuka (S127). Kalau fotonya diganti, ganti keduanya.
- Gaya cetak ada di akhir blok `<style>` terakhir (`@media print`). Kalau menambah bagian baru dengan efek gulir, cek juga hasil cetaknya (Ctrl+P).
- `sitemap.xml` punya tanggal `lastmod`. Perbarui bila isi halaman berubah banyak (opsional).
- Kalau ada yang salah setelah perubahan ini: Vercel, Deployments, pilih deployment sebelumnya, lalu Instant Rollback.
