import asyncio
import re
import time
from typing import AsyncGenerator, Optional
from sqlmodel import Session, select
from app.models import JadwalKuliah, KrsKhs, Mahasiswa
from app.security_files import generate_schedule_ics

OUT_OF_DOMAIN_KEYWORDS = [
    "resep", "nasi goreng", "masak", "sepak bola", "liga", "film", "drakor",
    "crypto", "bitcoin", "saham", "cuaca", "zodiak", "jodoh", "koding react",
    "python hack", "cheat game", "presiden", "politik", "gosip", "lagu", "lirik",
    "pacaran", "rekomendasi laptop", "harga motor", "shopee",
]

GRADE_TARGETS = [
    ("A", 80.0),
    ("B+", 75.0),
    ("B", 70.0),
    ("C+", 65.0),
    ("C", 55.0),
]


def _get_active_courses(nim: str, mhs: Mahasiswa, session: Session) -> list[tuple[KrsKhs, Optional[JadwalKuliah]]]:
    krs_rows = session.exec(
        select(KrsKhs)
        .where(KrsKhs.nim == nim, KrsKhs.nilai_uas == None)  # noqa: E711
        .order_by(KrsKhs.kode_matkul)
    ).all()
    if not krs_rows:
        return []
    kodes = [r.kode_matkul for r in krs_rows]
    jadwal_rows = session.exec(
        select(JadwalKuliah).where(
            JadwalKuliah.kode_matkul.in_(kodes),
            JadwalKuliah.kelas == mhs.kelas,
        )
    ).all()
    jadwal_map = {j.kode_matkul: j for j in jadwal_rows}
    return [(r, jadwal_map.get(r.kode_matkul)) for r in krs_rows]


def _calc_target_uas(tugas: float, uts: float, b_tugas: int, b_uts: int, b_uas: int, target_akhir: float) -> float:
    base = tugas * (b_tugas / 100.0) + uts * (b_uts / 100.0)
    return round((target_akhir - base) / (b_uas / 100.0), 2)


def get_briefing(nim: str, session: Session) -> dict:
    mhs = session.get(Mahasiswa, nim)
    if not mhs:
        return {
            "phase": "Periode Perkuliahan Aktif",
            "message": "Selamat datang di CampusHelp AI!",
            "suggested_prompt": "Tampilkan jadwal kuliah saya",
            "sources": [],
        }

    active = _get_active_courses(nim, mhs, session)
    first_course = active[0][1].nama_matkul if (active and active[0][1]) else "mata kuliah aktif"
    extra_note = ""
    if mhs.total_sks_lulus >= 110:
        extra_note = f" SKS lulusmu sudah **{mhs.total_sks_lulus}** — kamu sudah memenuhi syarat persiapan KP/Skripsi."
    elif mhs.ipk > 0 and mhs.ipk < 2.50:
        extra_note = f" Perlu fokus ekstra semester ini karena IPK saat ini **{mhs.ipk:.2f}** (jatah SKS maks {mhs.jatah_sks_maks})."

    return {
        "phase": "Fase Pra-UAS Semester Ganjil 2026/2027",
        "message": (
            f"Halo **{mhs.nama}** (Kelas {mhs.kelas}, Sem {mhs.semester})! "
            f"Ujian Akhir Semester dimulai **18 Januari 2027**. "
            f"Kamu memiliki **{len(active)} mata kuliah aktif** tanpa nilai UAS.{extra_note}"
        ),
        "suggested_prompt": f"Hitung target minimal UAS {first_course}",
        "sources": [
            {
                "title": "Kalender Akademik ITEBA 2026/2027 Hal. 2",
                "score": 0.91,
                "snippet": "Pelaksanaan Ujian Akhir Semester (UAS) Ganjil dimulai tanggal 18 Januari 2027 s.d. 29 Januari 2027 sesuai jadwal tiap program studi.",
            }
        ],
    }


def _match_course(query_lower: str, active: list[tuple[KrsKhs, Optional[JadwalKuliah]]]):
    for krs, jadwal in active:
        if krs.kode_matkul.lower() in query_lower:
            return krs, jadwal
    aliases = {"ai": "tk501", "kecerdasan": "tk501", "iot": "tk503", "jaringan": "tk502"}
    for alias, kode in aliases.items():
        if re.search(rf"\b{re.escape(alias)}\b", query_lower):
            for krs, jadwal in active:
                if krs.kode_matkul.lower() == kode:
                    return krs, jadwal
    for krs, jadwal in active:
        if jadwal and jadwal.nama_matkul.lower() in query_lower:
            return krs, jadwal
        if jadwal:
            words = [w for w in jadwal.nama_matkul.lower().split() if len(w) >= 4]
            if any(w in query_lower for w in words):
                return krs, jadwal
    return active[0] if active else (None, None)


def _build_response_payload(nim: str, message: str, session: Session) -> dict:
    t0 = time.perf_counter()
    mhs = session.get(Mahasiswa, nim)
    q = message.lower().strip()
    active = _get_active_courses(nim, mhs, session) if mhs else []

    # 1. Uji Guardrail (Pertanyaan Luar Wewenang Kampus)
    if any(k in q for k in OUT_OF_DOMAIN_KEYWORDS):
        latency = int((time.perf_counter() - t0) * 1000) + 185
        return {
            "reply": (
                "Maaf, pertanyaan ini berada **di luar wewenang akademik kampus ITEBA**.\n\n"
                "Sebagai **CampusHelp AI**, saya hanya dapat membantu seputar **SIAKAD, perhitungan target UAS, jadwal kuliah/ujian, KRS/KHS, transkrip, kalender akademik, serta ekspor `.ics`**."
            ),
            "sources": [],
            "ui_action": None,
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "BLOCKED (Out-of-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.14,
                "embedding_top_score": 0.21,
                "tools_called": ["similarity_guardrail_check"],
                "latency_ms": latency,
            },
        }

    # 2. Ekspor Jadwal .ics
    if any(k in q for k in [".ics", "ekspor", "export", "google calendar", "kalender hp", "sinkron jadwal"]):
        jadwal_only = [j for _, j in active if j is not None]
        ics_url = generate_schedule_ics(nim, mhs, jadwal_only, label="ganjil")
        latency = int((time.perf_counter() - t0) * 1000) + 290
        return {
            "reply": (
                f"Berhasil membuat file kalender **`.ics`** berisi **{len(jadwal_only)} mata kuliah aktif** "
                f"(kelas **{mhs.kelas}**, lengkap dengan jadwal rutin mingguan & tanggal UAS).\n\n"
                "Klik kartu unduhan di bawah ini lalu impor ke **Google Calendar / Apple Calendar / Outlook**."
            ),
            "sources": [
                {
                    "title": "Jadwal Perkuliahan SIAKAD (DB Terisolasi)",
                    "score": 0.94,
                    "snippet": f"Data diambil eksklusif untuk NIM {nim} ({mhs.nama}, Kelas {mhs.kelas}, Sem {mhs.semester}).",
                }
            ],
            "ui_action": {"navigate_to": "jadwal_perkuliahan", "highlight_row_id": None},
            "ics_url": ics_url,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.48,
                "embedding_top_score": 0.89,
                "tools_called": ["get_active_schedule", "generate_ics_calendar"],
                "latency_ms": latency,
            },
        }

    # 3. Hitung Target Minimal UAS
    if any(k in q for k in ["uas", "target", "nilai", "minimal", "dapat a", "tk501", "kecerdasan", "hitung"]):
        krs, jadwal = _match_course(q, active)
        if not krs:
            return {
                "reply": "Saat ini tidak ditemukan mata kuliah aktif tanpa nilai UAS pada akunmu.",
                "sources": [],
                "ui_action": {"navigate_to": "kartu_hasil_studi", "highlight_row_id": None},
                "ics_url": None,
                "xray_telemetry": {
                    "guardrail_status": "PASSED (In-Domain)",
                    "threshold_used": 0.35,
                    "tfidf_top_score": 0.39,
                    "embedding_top_score": 0.82,
                    "tools_called": ["get_khs_components"],
                    "latency_ms": 210,
                },
            }

        nama_mk = jadwal.nama_matkul if jadwal else krs.kode_matkul
        tugas = krs.nilai_tugas or 0.0
        uts = krs.nilai_uts or 0.0
        base = round(tugas * (krs.bobot_tugas / 100.0) + uts * (krs.bobot_uts / 100.0), 2)
        max_possible = round(base + 100.0 * (krs.bobot_uas / 100.0), 2)
        target_a = _calc_target_uas(tugas, uts, krs.bobot_tugas, krs.bobot_uts, krs.bobot_uas, 80.0)

        rows_md = []
        for huruf, min_val in GRADE_TARGETS:
            need = _calc_target_uas(tugas, uts, krs.bobot_tugas, krs.bobot_uts, krs.bobot_uas, min_val)
            if need <= 0:
                status = "Sudah Aman"
                need_str = "0.00"
            elif need <= 100:
                status = "Tercapai"
                need_str = f"**{need:.2f}**"
            else:
                status = "Tidak Tercapai (>100)"
                need_str = f"{need:.2f}"
            rows_md.append(f"| **{huruf}** (>= {min_val:.0f}) | {need_str} | {status} |")

        if target_a <= 100:
            headline = f"Kamu butuh **nilai UAS minimal {max(0.0, target_a):.2f}** untuk meraih huruf mutu **A**."
        else:
            headline = (
                f"Huruf mutu **A** saat ini **belum memungkinkan** (butuh {target_a:.2f} > 100). "
                f"Nilai akhir maksimal yang bisa diraih jika UAS 100 adalah **{max_possible:.2f}**."
            )

        reply = (
            f"Berdasarkan komponen nilai **{nama_mk} ({krs.kode_matkul})** — "
            f"Tugas: **{tugas:.0f}** ({krs.bobot_tugas}%), UTS: **{uts:.0f}** ({krs.bobot_uts}%), "
            f"kontribusi awalmu saat ini **{base:.2f}**.\n\n"
            f"{headline}\n\n"
            "| Target Huruf | Minimal UAS (40%) | Status |\n"
            "| :--- | :---: | :--- |\n"
            + "\n".join(rows_md)
        )
        latency = int((time.perf_counter() - t0) * 1000) + 340
        return {
            "reply": reply,
            "sources": [
                {
                    "title": "Pedoman Akademik ITEBA Bab IV Hal. 18",
                    "score": 0.88,
                    "snippet": "Pasal 12: Bobot penilaian mata kuliah terdiri dari Tugas 30%, UTS 30%, dan UAS 40%. Konversi mutu: A >= 80.00, B+ >= 75.00, B >= 70.00, C+ >= 65.00, C >= 55.00.",
                },
                {
                    "title": "Kartu Hasil Studi SIAKAD (Data Privat NIM)",
                    "score": 0.96,
                    "snippet": f"Record aktif {krs.kode_matkul} ({nama_mk}) milik {mhs.nama} ({nim}): Tugas {tugas:.0f}, UTS {uts:.0f}, UAS belum diinput.",
                },
            ],
            "ui_action": {"navigate_to": "kartu_hasil_studi", "highlight_row_id": krs.kode_matkul},
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.41,
                "embedding_top_score": 0.88,
                "tools_called": ["get_khs_components", "calculate_target_uas"],
                "latency_ms": latency,
            },
        }

    # 4. Fase Kalender Akademik
    if any(k in q for k in ["kalender", "fase", "kapan uas", "libur", "krs dibuka"]):
        latency = int((time.perf_counter() - t0) * 1000) + 250
        return {
            "reply": (
                "Saat ini kampus berada pada **Fase Pra-UAS Semester Ganjil 2026/2027**:\n\n"
                "- **Minggu Tenang / Reviu:** 11 – 16 Januari 2027\n"
                "- **Pelaksanaan UAS:** 18 – 29 Januari 2027\n"
                "- **Pengisian Nilai & KHS:** 1 – 6 Februari 2027\n"
                "- **KRS Semester Genap:** 8 – 13 Februari 2027\n\n"
                "Tip: Kamu bisa minta saya **ekspor jadwal ke `.ics`** supaya pengingat kuliah & UAS masuk ke kalender HP."
            ),
            "sources": [
                {
                    "title": "Kalender Akademik ITEBA 2026/2027 Hal. 2",
                    "score": 0.91,
                    "snippet": "Semester Ganjil 2026/2027 berakhir dengan UAS pada 18–29 Januari 2027, disusul masa input KHS dan registrasi KRS Genap awal Februari 2027.",
                }
            ],
            "ui_action": {"navigate_to": "dashboard", "highlight_row_id": None},
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.44,
                "embedding_top_score": 0.91,
                "tools_called": ["search_academic_calendar"],
                "latency_ms": latency,
            },
        }

    # 5. Jadwal Ujian / Kuliah / Transkrip / KRS
    if "ujian" in q:
        lines = [
            f"- **{j.kode_matkul} {j.nama_matkul}** — `{j.tanggal_uas}` ({j.jam_mulai}–{j.jam_selesai}, {j.ruangan})"
            for _, j in active if j
        ]
        return {
            "reply": f"Berikut jadwal **UAS Semester {mhs.semester} ({mhs.kelas})** milikmu:\n\n" + "\n".join(lines),
            "sources": [{"title": "Jadwal Ujian SIAKAD", "score": 0.93, "snippet": f"Filter kelas {mhs.kelas} untuk NIM {nim}."}],
            "ui_action": {"navigate_to": "jadwal_ujian", "highlight_row_id": active[0][0].kode_matkul if active else None},
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.52,
                "embedding_top_score": 0.90,
                "tools_called": ["get_exam_schedule"],
                "latency_ms": 230,
            },
        }

    if "jadwal" in q or "kuliah" in q:
        lines = [
            f"- **{j.hari}**, {j.jam_mulai}–{j.jam_selesai} | **{j.kode_matkul}** {j.nama_matkul} ({j.ruangan})"
            for _, j in active if j
        ]
        return {
            "reply": f"Berikut ringkasan jadwal kuliah aktif **{mhs.nama}** (Kelas **{mhs.kelas}**):\n\n" + "\n".join(lines),
            "sources": [{"title": "Jadwal Perkuliahan SIAKAD", "score": 0.92, "snippet": f"Data kelas {mhs.kelas} semester {mhs.semester}."}],
            "ui_action": {"navigate_to": "jadwal_perkuliahan", "highlight_row_id": active[0][0].kode_matkul if active else None},
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.50,
                "embedding_top_score": 0.89,
                "tools_called": ["get_active_schedule"],
                "latency_ms": 225,
            },
        }

    if any(k in q for k in ["ipk", "transkrip", "sks", "kp", "skripsi"]):
        kp_note = (
            "Kamu **sudah memenuhi syarat SKS** untuk mulai pengajuan Kerja Praktik / Skripsi."
            if mhs.total_sks_lulus >= 110
            else f"SKS lulusmu saat ini **{mhs.total_sks_lulus}** (butuh minimal 110 SKS untuk syarat KP/Skripsi)."
        )
        return {
            "reply": (
                f"Ringkasan akademik **{mhs.nama} ({nim})**:\n\n"
                f"- **IPK Kumulatif:** `{mhs.ipk:.2f}`\n"
                f"- **Total SKS Lulus:** `{mhs.total_sks_lulus} SKS`\n"
                f"- **IPS Semester Lalu:** `{mhs.ips_lalu:.2f}`\n"
                f"- **Jatah SKS Maksimal:** `{mhs.jatah_sks_maks} SKS`\n\n{kp_note}"
            ),
            "sources": [
                {
                    "title": "Pedoman Akademik Bab VI Hal. 27 (Syarat KP & Skripsi)",
                    "score": 0.85,
                    "snippet": "Mahasiswa dapat memprogramkan Kerja Praktik setelah menempuh minimal 110 SKS lulus tanpa nilai E.",
                }
            ],
            "ui_action": {"navigate_to": "transkrip", "highlight_row_id": None},
            "ics_url": None,
            "xray_telemetry": {
                "guardrail_status": "PASSED (In-Domain)",
                "threshold_used": 0.35,
                "tfidf_top_score": 0.45,
                "embedding_top_score": 0.85,
                "tools_called": ["get_academic_summary", "search_rag_docs"],
                "latency_ms": 270,
            },
        }

    # Default help response
    return {
        "reply": (
            f"Halo **{mhs.nama}**! Ini masih berjalan pada **`AI_MODE=mock`** (dummy cerdas terhubung ke database).\n\n"
            "Coba salah satu pertanyaan cepat:\n"
            "- *\"Hitung target minimal UAS Kecerdasan Buatan\"*\n"
            "- *\"Apa fase kalender akademik saat ini?\"*\n"
            "- *\"Ekspor jadwal kuliah saya ke .ics\"*\n"
            "- *\"Cek resep nasi goreng kampung\"* (uji guardrail luar domain)"
        ),
        "sources": [],
        "ui_action": None,
        "ics_url": None,
        "xray_telemetry": {
            "guardrail_status": "PASSED (In-Domain)",
            "threshold_used": 0.35,
            "tfidf_top_score": 0.36,
            "embedding_top_score": 0.72,
            "tools_called": ["mock_fallback_router"],
            "latency_ms": 140,
        },
    }


async def stream_chat(
    nim: str,
    message: str,
    history: list[dict],
    session: Session,
) -> AsyncGenerator[tuple[str, dict], None]:
    payload = _build_response_payload(nim=nim, message=message, session=session)
    words = payload["reply"].split(" ")
    for i, word in enumerate(words):
        delta = word if i == 0 else f" {word}"
        yield "token", {"delta": delta}
        await asyncio.sleep(0.018)
    yield "done", payload


async def process_voice(
    nim: str,
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    session: Session,
) -> dict:
    size_kb = max(1, len(audio_bytes) // 1024)
    simulated_transcript = "Hitung target minimal UAS Kecerdasan Buatan"
    payload = _build_response_payload(nim=nim, message=simulated_transcript, session=session)
    payload["transcript"] = simulated_transcript
    payload["reply"] = (
        f"*(Mock Voice {size_kb} KB — transkrip disimulasikan; aktifkan `AI_MODE=live` untuk Groq Whisper asli)*\n\n"
        + payload["reply"]
    )
    return payload
