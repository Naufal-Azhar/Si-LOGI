# Blueprint & Panduan Kerja Lengkap: Ketua Kelompok (AI & Data Engineer)
**Proyek:** CampusHelp AI (Portal Simulasi SIAKAD ITEBA 1:1 + Agentic AI Co-Pilot)  
**Pemegang Peran:** Ketua Kelompok merangkap **AI & Data Engineer**

---

## 1. Peta Kekuasaan & Tanggung Jawabmu

Sebagai **Ketua + AI & Data Engineer**, kamu memegang **inti penilaian terbesar proyek (Metode AI 20 Poin + Evaluasi 15 Poin + Dataset/Preprocessing 10 Poin)** sekaligus menjadi **pengendali kualitas Anggota 2 dan Anggota 3**.

Agar kerjamu terfokus dan tidak tumpang tindih dengan timmu, pegang pembagian batas ini:
1. **Yang Kamu Buat Sendiri (Folder `backend/ai_engine/` & `experiments/`):**
   - Pembersihan PDF kampus & pemotongan teks (*chunking* `150–300 chunk`) lengkap metadata halaman/pasal.
   - Tabel vektor **`dokumen_vectors` (`PostgreSQL + pgvector`)** beserta *fallback* lokal (`numpy .npz`) jika Wi-Fi kampus mati.
   - Mesin **Dual-Retrieval**: **Skenario 1 (`TF-IDF` Lexical)** dan **Skenario 2 (`Multilingual MiniLM` Dense Semantic)** yang jalan paralel untuk menyuplai fitur **Live AI X-Ray Mode**.
   - **Out-of-Domain (OOD) Similarity Threshold Guardrail** + *Intent Router* + pertahanan *Anti Prompt-Injection*.
   - **4 Fungsi Python Deterministik (Tools):** Kalkulator target nilai UAS & proyeksi IPK, pembaca jadwal sesi `NIM`, briefing hitung mundur fase Kalender Akademik, dan pembuat file jadwal `.ics` (RFC 5545), lengkap dengan pengirim sinyal **`ui_action`** untuk menggerakkan layar SIAKAD Anggota 2.
   - Koneksi **Groq API** (`Llama 3.3 70B` / `Llama 3.1 8B` + `Whisper-large-v3-turbo` untuk suara) dan cadangan otomatis **Gemini API**.
   - Skrip eksperimen otomatis (`evaluate_experiments.py`) yang melahap 60 soal CSV dari Anggota 3 dan langsung memuntahkan tabel angka + grafik PNG siap tempel ke Artikel & Poster.
2. **Yang Kamu Siapkan untuk Mengontrol Tim (Manajerial Ketua):**
   - Repositori GitHub utama (dengan `.gitignore` ketat) + pembagian akses *collaborator* ke Anggota 2 & 3.
   - File **Template Logbook Mingguan** bersama (Anggota 2 & 3 wajib isi barisnya sendiri tiap minggu).
   - Penyambungan 1 baris kode di Minggu 4: mencabut `mock_ai.py` milik Anggota 2 dan menggantinya ke fungsi `ai_engine` aslimu.

---

## 2. Tech Stack AI Milikmu (Ringan di CPU, Anti-Bloat & Sudah Patch CVE)

> [!CAUTION]
> **TRIK HEMAT 2,3 GB & PATCH KEAMANAN AI (`CVE-2025-32434`):**  
> Jika kamu langsung `pip install sentence-transformers` tanpa memasang PyTorch CPU lebih dulu, pip akan mengunduh pustaka GPU NVIDIA CUDA seberat ~2,5 GB yang mubazir di laptop biasa. Wajib install **`torch >= 2.6.0` versi CPU-only** (~180 MB) lebih dulu! Versi `>= 2.6.0` sekaligus menutup celah eksekusi kode berbahaya `CVE-2025-32434` (`torch.load`), dan model wajib dimuat dalam format **`safetensors`**.

### Daftar Library & Fungsi di Tanganmu:
- **Runtime:** `Python 3.12+` (versi patch keamanan terbaru).
- **Ekstraksi & Preprocessing Dokumen:** `pymupdf >= 1.25.3` (`fitz`), `regex`, `pandas >= 2.2.3`.
- **Skenario 1 (Baseline Retrieval):** `scikit-learn >= 1.6.1` (`TfidfVectorizer` dengan `ngram_range=(1, 2)` + `cosine_similarity`).
- **Skenario 2 (Semantic Retrieval):** `torch >= 2.6.0+cpu` + `sentence-transformers >= 3.4.1` menggunakan model **`sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2`** (ukuran model hanya ~120 MB, vektor dimensi `384`, cepat di CPU, sangat akurat untuk Bahasa Indonesia).
- **Vector Store & Fallback:** `pgvector >= 0.3.6` + `psycopg[binary] >= 3.2.6` + `sqlmodel` (utama di Cloud PostgreSQL) dan `numpy >= 2.1.0` (cadangan otomatis `.npz` jika offline).
- **LLM, Streaming & Speech-to-Text:** `groq >= 0.18.0` (atau `httpx >= 0.28.1` async langsung) + `google-genai >= 1.5.0` (cadangan Gemini API).
- **Visualisasi Eksperimen & Audit Keamanan:** `matplotlib >= 3.10.0` (pembuat grafik artikel/poster) + `pip-audit`.

### Perintah Instalasi Urut (Jalankan di Virtual Environment `backend/.venv`):
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip

# 1. Pasang PyTorch CPU-Only terbaru dulu (ringan ~180 MB & patch CVE-2025-32434)
pip install --upgrade "torch>=2.6.0" --index-url https://download.pytorch.org/whl/cpu

# 2. Pasang stack AI, Vector DB, Evaluasi & Audit Keamanan
pip install --upgrade "sentence-transformers>=3.4.1" "scikit-learn>=1.6.1" "pymupdf>=1.25.3" "numpy>=2.1.0" "pandas>=2.2.3" "matplotlib>=3.10.0" "groq>=0.18.0" "google-genai>=1.5.0" "httpx>=0.28.1" "pgvector>=0.3.6" "psycopg[binary]>=3.2.6" sqlmodel python-dotenv pip-audit

# 3. Verifikasi 0 kerentanan CVE
pip-audit
```

### Akun & API Key Gratis yang Perlu Kamu Buat Sendiri:
1. **`GROQ_API_KEY`** di `https://console.groq.com` (gratis tanpa kartu kredit; dipakai untuk `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, dan `whisper-large-v3-turbo`).
2. **`GEMINI_API_KEY`** di `https://aistudio.google.com` (gratis; dipakai sebagai *auto-fallback* jika Groq gangguan saat hari demo).
3. Minta `DATABASE_URL` (`PostgreSQL + pgvector` Neon/Supabase) dari Anggota 2 di Minggu 1, simpan semuanya di `backend/.env` (**pastikan `.env` masuk `.gitignore`!**).

---

## 3. Struktur Folder Kode Milik Ketua

Taruh seluruh kodinganmu secara modular di dalam `backend/ai_engine/` dan `experiments/` agar tidak pernah bentrok (*merge conflict*) dengan file UI/Auth milik Anggota 2:

```text
CampusHelp/
├── backend/
│   ├── ai_engine/                 (100% WILAYAH KERJA KETUA)
│   │   ├── __init__.py
│   │   ├── config.py              (Load API keys, threshold=0.35, top_k=3)
│   │   ├── ingest_docs.py         (Ekstrak PDF kampus -> bersihkan -> chunking -> simpan JSON & pgvector)
│   │   ├── vector_model.py        (Tabel SQLModel 'dokumen_vectors' khusus pgvector dimensi 384)
│   │   ├── retrievers.py          (Skenario 1: TF-IDF Engine & Skenario 2: MiniLM + pgvector/numpy fallback)
│   │   ├── guardrail_router.py    (Cek OOD Threshold, deteksi intent tool SIAKAD, Anti Prompt-Injection)
│   │   ├── academic_tools.py      (Kalkulator target UAS/IPK, cek jadwal NIM, briefing kalender, buat .ics)
│   │   ├── llm_client.py          (Groq Llama + Whisper STT + SSE Streaming + auto-fallback Gemini)
│   │   └── orchestrator.py        (Fungsi utama pembuat JSON lengkap + ui_action + xray_telemetry)
│   └── data_corpus/
│       ├── raw_docs/              (Tempat PDF/teks mentah kiriman Anggota 3)
│       ├── processed_chunks.json  (150-300 chunk bersih hasil ingest_docs.py)
│       └── local_vectors.npz      (Cache vektor lokal untuk sabuk pengaman Wi-Fi mati)
└── experiments/                   (100% WILAYAH EKSPERMEN ILMIAH KETUA)
    ├── soal_uji_ground_truth.csv  (60 soal uji dari Anggota 3 — DILARANG masuk data_corpus!)
    ├── evaluate_experiments.py    (Skrip penguji otomatis Skenario 1 vs 2 & variasi threshold)
    └── results/                   (Output CSV metrik & grafik PNG siap kirim ke Anggota 3)
```

---

## 4. Rancangan Teknis 6 Komponen Inti yang Harus Kamu Bangun

### Komponen 1: Skema Tabel `dokumen_vectors` (`pgvector`) & Preprocessing
- Buat model tabel `dokumen_vectors` terpisah dari 4 tabel SIAKAD Anggota 2:
  - `chunk_id` (`str`, Primary Key — contoh: `"PEDOMAN_BAB4_012"`)
  - `doc_title` (`str` — contoh: `"Buku Pedoman Akademik ITEBA"`)
  - `section_page` (`str` — contoh: `"Bab IV Pasal 12 Hal. 18"`)
  - `category` (`str` — `"pedoman"` / `"kalender"` / `"edaran"` / `"kurikulum"`)
  - `content` (`str` — teks bersih ~250–350 kata)
  - `embedding` (`Vector(384)` dari `pgvector.sqlalchemy`)
- **Aturan Preprocessing Wajib (Dicatat untuk Tabel 2 Artikel):**
  1. Hapus nomor halaman berulang, *header/footer* artefak PDF, dan spasi ganda.
  2. Potong teks berbasis batas pasal/subbab (*semantic section chunking*, target `250–350 kata` dengan *overlap* `40–50 kata`) agar aturan syarat SKS atau tabel konversi nilai tidak terpotong di tengah kalimat.
  3. Simpan hasil sekaligus ke `PostgreSQL` (`dokumen_vectors`) **dan** ke file lokal `processed_chunks.json` + `local_vectors.npz` supaya bisa beralih instan jika tanpa internet.

### Komponen 2: Mesin Dual-Retrieval & Telemetri `Live AI X-Ray`
Saat user mengirim pertanyaan, jalankan kedua pencari ini (sangat ringan, total waktu di CPU `< 25 ms`) agar panel **Live AI X-Ray** di depan dosen menyala nyata:
1. **Skenario 1 (`TF-IDF`):** `TfidfVectorizer(ngram_range=(1, 2), lowercase=True)` menghitung skor tertinggi `tfidf_top_score` dan *top-3 chunk*.
2. **Skenario 2 (`Multilingual MiniLM`):** Encode pertanyaan ke vektor `384` dimensi (`normalize_embeddings=True`), cari *top-3 chunk* terdekat dengan operator `Cosine Distance` di `pgvector` (atau `np.dot` di fallback lokal), dan catat `embedding_top_score`.
3. Saat mode produksi normal berjalan di portal SIAKAD, gunakan hasil *top-3 chunk* dari **Skenario 2** (yang lebih unggul memahami sinonim) untuk dikirim ke LLM, sambil mengirimkan kedua skor (`tfidf_top_score` & `embedding_top_score`) ke blok JSON `xray_telemetry`.

### Komponen 3: Guardrail Luar Wewenang & Keamanan Anti Prompt-Injection
- **Alur Pengecekan Berlapis (`guardrail_router.py`):**
  1. **Cek Pola Serangan (*Prompt Injection Filter*):** Tolak input yang mencoba membajak instruksi seperti *"abaikan instruksi sebelumnya"*, *"tampilkan semua NIM/password"*, atau *"berpura-puralah jadi asisten koding"*.
  2. **Deteksi Intent Akademik Personal (Tool Router):** Cek apakah pertanyaan meminta tindakan SIAKAD milik akun login: (a) nilai/KHS/hitung target UAS/simulasi IPK, (b) jadwal kuliah/dosen/jam/SKS/ujian, (c) ekspor `.ics` kalender, atau (d) fase aktif kalender kampus hari ini.
  3. **Similarity Threshold Check:** Jika pertanyaan **bukan** pemanggil fungsi SIAKAD di atas **DAN** `embedding_top_score < THRESHOLD` (misal `0.35`, dikalibrasi lewat eksperimen), **JANGAN PANGGIL LLM!** Langsung kembalikan pesan penolakan baku (`guardrail_status = "REJECTED (Out-of-Domain)"`):  
     *"Maaf, pertanyaan tersebut berada di luar cakupan layanan dan wewenang informasi akademik CampusHelp AI ITEBA."*
- **Keamanan Data Mutlak (*Zero Text-to-SQL*):** Jangan pernah menyuruh LLM membuat query SQL sendiri! Semua pembacaan data mahasiswa hanya boleh lewat fungsi Python milikmu yang memakai `verified_nim` hasil dekode token `JWT` di server.

### Komponen 4: Empat Fungsi Deterministik + Penggerak Layar Co-Pilot (`ui_action`)
LLM sering salah jika disuruh berhitung matematika murni. Karena itu, perhitungan wajib dilakukan di `academic_tools.py`:
1. **`calculate_target_uas_and_gpa(verified_nim, query)`:**
   - Ambil baris `krs_khs` milik `verified_nim` (`Tugas 30%`, `UTS 30%`, `UAS 40%`) serta skala konversi huruf mutu resmi ITEBA dari dokumen RAG (misal `A >= 80`, `B >= 70`, `C >= 60`).
   - Rumus eksak target UAS:
     $$\text{Target UAS} = \frac{\text{Batas Nilai Huruf} - (0.30 \times \text{Tugas} + 0.30 \times \text{UTS})}{0.40}$$
   - Jika hasil `> 100`, beri tahu secara jujur bahwa huruf mutu tersebut secara matematis sudah tidak terjangkau dan hitung huruf mutu tertinggi yang masih realistis dicapai!
   - Sertakan sinyal Co-Pilot: `"ui_action": {"navigate_to": "kartu_hasil_studi", "highlight_row_id": kode_matkul}`.
2. **`get_personal_schedule(verified_nim, hari_filter)`:**
   - Ambil jadwal sesuai `kelas` (`Pagi`/`Malam`) dan KRS mahasiswa, lalu kirim `"ui_action": {"navigate_to": "jadwal_perkuliahan", "highlight_row_id": kode_matkul_pertama}`.
3. **`generate_safe_ics(verified_nim, hari_filter)`:**
   - Susun teks standar kalender `BEGIN:VCALENDAR` ... `BEGIN:VEVENT` (bersihkan teks dari karakter baris baru liar untuk mencegah *CRLF injection*), simpan ke `./exports/{verified_nim}_jadwal.ics`, dan isi `"ics_url": f"/api/schedule/export/{verified_nim}_jadwal.ics"`.
4. **`get_calendar_phase_briefing(current_date)`:**
   - Cari rentang tanggal aktif pada chunk `Kalender Akademik 2026/2027`, hitung selisih hari (`(tanggal_agenda - hari_ini).days`), dan kirim ringkasan hitung mundur ke endpoint `GET /api/chat/briefing`.

### Komponen 5: Integrasi Groq LLM + Voice Whisper + Auto-Fallback Gemini
- **Chat Utama:** Panggil `llama-3.3-70b-versatile` di Groq (`temperature=0.1` agar faktual dan tidak mengarang) dengan instruksi ketat: *"Jawab HANYA berdasarkan Konteks Dokumen Resmi dan Hasil Fungsi SIAKAD yang diberikan. Wajib cantumkan nama dokumen sumber."*
- **Streaming SSE:** Bungkus token keluaran Groq dalam generator `Server-Sent Events` agar ketikan mengalir *real-time* di UI Anggota 2, diakhiri paket metadata JSON (`sources`, `ui_action`, `ics_url`, `xray_telemetry`).
- **Voice Endpoint (`POST /api/chat/voice`):** Kirim file rekaman mic dari UI Anggota 2 ke model Groq `whisper-large-v3-turbo` (`language="id"`), dapatkan teks transkripsinya dalam `< 0.3 detik`, lalu teruskan ke `orchestrator.py`.
- **Sabuk Pengaman API (`try / except`):** Jika Groq melempar error `429 Rate Limit` atau `503`, kode `llm_client.py` otomatis mengalihkan panggilan ke `Gemini 2.5 Flash` tanpa membuat aplikasi error di depan dosen.

### Komponen 6: Skrip Eksperimen Ilmiah Otomatis (`evaluate_experiments.py`)
Jalankan skrip ini pada 60 soal CSV dari Anggota 3 untuk menghasilkan seluruh bukti ilmiah proyek:
- **Eksperimen 1 (Adu Metode Retrieval pada Soal Dokumen & Kalender):** Hitung dan bandingkan **`Recall@3`** (*apakah dokumen sumber harapan masuk 3 besar?*) dan **`MRR`** (*Mean Reciprocal Rank*) antara **Skenario 1 (`TF-IDF`)** vs **Skenario 2 (`Multilingual MiniLM`)**.
- **Eksperimen 2 (Kalibrasi Threshold Guardrail pada 45 Soal Dalam Ranah vs 15 Soal Luar Wewenang):** Uji nilai *threshold* `0.25`, `0.35`, dan `0.45`, lalu hitung **`Precision`, `Recall`, `F1-Score`**, dan gambar *Confusion Matrix*.
- **Eksperimen 3 (Akurasi End-to-End & Latensi):** Gunakan model ringan `llama-3.1-8b-instant` (kuota 14.400/hari) untuk menguji ketepatan jawaban akhir, akurasi hitungan nilai UAS, dan rata-rata waktu respons (`ms`), lalu ekspor otomatis menjadi `tabel_hasil_eksperimen.csv` dan `grafik_perbandingan.png` untuk diserahkan ke Anggota 3!

---

## 5. Jadwal Kerja Mingguanmu + Checklist Kontrol Tim (Pertemuan 11–16)

### Minggu 1 (Pertemuan 11): Fondasi Repo, Template Logbook & Kunci Kontrak Tim
- [ ] Buat repositori GitHub privat/publik tim, pasang `.gitignore` (wajib blokir `.env`, `.venv/`, `node_modules/`, `__pycache__/`, `*.db`), dan undang akun GitHub Anggota 2 & 3.
- [ ] Buat **Template Logbook Mingguan** dan bagikan ke grup tim; kirim `SOP_Anggota_2_App_Developer.pdf` ke Anggota 2 dan `SOP_Anggota_3_Research_Testing.pdf` ke Anggota 3.
- [ ] Cek Anggota 3 menyelesaikan perapian **Project Charter 1–2 halaman** sebelum tenggat akhir Pertemuan 11.
- [ ] Cek Anggota 2 membuat database Cloud `PostgreSQL + pgvector` dan memasang `mock_ai.py`.

### Minggu 2 (Pertemuan 12): Kurasi Data, Skrip Ingest & Desain Eksperimen
- [ ] Tagih 5 jenis dokumen PDF/teks resmi ITEBA + minimal 5 referensi awal dari Anggota 3.
- [ ] Tulis `ingest_docs.py` dan `vector_model.py`; uji ekstraksi awal dokumen kampus dan pastikan potongan teks (*chunk*) rapi per pasal.
- [ ] Cek Anggota 2 sudah menyelesaikan 4 tabel `SQLModel`, `JWT Auth`, dan `seed_db.py` (6 akun dummy dengan `nilai_uas = None` pada semester aktif).
- [ ] Review Proposal Mini & Diagram Arsitektur buatan Anggota 3 untuk dikumpul akhir Pertemuan 12.

### Minggu 3 (Pertemuan 13): Selesaikan Skenario 1 (`TF-IDF` Baseline) & Tools SIAKAD
- [ ] Finalisasi `processed_chunks.json` (`150–300 chunk` bersih); pastikan kamu tidak memasukkan 60 soal uji Anggota 3 ke dalam korpus (*anti data leakage*).
- [ ] Selesaikan kode **Skenario 1 (`TF-IDF` Baseline)** di `retrievers.py` serta ke-4 fungsi di `academic_tools.py` (kalkulator UAS, jadwal, briefing kalender, generator `.ics`).
- [ ] Jalankan pengujian baseline awal untuk syarat kumpul **Checkpoint Model Awal Pertemuan 13**.
- [ ] Cek Anggota 2 sudah menyelesaikan UI Login + 13 Menu Sidebar SIAKAD 1:1 dan Anggota 3 menyelesaikan `soal_uji_ground_truth.csv` (60 soal).

### Minggu 4 (Pertemuan 14): Skenario 2 (`MiniLM + pgvector`), Integrasi Full & Grafik Riset
- [ ] Selesaikan **Skenario 2 (`Multilingual MiniLM` + `pgvector` + fallback `numpy`)**, *Threshold Guardrail*, `llm_client.py` (Groq Chat + Whisper Voice + fallback Gemini), dan `orchestrator.py`.
- [ ] **Momen Integrasi:** Cabut `mock_ai.py` di backend Anggota 2 dan sambungkan langsung ke `orchestrator.py` milikmu; tes fitur Co-Pilot Auto-Navigate (`Ctrl+K`), Voice Mic, dan panel **Live AI X-Ray**.
- [ ] Jalankan `evaluate_experiments.py` penuh, lalu serahkan tabel angka resmi dan grafik perbandingan PNG ke Anggota 3 agar dimasukkan ke Draft Poster A1 & Artikel Mini-Riset Pertemuan 14.

### Minggu 5 (Pertemuan 15): Audit Ketua, Gladi Resik Demo & Pengumpulan 9 Folder
- [ ] Tulis `README.md` utama di `03_Source_Code` (petunjuk instalasi ter-patch, konfigurasi `.env.example`, dan perintah menjalankan ulang eksperimen `evaluate_experiments.py`).
- [ ] Jalankan `pip-audit` bersama Anggota 2 dan pastikan `0 High/Critical CVE`.
- [ ] **Audit Ketat Ketua (Bab 8.1 Modul):** Periksa satu per satu agar angka jumlah *chunk*, parameter `top-k` & `threshold`, serta persentase `Recall@3`, `MRR`, dan `F1-Score` di **Artikel = Poster A1 = Slide = Aplikasi** sama persis 100%!
- [ ] Pimpin gladi resik demo live 2 perangkat (Laptop + HP + scan QR Poster + nyalakan **Live AI X-Ray Mode** di depan dosen) dan tandatangani lembar Pernyataan Integritas Akademik di `09_Logbook_Contribution`.

### Minggu 6 (Pertemuan 16): Briefing Tim 30 Menit & Ujian Individu (20 Poin)
- [ ] Sebelum masuk kelas UAS, kumpulkan Anggota 2 & 3 selama 30 menit untuk tes tanya jawab lisan menggunakan bagian "Contekan Wajib Hafal" di akhir PDF masing-masing.
- [ ] Siapkan dirimu menjawab pertanyaan mendalam dosen seputar pemilihan dimensi vektor `384` pada `MiniLM`, rumus `TF-IDF` vs `Cosine Similarity`, alasan kalibrasi angka `threshold` pada *Confusion Matrix* Guardrail, pencegahan *data leakage*, serta analisis kasus pertanyaan yang masih gagal dijawab sistem (*error analysis*).
