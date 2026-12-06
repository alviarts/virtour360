# Changelog — Virtour360

Semua perubahan dicatat di sini. Format: tanggal, area, perubahan, alasan.

## 2026-11-20 — Fondasi & tiga tampilan
- **Project**: scaffold Vite 8 + React 19 + TypeScript + Tailwind v4 + Photo Sphere Viewer 5.
- **Studio** (`src/App.tsx`): editor 360° — sidebar scene, mini-map, toolbar atas/bawah, inspector kanan.
- **Dashboard** (`src/views/DashboardView.tsx`): nav, filter, kartu project, notifikasi.
- **Public Portfolio** (`src/views/PublicPortfolioView.tsx`): profil, statistik, grid 360° posts & virtual tours.
- **Routing** (`src/Root.tsx`): hash router untuk ketiga tampilan.
- **Aset**: panorama lokal di `public/media/`, thumbnail generated via ffmpeg, favicon.
- **Deploy**: `vercel.json` ditambahkan (rewrite SPA + cache header).

## 2026-11-20 — Fitur interaksi (audit agent)
- **Hotspot**: tambah via tombol/klik panorama, edit judul/deskripsi/target/URL, hapus, undo, persist.
- **Viewer**: kualitas/kompas/gyroskop, mini-map klik+drag, indikator yaw (bug radian diperbaiki).
- **Studio**: pratinjau tanpa panel, Published, saran aksi nyata, camera/expand thumbnail,
  Select post, Replace, upload audio `.mp3` + player, hapus scene, modal profil.
- **Dashboard**: search + filter benar-benar menyaring, grid/list mengubah layout,
  kartu upload bisa dihapus/dibuka, tab Live/Studio.
- **Public Portfolio**: search, favorit persist, detail kartu, View more/less, stat Likes dinamis.
- **Auth**: validasi, sesi persist, ubah profil & password.
- **Bug fix**: `speed: "600ms"` → `speed: 600` (PSV menolak satuan ms).

## 2026-11-20 — Branding
- **Nama**: semua "platform referensi" → "Virtour360" di UI, README, PLAN, banner, judul halaman.
- **Logo**: komponen `src/components/ui/Logo360.tsx` (cincin + orbit + angka 360),
  dipakai di Dashboard (pink) & Public (dark). Favicon diganti ke logo 360.

## 2026-11-20 — Database opsional (Supabase)
- `src/lib/supabase.ts`: klien opsional + penolakan secret key pada env `VITE_*`.
- `src/lib/remoteStore.ts`: baca/tulis state, upload/remove panorama.
- `src/lib/db.ts`: `StoredPanorama.url` untuk URL Storage.
- `src/context/AppContext.tsx`: sinkron state (debounce 800ms), identity per user/tamu.
- `supabase/schema.sql`: tabel `virtour_state` + bucket `panoramas`.
- `.env.example`, README: panduan env var.

## 2026-11-20 — Public view & Home
- **Public Home** (`src/views/PublicHomeView.tsx`): route default `#/`, hero, pencarian,
  trending panoramas, filter kategori, CTA, footer, floating nav.
- **Public Viewer** (`src/components/viewer/PublicViewerModal.tsx`): menjelajahi 360°
  layar penuh langsung dari kartu, tanpa masuk Studio.
- **Backend publik** (`api/public.js`): `/api/public` dibaca pengunjung tanpa login,
  ditulis saat tombol Published ditekan.
- **Routing**: default berubah dari Studio ke Home.

## 2026-11-20 — Penyimpanan berbasis login
- `api/auth.js` + `api/_auth.js`: register/login di database, password di-hash scrypt
  di server, sesi token bertanda tangan (HMAC), ubah profil & password.
- `api/state.js`: state privat dipaksa ke `user:<email>` dari token (isolasi antar user).
- `supabase/schema.sql`: ditambah tabel `virtour_users` — harus dijalankan ulang.
- `src/lib/authToken.ts`: penyimpanan & pembacaan token.
- `AppContext`: auth async via `/api/auth`, pemulihan sesi saat mount, token dikirim ke `/api/state`.
- `AuthModal`/`ProfileModal`: submit async.

## 2026-11-20 — Mode tamu (diperjelas)
- Upload panorama tidak lagi memaksa login; pesan "Mode tamu aktif".
- Tombol "Lanjut sebagai tamu" di modal login & pengaturan akun.
- Identitas tamu stabil (`guest:<id>`) di localStorage.

## 2026-11-21 — Hapus fitur tak terjangkau & efek scene nyata
- **Dihapus**: AI Edit 360, Model 3D, Grid, Analitik (placeholder disabled tanpa backend/aset).
- **Ditambah** (`src/lib/effects.ts` + `AppContext` + inspector):
  Levelling (roll), Nadir, Quick Fix (preset natural/warm/cool/mono),
  Custom Fix (brightness/contrast/saturate), Staging Day To Dusk,
  Filter Processing (hue/grayscale/sepia), Sun light — semuanya diterapkan
  langsung ke kanvas viewer via CSS filter + `sphereCorrection`, tersimpan per scene
  dan ikut tersinkron di state remote.
- **Bug fixing**: build rusak akibat edit bertahal (import tak terpakai) diperbaiki.

## 2026-11-22 — Revisi besar: hero 360, contoh gratis, fresh account, workflow public
- **Hero**: latar panorama 360° bergerak pelan (`slow-pan` 90s, redup + blur)
  dan logo global berputar (`globe-spin` 24s); keduanya mati dengan prefers-reduced-motion.
- **Pencarian**: efek mengetik bergilir pada placeholder saat kolom kosong.
- **Header publik**: tombol "Masuk" tanpa kata "opsional"; notifikasi & avatar
  hanya tampil setelah login.
- **3 contoh 360 gratis** (`src/data/examples.ts`): ruang publik → apartemen →
  terrace, dirangkai sebagai tur 3 scene dengan alur panah kuning.
- **Viewer publik** sekarang multi-scene (VirtualTourPlugin + marker info) dengan
  navigasi ← →, counter "1 / 3 scene", dan klik hotspot panah pindah layer.
- **Hotspot editor**: pilih jenis (Info/Karya/Pindah layer/Tautan) + tombol cepat
  "Set ke layer berikutnya".
- **Akun baru fresh**: `virtour360.owner` + `resetWorkspaceIfOwnerChanged()`
  membersihkan hotspot/media/favorit/efek & IndexedDB saat identitas berganti.
- **Dashboard**: nav disederhanakan jadi Project / Media / Portofolio (tanpa
  menu komersial), gap antar kartu project 32px.
- **Bug fix**: `exampleScenes` & `sourceScenes` di-memo agar viewer tidak
  destroy/recreate terus-menerus (penyebab panorama ERR_ABORTED).
- Verifikasi browser: hero + globe + typing tampil, viewer 3 scene jalan &
  pindah scene (2/3), dashboard gated, console error 0.

## 2026-11-22 — Portofolio per kreator (explore orang lain)
- `src/data/creators.ts`: daftar kreator contoh dipindah dari Home ke file bersama.
- `navigation.ts`: `navigateCreator(id)` + `creatorFromHash()`; route `#/portfolio/<id>`.
- Klik nama kreator di Home sekarang membuka portofolio orang itu, bukan halaman generik.
- `PublicPortfolioView`: membaca `creatorId` dari hash (reaktif terhadap hashchange),
  mencari kreator di data database/local, menampilkan nama/initials & posts miliknya;
  folder pemilik disembunyikan saat membuka kreator lain.
- Fallback nama tidak lagi "Ardhana Wicaksono" → "Kreator Virtour360".
- Verifikasi: klik "Ruang Kreatif" → `#/portfolio/c2`, nama & 1 post kreator tampil,
  tidak ada nama lama, console error 0.

## 2026-11-22 — Skill design layout terpasang & diterapkan
- Install skill via `npx skills add`: `wensity-layout`, `wensity-typography`,
  `wensity-ui-copy`, `dashboard-design` di `.agents/skills/` (kompatibel OpenCode).
- Flag Snyk "Critical" pada dashboard-design ternyata false positive (kata "token"
  yang dimaksud design token) — isi skill hanya markdown, tanpa script/perintah.
- Terapan prinsip skill:
  - SkalaSpacing 4px, gutter 16/24/32px, hero padding 128px.
  - Grouping by distance: heading 64px di atas, 24px ke grid; gap kartu 24px.
  - Auto-fill grid `minmax(min(100%, 280px), 1fr)` — tidak overflow di 1062px.
  - Satu start edge & konten dibatasi 1120px (Home), 1400→1640px (Dashboard).
  - Dashboard: KPI strip "Proyek / Dipublikasikan / Favorit" + grid auto-fill 248px.
- Verifikasi browser: `scrollWidth === innerWidth` (1062), console error 0.

## 2026-11-22 — Studio & Dashboard khusus login
- `src/components/auth/LoginRequired.tsx` (baru): halaman pengunci untuk route privat
  dengan tombol "Masuk sekarang" dan "Kembali ke publik".
- `Root.tsx`: `#/studio` dan `#/dashboard` hanya dirender jika `user` ada;
  jika tidak, tampilkan `LoginRequired`.
- Tombol "Studio"/"Create" di Home & Portfolio: langsung buka modal login bila
  belum login, navigasi ke Studio bila sudah login.
- **Verifikasi**: buka `#/studio` tanpa sesi → gate muncul; login → masuk Studio;
  Dashboard → logout → gate muncul kembali. Console error 0.

## 2026-11-22 — Tanpa kata komersial/premium
- Proyek ditegaskan sebagai **portofolio pribadi untuk teman**, bukan produk berbayar.
- Teks "Premium/Advanced", "Trial left", "Policy update / unsubscribing", dan "Hadiah harian"
  di Dashboard & Public Portfolio diganti menjadi "Portofolio Pribadi", "Catatan — untuk teman",
  dan ucapan sederhana.
- PLAN.md & VALIDATION.md diselaraskan (fitur langganan/pembayaran tidak dipakai).

## 2026-11-22 — Seed 5 user dummy & panorama 360° gratis
- `scripts/seed-supabase.mjs`: bootstrap schema + 5 user dummy (password `demo1234`)
  + payload publik `virtour:public` berisi 5 kreator dengan panorama gratis
  (Pannellum demo: alma, bma-1, cerro-toco-0, from-tree, jfk).
- `src/lib/publicStore.ts`: `PublicCreator`/`PublicCreatorPost` ditambahkan ke payload.
- `PublicHomeView`: section kreator memakai data dari database bila tersedia,
  fallback ke 6 kreator lokal bila backend belum dikonfigurasi.
- **Verifikasi**: 5 user di `virtour_users`, hash password cocok `demo1234`,
  5 kreator & 5 panorama di `virtour:public`. Kredensial tidak disimpan di file.

## 2026-11-22 — Revisi komentar user (tamu/public, multi-user, gating, navigasi)
- **Hapus konsep "tamu"**: semua label UI jadi "publik"/"Kembali ke publik";
  modal login tidak lagi menawarkan "Lanjut sebagai tamu".
- **Banyak user di Home**: section baru "Kreator & karya mereka" — 6 kreator,
  tiap kreator 1 post gambar 360° dengan avatar & jumlah post.
- **Gating upload**: tombol Create/Upload di Home & Public Portfolio sekarang
  membuka modal login (publik tidak bisa mengunggah sembarangan); submit upload
  tanpa user juga dialihkan ke login.
- **Viewer Studio**: box navigasi "360 berikutnya / sebelumnya" dengan thumbnail
  & panah, klik untuk pindah scene.
- **Menu akun Studio**: tambah "Kembali ke Portofolio user" dan "Kembali ke Home".

## 2026-11-22 — Foldering hasil publish
- `src/lib/publicStore.ts`: ditambah `PublicFolder` + `buildPublicFolders()` yang
  mengelompokkan scene per **project** (slug dari `project.title`), lengkap dengan
  cover, deskripsi, tag, tahun, dan daftar `sceneIds`.
- Payload publish sekarang memuat field `folders` (kompatibel dengan payload lama
  yang belum punya folder — di-backfill saat dimuat).
- Public Portfolio menampilkan section **"Project & folder"**: satu kartu folder per
  project, bisa dibuka untuk melihat scene di dalamnya; adapun mode lokal memakai
  fallback folder dari scene setempat.

## 2026-11-22 — Perbaikan workflow user & public
- **Workflow user**: setelah register/login berhasil, otomatis navigasi ke `#/studio`
  dengan toast "Selamat datang di Studio" (sebelumnya modal hanya ditutup).
- **Workflow public**: Home sekarang memuat `loadPublicPayload()` dan menampilkan
  panorama hasil tombol **Published** lebih dulu, dengan kategori "Publish";
  dimuat ulang saat jendela mendapat fokus.
- **Publish feedback**: toast sukses/gagal saat menekan Published.
- Validasi browser: daftar → Studio ✅, Published → Portfolio ✅, Publish tampil di Home ✅.

## 2026-11-21 — Deployment ulang ke GitHub/Vercel
- Deploy produksi: https://virtour360-lemon.vercel.app
- Alias lama `portfolio-360-lemon.vercel.app` tetap aktif.
- Perbaikan: BOM di `vercel.json` dihapus, `.vercel` link di-rebuild.

## 2026-11-27 — QA lanjutan: keamanan publish & tombol login
- Endpoint publish/state diamankan: POST/DELETE butuh sesi, kunci state tamu dibatasi `guest:`.
- Password gate dipindah ke server (cookie httpOnly); `passwordHash` tidak dikirim ke pengunjung.
- Tombol **Masuk/Create/Upload your own 360** di halaman profil publik kini membuka
  halaman login/signup baru (`#/login`, `#/signup`), bukan modal lama.
- Verifikasi produksi: `POST /api/public` tanpa token → 401, `GET /api/state?key=virtour:pub:*` → 403,
  publish + hapus dengan token → 200, klik Masuk → `#/login`, 0 error konsol.
- Test: 55/55, typecheck & build hijau. Detail: [22-publish-security.md](22-publish-security.md).

## 2026-12-06 — Titik hotspot Studio & viewer publik
- **Root cause publik satu scene**: `PublicViewerModal` memakai `Viewer` polos tanpa `MarkersPlugin` untuk tour dengan satu scene, sehingga hotspot tidak pernah dirender. Cabang itu sekarang memasang `MarkersPlugin`, mengirim marker dari `contentHotspots()`, dan menangani klik marker.
- **Root cause payload lama**: `PublicTourView` membaca `studioConfig.setting.initialScene` tanpa guard; payload yang punya `studioConfig` tetapi tidak punya `setting` membuat seluruh halaman crash (viewer kosong). Sekarang memakai `design.setting.initialScene` dari `normalizeStudioConfig`.
- **Satu sumber marker**: HTML/config marker hotspot dipindah ke `src/lib/hotspotMarkers.ts`, dipakai Studio (`useTourViewer`) dan viewer publik — ikon, efek, bentuk, label, ukuran, opacity, dan escape HTML selalu sama.
- **Desain hotspot publik**: `studioThemeStyle()` sekarang meneruskan `--studio-hs-bg`, `--studio-hs-icon`, `--studio-hs-border`, dan semua variabel label dari panel Design, jadi warna/tipografi marker publik sama dengan Studio. Alpha `#RRGGBB,NN%` dikonversi ke `rgba()` agar label punya latar valid.
- **Mini-map satu scene**: mini-map tampil juga untuk tour satu scene yang punya hotspot, memberi petunjuk arah titik yang berada di luar pandangan awal.
- **Preview dashboard**: project satu scene sekarang mengirim daftar scene ke viewer pratinjau sehingga hotspot ikut terlihat.
- **Test**: ditambah regresi untuk `hotspotMarkerConfig` (ikon/efek/bentuk/label/escape) dan variabel tema hotspot; total 65/65. Typecheck & build hijau. QA viewport 1280×900 dan 390×844 untuk tour publik satu & multi scene.


## 2026-12-06 — Grup rename, unggah massal, kunci portofolio
- **Grup** "Uncategory" kini bisa diganti namanya lewat tombol pensil di sidebar; semua scene (termasuk bawaan & upload) ikut terpetakan ke nama baru lewat override, dan bila nama tujuan sudah ada grup lama digabung.
- **Add Scene**: modal unggah mendukung banyak gambar sekaligus (multi-file). Nama ketikan jadi awalan bernomor ("Ruang 1", "Ruang 2", …) atau memakai nama file; ada daftar file per-item, hapus per gambar, preview, dan progress "Mengunggah n/n".
- **Kunci portofolio**: halaman publik `#/u/<slug>` bisa dikunci dengan password (tombol kunci di Dashboard dekat path profil). Gate tampil untuk pengunjung; pemilik akun & yang sudah unlock di tab melihat langsung. Hash djb2, tersimpan localStorage + Supabase `virtour:profileLock:*`.

## 2026-12-06 — Perbaikan portofolio project lama/baru
- **Root cause**: payload publish lama (`/p/kamar-kos`, project The Gallery) menyimpan satu scene dengan `panorama` kosong. Photo Sphere Viewer melempar `PSVError: No panorama provided for node …` saat `VirtualTourPlugin.setNodes`, sehingga seluruh halaman publik menjadi blank dan navigasi berikutnya ikut mati.
- **Fix**: `playableScenes()` (`src/lib/sceneGraph.ts`) membuang scene tanpa panorama sebelum viewer dibuat; link panah ke node yang dibuang juga difilter. Scene yang kehilangan array `hotspots` dinormalisasi.
- **Fallback**: bila semua scene tidak punya panorama, viewer menampilkan pesan "Panorama tidak bisa dimuat" + tombol Tutup, bukan halaman kosong.
- **Viewer aman**: pembuatan `Viewer` dibungkus `try/catch` agar error PSV tidak mematikan seluruh aplikasi.
- **Test**: regresi `playableScenes` ditambahkan (69/69). Diverifikasi di browser dengan payload 4 scene (1 rusak) dan payload semua-rusak.

## 2026-12-06 — Sinkron project, path portofolio, identitas pemilik
- **Project Dashboard** sekarang ikut disimpan ke `virtour_state` (`projects`) dan dipulihkan saat login di perangkat/browser lain. Sebelumnya hanya di localStorage sehingga daftar project tampak hilang.
- **Path portofolio** (`profileSlug`) disinkronkan ke Supabase lewat context (`profileSlug`/`updateProfileSlug`); ganti path di Dashboard langsung tersimpan, dan perangkat lain menerima path tersebut bila belum punya path lokal.
- **Payload publish** menyimpan `ownerUid`, `ownerEmail`, `ownerName`; portofolio mencocokkan tour lewat identitas akun, bukan hanya slug path. Jadi mengganti path tidak lagi membuat statistik jatuh ke 7 posts / 0 tours.
- **Kontrol kunci di portofolio**: saat pemilik membuka `/u/<slug>` sendiri, muncul bar "Kunci portofolio" (aktifkan/ubah/buka) tanpa harus mencari ikon gembok di Dashboard.
- Verifikasi: typecheck, 69/69 test, build hijau.
