"""
TEMPLATE MODUL AI KETUA — Salin menjadi `backend/app/live_ai.py`
Lalu ubah `AI_MODE=live` di `backend/.env`.

Tidak perlu mengurus JWT, CORS, keamanan file .ics, atau penyimpanan chat_history;
semua sudah ditangani oleh router FastAPI (app/main.py).
"""
from typing import AsyncGenerator
from sqlmodel import Session


def get_briefing(nim: str, session: Session) -> dict:
    # TODO: Query kalender akademik & fase aktif + kondisi SKS/IPK mahasiswa `nim`.
    return {
        "phase": "Fase Aktif Kalender",
        "message": f"Briefing live AI untuk NIM {nim}.",
        "suggested_prompt": "Hitung target minimal UAS Kecerdasan Buatan",
        "sources": [],
    }


async def stream_chat(
    nim: str,
    message: str,
    history: list[dict],
    session: Session,
) -> AsyncGenerator[tuple[str, dict], None]:
    # TODO: Jalankan guardrail -> TF-IDF vs Multilingual Embedding (pgvector) -> tool call -> LLM.
    full_reply = "Contoh balasan live AI."
    yield "token", {"delta": full_reply}
    yield "done", {
        "reply": full_reply,
        "sources": [
            # {"title": "Pedoman Akademik ...", "score": 0.87, "snippet": "..."}
        ],
        "ui_action": None,  # atau {"navigate_to": "kartu_hasil_studi", "highlight_row_id": "TK501"}
        "ics_url": None,    # atau return value dari security_files.generate_schedule_ics(...)
        "xray_telemetry": {
            "guardrail_status": "PASSED (In-Domain)",
            "threshold_used": 0.35,
            "tfidf_top_score": 0.41,
            "embedding_top_score": 0.87,
            "tools_called": [],
            "latency_ms": 0,
        },
    }


async def process_voice(
    nim: str,
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    session: Session,
) -> dict:
    # TODO: Transkrip audio_bytes memakai Groq Whisper, lalu panggil pipeline chat di atas.
    transcript = "Hasil transkrip Whisper"
    return {
        "transcript": transcript,
        "reply": f"Balasan untuk: {transcript}",
        "sources": [],
        "ui_action": None,
        "ics_url": None,
        "xray_telemetry": {
            "guardrail_status": "PASSED (In-Domain)",
            "threshold_used": 0.35,
            "tfidf_top_score": 0.0,
            "embedding_top_score": 0.0,
            "tools_called": ["groq_whisper"],
            "latency_ms": 0,
        },
    }
