# Panduan Kerja Lengkap: Anggota 2 (Application Developer — Modern Fullstack)
**Proyek:** CampusHelp AI (Portal Simulasi SIAKAD ITEBA 1:1 + Agentic AI Co-Pilot)  
**Target Pembaca:** Anggota 2 (Fullstack Web, Database Cloud & Antarmuka AI Co-Pilot)

---

## 1. Apa Tugas Utamamu? (Standar UAS Kelas Produksi)

Kita tidak membuat web statis sederhana, melainkan **aplikasi Single Page Application (SPA) modern kelas industri** yang tetap ringan di laptop. Kamu **TIDAK PERLU** memikirkan rumus matematika AI atau pemrosesan PDF kampus (itu bagian Ketua), tetapi kamu bertanggung jawab membangun **kendaraan utama aplikasi** ini:

1. **Database Cloud `PostgreSQL + pgvector` (dengan Sabuk Pengaman Offline `SQLite`):** Menyiapkan 4 tabel SIAKAD (`mahasiswa`, `jadwal_kuliah`, `krs_khs`, `chat_history`) memakai ORM modern `SQLModel` dan mengisinya dengan 6 akun mahasiswa dummy.
2. **Backend Aman & Modern (`FastAPI` + `JWT` + `bcrypt` + `SSE Streaming`):** Login multi-user terenkripsi (data antar-mahasiswa terisolasi 100%), sinkronisasi riwayat chat lintas perangkat, dan jalur *streaming* jawaban AI.
3. **Frontend SPA Replika SIAKAD ITEBA 1:1 (`React + Vite + Tailwind CSS + shadcn/ui + Framer Motion`):** Tampilan Login 2 kolom dan Dashboard 13 Menu Sidebar persis SIAKAD ITEBA tanpa *reload* halaman, dilengkapi tombol **Privacy Mode** (sensor blur NIM & nilai).
4. **Antarmuka "Killer UX" AI Co-Pilot:**
   - **Co-Pilot Auto-Navigate & `Ctrl+K` Command Bar:** Layar SIAKAD otomatis berpindah menu dan menyorot (*highlight*) baris mata kuliah saat diperintah lewat AI.
   - **Tombol Mikrofon Suara:** Merekam suara pertanyaan mahasiswa di browser dan mengirimnya ke endpoint suara milik Ketua.
   - **Sakelar "Live AI X-Ray Mode":** Panel khusus saat diuji dosen yang menampilkan skor *real-time* `TF-IDF` vs `Embedding`, status *Guardrail*, dan kecepatan respons (`ms`).
   - **Panel Bukti Sumber Dokumen & Kartu Unduh `.ics` + 4 Tombol *Quick Prompts*.**
5. **Live Link & QR Code Demo:** Menyiapkan link live aplikasi + QR Code untuk dipasang di Poster A1 milik Anggota 3.

> [!IMPORTANT]
> **3 Aturan Keras Wajib Patuh (Demi Nilai Individu 20 Poin & Keamanan Kode Tim):**
> 1. **Wajib Git Push Sendiri:** Unggah (*commit & push*) kodinganmu memakai akun GitHub pribadimu minimal **2 kali seminggu**. Dilarang kirim file lewat WhatsApp/Flashdisk.
> 2. **Wajib Isi Logbook:** Setiap akhir minggu, isi sendiri baris pekerjaanmu beserta link commit/screenshot di **Template Logbook** yang disediakan Ketua.
> 3. **DILARANG Menyentuh Tabel Vektor Ketua:** Skrip reset databasemu (`seed_db.py`) hanya boleh mereset 4 tabel SIAKAD milikmu. **Dilarang keras** menghapus (`DROP`) tabel `dokumen_vectors` milik Ketua!

---

## 2. Instalasi & Standar Versi Aman Anti-CVE (Selesaikan di Minggu 1)

> [!CAUTION]
> **WAJIB PATCH KEAMANAN & PATH SECURITY (Anti-CVE 2025/2026):**  
> Banyak proyek Vite dan FastAPI/Starlette terkena celah *Path Traversal* dan *Host Bypass* pada versi lama (seperti `CVE-2025-62522` backslash Windows bypass & `CVE-2026-39364/39365` pada Vite, serta `CVE-2026-48710` *BadHost* & `CVE-2026-155940` pada Starlette). Kamu **wajib** memakai versi terbaru yang sudah di-patch dan lulus `pip-audit` + `npm audit`!

Pasang **Python 3.12+ (versi patch terbaru)**, **Node.js LTS terbaru (v22+)**, **VS Code**, dan **Git** di laptopmu. Lalu siapkan struktur 2 folder utama di dalam repositori tim:

```text
CampusHelp/
├── backend/
│   ├── app/
│   │   ├── main.py            (FastAPI + TrustedHostMiddleware + CORS ketat)
│   │   ├── database.py        (Koneksi PostgreSQL + fallback SQLite)
│   │   ├── models.py          (4 Tabel SQLModel milikmu)
│   │   ├── auth.py            (Hash password bcrypt & token JWT HS256)
│   │   ├── security_files.py  (Anti Path-Traversal saat download .ics / PDF!)
│   │   ├── seed_db.py         (Pengisi 6 akun dummy SIAKAD)
│   │   └── mock_ai.py         (Dummy JSON AI supaya kamu tidak perlu nunggu Ketua!)
│   ├── .env                   (JANGAN PERNAH di-push ke GitHub! Masukkan ke .gitignore)
│   └── requirements.txt
└── frontend/                  (Proyek React + Vite Ter-patch + Tailwind + shadcn/ui)
    ├── src/
    │   ├── components/        (Sidebar, Topbar, ChatCoPilot, XRayPanel, CommandBar)
    │   ├── pages/             (LoginPage, DashboardShell, MenuViews)
    │   └── lib/api.js         (Pemanggil FastAPI dengan Bearer Token JWT)
    ├── vite.config.js         (Wajib kunci server.fs.strict = true)
    └── package.json
```

### Perintah Instalasi Backend Ter-Patch + Audit CVE (Folder `backend/`):
```powershell
python -m pip install --upgrade pip
pip install --upgrade "fastapi>=0.115.12" "starlette>=1.11.2" "uvicorn>=0.34.0" sqlmodel "psycopg[binary]>=3.2.6" pgvector "PyJWT>=2.10.1" "bcrypt>=4.3.0" "python-multipart>=0.0.20" python-dotenv aiosqlite pip-audit
pip-audit
```
*(Pastikan hasil `pip-audit` menunjukkan **No known vulnerabilities found**! Gunakan `psycopg[binary]` versi 3 terbaru yang lebih aman dibanding `psycopg2` lama).*

### Perintah Instalasi Frontend Ter-Patch + Audit CVE (Folder `frontend/`):
```powershell
npm create vite@latest . -- --template react
npm install
npm install "vite@latest" tailwindcss @tailwindcss/vite framer-motion lucide-react react-markdown remark-gfm
npx shadcn@latest init
npm audit
```
*(Pastikan versi **Vite minimal `>= 8.2.4`** — atau jika memakai mayor sebelumnya wajib sudah di atas patch `7.3.7` / `6.4.4` — dan hasil `npm audit` adalah **0 high/critical vulnerabilities**).*

### 5 Aturan Hardening & Path Security Wajib Kamu Pasang di Kode:
1. **Anti Path Traversal pada Unduhan File `.ics` & PDF (`security_files.py`):**  
   Dilarang keras menulis `FileResponse(f"exports/{filename}")` mentah karena penyerang di Windows bisa mengirim `..\..\.env` untuk mencuri password database! Wajib saring dengan kode ini:
   ```python
   import re
   from pathlib import Path
   from fastapi import HTTPException

   SAFE_EXPORT_DIR = Path("./exports").resolve()

   def get_safe_ics_path(filename: str) -> Path:
       clean_name = Path(filename).name  # Buang semua ../ atau ..\
       if not re.fullmatch(r"[a-zA-Z0-9_-]+\.ics", clean_name):
           raise HTTPException(status_code=400, detail="Nama file tidak valid")
       target = (SAFE_EXPORT_DIR / clean_name).resolve()
       if not target.is_relative_to(SAFE_EXPORT_DIR) or not target.is_file():
           raise HTTPException(status_code=403, detail="Akses path ditolak")
       return target
   ```
2. **Kunci `vite.config.js` (Cegah Kebocoran File Sistem via `@fs`):**  
   Tambahkan blok `server: { fs: { strict: true, deny: ['.env', '.env.*', '*.db', '*.pem'] } }` di `vite.config.js`.
3. **DILARANG Ekspos `npm run dev` ke Internet Publik / Tunnel:**  
   Saat membuat link live demo QR Code di Minggu 5, kamu **dilarang** mengekspos dev server (`vite --host`) ke tunnel publik! Wajib jalankan **`npm run build`** terlebih dahulu lalu deploy folder hasil build `dist/` ke Vercel atau sajikan sebagai file statis lewat FastAPI.
4. **Pasang `TrustedHostMiddleware` & CORS Ketat di `main.py` (Anti-BadHost `CVE-2026-48710`):**  
   Daftarkan `app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "*.vercel.app"])` dan batasi `CORSMiddleware` hanya ke domain frontend kalian (dilarang `allow_origins=["*"]` bersama `allow_credentials=True`).
5. **Larangan Menaruh Secret di `VITE_*`:**  
   Semua variabel di frontend yang diawali `VITE_` dapat dilihat publik lewat *Inspect Element*. `DATABASE_URL`, `JWT_SECRET`, dan `GROQ_API_KEY` **hanya boleh** disimpan di `backend/.env` dan wajib masuk `.gitignore`.

---

## 3. Panduan Kerja Langkah-demi-Langkah per Minggu

### Minggu 1 (Pertemuan 11): Setup Cloud `PostgreSQL + pgvector` & Kunci Mock API
1. **Buat Database Cloud Gratis (0 MB Beban RAM Laptop):**
   - Daftar akun gratis di **Neon.tech** atau **Supabase.com**, buat proyek baru bernama `campushelp-db`.
   - Buka *SQL Editor* di dashboard cloud tersebut, lalu jalankan 1 baris wajib ini agar fitur AI Ketua aktif:
     ```sql
     CREATE EXTENSION IF NOT EXISTS vector;
     ```
   - Salin *Connection String* (`postgresql://user:pass@host/dbname?sslmode=require`) ke file `backend/.env` pada variabel `DATABASE_URL`.
2. **Pasang Sabuk Pengaman Wi-Fi Kampus (`database.py` Dual-Mode):**
   - Tulis logika di `database.py`: membaca `DATABASE_URL` dari `.env`. Jika saat hari-H presentasi Wi-Fi kelas mati/memblokir cloud, kalian cukup mengganti isi `.env` menjadi `DATABASE_URL=sqlite:///./backup_offline.db` dan seluruh tabel SIAKAD otomatis tetap jalan secara lokal dalam 5 detik!
3. **Pasang `mock_ai.py` (Anti Alasan Menunggu Ketua!):**
   - Buat endpoint sementara `POST /api/chat` yang mengembalikan contoh JSON persis sesuai **Kontrak JSON Bagian 4** di bawah. Dengan ini, kamu bisa langsung menyelesaikan seluruh tampilan UI tanpa menunggu kode RAG Ketua beres.

---

### Minggu 2 (Pertemuan 12): Bangun 4 Tabel `SQLModel`, `JWT Auth` & 6 Akun Dummy

Buat 4 tabel ini di `models.py` (**gunakan nama tabel dan nama kolom PERSIS seperti ini** agar langsung sinkron dengan kode Ketua):

#### 1. Tabel `mahasiswa`
- `nim` (`str`, Primary Key — contoh: `"2421001"`)
- `password_hash` (`str` — hasil hash `bcrypt` dari `"123456"`, **bukan** teks polos!)
- `nama` (`str` — gunakan nama fiktif, **dilarang** memakai nama/NIM asli teman!)
- `prodi` (`str` — `"Teknik Komputer"`)
- `kelas` (`str` — `"Pagi"` atau `"Malam"`)
- `semester` (`int` — `1`, `3`, `5`, atau `7`)
- `dosen_wali` (`str` — `"Deosa Putra Caniago, M.Kom."`)
- `ipk` (`float`), `total_sks_lulus` (`int`), `ips_lalu` (`float`), `jatah_sks_maks` (`int`)

#### 2. Tabel `jadwal_kuliah`
- `kode_matkul` (`str`, Primary Key — contoh: `"TK501"`)
- `nama_matkul` (`str` — contoh: `"Kecerdasan Buatan"`)
- `sks` (`int`), `dosen` (`str`), `kelas` (`str` — `"Pagi"` / `"Malam"`)
- `hari` (`str`), `jam_mulai` (`str`), `jam_selesai` (`str`), `ruangan` (`str`), `tanggal_uas` (`str`)

#### 3. Tabel `krs_khs`
- `id` (`int`, Primary Key), `nim` (`str`, Foreign Key), `semester` (`int`), `kode_matkul` (`str`)
- `nilai_tugas` (`float`), `bobot_tugas` (`int` = `30`)
- `nilai_uts` (`float`), `bobot_uts` (`int` = `30`)
- `nilai_uas` (`Optional[float]` — **WAJIB kosong/`None` pada matkul semester aktif** agar AI Ketua bisa menghitung target minimal nilai UAS!)
- `bobot_uas` (`int` = `40`), `nilai_akhir` (`Optional[float]`), `huruf_mutu` (`str` — isi `"-"` jika belum final)

#### 4. Tabel `chat_history`
- `id` (`int`, Primary Key), `nim` (`str`, Index), `role` (`str` — `"user"` / `"assistant"`)
- `content` (`str`), `metadata_json` (`Optional[str]` — menyimpan sumber kutipan & aksi), `created_at` (`datetime`)
- Sediakan endpoint `GET /api/chat/history` (agar saat akun dibuka di Laptop lalu di HP, riwayat chat tetap sinkron) dan `DELETE /api/chat/history` (tombol **Reset Sesi Chat**).

#### 5. Enam Akun Dummy Wajib di `seed_db.py`:
- `2421001` — Budi Santoso (Kelas **Pagi**, Sem 5, IPK `3.62`, nilai Tugas & UTS tinggi, UAS `None`).
- `2421002` — Rina Wijaya (Kelas **Malam**, Sem 5, IPK `2.35`, nilai Tugas & UTS mepet batas lulus, UAS `None`).
- `2521003` — Andi Pratama (Kelas **Pagi**, Sem 3, IPK `3.10`).
- `2321004` — Siti Lestari (Kelas **Malam**, Sem 7, SKS `118`, siap tanya syarat KP & Skripsi).
- `2621005` — Doni Saputra (Kelas **Pagi**, Sem 1, Mahasiswa Baru).
- `9999999` — Akun Uji Dosen (Kelas **Pagi**, Sem 5, IPK `3.00`).

#### 6. Keamanan Login Multi-User (`auth.py`):
- Buat `POST /api/auth/login`: verifikasi password dengan `bcrypt`, lalu keluarkan `access_token` **JWT** berisi payload `{"sub": nim, "kelas": kelas}`.
- Semua endpoint data SIAKAD dan chat wajib memakai dependency `get_current_nim(token)` dari header `Authorization: Bearer <token>`. Jangan pernah menerima kiriman `nim` mentah dari input body chat supaya mahasiswa A mustahil mengintip nilai mahasiswa B!

---

### Minggu 3 (Pertemuan 13): Bangun UI SPA Replika SIAKAD ITEBA 1:1

Gunakan Google Font **`Lato`** dan ikon **`Line Awesome 1.3.0`** (`https://maxst.icons8.com/vue-static/landings/line-awesome/line-awesome/1.3.0/css/line-awesome.min.css`) dipadukan komponen **`shadcn/ui`**.

1. **Halaman Login 1:1 (`LoginPage.jsx`):**
   - Layar terbelah 2 kolom penuh tanpa kotak kartu melayang:
     - **Kiri (50%):** Foto gedung kampus ITEBA berlapis gradasi biru `linear-gradient(to bottom, rgba(39, 91, 185, 0.8), rgba(39, 53, 139, 0.8))` + logo putih `Siakad ITEBA` di kiri atas.
     - **Kanan (50%, putih `#ffffff`):** Judul `Login`, input `NIM / NIP / Email`, input `Password` dengan tombol mata, centang `Ingat Saya`, dan tombol biru penuh `Masuk`.
     - **Bar Klik Cepat Demo:** Tambahkan deretan lencana kecil di bawah tombol `Masuk` (*"Isi Cepat Demo: Budi Pagi | Rina Malam | Siti Sem 7"*) agar saat presentasi sekali klik langsung terisi.
2. **Dashboard Shell & 13 Menu Sidebar Tanpa Reload (`DashboardShell.jsx`):**
   - Sidebar kiri warna **`#2d3848`**, teks **`#e4e7ea`**. Klik menu langsung mengganti tampilan tengah secara instan dengan transisi halus `Framer Motion` (0 reload halaman!).
   - Topbar atas menampilkan Nama, NIM, lencana Kelas (`Pagi`/`Malam`), tombol pemicu **`Ctrl + K` (Tanya AI Co-Pilot)**, sakelar **Mode Privasi** (saat aktif, beri efek CSS `blur-sm` pada NIM, nilai, dan IPK di layar), serta tombol **Logout**.
   - **Daftar 13 Menu Identik SIAKAD ITEBA:**
     - **6 Menu Tabel Dinamis (Ambil dari API Backend):** `Dashboard` (`las la-tachometer-alt`), `Jadwal Perkuliahan` (`las la-calendar`), `Kartu Rencana Studi` (`las la-tag`), `Transkrip Sementara` (`las la-chart-bar`), `Kartu Hasil Studi` (`las la-tablet`), dan `Jadwal Ujian` (`las la-calendar-alt`).
     - **7 Menu Statis Rapi (Cukup Kartu Read-Only Ringan, Jangan Buang Waktu!):** `Biodata` (`las la-newspaper`), `Tagihan` (`las la-money-bill` — tulis status UKT Lunas), `Bimbingan Akademik` (`las la-hand-holding-heart` — tulis KRS Disetujui), `Pengajuan Cuti` (`las la-pause`), `Layanan Akademik` (`las la-ticket-alt` — dropdown unduh PDF kampus), `Aspirasi` (`las la-lightbulb`), dan `Office 365` (`lab la-windows`).

---

### Minggu 4 (Pertemuan 14): Bangun 5 Fitur "Killer UX" AI Co-Pilot & Integrasi Ketua

Inilah bagian yang membuat proyek kalian tampil jauh di atas tugas kuliah biasa. Semua komponen UI ini membaca **Kontrak JSON Standar** dari fungsi AI milik Ketua:

```json
{
  "reply": "Berdasarkan komponen nilai **Kecerdasan Buatan (TK501)** kamu (Tugas: 85, UTS: 72), kamu membutuhkan nilai UAS minimal **84.5** untuk meraih huruf mutu **A**.",
  "sources": [
    {
      "title": "Pedoman Akademik ITEBA Bab IV Hal. 18",
      "score": 0.87,
      "snippet": "Pasal 12: Konversi nilai huruf mutu A diberikan untuk rentang nilai akhir >= 80.00..."
    }
  ],
  "ui_action": {
    "navigate_to": "kartu_hasil_studi",
    "highlight_row_id": "TK501"
  },
  "ics_url": "/api/schedule/export/2421001_ganjil.ics",
  "xray_telemetry": {
    "guardrail_status": "PASSED (In-Domain)",
    "threshold_used": 0.35,
    "tfidf_top_score": 0.41,
    "embedding_top_score": 0.87,
    "tools_called": ["get_khs_components", "calculate_target_uas"],
    "latency_ms": 380
  }
}
```

#### 5 Komponen Wajib di UI Co-Pilot Milikmu:
1. **AI Co-Pilot Auto-Navigate + Command Bar (`Ctrl + K`):**
   - Pasang *listener* keyboard `Ctrl + K` (pakai komponen `CommandDialog` dari `shadcn/ui`) plus tombol melayang di kanan bawah.
   - Setiap kali balasan AI berisi `ui_action.navigate_to` yang tidak `null`, state React otomatis memindahkan menu aktif sidebar ke halaman tersebut (misal pindah ke `Kartu Hasil Studi`), melakukan *auto-scroll*, dan memberi animasi sorot warna kuning/biru berkedip selama 3 detik pada baris tabel `highlight_row_id` (`TK501`)!
2. **Real-Time Streaming & 4 Tombol *Quick Demo Prompts*:**
   - Saat ruang chat masih kosong (atau baru dibuka setelah memanggil `GET /api/chat/briefing` untuk sapaan fase aktif kalender), tampilkan **4 tombol klik cepat**:
     1. *"Hitung target nilai UAS matkul AI saya"*
     2. *"Cek fase aktif kalender akademik kampus"*
     3. *"Buatkan file jadwal kuliah (.ics) ke kalender"*
     4. *"Tes luar wewenang: Resep nasi goreng spesial"*
   - Tampilkan efek ketikan mengalir (*streaming* via `EventSource` / `fetch ReadableStream`) disertai indikator langkah proses.
3. **Tombol Mikrofon Tanya Suara (`MediaRecorder` Browser):**
   - Tambahkan tombol ikon mikrofon di sebelah kotak ketik chat. Saat ditekan, rekam suara dari mic browser (`navigator.mediaDevices.getUserMedia`), kirim blob audio ke `POST /api/chat/voice` milik Ketua (yang memakai `Groq Whisper`), lalu masukkan teks hasil suaranya langsung ke percakapan!
4. **Sakelar "Live AI X-Ray Mode" (Senjata Utama Demo di Depan Dosen):**
   - Pasang tombol switch `AI X-Ray` di pojok atas panel chat.
   - Saat switch dinyalakan, buka kartu telemetri gelap di samping/bawah balon jawaban yang merender objek `xray_telemetry`: tampilkan *progress bar* perbandingan skor **`TF-IDF` vs `Multilingual Embedding`**, badge hijau/merah status **Guardrail**, daftar fungsi Python yang dipanggil, dan angka kecepatan **`380 ms`**.
5. **Interactive Source Drawer & Kartu Unduh `.ics`:**
   - Render daftar `sources` sebagai lencana kecil yang bisa diklik (`Pedoman Akademik Hal. 18 • 0.87`). Saat diklik, buka panel `Sheet` (`shadcn/ui`) yang memperlihatkan isi asli `snippet` pasal kampus.
   - Jika `ics_url` tersedia, tampilkan kartu visual jadwal lengkap dengan tombol **"Unduh ke Google Calendar (.ics)"**.

---

### Minggu 5 (Pertemuan 15): Audit CVE Final, Live Link QR Poster & Screenshot
- [ ] **Jalankan Audit Keamanan Terakhir (`0 Vulnerability`):** Jalankan ulang `pip-audit` di folder `backend/` dan `npm audit` di folder `frontend/`. Simpan screenshot hasil bersihnya sebagai bukti keamanan sistem bila ditanya dosen!
- [ ] **Deploy Build Produksi untuk QR Code Poster A1 (Bukan `vite dev`!):**
  - Jalankan `npm run build` lalu deploy hasil `dist/` ke **Vercel** gratis (atau sajikan hasil build statis melalui tunnel). Jangan pernah mengekspos `npm run dev` ke internet publik!
  - Buat gambar **QR Code** dari link tersebut dan serahkan ke **Anggota 3** agar dipasang di pojok bawah Poster Ilmiah A1. Saat presentasi, dosen bisa scan QR dari HP-nya sendiri dan login menggunakan akun `9999999`!
- [ ] **Tes Serentak 2 Perangkat Berbeda:** Login akun `2421001` (Kelas Pagi) di Laptop dan akun `2421002` (Kelas Malam) di HP pada detik yang sama. Buktikan jadwal, perhitungan nilai UAS, dan riwayat chat bekerja mulus tanpa tertukar.
- [ ] **Serahkan 6 Screenshot Resolusi Tinggi ke Anggota 3:** (1) Halaman Login 1:1, (2) Dashboard + Briefing Kalender AI, (3) Co-Pilot Auto-Highlight baris KHS + Hasil Hitung UAS, (4) Kartu Ekspor `.ics`, (5) Panel **Live AI X-Ray Mode** saat membandingkan skor `TF-IDF` vs `Embedding`, dan (6) Penolakan pertanyaan jebakan luar wewenang.

---

### Minggu 6 (Pertemuan 16): Contekan Wajib Hafal untuk Ujian Lisan Dosen (Nilai Individu 20 Poin)

Dosen penguji akan menanyakan pertanyaan acak ke setiap anggota. Hafalkan 4 jawaban teknis ini:

1. **"Bagaimana arsitektur keamanan multi-user kalian menjamin data nilai mahasiswa A tidak pernah bocor ke mahasiswa B?"**  
   *Jawab:* Password di-hash menggunakan `bcrypt`, dan saat login `FastAPI` menerbitkan token `JWT` bertanda tangan kriptografi yang memuat identitas `NIM`. Seluruh query `SQLModel` ke `PostgreSQL` mengambil `NIM` langsung dari verifikasi token di server—bukan dari input form chat—dengan filter `WHERE nim = token_nim`, sehingga sesi tiap mahasiswa terisolasi mutlak.
2. **"Kenapa kalian memilih database PostgreSQL dengan pgvector dibanding database biasa?"**  
   *Jawab:* Karena `PostgreSQL + pgvector` memungkinkan arsitektur *unified database* kelas industri: satu mesin database menyimpan data terstruktur SIAKAD (biodata, jadwal, komponen KHS) sekaligus vektor dimensi tinggi dari dokumen kampus untuk pencarian RAG. Kami juga menyiapkan mode *fallback* otomatis ke `SQLite` lokal lewat konfigurasi `DATABASE_URL` agar sistem tetap tahan gangguan jaringan saat demo.
3. **"Bagaimana cara kerja fitur AI Co-Pilot yang bisa pindah menu SIAKAD otomatis di aplikasimu?"**  
   *Jawab:* Selain menghasilkan teks jawaban, pipeline AI mengirimkan metadata terstruktur `ui_action` berisi target menu dan kode mata kuliah. Frontend `React` membaca sinyal tersebut untuk memicu perpindahan rute SPA tanpa *reload* dan menyalakan animasi *highlight* pada baris tabel yang sedang dibahas AI.
4. **"Walaupun kamu fokus Fullstack, jelaskan eksperimen AI apa yang tampil di panel AI X-Ray buatanmu!"**  
   *Jawab:* Panel X-Ray menampilkan perbandingan langsung dua metode pencari dokumen (*retrieval*) yang kami teliti, yaitu **Skenario 1 (`TF-IDF`)** yang mencocokkan kata persis secara leksikal melawan **Skenario 2 (`Multilingual Sentence Embedding`)** yang menangkap kemiripan makna kalimat dengan `Cosine Similarity`, ditambah pengecekan ambang batas skor (*Similarity Threshold Guardrail*) untuk menolak pertanyaan di luar wewenang akademik kampus.
