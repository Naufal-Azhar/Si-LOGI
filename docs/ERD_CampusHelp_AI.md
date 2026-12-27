# Entity Relationship Diagram (ERD) & Arsitektur Data — CampusHelp AI

> **Sumber Acuan Tunggal:** `SOP_Ketua_AI_Data_Engineer.pdf`
> **Keterangan Sumber Atribut:**
> - **`[EKSPLISIT SOP]`** — Nama tabel, kolom, tipe, atau berkas tertulis langsung di `SOP_Ketua_AI_Data_Engineer.pdf`.
> - **`[ASUMSI/USULAN]`** — Tidak dirinci di SOP Ketua karena merupakan ranah 4 tabel SIAKAD milik Anggota 2 atau struktur file pendukung. **Wajib dikunci bersama Anggota 2 & Anggota 3 pada Minggu 1–2.**

---

## 1. Gambaran 3 Lapisan Penyimpanan Data

Arsitektur data CampusHelp AI dipisahkan menjadi tiga lapisan agar `dokumen_vectors` (milik Ketua) **tidak bentrok** dengan 4 tabel SIAKAD (milik Anggota 2) serta mendukung fallback *offline*:

1. **Lapisan Relasional & Vektor (`PostgreSQL` + `pgvector`)**
   - `dokumen_vectors` **`[EKSPLISIT SOP]`** — Tabel vektor terpisah milik Ketua (`backend/ai_engine/vector_model.py`).
   - **4 Tabel SIAKAD Anggota 2** — SOP menyebut keberadaan *4 tabel SQLModel SIAKAD* dengan petunjuk eksplisit: tabel `krs_khs`, atribut `nim`, `kode_matkul`, `nilai_uas` (`None` untuk matkul aktif), `0.30` Tugas / `0.30` UTS / `0.40` UAS, kelas `Pagi` / `Malam`, serta jadwal & dosen personal. Rincian kolom lengkap diberi tanda **`[ASUMSI/USULAN]`**.
2. **Lapisan Korpus & Fallback Lokal (`backend/data_corpus/`)** **`[EKSPLISIT SOP]`**
   - `raw_docs/` (5 jenis dokumen resmi ITEBA)
   - `processed_chunks.json` (`150–300` chunk bersih)
   - `local_vectors.npz` (cache vektor lokal otomatis bila Wi-Fi kampus mati)
3. **Lapisan Eksperimen & Ekspor (`experiments/` & `./exports/`)** **`[EKSPLISIT SOP]`**
   - `experiments/soal_uji_ground_truth.csv` (60 soal — **terisolasi total** dari `data_corpus/`)
   - `experiments/results/tabel_eksperimen.csv` + grafik `matplotlib` (`.png`)
   - `./exports/{nim}_jadwal.ics` (file jadwal aman anti-CRLF)

---

## 2. Diagram ERD Lengkap (Mermaid)

> Catatan: `dokumen_vectors` sengaja **tidak memiliki Foreign Key** ke 4 tabel SIAKAD (*decoupled*) sesuai SOP Modul 1. Relasi logis di aplikasi hanya terjadi melalui pembacaan *skala huruf mutu* / *Kalender Akademik* saat tool Python dijalankan.

```mermaid
erDiagram
    %% =========================================================
    %% TABEL KETUA — EKSPLISIT DI SOP (DECOUPLED / NO FK)
    %% =========================================================
    DOKUMEN_VECTORS {
        varchar chunk_id PK "EKSPLISIT SOP"
        varchar doc_title "EKSPLISIT SOP"
        varchar section_page "EKSPLISIT SOP"
        varchar category "EKSPLISIT SOP"
        text content "EKSPLISIT SOP"
        vector_384 embedding "EKSPLISIT SOP: Vector(384)"
    }

    %% =========================================================
    %% 4 TABEL SIAKAD ANGGOTA 2 — USULAN DARI PETUNJUK SOP
    %% (SOP hanya menyebut: 4 tabel, krs_khs, nim, kode_matkul,
    %%  nilai_uas, kelas Pagi/Malam, jadwal & dosen personal)
    %% =========================================================
    MAHASISWA_USULAN {
        varchar nim PK "Petunjuk SOP: WHERE nim = verified_jwt_nim"
        varchar nama "ASUMSI/USULAN"
        varchar password_hash "ASUMSI/USULAN (JWT Auth)"
        varchar kelas "Petunjuk SOP: Pagi atau Malam"
        varchar prodi "ASUMSI/USULAN"
        int semester_aktif "ASUMSI/USULAN"
        boolean is_dummy "Petunjuk SOP: 6 akun dummy"
    }

    MATA_KULIAH_USULAN {
        varchar kode_matkul PK "Petunjuk SOP: highlight_row_id"
        varchar nama_matkul "ASUMSI/USULAN"
        int sks "ASUMSI/USULAN (untuk proyeksi IPK)"
        int semester "ASUMSI/USULAN"
    }

    JADWAL_PERKULIAHAN_USULAN {
        int id PK "ASUMSI/USULAN"
        varchar kode_matkul FK "ASUMSI/USULAN"
        varchar kelas "Petunjuk SOP: Pagi atau Malam"
        varchar hari "ASUMSI/USULAN"
        time jam_mulai "ASUMSI/USULAN"
        time jam_selesai "ASUMSI/USULAN"
        varchar ruangan "ASUMSI/USULAN"
        varchar nama_dosen "Petunjuk SOP: Jadwal & Dosen Personal"
    }

    KRS_KHS {
        int id PK "ASUMSI/USULAN"
        varchar nim FK "Petunjuk SOP: WHERE nim = verified_jwt_nim"
        varchar kode_matkul FK "Petunjuk SOP: highlight_row_id"
        varchar tahun_akademik "ASUMSI/USULAN"
        float nilai_tugas "Petunjuk SOP: bobot 0.30"
        float nilai_uts "Petunjuk SOP: bobot 0.30"
        float nilai_uas "EKSPLISIT SOP: None pada matkul aktif"
        varchar nilai_huruf "ASUMSI/USULAN"
        float bobot_mutu "ASUMSI/USULAN (untuk proyeksi IPK)"
    }

    %% Relasi 4 Tabel SIAKAD (Usulan)
    MAHASISWA_USULAN ||--o{ KRS_KHS : "mengambil / memiliki"
    MATA_KULIAH_USULAN ||--o{ KRS_KHS : "tercatat di"
    MATA_KULIAH_USULAN ||--o{ JADWAL_PERKULIAHAN_USULAN : "memiliki jadwal"
    %% Relasi logis (bukan FK DB) antara kelas mahasiswa dan jadwal
    MAHASISWA_USULAN }o..o{ JADWAL_PERKULIAHAN_USULAN : "filter logis via kolom kelas (Pagi/Malam)"
```

---

## 3. Diagram Alur Data, Fallback Offline & Batas Isolasi

```mermaid
flowchart LR
    subgraph CORPS["Korpus Resmi (Anggota 3)"]
        RAW["raw_docs/<br/>5 jenis PDF/teks ITEBA"]
    end

    subgraph INGEST["ingest_docs.py (Ketua)"]
        PREP["Bersihkan header/footer & spasi ganda<br/>Chunk 250-350 kata, overlap 40-50 kata<br/>Total 150-300 chunk"]
        EMB["MiniLM-L12-v2 (384-dim)<br/>PyTorch CPU >= 2.6.0 / safetensors"]
    end

    subgraph STORE["Dual Storage & DB"]
        JSON["processed_chunks.json"]
        NPZ["local_vectors.npz<br/>(Fallback Offline)"]
        PGV[("PostgreSQL + pgvector<br/>dokumen_vectors")]
        SIAKAD[("PostgreSQL (Anggota 2)<br/>4 Tabel SIAKAD<br/>krs_khs, dll.")]
    end

    subgraph EVAL["Isolasi Evaluasi (DILARANG ke data_corpus)"]
        GT["soal_uji_ground_truth.csv<br/>(60 soal Anggota 3)"]
        EXPS["evaluate_experiments.py"]
        RES["results/<br/>tabel_eksperimen.csv + .png"]
    end

    subgraph RUNTIME["Runtime orchestrator.py"]
        RET["Dual-Retrieval (< 25 ms CPU)<br/>TF-IDF + MiniLM"]
        TOOL["4 Python Tools<br/>(WHERE nim = verified_jwt_nim)"]
        ICS["./exports/{nim}_jadwal.ics<br/>(anti-CRLF)"]
    end

    RAW --> PREP --> JSON
    PREP --> EMB --> PGV
    EMB --> NPZ
    GT --> EXPS --> RES

    JSON --> RET
    PGV -- Online --> RET
    NPZ -. Wi-Fi mati .-> RET
    SIAKAD -- Zero Text-to-SQL --> TOOL
    TOOL --> ICS
```

---

## 4. Kamus Data Detail

### 4.1 Tabel `dokumen_vectors` (PostgreSQL + `pgvector`) — **`[EKSPLISIT SOP]`**

| Kolom | Tipe Data | Constraint | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `chunk_id` | `VARCHAR` | **PRIMARY KEY** | `[EKSPLISIT SOP]` | ID unik setiap potongan pasal/subbab (150–300 baris) |
| `doc_title` | `VARCHAR` | `NOT NULL` | `[EKSPLISIT SOP]` | Judul dokumen resmi asal (dari 5 jenis dokumen ITEBA) |
| `section_page` | `VARCHAR` | `NOT NULL` | `[EKSPLISIT SOP]` | Informasi pasal/subbab & nomor halaman untuk sitasi |
| `category` | `VARCHAR` | `NOT NULL` | `[EKSPLISIT SOP]` | Kategori dokumen (mis. Kalender Akademik, Pedoman Akademik, Skala Nilai) |
| `content` | `TEXT` | `NOT NULL` | `[EKSPLISIT SOP]` | Teks bersih hasil *preprocessing* (`250–350` kata, overlap `40–50` kata) |
| `embedding` | `Vector(384)` | `NOT NULL` | `[EKSPLISIT SOP]` | Vektor embedding dari `paraphrase-multilingual-MiniLM-L12-v2` |

### 4.2 Usulan 4 Tabel SIAKAD Anggota 2 — **`[ASUMSI/USULAN dari Petunjuk SOP]`**

> **Penting:** Tabel dan kolom di bawah ini **tidak didefinisikan lengkap** di `SOP_Ketua_AI_Data_Engineer.pdf`. Hanya unsur `krs_khs`, `nim`, `kode_matkul`, `nilai_uas = None`, `Pagi`/`Malam`, bobot `0.30/0.30/0.40`, serta *6 akun dummy* & *jadwal & dosen personal* yang disebut langsung. Selaraskan dengan Anggota 2 sebelum Minggu 3.

#### a. `mahasiswa` (Usulan)
| Kolom | Tipe | Constraint | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `nim` | `VARCHAR` | **PK** | `[PETUNJUK SOP]` | Identitas utama; diikat dari JWT (`verified_jwt_nim`) |
| `nama` | `VARCHAR` | `NOT NULL` | `[ASUMSI/USULAN]` | Nama mahasiswa |
| `password_hash` | `VARCHAR` | `NOT NULL` | `[ASUMSI/USULAN]` | Hash kredensial untuk JWT Auth |
| `kelas` | `VARCHAR` | `NOT NULL`, `CHECK IN ('Pagi', 'Malam')` | `[PETUNJUK SOP]` | Menentukan jadwal perkuliahan personal |
| `prodi` | `VARCHAR` | `NULL` | `[ASUMSI/USULAN]` | Program studi |
| `semester_aktif` | `INTEGER` | `NULL` | `[ASUMSI/USULAN]` | Semester berjalan |

#### b. `mata_kuliah` (Usulan)
| Kolom | Tipe | Constraint | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `kode_matkul` | `VARCHAR` | **PK** | `[PETUNJUK SOP]` | Dipakai pada `ui_action.highlight_row_id` |
| `nama_matkul` | `VARCHAR` | `NOT NULL` | `[ASUMSI/USULAN]` | Nama mata kuliah |
| `sks` | `INTEGER` | `NOT NULL` | `[ASUMSI/USULAN]` | Diperlukan untuk perhitungan proyeksi IPK |
| `semester` | `INTEGER` | `NULL` | `[ASUMSI/USULAN]` | Semester kurikulum |

#### c. `jadwal_perkuliahan` (Usulan)
| Kolom | Tipe | Constraint | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL/INT` | **PK** | `[ASUMSI/USULAN]` | ID baris jadwal |
| `kode_matkul` | `VARCHAR` | **FK** → `mata_kuliah.kode_matkul` | `[ASUMSI/USULAN]` | Relasi ke mata kuliah |
| `kelas` | `VARCHAR` | `NOT NULL`, `CHECK IN ('Pagi', 'Malam')` | `[PETUNJUK SOP]` | Filter sesuai kelas akun login |
| `hari` | `VARCHAR` | `NOT NULL` | `[ASUMSI/USULAN]` | Hari kuliah (untuk tampilan & `.ics`) |
| `jam_mulai` | `TIME` | `NOT NULL` | `[ASUMSI/USULAN]` | Jam mulai (`VEVENT DTSTART`) |
| `jam_selesai` | `TIME` | `NOT NULL` | `[ASUMSI/USULAN]` | Jam selesai (`VEVENT DTEND`) |
| `ruangan` | `VARCHAR` | `NULL` | `[ASUMSI/USULAN]` | Lokasi (`VEVENT LOCATION`) |
| `nama_dosen` | `VARCHAR` | `NOT NULL` | `[PETUNJUK SOP]` | Info dosen pengampu personal |

#### d. `krs_khs` — **Nama tabel `[EKSPLISIT SOP]`**, struktur detail `[ASUMSI/USULAN]`
| Kolom | Tipe | Constraint | Status | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `SERIAL/INT` | **PK** | `[ASUMSI/USULAN]` | ID baris KRS/KHS |
| `nim` | `VARCHAR` | **FK** → `mahasiswa.nim` | `[PETUNJUK SOP]` | Selalu difilter `WHERE nim = verified_jwt_nim` |
| `kode_matkul` | `VARCHAR` | **FK** → `mata_kuliah.kode_matkul` | `[PETUNJUK SOP]` | Dipakai sebagai `highlight_row_id` |
| `tahun_akademik` | `VARCHAR` | `NULL` | `[ASUMSI/USULAN]` | Periode semester |
| `nilai_tugas` | `FLOAT` | `NULL` | `[PETUNJUK SOP]` | Komponen bobot `0.30` |
| `nilai_uts` | `FLOAT` | `NULL` | `[PETUNJUK SOP]` | Komponen bobot `0.30` |
| `nilai_uas` | `FLOAT` | `NULL` (`None` pada matkul aktif) | `[EKSPLISIT SOP]` | Komponen bobot `0.40`; kosong untuk matkul aktif yang dihitung targetnya |
| `nilai_huruf` | `VARCHAR` | `NULL` | `[ASUMSI/USULAN]` | Hasil konversi skala huruf mutu |
| `bobot_mutu` | `FLOAT` | `NULL` | `[ASUMSI/USULAN]` | Bobot IP (mis. 4.0, 3.5) untuk proyeksi IPK |

### 4.3 Skema Entitas Non-DB (File Lokal & Artefak)

| Path File | Status di SOP | Isi / Skema |
| :--- | :--- | :--- |
| `backend/data_corpus/processed_chunks.json` | `[EKSPLISIT SOP]` | Array JSON berisi `150–300` objek chunk: `chunk_id`, `doc_title`, `section_page`, `category`, `content` |
| `backend/data_corpus/local_vectors.npz` | `[EKSPLISIT SOP]` | Arsip NumPy terkompresi (`[Usulan]` keys: `chunk_ids` shape `(N,)`, `embeddings` shape `(N, 384)` float32) |
| `experiments/soal_uji_ground_truth.csv` | `[EKSPLISIT SOP]` | **60 baris** soal uji dari Anggota 3. **DILARANG** masuk `data_corpus/`. *Sementara dapat memakai dummy uji berformat:* `id,question,expected_chunk_id,expected_doc_category,is_ood,is_prompt_injection,expected_intent,ground_truth_answer` |
| `experiments/results/tabel_eksperimen.csv` | `[EKSPLISIT SOP]` | Hasil metrik otomatis: `Recall@3`, `MRR` (TF-IDF vs MiniLM), `Precision`, `Recall`, `F1-Score`, `Confusion Matrix` (threshold `0.25`/`0.35`/`0.45`), Akurasi Jawaban & Latensi `ms` (`llama-3.1-8b-instant`) |
| `experiments/results/*.png` | `[EKSPLISIT SOP]` | Grafik `matplotlib` untuk Poster & Artikel Anggota 3 |
| `./exports/{nim}_jadwal.ics` | `[EKSPLISIT SOP]` | File standar `VCALENDAR` / `VEVENT`, dibersihkan dari karakter newline liar (*anti-CRLF injection*) |

---

## 5. Relasi & Kardinalitas

1. **`dokumen_vectors` ↔ 4 Tabel SIAKAD:** **Tidak ada relasi FK** (0 relasi struktural). Sengaja dipisah agar migrasi dan pengerjaan paralel Ketua vs Anggota 2 bebas bentrok Git.
2. **`mahasiswa` `1 : N` `krs_khs`** `[ASUMSI/USULAN]`: Satu mahasiswa memiliki banyak baris mata kuliah diambil/nilai.
3. **`mata_kuliah` `1 : N` `krs_khs`** `[ASUMSI/USULAN]`: Satu mata kuliah dapat muncul pada banyak baris KRS/KHS mahasiswa berbeda.
4. **`mata_kuliah` `1 : N` `jadwal_perkuliahan`** `[ASUMSI/USULAN]`: Satu mata kuliah dapat memiliki jadwal untuk kelas `Pagi` maupun `Malam`.
5. **`mahasiswa` ↔ `jadwal_perkuliahan` (`N : M` logis via `kelas` + `krs_khs`)** `[PETUNJUK SOP]`: Tool jadwal menarik jadwal sesuai kelas `Pagi`/`Malam` akun login (dan opsional diiriskan dengan matkul aktif pada `krs_khs` bila diinginkan setelah konfirmasi Anggota 2).

---

## 6. Referensi DDL PostgreSQL (`pgvector`) & SQLModel (`vector_model.py`)

### 6.1 DDL Tabel `dokumen_vectors` (Eksplisit Sesuai SOP)
```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS dokumen_vectors (
    chunk_id     VARCHAR PRIMARY KEY,
    doc_title    VARCHAR NOT NULL,
    section_page VARCHAR NOT NULL,
    category     VARCHAR NOT NULL,
    content      TEXT NOT NULL,
    embedding    VECTOR(384) NOT NULL
);

-- [Usulan optimasi] Dengan 150–300 chunk, exact cosine scan sudah sangat cepat di CPU,
-- namun index HNSW dapat ditambahkan bila korpus diperbesar di masa depan:
-- CREATE INDEX idx_dokumen_vectors_embedding
--     ON dokumen_vectors USING hnsw (embedding vector_cosine_ops);
```

### 6.2 Model SQLModel (`backend/ai_engine/vector_model.py`)
```python
from pgvector.sqlalchemy import Vector
from sqlalchemy import Column
from sqlmodel import Field, SQLModel


class DokumenVector(SQLModel, table=True):
    __tablename__ = "dokumen_vectors"

    chunk_id: str = Field(primary_key=True)
    doc_title: str = Field(nullable=False)
    section_page: str = Field(nullable=False)
    category: str = Field(nullable=False)
    content: str = Field(nullable=False)
    embedding: list[float] = Field(sa_column=Column(Vector(384), nullable=False))
```

---

## 7. Strategi Sinkronisasi & Fallback Offline

- **Saat Ingestion (`ingest_docs.py`):** Menulis **serentak** ke tiga target: `processed_chunks.json`, tabel `dokumen_vectors` (`pgvector`), dan `local_vectors.npz`. Pastikan jumlah baris & urutan `chunk_id` identik.
- **Saat Runtime (`retrievers.py`):**
  1. Utama: query kemiripan cosine pada `pgvector`.
  2. Fallback otomatis: bila koneksi Cloud PostgreSQL gagal / timeout (Wi-Fi kampus mati), hitung cosine similarity memakai matriks `local_vectors.npz` dan ambil metadata/teks dari `processed_chunks.json`.
  3. Laporkan mode aktif (`pgvector` atau `local_npz_fallback`) pada `xray_telemetry` `[Usulan]`.

---

## 8. Matriks Keamanan & Akses Data (`Zero Text-to-SQL`)

| Sumber Data | Akses oleh LLM | Akses oleh Python Backend | Aturan Keamanan Wajib |
| :--- | :--- | :--- | :--- |
| `dokumen_vectors` / `.npz` | **Tidak langsung** (hanya menerima teks `top-3` chunk konteks Skenario 2) | `READ` saat query; `WRITE` hanya via `ingest_docs.py` | Hanya berisi dokumen resmi publik kampus; **bebas data pribadi mahasiswa** |
| `krs_khs` | **DILARANG** (Zero Text-to-SQL) | `READ` via parameter terikat `WHERE nim = verified_jwt_nim` | Mahasiswa hanya dapat membaca nilainya sendiri |
| `mahasiswa` `[Usulan]` | **DILARANG** | `READ` terbatas untuk `kelas` (`Pagi`/`Malam`) dan auth | Blokir permintaan `"tampilkan semua NIM"` di `guardrail_router.py` |
| `jadwal_perkuliahan` `[Usulan]` | **DILARANG** | `READ` terfilter `kelas` akun login | Dipakai untuk tampilan jadwal & generator `.ics` |
| `./exports/{nim}_jadwal.ics` | **Tidak ada** | `WRITE` oleh `academic_tools.py`, `READ` saat unduh | Sanitasi newline liar (*anti-CRLF injection*); validasi `nim` pemilik JWT `[Usulan]` |
| `soal_uji_ground_truth.csv` | **DILARANG masuk RAG** | `READ` hanya oleh `evaluate_experiments.py` | Isolasi total dari `data_corpus/` |

---

## 9. Isolasi Clean Architecture (Adapter Tabel SIAKAD Fleksibel)

Karena skema final 4 tabel SIAKAD Anggota 2 akan disesuaikan belakangan, akses data pada `backend/ai_engine/` wajib melewati **interface/adapter tipis**:
- **`SiakadRepository` (di `academic_tools.py`):** Menerima `verified_jwt_nim` dan mengembalikan DTO Python murni (mis. daftar nilai tugas/UTS/UAS & jadwal kelas `Pagi`/`Malam`). Jika nama tabel atau kolom Anggota 2 berubah, cukup sesuaikan query terikat di 1 adapter ini — rumus deterministik dan `orchestrator.py` tidak perlu diubah.
- **`VectorStorePort` (di `retrievers.py`):** Membungkus dua implementasi — `PgVectorStore` (`dokumen_vectors`) dan `NpzFallbackStore` (`local_vectors.npz` + `processed_chunks.json`). Switching online/offline transparan bagi `orchestrator.py`.
- **`LlmClientPort` (di `llm_client.py`):** Membungkus Groq (`llama-3.3-70b-versatile`, `whisper-large-v3-turbo`) dan fallback `Gemini 2.5 Flash` (`429`/`503`).
- **Catatan dummy vs final:** Saat pengujian awal memakai data dummy lokal (`soal_uji_ground_truth.csv` dan/atau dummy chunk), beri penanda jelas dan pastikan diganti penuh oleh korpus/ground truth resmi sebelum menjalankan *final run* `evaluate_experiments.py`.
