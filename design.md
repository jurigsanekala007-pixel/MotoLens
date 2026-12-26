# MotorAI — UI/UX Design Specification

> **Dokumen:** `design.md`  
> **Produk:** AI Motorcycle Diagnostic Assistant  
> **Versi:** 1.0  
> **Status:** Design baseline / siap dijadikan acuan implementasi  
> **Bahasa antarmuka utama:** Bahasa Indonesia  
> **Target perangkat:** Mobile-first, tablet bengkel, desktop admin  
> **Target pengguna:** Pemilik motor dan mekanik

---

## 1. Ringkasan Produk

MotorAI membantu pengguna mengidentifikasi kendaraan, menjelaskan gejala, memahami kemungkinan penyebab kerusakan, melihat referensi visual komponen, dan mengikuti langkah pemeriksaan atau perbaikan yang relevan.

Produk bukan chatbot umum yang diberi tema otomotif. Pengalaman utamanya adalah **alur diagnosis terpandu** dengan chatbot sebagai salah satu cara interaksi, bukan seluruh antarmuka.

### Janji produk

1. Pengguna dapat menemukan kendaraan yang benar sebelum diagnosis dimulai.
2. Sistem mengumpulkan gejala dengan bahasa yang mudah dimengerti.
3. AI menjelaskan beberapa kemungkinan penyebab beserta bukti dan pemeriksaan pembeda.
4. Referensi teknis, foto komponen, dan ilustrasi AI dibedak
5. Rekomendasi selalu mempertimbangkan keselamatan dan keterbatasan informasi.
6. Diagnosis dapat dilanjutkan setelah pengguna atau mekanik melakukan pemeriksaan.

### Prinsip paling penting

**Tampilkan apa yang diketahui, apa yang masih berupa dugaan, dan apa yang perlu diperiksa berikutnya.** Jangan membuat tampilan yang memberi kesan AI sudah memastikan kerusakan ketika bukti belum cukup.

---

## 2. Tujuan dan Bukan Tujuan UI

### Tujuan

- Membuat proses diagnosis terasa sederhana bagi pemilik motor.
- Menyediakan detail teknis yang cukup bagi mekanik tanpa membebani pengguna awam.
- Mempercepat pengguna menemukan kendaraan, gejala, dan langkah berikutnya.
- Memperlihatkan asal-usul informasi teknis dan kecocokan varian kendaraan.
- Menjadikan keselamatan sebagai bagian utama dari alur, bukan catatan kecil di bagian bawah.
- Memudahkan penggunaan dengan satu tangan di ponsel dan penggunaan intensif di tablet/desktop bengkel.

### Bukan tujuan

- Mengubah setiap layar menjadi percakapan chatbot.
- Menampilkan skor persentase diagnosis yang tidak dikalibrasi.
- Menggunakan gambar generatif seolah-olah merupakan foto atau diagram resmi.
- Mendorong pengguna melakukan pekerjaan berbahaya tanpa kompetensi dan alat yang sesuai.
- Menampilkan seluruh data teknis sekaligus kepada pemilik motor.
- Membuat dashboard penuh grafik yang tidak membantu tindakan pengguna.

---

## 3. Pengguna dan Mode Pengalaman

MotorAI memiliki dua mode presentasi. Keduanya menggunakan data, mesin diagnosis, dan standar keselamatan yang sama. Yang berbeda adalah kedalaman informasi dan bahasa penyajiannya.

### 3.1 Owner Mode

Untuk pemilik motor atau pengguna umum.

**Kebutuhan utama:**
- Menjelaskan keluhan tanpa harus mengetahui nama komponen.
- Memahami apakah kendaraan aman digunakan.
- Mengetahui kemungkinan penyebab dengan bahasa sederhana.
- Mengetahui pemeriksaan awal yang aman.
- Memutuskan kapan perlu datang ke bengkel.

**Aturan tampilan:**
- Gunakan bahasa sehari-hari, lalu sediakan istilah teknis sebagai penjelasan tambahan.
- Gunakan satu tindakan utama per layar.
- Tampilkan informasi penting terlebih dahulu; detail teknis dapat dibuka melalui "Lihat penjelasan".
- Jangan memberi instruksi bongkar-pasang atau pengukuran berisiko kepada pengguna tanpa kualifikasi.

### 3.2 Mechanic Mode

Untuk mekanik dan teknisi.

**Kebutuhan utama:**
- Memasukkan hasil pengukuran dan hasil pemeriksaan.
- Membandingkan beberapa hipotesis kerusakan.
- Melihat DTC, data sensor, spesifikasi, dan referensi manual jika tersedia.
- Mencatat tindakan, suku cadang, serta hasil perbaikan.
- Membuka beberapa panel informasi secara berdampingan.

**Aturan tampilan:**
- Izinkan kepadatan informasi lebih tinggi.
- Tampilkan istilah teknis, unit pengukuran, dan sumber referensi secara langsung.
- Sediakan tabel, filter, panel samping, dan tampilan perbandingan.
- Tetap tampilkan status keselamatan dan kecocokan kendaraan secara menonjol.

### 3.3 Perpindahan mode

- Mode dapat dipilih dari profil dan diubah dari menu aplikasi.
- Jangan mengubah mode secara otomatis hanya karena pengguna memilih peran "mekanik".
- Pergantian mode tidak boleh menghapus data atau mengubah hasil diagnosis.
- Jika peran akun membatasi fitur tertentu, jelaskan alasan dan izin yang dibutuhkan.

---

## 4. Arah Visual dan Identitas

### 4.1 Konsep visual: workshop Precision

Karakter visual yang dituju:

- Profesional dan teknis, tetapi tidak terasa seperti panel mesin industri yang rumit.
- Bersih, tenang, dan mudah dipindai.
- Menggunakan warna aksen untuk status dan tindakan, bukan sebagai dekorasi berlebihan.
- Memiliki ruang kosong yang cukup agar informasi diagnosis tidak terasa menumpuk.
- Mengutamakan keterbacaan di layar ponsel dan kondisi pencahayaan bengkel.

### 4.2 Palet warna awal

| Token | Hex | Penggunaan |
|---|---|---|
| `color-brand-900` | `#142536` | Header, navigasi utama, teks kuat pada elemen brand |
| `color-brand-700` | `#21445B` | Tombol sekunder, elemen aktif |
| `color-primary-600` | `#087E8B` | CTA utama, tautan aktif, fokus interaksi |
| `color-primary-100` | `#DDF3F3` | Latar lembut elemen primer |
| `color-accent-500` | `#F28C28` | Aksen tindakan, highlight yang perlu perhatian |
| `color-accent-100` | `#FFF0DE` | Latar aksen |
| `color-success-700` | `#18794E` | Status aman/berhasil yang benar-benar terverifikasi |
| `color-success-100` | `#E6F5EC` | Latar status berhasil |
| `color-warning-700` | `#946200` | Peringatan dan perhatian |
| `color-warning-100` | `#FFF4D6` | Latar peringatan |
| `color-danger-700` | `#B42318` | Bahaya, kegagalan kritis |
| `color-danger-100` | `#FEECEB` | Latar bahaya |
| `color-neutral-950` | `#17212B` | Teks utama |
| `color-neutral-700` | `#455463` | Teks sekunder |
| `color-neutral-500` | `#718096` | Placeholder dan metadata |
| `color-neutral-300` | `#D6DEE5` | Border |
| `color-neutral-100` | `#F2F5F7` | Latar sekunder |
| `color-surface` | `#FFFFFF` | Kartu dan panel |
| `color-canvas` | `#F6F8FA` | Latar halaman |

**Aturan warna:**
- Jangan mengandalkan warna saja untuk menyampaikan status. Sertakan ikon dan teks.
- Merah hanya untuk keadaan bahaya, kesalahan, atau tindakan destruktif.
- Hijau tidak boleh digunakan untuk menyatakan kendaraan "aman" jika sistem belum memiliki bukti pemeriksaan yang cukup.
- Warna aksen oranye bukan pengganti status keselamatan.
- Pastikan rasio kontras teks memenuhi WCAG 2.2 AA sejauh memungkinkan.

### 4.3 Tipografi

Gunakan satu keluarga sans-serif yang mudah dibaca, misalnya **Inter** atau font sans-serif sistem.

| Peran | Ukuran desktop | Ukuran mobile | Weight |
|---|---:|---:|---|
| Display | 32–40 px | 28–32 px | 700 |
| H1 | 28–32 px | 24–28 px | 700 |
| H2 | 22–24 px | 20–22 px | 650–700 |
| H3 | 18–20 px | 18 px | 600 |
| Body | 16 px | 16 px | 400 |
| Body compact | 14 px | 14 px | 400 |
| Caption | 12–13 px | 12–13 px | 400–500 |
| Data / code | 13–14 px | 13–14 px | 500, tabular |

- Gunakan line-height sekitar 1.45–1.65 untuk teks isi.
- Hindari paragraf panjang pada kartu diagnosis.
- Gunakan angka tabular untuk biaya, tegangan, tekanan, jarak, dan satuan.
- Jangan mengecilkan teks penting demi memasukkan lebih banyak informasi.

### 4.4 Bentuk, border, dan elevasi

| Elemen | Rekomendasi |
|---|---|
| Radius kartu | 14–18 px |
| Radius tombol | 10–12 px |
| Radius input | 10–12 px |
| Radius badge | 999 px |
| Border standar | 1 px neutral-300 |
| Shadow kartu | Sangat lembut; gunakan seperlunya |
| Spacing dasar | Kelipatan 4 px |
| Padding kartu | 16–20 px mobile; 20–24 px desktop |

Hindari setiap kartu memiliki shadow tebal. Gunakan border dan perbedaan surface untuk membangun hierarki.

---

## 5. Informasi Arsitektur dan Navigasi

### 5.1 Navigasi utama

**Mobile bottom navigation:**

1. Beranda
2. Diagnosis
3. Kendaraan
4. Riwayat
5. Profil

Gunakan label dan ikon bersama-sama. Tombol Diagnosis dapat diberi penekanan visual sebagai tindakan utama, tetapi tidak boleh menutupi navigasi lain.

**Desktop / tablet navigation:**
- Sidebar: Beranda, Diagnosis, Kendaraan, Ensiklopedia, Riwayat.
- Bagian bawah sidebar: Bantuan, Pengaturan, Profil.
- Mechanic Mode dapat menambahkan menu Pemeriksaan dan Catatan Bengkel sesuai hak akses.
- Admin dan Knowledge Reviewer menggunakan area admin terpisah.

### 5.2 Peta halaman

```text
/
├── /dashboard
├── /diagnosis/new
│   ├── /vehicle
│   ├── /symptoms
│   ├── /interview
│   ├── /review
│   └── /results/:sessionId
│       ├── /visuals
│       ├── /checks
│       └── /repair
├── /garage
│   └── /garage/:vehicleId
├── /knowledge
│   ├── /knowledge/components/:componentId
│   └── /knowledge/symptoms/:symptomId
├── /history
│   └── /history/:sessionId
├── /profile
└── /admin
    ├── /vehicles
    ├── /sources
    ├── /knowledge
    └── /reviews
```

### 5.3 Navigasi dalam alur diagnosis

Gunakan stepper yang konsisten:

`Kendaraan → Keluhan → Pertanyaan → Pemeriksaan → Hasil`

- Tampilkan tahap aktif dan tahap yang sudah selesai.
- Pengguna dapat kembali ke tahap sebelumnya tanpa kehilangan isian.
- Tampilkan penyimpanan otomatis atau indikator "Tersimpan".
- Jangan menampilkan persentase diagnosis sebagai progress bar proses AI.
- Beri opsi keluar dan melanjutkan sesi nanti.

---

## 6. Alur Pengguna Utama

### 6.1 Flow diagnosis

```mermaid
flowchart TD
    A[Dashboard] --> B[Pilih kendaraan]
    B --> C{Kendaraan cocok?}
    C -->|Ya| D[Konfirmasi kendaraan]
    C -->|Belum| E[Cari data / pilih varian]
    E --> D
    D --> F[Masukkan keluhan]
    F --> G[Pilih gejala dan kondisi]
    G --> H[AI mengajukan pertanyaan]
    H --> I{Informasi cukup?}
    I -->|Belum| H
    I -->|Cukup| J[Pemeriksaan keselamatan]
    J --> K[Analisis dan pencarian referensi]
    K --> L[Hasil diagnosis]
    L --> M[Pilih pemeriksaan berikutnya]
    M --> N[Catat hasil pemeriksaan]
    N --> O[Update diagnosis]
    O --> P[Simpan hasil / tindak lanjut]
```

### 6.2 Aturan pengalaman

- Pengguna tidak perlu membuat akun untuk melihat demo atau menjelajikan ensiklopedia publik jika kebijakan produk mengizinkan.
- Simpan diagnosis dan kendaraan ke akun memerlukan autentikasi.
- Jika login diperlukan, jangan menghapus input diagnosis yang sudah dibuat.
- Sebelum analisis dimulai, tampilkan ringkasan kendaraan dan keluhan agar pengguna dapat memperbaiki kesalahan.
- Bila data kendaraan belum terverifikasi, beri label sebelum hasil diagnosis ditampilkan.

---

## 7. Spesifikasi Layar

### 7.1 Dashboard / Beranda

**Tujuan:** membuat pengguna langsung tahu langkah berikutnya.

**Urutan konten:**
1. Header dengan sapaan singkat dan status mode.
2. CTA besar **Mulai Diagnosis**.
3. Kendaraan terakhir atau kendaraan tersimpan.
4. Riwayat diagnosis terakhir.
5. Pintasan Ensiklopedia Komponen.
6. Pengingat perawatan, hanya jika memiliki data yang valid.

**Aturan:**
- Jangan memenuhi dashboard dengan statistik yang belum berguna.
- Jika belum ada kendaraan, tampilkan CTA "Tambahkan motor".
- Jika belum ada riwayat, tampilkan empty state yang menjelaskan manfaat diagnosis pertama.
- Hindari notifikasi servis berdasarkan interval generik apabila interval model belum terverifikasi.

### 7.2 Identifikasi kendaraan

**Tujuan:** memastikan sistem menganalisis kendaraan yang benar.

**Input bertahap:**
1. Merek.
2. Model.
3. Tahun produksi.
4. Varian / tipe.
5. Kapasitas atau kode mesin, bila diperlukan untuk membedakan varian.
6. Konfirmasi pasar/negara bila data kendaraan berbeda antarwilayah.

**Komponen UI:**
- Searchable combobox untuk merek dan model.
- Hasil pencarian dengan nama, foto jika tersedia, tahun, dan label kecocokan.
- Kartu kandidat varian.
- Panel "Mengapa kami meminta informasi ini?" untuk field yang tidak umum.
- Opsi "Tidak menemukan motor saya".

**Perilaku:**
- Jangan mengunci ke satu varian hanya berdasarkan kemiripan nama.
- Tampilkan perbedaan antarvarian yang relevan.
- Jika sumber berasal dari pencarian eksternal, tampilkan status `Perlu verifikasi` atau `Kandidat data`.
- Pengguna harus mengonfirmasi varian sebelum diagnosis dilanjutkan.

**Ringkasan kendaraan terpilih:**
- Foto kendaraan dengan status sumber gambar.
- Merek, model, tahun, varian.
- Kode mesin atau kapasitas jika tersedia.
- Status data: Terverifikasi / Kandidat / Belum lengkap.
- Tombol "Ganti kendaraan".

### 7.3 Input keluhan dan gejala

**Tujuan:** membantu pengguna mengungkapkan masalah tanpa harus memahami istilah mekanis.

**Metode input:**
- Kotak teks bebas: "Ceritakan apa yang terjadi pada motor".
- Kategori gejala yang dapat dipilih.
- Unggah foto atau video, jika didukung.
- Rekam suara atau deskripsi suara mesin, jika didukung.

**Kategori awal:**
- Mesin sulit hidup.
- Mesin brebet atau tersendat.
- Tenaga berkurang.
- Mesin cepat panas.
- Mesin mati mendadak.
- Suara tidak normal.
- Getaran berlebihan.
- Asap berlebihan.
- Masalah starter atau kelistikan.
- Rem, roda, atau kemudi.
- Lainnya.

**Field kontekstual:**
- Kapan terjadi: saat dingin, panas, idle, akselerasi, kecepatan tertentu, menanjak, atau setiap saat.
- Frekuensi: terus-menerus atau sesekali.
- Durasi dan tingkat keparahan menurut pengguna.
- Perubahan atau servis terakhir.

**Aturan:**
- Pengguna boleh memilih "Tidak tahu".
- Jangan memaksa pengguna memberi nama komponen.
- Jelaskan batas jenis dan ukuran file sebelum upload.
- Minta persetujuan sebelum mengunggah media yang dapat mengandung informasi pribadi.

### 7.4 AI Interview / Pertanyaan Lanjutan

**Tujuan:** melengkapi konteks diagnosis, bukan sekadar membuat percakapan panjang.

**Tampilan:**
- Pertanyaan utama dalam satu area fokus.
- Jawaban pilihan cepat jika cocok.
- Input bebas bila jawaban tidak tersedia.
- Indikator tahap seperti "Pertanyaan 2 dari beberapa pertanyaan yang diperlukan", bukan hitung mundur yang menekan pengguna.
- Ringkasan jawaban sebelumnya yang dapat diedit.

**Aturan interaksi:**
- Satu pertanyaan utama per langkah pada Owner Mode.
- Mechanic Mode dapat menampilkan beberapa field terkait dalam satu panel.
- Jangan mengulang pertanyaan yang sudah dijawab.
- Sediakan tombol "Saya tidak tahu" dan "Lewati dengan catatan".
- Bila gejala mengindikasikan bahaya, hentikan wawancara biasa dan tampilkan safety alert.

### 7.5 Review sebelum analisis

Tampilkan ringkasan:
- Kendaraan dan status verifikasi.
- Gejala yang dipilih.
- Kondisi saat gejala muncul.
- Jawaban penting.
- Media yang dilampirkan.

Aksi:
- "Ubah kendaraan".
- "Ubah keluhan".
- "Mulai analisis".

Berikan catatan singkat bahwa hasil AI merupakan analisis awal dan mungkin membutuhkan pemeriksaan fisik.

### 7.6 Status proses analisis

Gunakan status tahapan yang benar-benar dijalankan backend:
1. Memeriksa data kendaraan.
2. Mencocokkan gejala.
3. Mencari referensi teknis.
4. Menyusun kemungkinan penyebab.
5. Memeriksa rekomendasi keselamatan.

Jangan menampilkan tahapan palsu hanya untuk membuat animasi loading terlihat sibuk.

Jika proses lama:
- Berikan estimasi hanya jika sistem mempunyai data durasi yang cukup.
- Sediakan opsi membatalkan atau kembali nanti jika backend mendukung pekerjaan asinkron.
- Jangan kehilangan sesi ketika koneksi terputus.

### 7.7 Hasil diagnosis

Hasil diagnosis adalah layar terpenting. Susun dari keputusan yang paling dibutuhkan menuju detail teknis.

**Urutan komponen:**

1. Header hasil dan identitas kendaraan.
2. Safety status.
3. Ringkasan keluhan.
4. Kesimpulan sementara.
5. Kartu kemungkinan penyebab.
6. Bukti pendukung dan bukti yang bertentangan.
7. Pemeriksaan pembeda yang disarankan.
8. Referensi visual.
9. Langkah berikutnya.
10. Sumber informasi dan keterbatasan.

**Kartu hipotesis diagnosis:**
- Nama sistem/komponen.
- Tingkat kemungkinan: kuat, sedang, rendah, atau belum dapat ditentukan.
- Alasan penilaian.
- Bukti yang mendukung.
- Bukti yang belum cocok atau belum diketahui.
- Pemeriksaan yang dapat membedakan penyebab.
- Sumber teknis.

Jangan menampilkan angka probabilitas seperti "92%" kecuali ada model terkalibrasi, dataset evaluasi, dan penjelasan metodologi yang mendukungnya.

**Perbedaan istilah:**
- "Kemungkinan penyebab" bukan "komponen rusak".
- "Perlu diperiksa" bukan "harus diganti".
- "Tidak ditemukan bukti" bukan "dipastikan normal".

### 7.8 Safety banner

Safety banner harus ditempatkan sebelum daftar solusi bila ada indikasi risiko.

| Level | Label | Tampilan dan respons |
|---|---|---|
| Normal | Tidak ada tanda bahaya yang teridentifikasi | Teks netral; tetap jelaskan bahwa ini bukan sertifikasi keselamatan |
| Caution | Perlu pemeriksaan | Banner kuning; beri batasan penggunaan sesuai kondisi |
| Warning | Jangan lanjutkan penggunaan sebelum diperiksa | Banner merah; instruksi berhenti menggunakan kendaraan secara aman dan cari teknisi |
| Critical | Risiko keselamatan mendesak | Banner merah kuat; instruksi tindakan keselamatan segera dan bantuan profesional |

Safety level harus berasal dari safety engine yang tervalidasi, bukan sekadar pilihan kata model AI.

### 7.9 Visual Component Viewer

Dua jenis aset harus memiliki label yang konsisten.

**Aset teknis terverifikasi:**
- Label: `REFERENSI TEKNIS`.
- Sumber dan dokumen.
- Varian kendaraan yang cocok.
- Nama komponen.
- Nomor gambar atau halaman dokumen, bila tersedia.
- Tanggal atau versi dokumen.

**Ilustrasi AI:**
- Label: `ILUSTRASI AI — BUKAN DIAGRAM RESMI`.
- Keterangan bahwa bentuk, posisi, atau detail dapat berbeda dari kendaraan sebenarnya.
- Jangan menampilkan nomor part atau ukuran teknis hasil generasi tanpa sumber.

**Interaksi:**
- Zoom dan pan untuk diagram besar.
- Ketuk area komponen bila hotspot telah dipetakan dan divalidasi.
- Panel detail komponen pada desktop; bottom sheet pada mobile.
- Tombol untuk membuka sumber asli jika lisensi dan hak akses memungkinkan.

Jangan membuat hotspot interaktif secara otomatis di atas ilustrasi AI lalu menyajikannya sebagai lokasi komponen yang akurat.

### 7.10 Pemeriksaan dan panduan perbaikan

Tampilkan panduan sebagai langkah-langkah yang bisa diikuti.

Setiap prosedur mencakup:
- Tujuan pemeriksaan.
- Tingkat keterampilan yang dibutuhkan.
- Alat dan perlengkapan pelindung.
- Syarat keselamatan awal.
- Langkah pemeriksaan.
- Hasil yang perlu dicatat.
- Spesifikasi teknis dengan sumber.
- Kondisi untuk berhenti dan meminta bantuan mekanik.
- Tindakan setelah hasil pemeriksaan diketahui.

**Checklist interaktif:**
- Belum dilakukan.
- Sedang dilakukan.
- Selesai.
- Tidak dapat dilakukan.

Status checklist tidak boleh otomatis mengubah hipotesis menjadi terkonfirmasi. Pengguna harus memasukkan hasil pemeriksaan, bukan sekadar menekan "Selesai".

### 7.11 Riwayat diagnosis

Tampilkan:
- Tanggal dan kendaraan.
- Ringkasan keluhan.
- Status terakhir.
- Hasil pemeriksaan.
- Tindakan perbaikan.
- Hasil follow-up.

Filter:
- Kendaraan.
- Rentang tanggal.
- Status diagnosis.
- Kategori gejala.

Setiap sesi menyimpan versi diagnosis. Jika AI memperbarui analisis, riwayat sebelumnya tetap dapat dibuka.

### 7.12 Garage / Kendaraan Saya

Kartu kendaraan berisi:
- Foto kendaraan.
- Merek dan model.
- Tahun dan varian.
- Label kecocokan data.
- Kilometer terakhir jika dicatat pengguna.
- Riwayat diagnosis dan perawatan.

Jangan membuat pengingat servis dengan interval universal. Interval harus berasal dari referensi yang cocok atau ditentukan dan dikonfirmasi oleh pengguna.

### 7.13 Ensiklopedia

Fitur pencarian mandiri untuk:
- Sistem kendaraan.
- Komponen.
- Fungsi komponen.
- Gejala umum.
- Cara kerja.
- Referensi visual.

Setiap artikel harus memperlihatkan cakupan kendaraan dan sumber. Pisahkan artikel umum dari informasi spesifik model.

### 7.14 Admin dan Knowledge Review

Area admin bukan bagian dari navigasi Owner Mode.

Fungsi:
- Kelola merek, model, dan varian.
- Import data kendaraan.
- Kelola sumber teknis.
- Review kandidat data eksternal.
- Review dokumen knowledge base.
- Kelola aset visual dan lisensi.
- Pantau kegagalan pencarian dan AI.
- Lihat audit log.

Untuk setiap data kandidat, tampilkan perbandingan sumber, konflik field, status verifikasi, dan riwayat perubahan. Data tidak boleh menjadi `VERIFIED` hanya karena berhasil diimpor.

---

## 8. Design System dan Komponen

### 8.1 Komponen dasar

- `Button`: primary, secondary, tertiary, danger, loading, disabled.
- `IconButton`: wajib memiliki accessible name/tooltip.
- `TextField`: label, hint, error, optional state.
- `SearchableSelect`: pencarian merek, model, varian, dan komponen.
- `RadioCard`: pilihan gejala atau kondisi.
- `Checkbox`: checklist pemeriksaan.
- `Stepper`: tahapan diagnosis.
- `StatusBadge`: status data atau proses.
- `AlertBanner`: normal, caution, warning, critical.
- `VehicleCard`: identitas kendaraan.
- `SymptomCard`: gejala yang dapat dipilih.
- `HypothesisCard`: kemungkinan penyebab.
- `EvidenceList`: bukti dan informasi yang belum diketahui.
- `SourceCitation`: sumber teknis dan kecocokan.
- `VisualAssetCard`: foto, diagram, atau ilustrasi.
- `RepairStepCard`: langkah pemeriksaan/perbaikan.
- `UploadDropzone`: unggah foto/video/audio.
- `EmptyState`: penjelasan dan aksi berikutnya.
- `Skeleton`: bentuk loading yang menyerupai konten.
- `Toast`: umpan balik singkat.
- `Dialog`: konfirmasi tindakan penting.
- `BottomSheet`: detail pada layar kecil.

### 8.2 Ukuran kontrol

- Tinggi input standar: minimal 48 px.
- Tinggi tombol utama: minimal 48 px.
- Target sentuh: minimal 44 × 44 CSS px; utamakan 48 × 48 px untuk aksi utama.
- Jarak antartarget sentuh harus cukup untuk mencegah salah tekan.
- Jangan hanya menggunakan ikon untuk tindakan penting.

### 8.3 Tombol dan hierarki tindakan

Setiap layar sebaiknya memiliki satu CTA utama.

Contoh:
- Pilih kendaraan: `Lanjutkan`.
- Input keluhan: `Lanjut ke pertanyaan`.
- Review: `Mulai analisis`.
- Hasil diagnosis: `Lihat pemeriksaan yang disarankan`.
- Repair guide: `Catat hasil pemeriksaan`.

Tindakan sekunder seperti kembali, simpan, atau lihat detail tidak boleh bersaing secara visual dengan CTA utama.

### 8.4 Ikon

Gunakan satu keluarga ikon yang konsisten, misalnya Lucide.

- Ikon selalu disertai label jika maknanya tidak universal.
- Jangan memakai emoji sebagai ikon antarmuka inti.
- Ikon status harus konsisten di semua halaman.

---

## 9. Responsive Layout

### 9.1 Breakpoint rekomendasi

| Nama | Lebar | Perilaku |
|---|---:|---|
| Mobile S | 320–374 px | Satu kolom; konten utama penuh |
| Mobile | 375–767 px | Satu kolom; bottom navigation |
| Tablet | 768–1023 px | Dua kolom bila bermanfaat; navigasi adaptif |
| Desktop | 1024–1439 px | Sidebar dan konten utama |
| Wide | ≥1440 px | Maksimal lebar konten; hindari baris teks terlalu panjang |

Breakpoint boleh disesuaikan dengan framework, tetapi perilakunya harus konsisten.

### 9.2 Mobile

- Satu kolom.
- Bottom navigation untuk halaman utama.
- Bottom sheet untuk detail komponen.
- CTA utama dapat sticky di bawah selama tidak menutupi konten atau keyboard.
- Input dan upload mudah dijangkau dengan satu tangan.
- Tabel panjang berubah menjadi kartu atau daftar berlabel.

### 9.3 Tablet bengkel

- Gunakan dua panel saat membandingkan gejala, hasil pengukuran, dan hipotesis.
- Pertahankan tombol besar untuk penggunaan dengan sarung tangan bila konteksnya mendukung.
- Panel sumber teknis dapat tetap terbuka saat pengguna melihat hasil diagnosis.

### 9.4 Desktop

- Sidebar stabil.
- Area diagnosis memiliki lebar baca yang nyaman.
- Mechanic Mode dapat menggunakan layout tiga panel: kendaraan/gejala, hasil diagnosis, dan referensi.
- Hindari memanjangkan teks ke seluruh lebar layar.

---

## 10. State dan Feedback

### Loading

- Gunakan skeleton atau indikator progres sesuai jenis pekerjaan.
- Jelaskan proses yang benar-benar berlangsung.
- Hindari spinner tanpa konteks untuk proses yang panjang.

### Empty

- Jelaskan mengapa belum ada data.
- Berikan satu tindakan yang relevan.
- Jangan hanya menampilkan ilustrasi kosong.

### Error

- Gunakan bahasa yang dapat dipahami.
- Jelaskan apakah data pengguna tersimpan.
- Berikan tombol coba lagi bila aman.
- Tampilkan kode referensi error untuk bantuan teknis jika diperlukan.
- Jangan menampilkan stack trace, secret, atau detail internal.

### Partial result

Contoh: data motor ditemukan, tetapi spesifikasi varian belum lengkap.

- Tampilkan data yang sudah diketahui.
- Tandai bagian yang belum diketahui.
- Jangan mengisi bagian kosong dengan tebakan.
- Batasi diagnosis yang membutuhkan spesifikasi tersebut.

### Offline / koneksi terputus

- Pertahankan draft lokal jika aman dan disetujui pengguna.
- Tampilkan status koneksi.
- Jelaskan fitur yang memerlukan server/AI.
- Jangan menampilkan diagnosis baru seolah-olah analisis berhasil ketika permintaan gagal.

### Retry

- Retry harus idempotent untuk operasi yang membuat sesi atau menyimpan hasil.
- Tampilkan status apakah permintaan sebelumnya berhasil sebelum mengirim ulang.

---

## 11. Bahasa dan Microcopy

Gunakan Bahasa Indonesia yang jelas dan tidak menggurui.

### Prinsip penulisan

- Satu instruksi untuk satu tindakan.
- Hindari istilah teknis tanpa penjelasan pada Owner Mode.
- Gunakan satu istilah yang sama untuk satu konsep di seluruh aplikasi.
- Bedakan "dugaan", "indikasi", "hasil pengukuran", dan "terkonfirmasi".
- Jangan memakai kalimat yang menakut-nakuti tanpa alasan yang jelas.

### Contoh microcopy

| Situasi | Copy yang disarankan |
|---|---|
| Input keluhan | "Ceritakan gejala yang kamu rasakan pada motor." |
| Tidak tahu komponen | "Tidak perlu tahu nama komponennya. Jelaskan saja gejalanya." |
| Varian ambigu | "Kami menemukan beberapa varian yang mirip. Pilih yang sesuai dengan motor kamu." |
| Data belum lengkap | "Data varian ini belum lengkap. Hasil diagnosis mungkin terbatas." |
| Diagnosis belum pasti | "Ini beberapa kemungkinan penyebab. Pemeriksaan berikutnya diperlukan untuk membedakannya." |
| Ilustrasi generatif | "Ilustrasi AI. Bentuk dan posisi komponen dapat berbeda dari kendaraan sebenarnya." |
| Sumber tidak tersedia | "Referensi teknis yang cocok belum ditemukan." |
| Bahaya | "Jangan lanjutkan perjalanan sebelum sistem ini diperiksa oleh teknisi." |
| Hasil pemeriksaan | "Catat apa yang ditemukan, bukan hanya tandai langkah sebagai selesai." |

Hindari copy seperti "AI memastikan injektor rusak" sebelum ada bukti pemeriksaan yang memadai.

---

## 12. Motion dan Interaksi

Gunakan animasi ringan untuk menjelaskan perubahan state.

| Interaksi | Durasi rekomendasi |
|---|---|
| Hover/focus | 100–150 ms |
| Button press | 100–150 ms |
| Tab / segmented control | 150–200 ms |
| Bottom sheet | 200–260 ms |
| Modal | 180–240 ms |
| Page transition | 180–240 ms |
| Skeleton shimmer | Lambat dan tidak mencolok |

Aturan:
- Hormati `prefers-reduced-motion`.
- Jangan menggunakan animasi looping untuk status bahaya.
- Jangan membuat animasi yang menghambat input atau scroll.
- Gunakan motion untuk menunjukkan hubungan sebab-akibat, misalnya membuka detail hipotesis.
- Hindari parallax dan efek dekoratif berat.

---

## 13. Aksesibilitas

Targetkan WCAG 2.2 AA.

Checklist:
- Semua kontrol dapat digunakan dengan keyboard.
- Focus indicator terlihat jelas.
- Label input terhubung secara programatif.
- Error input tidak disampaikan hanya melalui warna.
- Teks dan ikon memiliki kontras memadai.
- Dialog mengelola fokus dengan benar.
- Saat dialog ditutup, fokus kembali ke pemicunya.
- Gambar informatif memiliki alt text.
- Gambar dekoratif memiliki alt kosong atau dikeluarkan dari accessibility tree.
- Status proses diumumkan secara tepat kepada screen reader.
- Jangan memindahkan fokus secara tiba-tiba ketika hasil AI masuk.
- Video/audio memiliki alternatif atau transkrip bila diperlukan.
- Layout tetap berfungsi pada zoom 200%.
- Target sentuh cukup besar dan tidak berdekatan secara berlebihan.

---

## 14. Privasi dan Kepercayaan

- Jelaskan tujuan penggunaan foto, video, dan audio sebelum upload.
- Sediakan kontrol untuk menghapus lampiran sesuai kebijakan retensi.
- Jangan menampilkan nomor polisi, wajah, lokasi, atau metadata pribadi tanpa kebutuhan.
- Jangan menyimpan media ke bucket publik secara default.
- Jangan menampilkan identitas atau riwayat pelanggan kepada akun lain.
- Cantumkan sumber teknis pada layar yang menggunakan sumber tersebut.
- Jelaskan kapan AI menggunakan pencarian eksternal.
- Bedakan data dari database, hasil pencarian eksternal, hasil pengukuran pengguna, dan inferensi AI.

### Label provenance UI

Gunakan label berikut secara konsisten:

- `DATABASE TERVERIFIKASI`
- `REFERENSI PRODUSEN`
- `SUMBER EKSTERNAL`
- `KANDIDAT DATA — PERLU REVIEW`
- `HASIL PENGUKURAN PENGGUNA`
- `ANALISIS AI`
- `ILUSTRASI AI`

---

## 15. Dark Mode

Dark mode dapat ditambahkan setelah light mode stabil.

Prinsip:
- Jangan sekadar membalik warna.
- Pertahankan kontras teks dan status.
- Gunakan surface berlapis untuk membedakan kartu.
- Jangan gunakan hitam murni sebagai latar seluruh aplikasi.
- Perhatikan tampilan foto dan diagram teknis agar warna komponen tidak tampak berubah.
- Sediakan pilihan sistem, terang, dan gelap.

Light mode menjadi default awal karena umumnya lebih mudah dibaca untuk dokumentasi dan pemeriksaan di lingkungan terang. Uji kedua mode di kondisi layar nyata.

---

## 16. Design Tokens untuk Implementasi

Contoh token CSS awal:

```css
:root {
  color-scheme: light;
  --color-brand-900: #142536;
  --color-brand-700: #21445B;
  --color-primary-600: #087E8B;
  --color-primary-100: #DDF3F3;
  --color-accent-500: #F28C28;
  --color-accent-100: #FFF0DE;

  --color-success-700: #18794E;
  --color-success-100: #E6F5EC;
  --color-warning-700: #946200;
  --color-warning-100: #FFF4D6;
  --color-danger-700: #B42318;
  --color-danger-100: #FEECEB;

  --color-text: #17212B;
  --color-text-muted: #455463;
  --color-placeholder: #718096;
  --color-border: #D6DEE5;
  --color-surface: #FFFFFF;
  --color-canvas: #F6F8FA;

  --radius-control: 0.75rem;
  --radius-card: 1rem;
  --radius-dialog: 1.25rem;

  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.25rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-10: 2.5rem;

  --control-height: 3rem;
  --content-max-width: 80rem;
}

[data-theme="dark"] {
  color-scheme: dark;
  /* Tentukan token dark mode setelah diuji, jangan sekadar invert warna. */
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Implementasi token harus menjadi satu sumber kebenaran. Hindari hard-coded warna yang berulang di komponen.

---

## 17. Prioritas Implementasi UI/UX

### P0 — Wajib untuk MVP

- Design tokens dan komponen dasar.
- Dashboard sederhana.
- Pemilihan dan konfirmasi kendaraan.
- Input keluhan dan gejala.
- AI interview.
- Status keselamatan.
- Hasil diagnosis dengan bukti dan sumber.
- Visual teknis vs ilustrasi AI.
- Panduan pemeriksaan.
- Riwayat diagnosis.
- Loading, error, empty, partial, dan retry states.
- Owner Mode dan Mechanic Mode dasar.

### P1 — Setelah alur utama stabil

- Garage multi-kendaraan.
- Ensiklopedia komponen.
- Catatan servis.
- Upload foto/video yang lebih lengkap.
- Anotasi visual yang tervalidasi.
- Filter dan pencarian riwayat.
- Admin knowledge review.

### P2 — Pengembangan lanjutan

- Voice-first diagnosis.
- Mode offline terbatas untuk draft dan referensi tersimpan.
- Perbandingan data sensor.
- Integrasi scanner/OBD bila perangkat dan protokol didukung.
- Rekomendasi bengkel berbasis lokasi dengan persetujuan pengguna.
- Estimasi harga suku cadang berdasarkan data pasar yang diperbarui.

Jangan memulai P2 sebelum alur inti dan kualitas diagnosis memenuhi acceptance criteria.

---

## 18. Acceptance Criteria UI/UX

### Kendaraan
- [ ] Pengguna dapat mencari merek, model, tahun, dan varian.
- [ ] Kandidat model yang mirip dapat dibandingkan.
- [ ] Status verifikasi data terlihat.
- [ ] Pengguna dapat memperbaiki pilihan tanpa kehilangan keluhan.

### Keluhan
- [ ] Pengguna dapat mengetik bebas dan memilih beberapa gejala.
- [ ] Pengguna dapat memilih "Tidak tahu".
- [ ] Form tidak memaksa istilah teknis.
- [ ] Upload memiliki validasi dan feedback.

### Wawancara AI
- [ ] Pertanyaan mengikuti konteks sebelumnya.
- [ ] Jawaban dapat diedit.
- [ ] Pertanyaan tidak berulang tanpa alasan.
- [ ] Safety alert dapat menghentikan alur biasa.

### Hasil diagnosis
- [ ] Kesimpulan dibedakan dari hipotesis.
- [ ] Setiap hipotesis menunjukkan bukti dan pemeriksaan pembeda.
- [ ] Sumber teknis dapat dibuka.
- [ ] Informasi yang belum diketahui dinyatakan secara jelas.
- [ ] Tidak ada persentase keyakinan yang tidak tervalidasi.

### Visual
- [ ] Referensi teknis mempunyai sumber dan cakupan kendaraan.
- [ ] Ilustrasi AI memiliki label yang jelas.
- [ ] Gambar yang tidak cocok tidak ditampilkan sebagai gambar spesifik model.
- [ ] Zoom, pan, dan aksesibilitas dasar berfungsi.

### Repair guide
- [ ] Peralatan dan tingkat keterampilan jelas.
- [ ] Peringatan keselamatan muncul sebelum langkah berisiko.
- [ ] Spesifikasi teknis mempunyai sumber.
- [ ] Pengguna dapat mencatat hasil pemeriksaan.

### Responsif dan aksesibel
- [ ] Berfungsi mulai lebar 320 px.
- [ ] Tidak ada horizontal overflow yang tidak disengaja.
- [ ] Target sentuh minimal 44 × 44 px.
- [ ] Keyboard navigation berfungsi.
- [ ] Focus indicator terlihat.
- [ ] Reduced motion dihormati.
- [ ] Kontras teks memadai.

### State
- [ ] Loading, empty, error, partial, offline, dan retry tersedia.
- [ ] Draft tidak hilang ketika terjadi kegagalan jaringan.
- [ ] Tidak ada tombol mati atau aksi yang hanya dekoratif.

---

## 19. Pedoman Handoff untuk Developer

Sebelum implementasi:

1. Periksa framework, komponen, dan design system yang sudah ada.
2. Jangan mengganti stack hanya demi mengikuti contoh dalam dokumen ini.
3. Petakan route dan komponen yang sudah tersedia.
4. Buat token terpusat.
5. Bangun komponen dasar sebelum halaman kompleks.
6. Implementasikan satu alur diagnosis end-to-end sebelum memperluas semua halaman.
7. Gunakan data fixture yang secara eksplisit diberi label demo pada development.
8. Jangan menampilkan fixture sebagai hasil diagnosis pengguna nyata.
9. Uji tampilan mobile, tablet, dan desktop.
10. Jalankan accessibility checks dan E2E tests.

### Deliverable desain dan implementasi

- `design.md` — spesifikasi ini.
- Design tokens dalam CSS/theme configuration.
- Komponen dasar yang dapat digunakan lagi.
- Route dan layout utama.
- State map untuk proses diagnosis.
- UI untuk Owner Mode dan Mechanic Mode.
- Screenshot atau bukti pengujian pada ukuran layar utama.
- Checklist acceptance criteria yang menunjukkan PASS/PARTIAL/FAIL.

---

## 20. Keputusan Desain yang Tidak Bisa Dilanggar

1. Kendaraan harus dikonfirmasi sebelum analisis spesifik model.
2. Dugaan AI tidak boleh ditampilkan sebagai kerusakan terkonfirmasi.
3. Safety status harus lebih menonjol daripada rekomendasi perbaikan ketika ada bahaya.
4. Foto/diagram teknis harus memiliki sumber dan kecocokan yang jelas.
5. Visual generatif harus diberi label sebagai ilustrasi AI.
6. Spesifikasi teknis tidak boleh dibuat-barat.
7. Pengguna dapat melihat apa yang belum diketahui.
8. Hasil diagnosis dan pemeriksaan harus memiliki riwayat versi.
9. Owner Mode dan Mechanic Mode memakai standar keselamatan yang sama.
10. Tidak ada tombol, status, atau animasi yang menyatakan suatu proses berhasil jika backend belum mengonfirmasi keberhasilan.

---

**Arah akhir desain:** MotorAI harus terasa seperti asisten teknisi yang teliti dan mudah dipahami, bukan chatbot yang sekadar pandai berbicara. Setiap layar harus membantu pengguna mengambil langkah berikutnya dengan informasi yang cukup, sumber yang jelas, dan risiko yang terlihat.
