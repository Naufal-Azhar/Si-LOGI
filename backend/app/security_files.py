import re
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable
from fastapi import HTTPException
from app.database import BASE_DIR
from app.models import JadwalKuliah, Mahasiswa

SAFE_EXPORT_DIR = (BASE_DIR / "exports").resolve()
SAFE_EXPORT_DIR.mkdir(parents=True, exist_ok=True)

_DAY_TO_ICS = {
    "Senin": ("MO", 0),
    "Selasa": ("TU", 1),
    "Rabu": ("WE", 2),
    "Kamis": ("TH", 3),
    "Jumat": ("FR", 4),
    "Sabtu": ("SA", 5),
    "Minggu": ("SU", 6),
}


def _ics_escape(value: str) -> str:
    return (
        value.replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\n", "\\n")
    )


def get_safe_ics_path(filename: str, token_nim: str) -> Path:
    """Validasi ketat anti path-traversal + isolasi kepemilikan file per NIM."""
    clean_name = Path(filename).name
    if not re.fullmatch(r"[a-zA-Z0-9_-]+\.ics", clean_name):
        raise HTTPException(status_code=400, detail="Nama file tidak valid")
    if not clean_name.startswith(f"{token_nim}_"):
        raise HTTPException(status_code=403, detail="Akses file mahasiswa lain ditolak")
    target = (SAFE_EXPORT_DIR / clean_name).resolve()
    if not target.is_relative_to(SAFE_EXPORT_DIR):
        raise HTTPException(status_code=403, detail="Akses path ditolak")
    if not target.is_file():
        raise HTTPException(status_code=404, detail="File jadwal .ics belum dibuat")
    return target


def _next_weekday_date(target_weekday: int) -> datetime:
    base = datetime.now()
    days_ahead = (target_weekday - base.weekday()) % 7
    return base + timedelta(days=days_ahead)


def generate_schedule_ics(
    nim: str,
    mahasiswa: Mahasiswa,
    jadwal_list: Iterable[JadwalKuliah],
    label: str = "ganjil",
) -> str:
    """Bangun file RFC 5545 .ics (jadwal kuliah mingguan + jadwal UAS) secara aman."""
    safe_label = re.sub(r"[^a-zA-Z0-9_-]", "", label) or "ganjil"
    filename = f"{nim}_{safe_label}.ics"
    target = (SAFE_EXPORT_DIR / filename).resolve()
    if not target.is_relative_to(SAFE_EXPORT_DIR):
        raise HTTPException(status_code=403, detail="Lokasi ekspor tidak valid")

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//ITEBA CampusHelp AI//SIAKAD Schedule//ID",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        f"X-WR-CALNAME:{_ics_escape(f'Jadwal SIAKAD {mahasiswa.nama} ({nim})')}",
        "X-WR-TIMEZONE:Asia/Jakarta",
    ]

    for j in jadwal_list:
        byday, weekday_idx = _DAY_TO_ICS.get(j.hari, ("MO", 0))
        start_date = _next_weekday_date(weekday_idx)
        sh, sm = (int(x) for x in j.jam_mulai.split(":"))
        eh, em = (int(x) for x in j.jam_selesai.split(":"))
        dt_start = start_date.replace(hour=sh, minute=sm, second=0, microsecond=0)
        dt_end = start_date.replace(hour=eh, minute=em, second=0, microsecond=0)

        lines.extend([
            "BEGIN:VEVENT",
            f"UID:kuliah-{nim}-{j.kode_matkul}-{j.kelas}@campushelp.iteba.ac.id",
            f"DTSTAMP:{stamp}",
            f"DTSTART:{dt_start.strftime('%Y%m%dT%H%M%S')}",
            f"DTEND:{dt_end.strftime('%Y%m%dT%H%M%S')}",
            "RRULE:FREQ=WEEKLY;COUNT=14",
            f"SUMMARY:{_ics_escape(f'[{j.kode_matkul}] {j.nama_matkul}')}",
            f"LOCATION:{_ics_escape(j.ruangan)}",
            f"DESCRIPTION:{_ics_escape(f'Dosen: {j.dosen} | SKS: {j.sks} | Kelas: {j.kelas}')}",
            "END:VEVENT",
        ])

        if re.fullmatch(r"\d{4}-\d{2}-\d{2}", j.tanggal_uas or ""):
            uas_dt = datetime.strptime(j.tanggal_uas, "%Y-%m-%d").replace(hour=sh, minute=sm)
            uas_end = datetime.strptime(j.tanggal_uas, "%Y-%m-%d").replace(hour=eh, minute=em)
            lines.extend([
                "BEGIN:VEVENT",
                f"UID:uas-{nim}-{j.kode_matkul}-{j.kelas}@campushelp.iteba.ac.id",
                f"DTSTAMP:{stamp}",
                f"DTSTART:{uas_dt.strftime('%Y%m%dT%H%M%S')}",
                f"DTEND:{uas_end.strftime('%Y%m%dT%H%M%S')}",
                f"SUMMARY:{_ics_escape(f'UAS [{j.kode_matkul}] {j.nama_matkul}')}",
                f"LOCATION:{_ics_escape(j.ruangan)}",
                f"DESCRIPTION:{_ics_escape(f'Ujian Akhir Semester - Dosen: {j.dosen}')}",
                "END:VEVENT",
            ])

    lines.append("END:VCALENDAR")
    target.write_text("\r\n".join(lines) + "\r\n", encoding="utf-8")
    return f"/api/schedule/export/{filename}"
