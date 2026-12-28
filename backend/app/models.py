from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import UniqueConstraint
from sqlmodel import SQLModel, Field


class Mahasiswa(SQLModel, table=True):
    __tablename__ = "mahasiswa"

    nim: str = Field(primary_key=True)
    password_hash: str
    nama: str
    prodi: str = "Teknik Komputer"
    kelas: str  # "Pagi" / "Malam"
    semester: int
    dosen_wali: str
    ipk: float = 0.0
    total_sks_lulus: int = 0
    ips_lalu: float = 0.0
    jatah_sks_maks: int = 20


class JadwalKuliah(SQLModel, table=True):
    __tablename__ = "jadwal_kuliah"
    __table_args__ = (
        UniqueConstraint("kode_matkul", "kelas", name="uq_jadwal_matkul_kelas"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    kode_matkul: str = Field(index=True)
    nama_matkul: str
    sks: int
    dosen: str
    kelas: str  # "Pagi" / "Malam"
    hari: str
    jam_mulai: str
    jam_selesai: str
    ruangan: str
    tanggal_uas: str


class KrsKhs(SQLModel, table=True):
    __tablename__ = "krs_khs"
    __table_args__ = (
        UniqueConstraint("nim", "kode_matkul", "semester", name="uq_krs_nim_matkul_sem"),
    )

    id: Optional[int] = Field(default=None, primary_key=True)
    nim: str = Field(foreign_key="mahasiswa.nim", index=True)
    semester: int
    kode_matkul: str = Field(index=True)
    nilai_tugas: Optional[float] = None
    bobot_tugas: int = 30
    nilai_uts: Optional[float] = None
    bobot_uts: int = 30
    nilai_uas: Optional[float] = None  # WAJIB None pada matkul semester aktif
    bobot_uas: int = 40
    nilai_akhir: Optional[float] = None
    huruf_mutu: Optional[str] = None


class ChatHistory(SQLModel, table=True):
    __tablename__ = "chat_history"

    id: Optional[int] = Field(default=None, primary_key=True)
    nim: str = Field(foreign_key="mahasiswa.nim", index=True)
    role: str  # "user" / "assistant"
    content: str
    metadata_json: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
