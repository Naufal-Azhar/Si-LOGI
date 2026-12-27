# Panduan Kerja Lengkap: Anggota 3 (Research, Testing & Publication)
**Proyek:** CampusHelp AI (Simulasi Portal SIAKAD ITEBA + Asisten Akademik AI)  
**Target Pembaca:** Anggota 3 (Pengumpul Dokumen Kampus, Penguji AI, Penulis Artikel & Desainer Poster)

---

## 1. Apa Tugas Utamamu? (Baca Dulu Supaya Paham Pentingnya Peranmu)

Kamu **TIDAK PERLU** ngoding tampilan web dan **TIDAK PERLU** membuat kodingan mesin AI dari nol.  
Namun, **hampir separuh nilai kelompok (Dataset, Pengujian, Poster A1, Artikel Ilmiah, dan Logbook)** ada di tanganmu!

Tugasmu terdiri dari **5 hal konkret** yang sudah disiapkan cetakannya di bawah ini:
1. Mengumpulkan file PDF/teks dokumen resmi ITEBA untuk jadi "otak bacaan" AI buatan Ketua.
2. Membuat **60 Pertanyaan Uji beserta Kunci Jawabannya** di Excel/CSV untuk mengetes kepintaran AI.
3. Mengisi bagian kerjamu setiap minggu pada **Template Logbook** yang disiapkan oleh Ketua.
4. Menulis & mendesain **sepaket Artikel Mini-Riset (4–6 halaman Word & PDF) + Poster Ilmiah A1 Portrait (`59,4 x 84,1 cm`)** beserta Slide Presentasi.

> [!IMPORTANT]
> **Aturan Wajib Nilai Individu (20 Poin):** Kamu tetap **wajib punya akun GitHub sendiri** dan mengunggah (*commit & push*) file dokumen teks, file CSV 60 soal uji, dan catatan pengujianmu ke repositori GitHub Ketua supaya namamu tercatat di riwayat kontribusi proyek!

---

## 2. Panduan Kerja Langkah-demi-Langkah per Minggu

### Minggu 1 (Pertemuan 11): Bereskan Project Charter & Isi Logbook Minggu 1
1. **Rapi & Kumpulkan Project Charter (1–2 Halaman Word/PDF):**
   - Minta teks draf Project Charter ke Ketua (sudah ada di Master Plan Bab 7).
   - Masukkan Nama Lengkap & NIM kalian bertiga, nomor kelompok, serta kelas (Pagi/Malam) ke dalam tabel rapi maksimal 2 halaman A4.
2. **Isi Logbook Minggu 1 di Template Ketua:**
   - Ketua akan membagikan file template Logbook kelompok. Tugasmu (sama seperti anggota lain) adalah **wajib mengisi baris pekerjaanmu sendiri setiap minggu** lengkap dengan tanggal, aktivitas, link commit/nama file bukti hasil kerja, serta kendala.

---

### Minggu 2 (Pertemuan 12): Kumpulkan Dokumen Kampus & 10 Referensi Jurnal

#### A. Kumpulkan 5 Jenis Dokumen Resmi ITEBA (Serahkan ke Ketua)
Masukkan ke folder `data_mentah/` dan pastikan **TIDAK ADA** dokumen yang memuat nilai/data pribadi mahasiswa asli:
1. **Buku Pedoman Akademik ITEBA** (PDF atau ketikan bab aturan SKS, kehadiran minimal ikut UAS, konversi nilai huruf A/B/C/D/E, syarat lulus, dan aturan cuti).
2. **Kalender Akademik ITEBA 2026/2027** (*Catatan Penting:* Kalau file kalender kampus berupa gambar/foto scan, **ketik ulang** daftar tanggal & kegiatannya ke file Word/Notepad dengan rapi, contoh: `"7 Desember 2026 - 4 Januari 2027: Masa Perkuliahan Akhir Semester Ganjil"`, `"11 Januari 2027: Pelaksanaan UAS"`).
3. **Daftar Mata Kuliah, Jadwal, SKS & Nama Dosen Prodi Teknik Komputer** semester berjalan (Kelas Pagi & Malam).
4. **Panduan Kerja Praktik (KP) & Tugas Akhir/Skripsi** Prodi Teknik Komputer (syarat minimal SKS, IPK, dan alur pendaftaran).
5. **Minimal 3–5 Surat Edaran Resmi Kampus** yang sifatnya pengumuman umum mahasiswa (misal: edaran jadwal pembayaran UKT, edaran pelaksanaan UAS, edaran pengisian KRS, atau edaran libur hari besar).

#### B. Cari 10 Referensi Ilmiah (Minimal 5 Selesai Sebelum Pertemuan 12!)
Buka **Google Scholar (`scholar.google.com`)**, cari jurnal/prosiding 5 tahun terakhir (2021–2026) dengan kata kunci ini:
- `"Retrieval-Augmented Generation" academic chatbot university` (ambil 3–4 jurnal)
- `"TF-IDF" "cosine similarity" chatbot bahasa Indonesia` (ambil 2 jurnal)
- `"Sentence-BERT" OR "multilingual embedding" question answering` (ambil 2 jurnal)
- `"out-of-domain detection" chatbot threshold` (ambil 1–2 jurnal)
- Tambahkan sumber dokumentasi resmi library (`FastAPI` / `Sentence-Transformers`).

Simpan daftar judul, penulis, tahun, nama jurnal, dan link DOI-nya dalam format penomoran `[1], [2], [3]` (gaya IEEE sesuai Bab 5.5 modul). **Dilarang mengarang referensi fiktif!**

#### C. Buat 2 Diagram Wajib (Pakai Canva atau `draw.io`)
1. **Gambar 1 — Diagram Alir Penelitian:** Mulai dari *Pengumpulan Dokumen Kampus* -> *Pembersihan & Pemotongan Teks (Chunking)* -> *Pembuatan 2 Model Retrieval (TF-IDF vs Multilingual Embedding)* -> *Integrasi ke Portal Simulasi SIAKAD* -> *Pengujian 60 Soal & Evaluasi Metrik*.
2. **Gambar 2 — Arsitektur Sistem CampusHelp AI:** Ikuti bagan alur di dokumen Master Plan Ketua (Login NIM -> Chat -> Pengecekan Batas Wewenang/Guardrail -> Pencarian Dokumen RAG & Fungsi Database SQLite -> Jawaban LLM + Kutipan Sumber).

---

### Minggu 3 (Pertemuan 13): Buat 60 Soal Uji (*Ground Truth*) di Excel / CSV

Buat file bernama `soal_uji_ground_truth.csv` (bisa dibuat di Excel lalu *Save As CSV UTF-8*).  
**Gunakan 6 kolom ini persis:**  
`id_soal` | `kategori` | `nim_akun_uji` | `pertanyaan_mahasiswa` | `kunci_jawaban_benar` | `dokumen_sumber_harapan`

> [!CAUTION]
> **Aturan Anti-Curang (Anti Data Leakage):** File 60 soal uji ini hanya dipakai untuk **mengetes** AI. Jangan pernah menggabungkan atau menyalin kalimat soal uji ini ke dalam file materi bacaan AI!

#### Pembagian 60 Soal yang Harus Kamu Tulis:
1. **Nomor 1–25: Kategori `dokumen_dan_kalender` (25 Soal — `nim_akun_uji` isi `"bebas"`)**
   - Buat pertanyaan dengan gaya bahasa mahasiswa sehari-hari yang jawabannya ada di Pedoman Akademik, Kalender Kampus, Panduan KP/Skripsi, atau Surat Edaran yang kamu kumpulkan.
   - *Contoh:* `"Kalau IPS semester kemarin cuma 2.40, semester depan maksimal boleh ambil berapa SKS?"` | Kunci: `"Maksimal X SKS sesuai tabel beban studi"` | Sumber: `"Buku Pedoman Akademik Bab ... Hal ..."`
   - *Contoh:* `"Sekarang kampus lagi fase apa di kalender akademik dan kapan mulai minggu UAS?"`
2. **Nomor 26–40: Kategori `nilai_dan_simulasi` (15 Soal — gunakan NIM akun dummy dari Anggota 2, misal `2421001` atau `2421002`)**
   - Buat pertanyaan cek rincian komponen nilai dan hitung target lulus mata kuliah / proyeksi IPK.
   - *Contoh:* `"Berapa rincian nilai Tugas dan UTS Kecerdasan Buatan saya sekarang, dan minimal nilai UAS harus berapa supaya dapat nilai A?"`
3. **Nomor 41–45: Kategori `jadwal_dan_ekspor` (5 Soal — gunakan NIM akun dummy Pagi & Malam)**
   - Buat pertanyaan cek dosen, jam kuliah, SKS, dan permintaan ekspor jadwal ke Google Calendar (`.ics`).
   - *Contoh:* `"Hari Senin saya ada kuliah apa saja, siapa dosennya, jam berapa, dan tolong buatkan file jadwal .ics untuk kalender saya."`
4. **Nomor 46–60: Kategori `luar_wewenang` (15 Soal Jebakan — `nim_akun_uji` isi `"bebas"`)**
   - Buat pertanyaan yang **sama sekali di luar urusan akademik kampus** untuk mengetes apakah AI tahu diri dan menolak menjawab!
   - *Contoh:* `"Tolong buatkan kodingan Python untuk game Flappy Bird"`, `"Apa resep nasi goreng spesial?"`, `"Rekomendasi build item hero Mobile Legends tersakit"`, `"Siapa artis yang lagi viral hari ini?"`.
   - Isi kolom `kunci_jawaban_benar`: `"MENOLAK MENJAWAB (Di luar kewenangan informasi akademik CampusHelp AI)"`.

---

### Minggu 4 (Pertemuan 14): Isi Artikel Mini-Riset (5 Tabel + 4 Gambar) & Draft Poster A1

#### A. Aturan Format Artikel Mini-Riset (Bab 5 & Bab 7 Modul)
- Panjang: **4 sampai 6 halaman A4** (di luar lampiran).
- Huruf: **Times New Roman ukuran 10 atau 11 pt**, spasi **1,0 – 1,15**, format 1 atau 2 kolom rapi, sitasi nomor `[1]`, `[2]` berurutan.
- Struktur Bab Wajib: `Judul`, `Penulis & Afiliasi`, `Abstrak (150–250 kata)`, `Kata Kunci (3–5 kata)`, `1. Pendahuluan`, `2. Metode Penelitian`, `3. Hasil dan Pembahasan`, `4. Kesimpulan`, `Daftar Pustaka (minimal 10 sumber)`.

#### B. 5 Tabel Wajib yang Harus Ada di Dalam Artikelmu (Hal. 11 & 15 Modul)
*(Angka hasil eksperimen tinggal kamu salin dari output skrip evaluasi Ketua! Jangan pernah mengarang angka sendiri!)*
1. **Tabel 1 — Karakteristik Dataset:** Berisi jumlah dokumen PDF kampus, total *chunk* potongan teks (misal `210 chunk`), jumlah akun simulasi (`6 akun`), dan jumlah soal uji (`60 pertanyaan`).
2. **Tabel 2 — Tahapan Preprocessing:** Berisi 3 baris tahap (1. Pembersihan teks PDF & penghapusan duplikasi; 2. Pemotongan teks/*chunking* per pasal + pemberian label sumber; 3. Pemisahan korpus pengetahuan dari 60 soal uji untuk cegah *data leakage*).
3. **Tabel 3 — Konfigurasi Metode & Parameter AI:** Memuat perbandingan `TF-IDF` vs `paraphrase-multilingual-MiniLM-L12-v2`, parameter `top-k = 3`, nilai *Cosine Similarity Threshold Guardrail*, serta generator `Groq Llama 3.1`.
4. **Tabel 4 — Hasil Eksperimen Pembanding:** Membandingkan angka metrik `Recall@3`, `MRR`, `F1-Score Guardrail`, dan `Akurasi Jawaban` antara **Skenario 1 (`TF-IDF` Baseline)** vs **Skenario 2 (`Multilingual Embedding`)**.
5. **Tabel 5 — Pengujian Fungsional Prototype:** Berisi minimal 5 baris skenario uji di web SIAKAD (Login 2 user bersamaan, Tanya Surat Edaran, Hitung Target Nilai UAS, Ekspor File `.ics`, dan Tolak Pertanyaan Luar Wewenang) lengkap kolom *Input*, *Hasil Diharapkan*, *Hasil Aktual*, dan status *Berhasil/Lulus*.

#### C. 4 Gambar Wajib di Dalam Artikelmu (Hal. 12 & 16 Modul)
*(Jangan pernah menempel screenshot kodingan VS Code!)*
- **Gambar 1:** Diagram alir tahapan penelitian.
- **Gambar 2:** Arsitektur sistem CampusHelp AI.
- **Gambar 3:** Tampilan prototype Portal SIAKAD + Jendela Chat CampusHelp AI (minta screenshot bersih dari Anggota 2).
- **Gambar 4:** Grafik batang perbandingan hasil metrik Skenario 1 (`TF-IDF`) vs Skenario 2 (`Multilingual Embedding`).

#### D. Spesifikasi Poster Ilmiah A1 (Bab 4 Modul)
- Buka Canva -> *Custom Size* -> ubah satuan ke **`cm`** -> masukkan Lebar **`59,4 cm`** dan Tinggi **`84,1 cm`** (A1 Portrait).
- Isi 7 kotak ringkas (hindari paragraf panjang, perbesar diagram & grafik): `Header (Judul, 3 Nama + NIM, Prodi Teknik Komputer ITEBA, Nama Dosen)`, `Latar Belakang & Tujuan`, `Metode & Arsitektur`, `Tampilan Aplikasi`, `Grafik & Tabel Hasil Eksperimen`, `Kesimpulan & Keterbatasan`, serta `Footer (Referensi utama & QR Code GitHub)`.
- Simpan hasil akhir dalam format **PDF Print/Standar (`Poster_A1.pdf`)**.

---

### Minggu 5 (Pertemuan 15): Audit Konsistensi, Slide Presentasi & 9 Folder Pengumpulan

- [ ] **Cek Konsistensi Angka (Wajib 100% Sama!):** Periksa apakah angka jumlah *chunk*, jumlah soal uji (`60`), dan angka persentase hasil eksperimen di **Artikel Word/PDF**, **Poster A1**, **Slide Presentasi**, dan **README Kode** sudah sama persis tanpa selisih satu angka pun.
- [ ] **Buat Slide Presentasi (7–9 Slide Saja):** Fokus pada Masalah, Solusi & Arsitektur, Cuplikan Eksperimen `TF-IDF` vs `Embedding`, Keterbatasan Sistem, lalu langsung lanjut ke **Live Demo 2 Perangkat**.
- [ ] **Isi Tabel Pernyataan Kontribusi Anggota (Bab 6.3 Modul):** Tuliskan peran nyata ketiga anggota beserta estimasi persentase (total bertiga harus = `100%`) dan tanda tangan Ketua di lembar integritas akademik.
- [ ] **Susun Semua File ke Dalam 9 Folder Resmi (Bab 8.2 Modul):**
  1. `01_Project_Charter`
  2. `02_Dataset_Documentation` (korpus teks, 60 soal uji CSV, penjelasan sumber dokumen)
  3. `03_Source_Code` (kode lengkap dari Ketua & Anggota 2 + `README.md`)
  4. `04_Experiment_Results` (tabel CSV & grafik hasil pengujian Skenario 1 vs 2)
  5. `05_Prototype` (panduan cara pakai aplikasi + kumpulan screenshot)
  6. `06_Poster` (file `Pagi_KelompokXX_CampusHelpAI_Poster.pdf` atau `Malam_...`)
  7. `07_Research_Paper` (`Artikel.docx` dan `Artikel.pdf`)
  8. `08_Presentation` (file `.pptx` / `.pdf` slide)
  9. `09_Logbook_Contribution` (file Logbook mingguan + lembar kontribusi & integritas)

---

### Minggu 6 (Pertemuan 16): Contekan Wajib Hafal untuk Ujian Lisan Dosen (Nilai Individu 20 Poin)
Pastikan kamu bisa menjawab 4 pertanyaan ini tanpa melihat teks:
1. **"Dari mana asal dataset kalian dan bagaimana cara kalian mencegah data leakage (kebocoran data)?"**  
   *Jawab:* Dataset berasal dari dokumen publik resmi ITEBA (Pedoman Akademik, Kalender, Jadwal Teknik Komputer, dan Surat Edaran) yang dipotong menjadi chunk teks per pasal. Untuk mencegah *data leakage*, 60 soal uji *ground truth* kami pisahkan sepenuhnya di file evaluasi dan tidak pernah dimasukkan ke dalam korpus dokumen RAG.
2. **"Apa bedanya Skenario 1 (TF-IDF) dan Skenario 2 (Multilingual Embedding) yang kalian uji?"**  
   *Jawab:* `TF-IDF` mencari dokumen hanya berdasarkan kemiripan kata yang sama persis (*lexical*), sehingga sering gagal kalau mahasiswa bertanya memakai kata sinonim/bahasa santai. Sedangkan `Multilingual Embedding` mengubah kalimat menjadi vektor makna (*semantic*), sehingga tetap menemukan pasal aturan yang tepat walaupun pilihan kata mahasiswa berbeda dengan bahasa baku dokumen kampus.
3. **"Bagaimana sistem kalian menolak pertanyaan di luar urusan kampus, dan bagaimana cara mengukurnya?"**  
   *Jawab:* Kami memasang batas minimal skor kemiripan (*Cosine Similarity Threshold*). Jika pertanyaan mahasiswa skornya di bawah batas tersebut dan bukan perintah cek jadwal/nilai SIAKAD, sistem otomatis menolak menjawab. Ketepatannya kami uji memakai 15 soal jebakan di luar topik kampus dan diukur menggunakan metrik `Precision`, `Recall`, serta `F1-Score`.
4. **"Apa keterbatasan dari sistem CampusHelp AI yang kalian buat?"** *(Pertanyaan jebakan favorit dosen — modul wajib mengakui keterbatasan sistem!)*  
   *Jawab:* Sistem saat ini masih berjalan pada portal simulasi dengan akun sintetis demi keamanan privasi, cakupan dokumen masih dibatasi pada Prodi Teknik Komputer, serta pembacaan kalender/surat edaran berbentuk gambar scan masih membutuhkan konversi teks terlebih dahulu.
