import os
from typing import AsyncGenerator
from sqlmodel import Session
from app import mock_ai

AI_MODE = os.getenv("AI_MODE", "mock").strip().lower()


def get_ai_mode() -> str:
    return AI_MODE


def _get_provider():
    if AI_MODE == "live":
        try:
            from app import live_ai  # Modul AI Ketua (lihat live_ai_template.py)
            return live_ai
        except ImportError as exc:
            raise RuntimeError(
                "AI_MODE=live tetapi file backend/app/live_ai.py belum tersedia. "
                "Salin modul AI Ketua sesuai app/live_ai_template.py atau ubah AI_MODE=mock."
            ) from exc
    return mock_ai


def get_briefing(nim: str, session: Session) -> dict:
    return _get_provider().get_briefing(nim=nim, session=session)


async def stream_chat(
    nim: str,
    message: str,
    history: list[dict],
    session: Session,
) -> AsyncGenerator[tuple[str, dict], None]:
    provider = _get_provider()
    async for event_name, payload in provider.stream_chat(
        nim=nim, message=message, history=history, session=session
    ):
        yield event_name, payload


async def process_voice(
    nim: str,
    audio_bytes: bytes,
    filename: str,
    content_type: str,
    session: Session,
) -> dict:
    return await _get_provider().process_voice(
        nim=nim,
        audio_bytes=audio_bytes,
        filename=filename,
        content_type=content_type,
        session=session,
    )
