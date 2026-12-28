# Kontrak Integrasi Backend AI — CampusHelp AI

Dokumen ini disiapkan agar **Ketua (AI Engineer)** cukup menaruh modul AI ke **`backend/app/live_ai.py`** lalu mengganti `AI_MODE=live` di `backend/.env` tanpa perlu mengubah router FastAPI, autentikasi JWT, CORS, keamanan `.ics`, atau kode frontend React.

## 1. Skema 4 Tabel SIAKAD (`backend/app/models.py`)

Semua query data mahasiswa di modul AI menerima parameter `nim` yang sudah terverifikasi dari token JWT di server.

- **`mahasiswa`**: `nim` (PK), `password_hash`, `nama`, `prodi`, `kelas` (`"Pagi"`/`"Malam"`), `semester`, `dosen_wali`, `ipk`, `total_sks_lulus`, `ips_lalu`, `jatah_sks_maks`.
- **`jadwal_kuliah`**: **`id` (PK int)**, `kode_matkul` (index), `nama_matkul`, `sks`, `dosen`, `kelas`, `hari`, `jam_mulai`, `jam_selesai`, `ruangan`, `tanggal_uas`, dengan **`UniqueConstraint(kode_matkul, kelas)`**.
  - *Catatan penting:* PK diubah ke `id` supaya kelas Pagi (Budi) dan Malam (Rina) sama-sama bisa memiliki `TK501` dengan jam/ruangan/dosen berbeda tanpa duplicate PK. Jadi query sebaiknya memakai `WHERE kode_matkul = ? AND kelas = ?`, bukan `session.get(JadwalKuliah, "TK501")`.
- **`krs_khs`**: `id` (PK), `nim` (FK), `semester`, `kode_matkul`, `nilai_tugas`, `bobot_tugas` (30), `nilai_uts`, `bobot_uts` (30), `nilai_uas` (**`None` pada matkul semester aktif**), `bobot_uas` (40), `nilai_akhir`, `huruf_mutu`, dengan `UniqueConstraint(nim, kode_matkul, semester)`.
- **`chat_history`**: `id` (PK), `nim` (FK, index), `role` (`"user"`/`"assistant"`), `content`, `metadata_json` (JSON string `sources`, `ui_action`, `ics_url`, `xray_telemetry`), `created_at` (UTC).

> **Keamanan Tim:** `seed_db.py` tidak pernah memanggil `drop_all()` dan hanya mereset 4 tabel SIAKAD di atas, sehingga tabel `dokumen_vectors` Ketua 100% aman.

## 2. Antarmuka `backend/app/live_ai.py`

Lihat template siap pakai di `backend/app/live_ai_template.py`. Wajib menyediakan 3 fungsi:

1. `get_briefing(nim: str, session: Session) -> dict`
   ```json
   {
     "phase": "Menjelang Ujian Akhir Semester (UAS)",
     "message": "Halo Budi! 2 minggu lagi memasuki periode UAS...",
     "suggested_prompt": "Hitung target minimal UAS Kecerdasan Buatan",
     "sources": []
   }
   ```
2. `async stream_chat(nim: str, message: str, history: list[dict], session: Session)`
   Async generator yang me-yield tuple `(event_name, payload_dict)`:
   - `("token", {"delta": "potongan teks markdown..."})` — dikirim bertahap
   - `("done", { ... })` — wajib dikirim sekali di akhir dengan format lengkap di bawah
3. `async process_voice(nim: str, audio_bytes: bytes, filename: str, content_type: str, session: Session) -> dict`
   Transkrip audio (`MediaRecorder`, biasanya `audio/webm`) dengan Groq Whisper lalu jalankan pipeline chat dan kembalikan dict `done` ditambah field `"transcript": "teks hasil transkrip"`.

## 3. Format Payload `done`

```json
{
  "reply": "Berdasarkan nilai **Kecerdasan Buatan (TK501)** (Tugas: 85, UTS: 72), kamu butuh UAS minimal **82.25** untuk dapat **A**.",
  "sources": [
    {
      "title": "Pedoman Akademik Bab IV Hal. 18",
      "score": 0.87,
      "snippet": "Pasal 12: Huruf mutu A >= 80.00..."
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

### Nilai `ui_action.navigate_to` yang Didukung UI
`"dashboard"`, `"jadwal_perkuliahan"`, `"krs"`, `"transkrip"`, `"kartu_hasil_studi"`, `"jadwal_ujian"`.

### Generator File `.ics` Aman
Gunakan fungsi siap pakai `generate_schedule_ics(...)` dari `app/security_files.py`. Nama file wajib diawali `{nim}_` dan diakhiri `.ics` agar lolos validasi anti path traversal dan cek kepemilikan JWT di `GET /api/schedule/export/{filename}`.
