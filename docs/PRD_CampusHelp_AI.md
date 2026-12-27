# Product Requirements Document (PRD) — CampusHelp AI

> **Sumber Acuan Tunggal:** `SOP_Ketua_AI_Data_Engineer.pdf` (ITEBA AI Project Challenge 2026 — Program Studi Teknik Komputer, Institut Teknologi Batam)
> **Status:** Draft v1.0 (Berbasis SOP Ketua — siap diselaraskan dengan kontrak Anggota 2 & Anggota 3)
> **Keterangan Label:** Pernyataan tanpa penanda berasal langsung dari SOP. Item yang merupakan hasil brainstorming/usulan diberi label **`[Usulan]`** atau **`[Asumsi]`** agar batas antara fakta SOP dan rancangan tambahan tetap tegas.

---

## 1. Ringkasan Eksekutif

**CampusHelp AI** adalah **Portal Simulasi SIAKAD ITEBA 1:1 + Agentic AI Co-Pilot** yang menggabungkan:
1. Retrieval-Augmented Generation (RAG) **Dual-Retrieval** (`TF-IDF` vs `Multilingual MiniLM` + `pgvector` dengan fallback lokal `numpy .npz`) untuk dokumen resmi kampus.
2. **Guardrail keamanan berlapis** (Anti Prompt-Injection, OOD Similarity Threshold, dan prinsip *Zero Text-to-SQL*).
3. **4 Fungsi Python Deterministik (Tools)** untuk perhitungan akademik eksak dan aksi penggerak antarmuka (`ui_action`).
4. **Live AI X-Ray Mode** untuk transparansi skor *retrieval* secara *real-time* saat demo dan pengujian dosen.
5. **Pipeline Evaluasi Ilmiah Otomatis** pada 60 soal *ground truth* untuk menghasilkan angka metrik tunggal yang konsisten di Artikel, Poster, Slide, dan Aplikasi.

### Konteks Penilaian & Tanggung Jawab Ketua
Ketua Kelompok bertindak sebagai **AI & Data Engineer + Koordinator Tim** dan memegang bobot nilai inti sebesar **45 Poin**:
- **Metode AI:** 20 Poin
- **Evaluasi:** 15 Poin
- **Dataset/Preprocessing:** 10 Poin

---

## 2. Tujuan Produk & Ruang Lingkup

### 2.1 Tujuan Utama
1. Memberikan asisten akademik berbasis AI yang akurat, berbasis dokumen resmi ITEBA, dan bebas halusinasi pada perhitungan nilai maupun data pribadi mahasiswa.
2. Membandingkan secara ilmiah performa *lexical retrieval* (`TF-IDF`) vs *semantic retrieval* (`paraphrase-multilingual-MiniLM-L12-v2`) secara terukur dan *live*.
3. Menjamin keamanan akses data mahasiswa tanpa mengizinkan LLM menulis query SQL (*Zero Text-to-SQL*).
4. Menjamin kesiapan demo *live* di perangkat ringan (CPU-only, hemat disk/RAM ~2,3 GB) dan tahan gangguan Wi-Fi kampus maupun *rate limit* API LLM.

### 2.2 Batas Wilayah Kerja & Dependensi Tim

| Peran | Wilayah Kerja (In-Scope) | Dependensi / Serah Terima |
| :--- | :--- | :--- |
| **Ketua (AI & Data Engineer + Koordinator)** | `backend/ai_engine/`, `backend/data_corpus/`, `experiments/`, repo GitHub + `.gitignore` ketat, Template Logbook Mingguan, kawal Project Charter 1–2 halaman, integrasi akhir Minggu 4, audit konsistensi 100%, `README.md`, `.env.example`, briefing UAS 30 menit | Menerima 5 jenis dokumen resmi & 60 soal CSV dari Anggota 3; menerima `DATABASE_URL` Cloud PostgreSQL + `pgvector`, 4 tabel SQLModel, JWT Auth, 6 akun dummy dari Anggota 2 |
| **Anggota 2 (Dependensi Sistem Web & DB)** | Cloud PostgreSQL + `pgvector`, 4 tabel SQLModel SIAKAD, JWT Auth, 6 akun dummy (`nilai_uas = None` pada matkul aktif), `mock_ai.py`, UI Login + 13 Menu Sidebar, integrasi Co-Pilot Auto-Navigate, Voice Mic, panel Live AI X-Ray | Menyediakan kontrak 4 tabel SIAKAD & mengganti 1 baris import `mock_ai.py` → `orchestrator.py` pada Minggu 4 |
| **Anggota 3 (Dependensi Korpus, QA & Publikasi)** | 5 jenis dokumen resmi ITEBA (PDF/teks mentah), `soal_uji_ground_truth.csv` (60 soal uji), Proposal Mini, 5+ referensi jurnal awal, diagram arsitektur, Draft Poster & Artikel | Menerima `tabel_eksperimen.csv` + grafik `.png` resmi dari `evaluate_experiments.py` pada Minggu 4 |

### 2.3 Out-of-Scope (Di Luar Cakupan SOP Ketua)
- Pelatihan ulang / *fine-tuning* LLM atau model embedding.
- Eksekusi query SQL dinamis oleh LLM (*Text-to-SQL* dilarang secara eksplisit).
- Dukungan GPU/CUDA lokal (diwajibkan PyTorch CPU-only).
- Pemasukan 60 soal uji evaluasi ke dalam `data_corpus/`.
- Pengembangan detail desain visual 13 Menu Sidebar dan implementasi JWT Auth internal (merupakan ranah Anggota 2).

---

## 3. Aktor & Persona

1. **Mahasiswa (6 Akun Dummy SIAKAD)** — Mengakses informasi akademik, menghitung target nilai UAS & proyeksi IPK, mengecek jadwal sesuai kelas (`Pagi`/`Malam`), mengunduh file `.ics`, dan menerima *briefing* hitung mundur Kalender Akademik melalui chat teks maupun suara.
2. **Dosen Penguji / Penilai** — Menguji aplikasi saat demo *live* 2 perangkat + scan QR Poster, memeriksa perbandingan skor `TF-IDF` vs `MiniLM` pada panel **Live AI X-Ray Mode**, menguji ketahanan guardrail terhadap pertanyaan di luar domain dan *prompt injection*, serta memvalidasi konsistensi angka metrik.
3. **Ketua (AI & Data Engineer)** — Mengelola ingestion korpus, dual-retrieval, guardrail, tools deterministik, orchestrator, evaluasi eksperimen, audit CVE, dan audit konsistensi 100%.
4. **Anggota 2 & Anggota 3** — Konsumen kontrak JSON (`orchestrator.py`) dan konsumen output evaluasi (`tabel_eksperimen.csv` & grafik `.png`).

---

## 4. Hasil Brainstorming: Desain Kritis, Risiko & Edge Cases

Bagian ini memetakan titik kritis dan kasus tepi yang muncul dari SOP Ketua agar tim dapat memutuskannya sejak dini:

| Area | Risiko / Kasus Tepi | Strategi Mitigasi (`[Usulan]`) |
| :--- | :--- | :--- |
| **Dual-Retrieval & Latensi** | Target `< 25 ms` total di CPU untuk `TF-IDF` + `MiniLM` + query `pgvector` berisiko terlampaui oleh latensi jaringan ke Cloud PostgreSQL atau *encoding* kalimat panjang. | Pra-muat model `MiniLM` & matriks `TF-IDF` saat startup (*singleton*), batasi panjang query, ukur terpisah `encode_ms`, `db_ms`, `tfidf_ms`, dan otomatis gunakan indeks `local_vectors.npz` bila timeout jaringan terjadi. |
| **Fallback Offline (`.npz`)** | SOP menyebut `.npz` sebagai cache vektor lokal saat Wi-Fi kampus mati, namun file `.npz` hanya menyimpan vektor numerik & ID. | Simpan pasangan `chunk_id` di `.npz` dan baca teks/metadata lengkap dari `processed_chunks.json` saat `pgvector` tidak dapat dihubungi. |
| **Skema 4 Tabel SIAKAD** | SOP Ketua hanya menyebut nama `krs_khs`, kolom `nim`, `kode_matkul`, `nilai_uas`, dan kelas `Pagi`/`Malam`. Detail tabel lain tidak tertulis di SOP Ketua. | Kunci kontrak schema bersama Anggota 2 di Minggu 1 (lihat usulan struktur pada dokumen ERD) agar `academic_tools.py` tidak gagal integrasi di Minggu 4. |
| **Intent Router vs Guardrail OOD** | Pertanyaan pemanggil tool akademik seperti *"berapa target UAS algoritma?"* atau *"unduh jadwal saya"* bisa memiliki skor kemiripan dokumen rendah (`< 0.35`). | Jalankan urutan wajib: (1) Filter *Prompt Injection*, (2) Deteksi Intent Tool SIAKAD, (3) Jika bukan intent tool DAN `embedding_top_score < THRESHOLD`, barulah tolak `REJECTED Out-of-Domain` tanpa memanggil LLM. |
| **False Positive Anti Prompt-Injection** | Filter kata kunci naif (misal memblokir kata `"NIM"`) dapat menolak pertanyaan sah mahasiswa (*"bagaimana cek NIM saya?"*). | Gunakan pola frasa/regex yang terarah pada niat pembajakan (*"abaikan instruksi sebelumnya"*, *"tampilkan semua NIM"*, upaya lintas akun/SQL) dan uji dengan kasus uji *benign* vs *malicious*. |
| **Skala Huruf Mutu dari RAG** | Tool kalkulator nilai membutuhkan *Batas Nilai Huruf* dari RAG. Jika teks RAG gagal diparsing menjadi angka batas, rumus eksak bisa gagal. | Sediakan parser terstruktur dari chunk panduan nilai (dan konfirmasi nilai ambang batas bersama Anggota 3 setelah 5 dokumen resmi masuk). Catat sumber pasal yang dipakai. |
| **Edge Case Target UAS** | SOP menetapkan: jika `Target UAS > 100`, nyatakan tidak terjangkau dan sarankan huruf mutu tertinggi yang realistis. Bagaimana jika `Target UAS <= 0`? | `[Usulan]` Tangani juga kasus `Target UAS <= 0`: nyatakan nilai huruf tersebut sudah aman secara matematis bahkan dengan UAS minimal 0 (jika tidak ada syarat kehadiran/minimal UAS khusus di dokumen). |
| **Keamanan File `.ics`** | Risiko CRLF injection (`\r`, `\n`) dan *path traversal* melalui `{nim}`, serta akses file jadwal mahasiswa lain. | Bersihkan `\r\n` (sesuai SOP), validasi karakter `nim` hanya alfanumerik (sesuai `verified_jwt_nim`), dan lindungi endpoint unduhan `.ics` dengan verifikasi JWT pemilik `nim`. |
| **Briefing Kalender Akademik** | SOP tidak merinci zona waktu dan format rentang tanggal pada chunk Kalender Akademik. | `[Usulan]` Gunakan zona waktu `Asia/Jakarta` (WIB — lokasi Batam/ITEBA), normalisasi rentang tanggal saat *preprocessing*/ekstraksi terstruktur, dan tampilkan pesan aman jika belum ada agenda mendatang. |
| **Voice STT (`whisper-large-v3-turbo`)** | Audio kosong, format tidak didukung, atau ukuran file berlebih dapat memicu error API atau transkrip kotor yang memicu guardrail. | `[Usulan]` Validasi MIME/ukuran file audio sebelum dikirim ke Groq Whisper, tangani transkrip kosong dengan respons klarifikasi, lalu teruskan transkrip valid ke `orchestrator.py` agar tetap melalui guardrail yang sama. |
| **Rate Limit pada Evaluasi** | Menjalankan 60 soal CSV × variasi threshold (`0.25` / `0.35` / `0.45`) + evaluasi akurasi `llama-3.1-8b-instant` berisiko terkena HTTP `429` dari Groq. | Cache hasil retrieval & embedding 60 soal per skenario (deterministik), pisahkan evaluasi retrieval/guardrail (lokal, tanpa LLM) dari evaluasi jawaban (`llama-3.1-8b-instant` dengan *retry/backoff* dan pencatatan latensi murni per request). |
| **Data Leakage Evaluasi** | Jika salah satu dari 60 soal uji masuk ke `data_corpus/`, skor `Recall@3` dan `MRR` menjadi tidak valid. | Tambahkan pengecekan otomatis/checksum di skrip preprocessing atau eksperimen untuk memastikan `soal_uji_ground_truth.csv` steril dan tidak pernah ikut di-chunk. |
| **Audit Konsistensi 100%** | Angka di Artikel, Poster, Slide, dan Aplikasi bisa meleset bila eksperimen dijalankan ulang tanpa mengunci versi file. | Jadikan `experiments/results/tabel_eksperimen.csv` hasil *run* resmi final sebagai *Single Source of Truth* untuk seluruh materi publikasi & demo. |

---

## 5. Kebutuhan Fungsional (Functional Requirements)

### Modul 1 — Ingestion, Preprocessing & Vector Store (`ingest_docs.py`, `vector_model.py`)
- **FR-01 (Ekstraksi & Pembersihan Dokumen):** Sistem wajib mengekstrak PDF/teks mentah dari 5 jenis dokumen resmi ITEBA di `backend/data_corpus/raw_docs/`, membersihkan *header/footer* PDF dan spasi ganda.
- **FR-02 (Chunking Per Pasal/Subbab):** Sistem wajib memotong teks menjadi **`150–300` chunk** dengan ukuran **`250–350` kata** dan overlap **`40–50` kata**, lengkap dengan metadata `chunk_id`, `doc_title`, `section_page`, `category`, dan `content`.
- **FR-03 (Dual Storage & Fallback):** Sistem wajib menyimpan output ke `backend/data_corpus/processed_chunks.json`, menyimpan embedding dimensi **384** ke tabel PostgreSQL `dokumen_vectors` (`pgvector`), dan membuat cache lokal `backend/data_corpus/local_vectors.npz` secara serentak.
- **FR-04 (Sterilitas Data Uji):** `experiments/soal_uji_ground_truth.csv` (60 soal) **dilarang keras** masuk ke `data_corpus/`.

### Modul 2 — Mesin Dual-Retrieval & Live AI X-Ray (`retrievers.py`)
- **FR-05 (Eksekusi Paralel Dual-Retrieval):** Setiap query wajib menjalankan:
  - **Skenario 1:** `TfidfVectorizer(ngram_range=(1, 2))` → menghasilkan `tfidf_top_score`.
  - **Skenario 2:** `paraphrase-multilingual-MiniLM-L12-v2` (format aman `safetensors`, dimensi 384) pada `pgvector` (atau fallback otomatis `local_vectors.npz`) → menghasilkan `embedding_top_score`.
- **FR-06 (Konteks Top-K):** Sistem wajib mengambil **`TOP_K=3`** chunk teratas dari **Skenario 2** untuk konteks jawaban LLM.
- **FR-07 (Telemetri X-Ray):** Sistem wajib menyertakan `tfidf_top_score`, `embedding_top_score`, dan metadata sumber/skor relevan ke objek `xray_telemetry` untuk panel **Live AI X-Ray Mode**.

### Modul 3 — Guardrail & Zero Text-to-SQL (`guardrail_router.py`)
- **FR-08 (Anti Prompt-Injection):** Sistem wajib mendeteksi dan memblokir upaya pembajakan instruksi (contoh: `"abaikan instruksi sebelumnya"`, `"tampilkan semua NIM"`).
- **FR-09 (Intent Router & OOD Threshold):** Jika pertanyaan **bukan** pemanggil fungsi akademik SIAKAD **dan** `embedding_top_score < THRESHOLD` (default `0.35`), sistem **dilarang memanggil LLM** dan wajib mengembalikan penolakan baku (`REJECTED Out-of-Domain`).
- **FR-10 (Zero Text-to-SQL):** LLM dilarang menulis query SQL. Seluruh akses data pribadi mahasiswa wajib memakai parameter terikat Python `WHERE nim = verified_jwt_nim`.

### Modul 4 — 4 Fungsi Python Deterministik & Sinyal UI (`academic_tools.py`)
- **FR-11 (Kalkulator Komponen Nilai & Proyeksi IPK):** Menghitung target nilai UAS eksak memakai data `krs_khs` milik akun login dan skala huruf mutu dari RAG. Jika `target > 100`, nyatakan tidak terjangkau secara matematis dan sarankan huruf mutu tertinggi yang realistis. Kirim sinyal:
  ```json
  { "navigate_to": "kartu_hasil_studi", "highlight_row_id": "<kode_matkul>" }
  ```
- **FR-12 (Cek Jadwal & Dosen Personal):** Menarik jadwal sesuai kelas `Pagi` atau `Malam` milik akun login dan mengirim sinyal:
  ```json
  { "navigate_to": "jadwal_perkuliahan", ... }
  ```
- **FR-13 (Generator File `.ics` Aman):** Menyusun format standar `VCALENDAR` / `VEVENT`, membersihkan karakter newline liar (*anti-CRLF injection*), menyimpan file ke `./exports/{nim}_jadwal.ics`, dan mengembalikan `ics_url`.
- **FR-14 (Briefing Hitung Mundur Kalender):** Menghitung selisih hari dari tanggal hari ini terhadap rentang agenda pada chunk Kalender Akademik untuk endpoint `GET /api/chat/briefing`.

### Modul 5 — Klien LLM, Voice STT & Auto-Fallback (`llm_client.py`)
- **FR-15 (Chat Utama SSE Streaming):** Menggunakan **`llama-3.3-70b-versatile`** (`temperature=0.1`) melalui Groq API dengan **SSE Streaming**.
- **FR-16 (Voice Speech-to-Text):** Endpoint **`POST /api/chat/voice`** menerima rekaman suara dan mentranskripsi memakai **`whisper-large-v3-turbo`** (`language="id"`), lalu meneruskannya ke pipeline orchestrator.
- **FR-17 (Auto-Fallback Rate Limit):** Membungkus panggilan Groq dengan `try`/`except`. Bila terjadi *rate limit* / gangguan layanan (**HTTP `429` / `503`**), sistem otomatis beralih ke **`Gemini 2.5 Flash`**.

### Modul 6 — Orchestrator & Kontrak Integrasi (`orchestrator.py`)
- **FR-18 (Kontrak Tunggal Pengganti `mock_ai.py`):** `orchestrator.py` harus mengekspor antarmuka yang kompatibel dengan `mock_ai.py` milik Anggota 2 sehingga integrasi Minggu 4 cukup mengganti **1 baris import**.
- **FR-19 (Kontrak JSON Lengkap):** Menghasilkan output terstruktur berisi jawaban, status guardrail/routing, `ui_action`, `xray_telemetry`, dan `ics_url` (bila relevan).

### Modul 7 — Evaluasi Ilmiah Otomatis (`evaluate_experiments.py`)
- **FR-20 (Benchmark 60 Soal Ground Truth):** Menguji `experiments/soal_uji_ground_truth.csv` secara otomatis untuk menghitung:
  1. **`Recall@3`** & **`MRR`** — Skenario 1 (`TF-IDF`) vs Skenario 2 (`MiniLM`).
  2. **`Precision`**, **`Recall`**, **`F1-Score`**, & **`Confusion Matrix`** Guardrail pada variasi threshold **`0.25` / `0.35` / `0.45`**.
  3. **Akurasi Jawaban** & **Latensi (`ms`)** menggunakan **`llama-3.1-8b-instant`**.
- **FR-21 (Ekspor Artefak Publikasi):** Mengekspor otomatis hasil ke `experiments/results/tabel_eksperimen.csv` dan grafik **`matplotlib` (`.png`)** siap pakai untuk Poster & Artikel Anggota 3.

---

## 6. Rumus & Logika Bisnis Deterministik

### 6.1 Rumus Target UAS
$$
\text{Target UAS} = \frac{\text{Batas Nilai Huruf} - (0.30 \times \text{Nilai Tugas} + 0.30 \times \text{Nilai UTS})}{0.40}
$$

- Bobot komponen eksplisit SOP: Tugas `0.30`, UTS `0.30`, UAS `0.40` (total `1.00`).
- Sumber `Nilai Tugas` dan `Nilai UTS`: baris tabel `krs_khs` milik `verified_jwt_nim` (matkul aktif memiliki `nilai_uas = None`).
- Sumber `Batas Nilai Huruf`: chunk pedoman skala huruf mutu dari RAG.
- Aturan batas atas: jika `Target UAS > 100`, sistem menyatakan nilai huruf tersebut **tidak terjangkau secara matematis** dan mengevaluasi skala di bawahnya untuk menyarankan **huruf mutu tertinggi yang realistis**.
- `[Usulan]` Aturan batas bawah: jika `Target UAS <= 0`, sistem menyatakan nilai huruf sudah aman secara matematis (dengan catatan syarat kelulusan non-nilai jika ada di dokumen).

### 6.2 Aturan Guardrail & Routing (Urutan Evaluasi)

```mermaid
flowchart TD
    A["Input Query (Teks atau Transkrip Whisper)"] --> B{"Filter Prompt Injection<br/>(abaikan instruksi / semua NIM)"}
    B -- Terdeteksi --> C["Blokir & Balas Penolakan Keamanan<br/>(Tanpa Panggil LLM)"]
    B -- Aman --> D["Dual-Retrieval Paralel (< 25 ms CPU)<br/>TF-IDF & MiniLM (pgvector / .npz)"]
    D --> E{"Intent Tool SIAKAD?<br/>(Nilai / Jadwal / .ics / Kalender)"}
    E -- Ya --> F["Jalankan Python Tool Deterministik<br/>(WHERE nim = verified_jwt_nim)"]
    F --> G["Susun Respons + ui_action (+ ics_url)<br/>+ xray_telemetry"]
    E -- Tidak --> H{"embedding_top_score >= THRESHOLD<br/>(default 0.35)?"}
    H -- Tidak --> I["REJECTED Out-of-Domain<br/>(Tanpa Panggil LLM) + xray_telemetry"]
    H -- Ya --> J["Ambil top-3 chunk Skenario 2"]
    J --> K["Groq llama-3.3-70b-versatile (temp=0.1, SSE)<br/>Auto-fallback Gemini 2.5 Flash (429/503)"]
    K --> L["Respons + Sitasi Sumber + xray_telemetry"]
```

---

## 7. Kontrak Endpoint & Payload JSON

### 7.1 Endpoint API
| Method & Path | Status di SOP | Deskripsi | Auth |
| :--- | :--- | :--- | :--- |
| `GET /api/chat/briefing` | **Eksplisit di SOP** | Briefing hitung mundur agenda Kalender Akademik terhadap tanggal hari ini | JWT (`verified_jwt_nim`) `[Asumsi]` |
| `POST /api/chat/voice` | **Eksplisit di SOP** | Terima rekaman suara → transkrip `whisper-large-v3-turbo` (`language="id"`) → proses melalui `orchestrator.py` | JWT (`verified_jwt_nim`) `[Asumsi]` |
| `POST /api/chat/stream` | **`[Rekomendasi]`** (path tidak dikunci di SOP) | Endpoint chat utama dengan SSE Streaming (`text/event-stream`, `llama-3.3-70b-versatile`, fallback `Gemini 2.5 Flash`) | JWT (`verified_jwt_nim`) |
| `GET /api/exports/{nim}_jadwal.ics` | **`[Rekomendasi]`** (file `./exports/{nim}_jadwal.ics` eksplisit di SOP) | Endpoint terproteksi JWT pemilik `nim` untuk mengunduh jadwal `.ics` (tidak membuka folder static bebas) | JWT (`verified_jwt_nim == nim`) |

#### 13 Slug `navigate_to` (Menu Sidebar SIAKAD ITEBA — 1:1 Sesuai Screenshot)
Semua slug dipusatkan sebagai konstanta/enum di `config.py`:
1. `dashboard` — Dashboard
2. `biodata` — Biodata
3. `jadwal_perkuliahan` — Jadwal Perkuliahan *(eksplisit SOP)*
4. `kartu_rencana_studi` — Kartu Rencana Studi
5. `tagihan` — Tagihan
6. `transkrip_sementara` — Transkrip Sementara
7. `kartu_hasil_studi` — Kartu Hasil Studi *(eksplisit SOP)*
8. `bimbingan_akademik` — Bimbingan Akademik
9. `jadwal_ujian` — Jadwal Ujian
10. `pengajuan_cuti` — Pengajuan Cuti
11. `layanan_akademik` — Layanan Akademik *(dropdown: Surat Keterangan Aktif, Surat Pengantar Magang/KP, Surat Penelitian/TA, Legalisir Dokumen, Cetak KTM Digital)*
12. `aspirasi` — Aspirasi
13. `office_365` — Office 365

### 7.2 Skema Kontrak JSON `orchestrator.py` (`[Usulan struktur detail berbasis field eksplisit SOP]`)

Field **eksplisit** dari SOP: `ui_action` (`navigate_to`, `highlight_row_id`), `xray_telemetry` (`tfidf_top_score`, `embedding_top_score`), `ics_url`, status `REJECTED Out-of-Domain`. Field pendukung diberi catatan untuk disepakati bersama Anggota 2.

```json
{
  "status": "OK | REJECTED_OUT_OF_DOMAIN | REJECTED_PROMPT_INJECTION",
  "answer": "Teks jawaban asisten (atau pesan penolakan baku bila ditolak).",
  "intent": "rag_qa | kalkulator_nilai | jadwal_perkuliahan | export_ics | briefing_kalender | rejected",
  "sources": [
    {
      "chunk_id": "string",
      "doc_title": "string",
      "section_page": "string",
      "category": "string"
    }
  ],
  "ui_action": {
    "navigate_to": "kartu_hasil_studi | jadwal_perkuliahan | null",
    "highlight_row_id": "kode_matkul | null"
  },
  "ics_url": "/exports/{nim}_jadwal.ics | null",
  "xray_telemetry": {
    "tfidf_top_score": 0.412,
    "embedding_top_score": 0.684,
    "threshold": 0.35,
    "top_k": 3,
    "retrieval_mode": "pgvector | local_npz_fallback",
    "retrieval_latency_ms": 18.4,
    "llm_provider": "groq | gemini_fallback | none",
    "llm_model": "llama-3.3-70b-versatile | gemini-2.5-flash | none"
  }
}
```

---

## 8. Kebutuhan Non-Fungsional (NFR) & Keamanan

| Kategori | Requirement Spesifik (Sesuai SOP) |
| :--- | :--- |
| **Performa** | Total waktu CPU dual-retrieval (`TF-IDF` + `MiniLM`) **`< 25 ms`** per query. Chat utama menggunakan **SSE Streaming** untuk *perceived latency* rendah. |
| **Efisiensi Resource** | Wajib memasang **`torch>=2.6.0` CPU-only (~180 MB)** sebelum `sentence-transformers` agar tidak menarik CUDA (~2,5 GB) — menghemat **~2,3 GB disk/RAM**. |
| **Keamanan Supply Chain AI** | `torch>=2.6.0` menutup **`CVE-2025-32434`** (`torch.load`) dan mewajibkan format aman **`safetensors`**. Verifikasi akhir **`pip-audit` = `0` kerentanan CVE**. |
| **Keamanan Aplikasi & Data** | *Zero Text-to-SQL*; parameter terikat Python `WHERE nim = verified_jwt_nim`; filter *Prompt Injection*; OOD guardrail tanpa memanggil LLM; sanitasi newline anti-CRLF pada file `.ics`; blokir rahasia lewat `.gitignore` (`.env`, `.venv/`, `node_modules/`, `*.db`). |
| **Ketersediaan & Resiliensi** | Auto-fallback lokal **`local_vectors.npz`** bila Wi-Fi kampus mati (Cloud `pgvector` tidak terjangkau). Auto-fallback **`Gemini 2.5 Flash`** bila Groq mengalami rate limit (`429` / `503`). |
| **Kualitas & Determinisme** | `temperature=0.1` pada `llama-3.3-70b-versatile` untuk mengurangi halusinasi. Perhitungan nilai, IPK, hitung mundur tanggal, dan `.ics` wajib 100% deterministik Python (bukan dihitung LLM). |
| **Integritas Ilmiah** | Angka metrik di **Artikel = Poster = Slide = Aplikasi** wajib **100% sama**. |

---

## 9. Tech Stack & Kredensial (Eksak Sesuai SOP)

### 9.1 Urutan Instalasi Wajib (`backend/.venv`, Python 3.12+)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip

# 1. PyTorch CPU-Only (hemat ~2,3 GB & patch CVE-2025-32434)
pip install --upgrade "torch>=2.6.0" --index-url https://download.pytorch.org/whl/cpu

# 2. Stack AI, pgvector, Evaluasi & Audit CVE
pip install --upgrade "sentence-transformers>=3.4.1" "scikit-learn>=1.6.1" "pymupdf>=1.25.3" "numpy>=2.1.0" "pandas>=2.2.3" "matplotlib>=3.10.0" "groq>=0.18.0" "google-genai>=1.5.0" "httpx>=0.28.1" "pgvector>=0.3.6" "psycopg[binary]>=3.2.6" sqlmodel python-dotenv pip-audit

# 3. Verifikasi 0 kerentanan CVE
pip-audit
```

### 9.2 Variabel Lingkungan (`backend/.env` — Dilarang Masuk GitHub)
- `GROQ_API_KEY` (dari `console.groq.com`)
- `GEMINI_API_KEY` (dari `aistudio.google.com` — cadangan)
- `DATABASE_URL` (Cloud PostgreSQL dari Anggota 2)
- Konstanta default di `config.py`: `THRESHOLD=0.35`, `TOP_K=3`

### 9.3 Struktur Folder & Clean Code Architecture (Milik Ketua)

Tetap mempertahankan nama file eksak dari SOP agar bebas bentrok Git, namun tiap modul dipecah mengikuti prinsip **Clean Architecture (Ports & Adapters / Dependency Injection)** supaya komponen yang belum final (4 tabel SIAKAD Anggota 2, dummy dataset, atau API LLM) bisa diganti tanpa mengubah logika inti:

```text
CampusHelp/
├── docs/
│   ├── PRD_CampusHelp_AI.md
│   └── ERD_CampusHelp_AI.md
├── backend/
│   ├── ai_engine/
│   │   ├── config.py              # Settings env, konstanta THRESHOLD/TOP_K, & mapping slug navigate_to
│   │   ├── vector_model.py        # Skema SQLModel 'dokumen_vectors' (pgvector Vector(384))
│   │   ├── ingest_docs.py         # Pipeline ekstraksi -> clean -> chunk -> dual-write (pgvector + .npz + JSON)
│   │   ├── retrievers.py          # Port/Adapter Dual-Retrieval: TF-IDF & MiniLM (PgVectorStore / NpzFallbackStore)
│   │   ├── guardrail_router.py    # Pure logic: Anti Prompt-Injection, Intent Router, OOD Threshold
│   │   ├── academic_tools.py      # 4 tool deterministik + Repository interface SIAKAD (siap adaptasi tabel Anggota 2)
│   │   ├── llm_client.py          # Adapter LLM: GroqClient (Llama + Whisper) & GeminiFallbackClient
│   │   └── orchestrator.py        # Use-case coordinator: merakit Kontrak JSON + ui_action + xray_telemetry
│   └── data_corpus/
│       ├── raw_docs/
│       ├── processed_chunks.json
│       └── local_vectors.npz
└── experiments/
    ├── soal_uji_ground_truth.csv  # Sementara dapat memakai data dummy uji terpisah; ganti saat 60 soal resmi masuk
    ├── evaluate_experiments.py
    └── results/
```

**Aturan Batas Lapisan (Clean Architecture Rules):**
1. **Domain / Pure Logic (`guardrail_router.py`, rumus di `academic_tools.py`):** Tidak boleh langsung mengimpor driver DB (`psycopg`), SDK `groq`, atau `google-genai`. Mudah diuji *unit test* tanpa internet.
2. **Data Port / Repository (`retrievers.py`, adapter SIAKAD di `academic_tools.py`):** Mengisolasi nama tabel/kolom SIAKAD di satu adapter saja. Ketika skema final Anggota 2 siap, cukup ubah 1 adapter tanpa menyentuh `orchestrator.py` atau rumus nilai.
3. **External Infrastructure (`llm_client.py`, `vector_model.py`, `ingest_docs.py`):** Semua koneksi luar (Cloud PostgreSQL, Groq API, Gemini API, filesystem `.ics`) dibungkus *try/except* dan fallback terkontrol.
4. **Composition Root (`orchestrator.py`):** Satu-satunya titik yang merangkai semua dependency dan mengekspor antarmuka kompatibel 1-baris import untuk menggantikan `mock_ai.py`.

---

## 10. Strategi Evaluasi Ilmiah (`evaluate_experiments.py`)

| Dimensi Uji | Dataset / Parameter | Metrik | Model / Metode |
| :--- | :--- | :--- | :--- |
| **Perbandingan Retrieval** | 60 soal `soal_uji_ground_truth.csv` | `Recall@3`, `MRR` | Skenario 1 (`TfidfVectorizer(ngram_range=(1, 2))`) vs Skenario 2 (`paraphrase-multilingual-MiniLM-L12-v2`) |
| **Evaluasi Guardrail OOD** | Variasi `THRESHOLD`: **`0.25` / `0.35` / `0.45`** | `Precision`, `Recall`, `F1-Score`, `Confusion Matrix` | Skor `MiniLM` |
| **Evaluasi Generasi** | 60 soal uji | Akurasi Jawaban, Latensi (`ms`) | `llama-3.1-8b-instant` |

**Keputusan Latensi & Google Colab:**
- **Tidak wajib dan tidak perlu training/fine-tuning di Google Colab untuk meminimalkan latensi.**
  - `TfidfVectorizer(ngram_range=(1, 2))` fit lokal pada `150–300` chunk selesai `< 1 detik` di CPU.
  - `paraphrase-multilingual-MiniLM-L12-v2` dipakai *pre-trained* (inference-only). Fine-tuning tidak mengurangi latensi inference dan berisiko *overfitting* pada 60 soal.
  - `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `whisper-large-v3-turbo`, dan `Gemini 2.5 Flash` adalah model berbasis API cloud.
- **Strategi sebenarnya untuk mengejar `< 25 ms` CPU:**
  1. Pra-muat model `MiniLM` dan matriks `TF-IDF` saat startup (*singleton warm-up*).
  2. Gunakan embedding dokumen *pre-computed* (query hanya meng-encode 1 kalimat).
  3. Ukur terpisah **in-memory CPU latency** (`TF-IDF` + `MiniLM` encode + cosine lokal `.npz`) vs **network round-trip** ke Cloud PostgreSQL `pgvector` agar angka laporan transparan dan jujur.

**Skema Rekomendasi Dummy Sementara `experiments/soal_uji_ground_truth.csv` (`[USULAN DUMMY TESTING]`):**
`id,question,expected_chunk_id,expected_doc_category,is_ood,is_prompt_injection,expected_intent,ground_truth_answer`
> *Catatan:* Data dummy hanya untuk pengujian pipeline sebelum 60 soal resmi dari Anggota 3 tersedia. Angka hasil dummy **tidak boleh** dipakai di Artikel/Poster/Slide final.

**Artefak Output (`experiments/results/`):**
- `tabel_eksperimen.csv`
- Grafik `matplotlib` (`.png`) siap serah ke Anggota 3 untuk Poster & Artikel.

---

## 11. Roadmap Eksekusi (Minggu 1–6 / Pertemuan 11–16)

| Minggu | Target Utama Ketua | Sinkronisasi / Kontrol Tim |
| :--- | :--- | :--- |
| **Minggu 1 (P11)** | Repo GitHub + `.gitignore` ketat (`.env`, `.venv/`, `node_modules/`, `*.db`), undang Anggota 2 & 3, Template Logbook, kirim PDF SOP ke tim, kawal Project Charter 1–2 halaman | Pastikan Anggota 2 aktifkan Cloud PostgreSQL + `pgvector` dan pasang `mock_ai.py` |
| **Minggu 2 (P12)** | Bangun `ingest_docs.py` & tabel `dokumen_vectors` dari 5 jenis dokumen resmi ITEBA | Pastikan Anggota 2 tuntaskan 4 tabel SQLModel, JWT Auth, 6 akun dummy (`nilai_uas = None`). Periksa Proposal Mini, 5+ jurnal awal, diagram arsitektur Anggota 3 |
| **Minggu 3 (P13)** | Kunci `processed_chunks.json` (`150–300` chunk, steril dari 60 soal uji). Selesaikan Skenario 1 (`TF-IDF`) & `academic_tools.py`. Kumpulkan Checkpoint Model Awal P13 | Pastikan UI Login + 13 Menu Sidebar Anggota 2 & 60 soal CSV Anggota 3 selesai |
| **Minggu 4 (P14)** | Selesaikan Skenario 2 (`MiniLM` + `pgvector`), Guardrail, Groq LLM + Whisper, & `orchestrator.py`. Cabut `mock_ai.py` → sambungkan ke `orchestrator.py`. Jalankan `evaluate_experiments.py` | Uji Co-Pilot Auto-Navigate, Voice Mic, Live AI X-Ray. Kirim CSV + grafik PNG resmi ke Anggota 3 untuk Draft Poster & Artikel |
| **Minggu 5–6 (P15–16)** | Tulis `README.md` + `.env.example`, jalankan `pip-audit` final (`0` CVE), audit konsistensi angka 100% (Artikel = Poster = Slide = Aplikasi) | Pimpin demo *live* 2 perangkat + scan QR Poster + nyalakan Live AI X-Ray Mode. Minggu 6: briefing Anggota 2 & 3 selama 30 menit sebelum UAS |

---

## 12. Kriteria Penerimaan (Acceptance Criteria)

- [ ] `pip-audit` di `backend/.venv` menghasilkan **`0` kerentanan CVE** dan `torch>=2.6.0` CPU-only aktif.
- [ ] `processed_chunks.json` berisi `150–300` chunk bersih (250–350 kata, overlap 40–50 kata) dan 0% tumpang tindih dengan `soal_uji_ground_truth.csv`.
- [ ] `dokumen_vectors` terisi lengkap di `pgvector` (`Vector(384)`) dan `local_vectors.npz` aktif saat koneksi database dimatikan.
- [ ] Dual-retrieval (`TF-IDF` + `MiniLM`) berjalan paralel dengan waktu CPU `< 25 ms` dan mengirim kedua skor ke `xray_telemetry`.
- [ ] Query prompt injection dan query di luar domain (`embedding_top_score < 0.35`, non-tool) ditolak tanpa memanggil LLM.
- [ ] Tidak ada satu pun query SQL yang dibuat oleh LLM; semua query data pribadi memakai `WHERE nim = verified_jwt_nim`.
- [ ] 4 tools deterministik bekerja akurat, termasuk deteksi `target > 100`, sinyal `ui_action`, sanitasi anti-CRLF `.ics`, dan `GET /api/chat/briefing`.
- [ ] `POST /api/chat/voice` mentranskripsi bahasa Indonesia via `whisper-large-v3-turbo` dan fallback Groq `429`/`503` → `Gemini 2.5 Flash` terbukti berjalan.
- [ ] Integrasi `mock_ai.py` → `orchestrator.py` berhasil dengan 1 baris perubahan import.
- [ ] `evaluate_experiments.py` menghasilkan `tabel_eksperimen.csv` + grafik `.png` dengan angka yang 100% identik di Artikel, Poster, Slide, dan Aplikasi.

---

## 13. Keputusan Desain & Hal yang Masih Fleksibel

| No | Topik | Keputusan / Status Terkini |
| :--- | :--- | :--- |
| **1** | **Kontrak 4 Tabel SIAKAD (Anggota 2)** | **Ditunda / Fleksibel.** Diselesaikan dengan **Repository/Adapter pattern** di `academic_tools.py` sehingga penyesuaian nama tabel/kolom nanti hanya mengubah 1 file adapter. |
| **2** | **Dataset 60 Soal & 5 Dokumen Uji** | **Gunakan dummy sementara** untuk pengujian pipeline lokal dengan skema `id,question,expected_chunk_id,expected_doc_category,is_ood,is_prompt_injection,expected_intent,ground_truth_answer`. Ganti dengan data resmi Anggota 3 sebelum eksperimen final & publikasi. |
| **3** | **Path Endpoint & 13 Slug `navigate_to`** | **Rekomendasi dikunci sementara di `config.py`:** `POST /api/chat/stream` (SSE), `GET /api/exports/{nim}_jadwal.ics` (JWT-protected), plus 2 slug SOP + 11 slug usulan SIAKAD (lihat Bagian 7.1). |
| **4** | **Training Google Colab vs Target `< 25 ms`** | **Tidak perlu training di Colab.** Fokus ke *singleton warm-up*, vektor *pre-computed*, dan pemisahan metrik *in-memory CPU latency* vs *DB network RTT* (lihat Bagian 10). |
| **5** | **Lokasi Dokumen PRD & ERD** | Dipindahkan langsung ke `docs/` agar satu sumber tanpa duplikat tersebar. |
| **6** | **Metode Penilaian "Akurasi Jawaban" (terbuka)** | Perlu dipilih sebelum eksperimen final: apakah *rubric LLM-as-a-judge* memakai `llama-3.1-8b-instant`, exact/keyword match, atau kombinasi biner/skala 0–1. |
