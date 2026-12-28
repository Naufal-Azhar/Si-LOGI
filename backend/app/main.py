import json
import os
from contextlib import asynccontextmanager
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field
from sqlmodel import Session, delete, select
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app import ai_service
from app.auth import create_access_token, get_current_mahasiswa, get_current_nim, verify_password
from app.database import BASE_DIR, get_db_dialect, get_session, init_db
from app.models import ChatHistory, JadwalKuliah, KrsKhs, Mahasiswa
from app.security_files import get_safe_ics_path

load_dotenv(BASE_DIR / ".env")

MAX_VOICE_BYTES = 10 * 1024 * 1024  # 10 MB

allowed_hosts = [
    h.strip()
    for h in os.getenv("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
    if h.strip()
]
cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip() and o.strip() != "*"
]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(title="CampusHelp AI — SIAKAD ITEBA API", lifespan=lifespan)

# Hardening BadHost (CVE Starlette) & CORS whitelist ketat
app.add_middleware(TrustedHostMiddleware, allowed_hosts=allowed_hosts)
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


# ---------------- SCHEMAS ----------------

class LoginRequest(BaseModel):
    nim: str = Field(min_length=3, max_length=32)
    password: str = Field(min_length=1, max_length=128)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


# ---------------- HELPERS ----------------

def _serialize_mahasiswa(m: Mahasiswa) -> dict:
    return {
        "nim": m.nim,
        "nama": m.nama,
        "prodi": m.prodi,
        "kelas": m.kelas,
        "semester": m.semester,
        "dosen_wali": m.dosen_wali,
        "ipk": m.ipk,
        "total_sks_lulus": m.total_sks_lulus,
        "ips_lalu": m.ips_lalu,
        "jatah_sks_maks": m.jatah_sks_maks,
    }


def _sse_event(event_name: str, data: dict) -> str:
    return f"event: {event_name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _fetch_krs_joined(mhs: Mahasiswa, session: Session, semester: Optional[int] = None, active_only: bool = False):
    query = select(KrsKhs).where(KrsKhs.nim == mhs.nim)
    if active_only:
        query = query.where(KrsKhs.nilai_uas == None)  # noqa: E711
    if semester is not None:
        query = query.where(KrsKhs.semester == semester)
    rows = session.exec(query.order_by(KrsKhs.semester.desc(), KrsKhs.kode_matkul)).all()
    if not rows:
        return []

    kodes = list({r.kode_matkul for r in rows})
    jadwal_rows = session.exec(
        select(JadwalKuliah).where(
            JadwalKuliah.kode_matkul.in_(kodes),
            JadwalKuliah.kelas == mhs.kelas,
        )
    ).all()
    jmap = {j.kode_matkul: j for j in jadwal_rows}

    result = []
    for r in rows:
        j = jmap.get(r.kode_matkul)
        result.append({
            "id": r.id,
            "semester": r.semester,
            "kode_matkul": r.kode_matkul,
            "nama_matkul": j.nama_matkul if j else r.kode_matkul,
            "sks": j.sks if j else 0,
            "dosen": j.dosen if j else "-",
            "kelas": j.kelas if j else mhs.kelas,
            "hari": j.hari if j else "-",
            "jam_mulai": j.jam_mulai if j else "-",
            "jam_selesai": j.jam_selesai if j else "-",
            "ruangan": j.ruangan if j else "-",
            "tanggal_uas": j.tanggal_uas if j else "-",
            "nilai_tugas": r.nilai_tugas,
            "bobot_tugas": r.bobot_tugas,
            "nilai_uts": r.nilai_uts,
            "bobot_uts": r.bobot_uts,
            "nilai_uas": r.nilai_uas,
            "bobot_uas": r.bobot_uas,
            "nilai_akhir": r.nilai_akhir,
            "huruf_mutu": r.huruf_mutu,
        })
    return result


# ---------------- PUBLIC ENDPOINTS ----------------

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "db_dialect": get_db_dialect(),
        "ai_mode": ai_service.get_ai_mode(),
    }


@app.post("/api/auth/login")
def login(payload: LoginRequest, session: Session = Depends(get_session)):
    nim = payload.nim.strip()
    mhs = session.get(Mahasiswa, nim)
    if not mhs or not verify_password(payload.password, mhs.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="NIM atau password salah",
        )
    token = create_access_token(mhs.nim)
    return {
        "access_token": token,
        "token_type": "bearer",
        "mahasiswa": _serialize_mahasiswa(mhs),
    }


# ---------------- SIAKAD DATA (TERISOLASI JWT) ----------------

@app.get("/api/me")
def get_me(
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    active_items = _fetch_krs_joined(mhs, session, active_only=True)
    sks_aktif = sum(item["sks"] for item in active_items)
    return {
        "mahasiswa": _serialize_mahasiswa(mhs),
        "summary": {
            "jumlah_matkul_aktif": len(active_items),
            "total_sks_aktif": sks_aktif,
        },
    }


@app.get("/api/jadwal")
def get_jadwal(
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    day_order = {"Senin": 1, "Selasa": 2, "Rabu": 3, "Kamis": 4, "Jumat": 5, "Sabtu": 6, "Minggu": 7}
    items = _fetch_krs_joined(mhs, session, active_only=True)
    items.sort(key=lambda x: (day_order.get(x["hari"], 9), x["jam_mulai"]))
    return {"kelas": mhs.kelas, "semester": mhs.semester, "items": items}


@app.get("/api/krs")
def get_krs(
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    items = _fetch_krs_joined(mhs, session, active_only=True)
    return {
        "semester": mhs.semester,
        "jatah_sks_maks": mhs.jatah_sks_maks,
        "total_sks_diambil": sum(i["sks"] for i in items),
        "items": items,
    }


@app.get("/api/khs")
def get_khs(
    semester: Optional[int] = Query(default=None, ge=1, le=14),
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    all_sems = sorted(
        list({
            r.semester for r in session.exec(select(KrsKhs).where(KrsKhs.nim == mhs.nim)).all()
        }),
        reverse=True,
    )
    target_sem = semester if semester is not None else mhs.semester
    items = _fetch_krs_joined(mhs, session, semester=target_sem)
    return {
        "semester_aktif": target_sem,
        "available_semesters": all_sems,
        "items": items,
    }


@app.get("/api/transkrip")
def get_transkrip(
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    all_items = _fetch_krs_joined(mhs, session)
    graded = [i for i in all_items if i["nilai_akhir"] is not None]
    graded.sort(key=lambda x: (x["semester"], x["kode_matkul"]))
    return {
        "ipk": mhs.ipk,
        "total_sks_lulus": mhs.total_sks_lulus,
        "items": graded,
    }


@app.get("/api/ujian")
def get_ujian(
    mhs: Mahasiswa = Depends(get_current_mahasiswa),
    session: Session = Depends(get_session),
):
    items = _fetch_krs_joined(mhs, session, active_only=True)
    items.sort(key=lambda x: (x["tanggal_uas"], x["jam_mulai"]))
    return {"semester": mhs.semester, "kelas": mhs.kelas, "items": items}


# ---------------- CHAT & CO-PILOT (TERISOLASI JWT) ----------------

@app.get("/api/chat/briefing")
def get_chat_briefing(
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
):
    return ai_service.get_briefing(nim=token_nim, session=session)


@app.get("/api/chat/history")
def get_chat_history(
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
):
    rows = session.exec(
        select(ChatHistory)
        .where(ChatHistory.nim == token_nim)
        .order_by(ChatHistory.id.asc())
    ).all()
    items = []
    for r in rows:
        meta = None
        if r.metadata_json:
            try:
                meta = json.loads(r.metadata_json)
            except json.JSONDecodeError:
                meta = None
        items.append({
            "id": r.id,
            "role": r.role,
            "content": r.content,
            "metadata": meta,
            "created_at": r.created_at.isoformat(),
        })
    return {"items": items}


@app.delete("/api/chat/history")
def clear_chat_history(
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
):
    session.exec(delete(ChatHistory).where(ChatHistory.nim == token_nim))
    session.commit()
    return {"status": "cleared"}


@app.post("/api/chat")
async def post_chat_stream(
    payload: ChatRequest,
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
):
    message = payload.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="Pesan tidak boleh kosong")

    # Ambil riwayat singkat untuk konteks AI (diisolasi WHERE nim = token_nim)
    hist_rows = session.exec(
        select(ChatHistory)
        .where(ChatHistory.nim == token_nim)
        .order_by(ChatHistory.id.desc())
        .limit(8)
    ).all()
    history = [{"role": h.role, "content": h.content} for h in reversed(hist_rows)]

    # Simpan pesan user
    user_entry = ChatHistory(nim=token_nim, role="user", content=message)
    session.add(user_entry)
    session.commit()

    async def event_generator():
        final_done = None
        try:
            async for event_name, data in ai_service.stream_chat(
                nim=token_nim, message=message, history=history, session=session
            ):
                if event_name == "done":
                    final_done = data
                yield _sse_event(event_name, data)

            if final_done is not None:
                meta = {
                    "sources": final_done.get("sources") or [],
                    "ui_action": final_done.get("ui_action"),
                    "ics_url": final_done.get("ics_url"),
                    "xray_telemetry": final_done.get("xray_telemetry"),
                }
                assistant_entry = ChatHistory(
                    nim=token_nim,
                    role="assistant",
                    content=final_done.get("reply", ""),
                    metadata_json=json.dumps(meta, ensure_ascii=False),
                )
                session.add(assistant_entry)
                session.commit()
        except Exception as exc:
            yield _sse_event("error", {"detail": str(exc)})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/chat/voice")
async def post_chat_voice(
    audio: UploadFile = File(...),
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
):
    audio_bytes = await audio.read(MAX_VOICE_BYTES + 1)
    if len(audio_bytes) > MAX_VOICE_BYTES:
        raise HTTPException(status_code=413, detail="Ukuran audio melebihi batas 10 MB")
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="File audio kosong")

    result = await ai_service.process_voice(
        nim=token_nim,
        audio_bytes=audio_bytes,
        filename=audio.filename or "voice.webm",
        content_type=audio.content_type or "audio/webm",
        session=session,
    )

    transcript = result.get("transcript", "[Pesan suara]")
    meta = {
        "sources": result.get("sources") or [],
        "ui_action": result.get("ui_action"),
        "ics_url": result.get("ics_url"),
        "xray_telemetry": result.get("xray_telemetry"),
        "voice_transcript": True,
    }
    session.add(ChatHistory(nim=token_nim, role="user", content=f"🎤 {transcript}"))
    session.add(
        ChatHistory(
            nim=token_nim,
            role="assistant",
            content=result.get("reply", ""),
            metadata_json=json.dumps(meta, ensure_ascii=False),
        )
    )
    session.commit()
    return result


# ---------------- SAFE FILE EXPORT (.ics) ----------------

@app.get("/api/schedule/export/{filename}")
def export_ics_file(
    filename: str,
    token_nim: str = Depends(get_current_nim),
):
    safe_path = get_safe_ics_path(filename, token_nim)
    return FileResponse(
        path=str(safe_path),
        media_type="text/calendar",
        filename=safe_path.name,
    )
