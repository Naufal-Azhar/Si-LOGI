import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlmodel import Session
from app.database import BASE_DIR, get_session
from app.models import Mahasiswa

load_dotenv(BASE_DIR / ".env")

logger = logging.getLogger("campushelp.auth")

JWT_ALGORITHM = "HS256"
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "720"))
_raw_secret = os.getenv("JWT_SECRET", "").strip()
_is_prod = os.getenv("ENV", "development").lower() == "production"

if not _raw_secret or _raw_secret.startswith("GANTI_"):
    if _is_prod:
        raise RuntimeError("JWT_SECRET wajib diisi dengan random hex pada mode production!")
    logger.warning(
        "JWT_SECRET belum diset di backend/.env — menggunakan secret sementara khusus dev "
        "(token akan hangus saat server restart). Segera isi JWT_SECRET!"
    )
    JWT_SECRET = secrets.token_hex(32)
else:
    JWT_SECRET = _raw_secret

security_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    pw_bytes = plain_password.encode("utf-8")
    return bcrypt.hashpw(pw_bytes, bcrypt.gensalt()).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except Exception:
        return False


def create_access_token(nim: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": nim,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=JWT_EXPIRE_MINUTES)).timestamp()),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_current_nim(
    credentials: HTTPAuthorizationCredentials = Depends(security_scheme),
) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token autentikasi tidak ditemukan",
        )
    try:
        payload = jwt.decode(
            credentials.credentials,
            JWT_SECRET,
            algorithms=[JWT_ALGORITHM],  # Dikunci ketat HS256
        )
        nim = payload.get("sub")
        if not nim or not isinstance(nim, str):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Payload token tidak valid",
            )
        return nim
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi login telah berakhir, silakan masuk kembali",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token autentikasi tidak valid",
        )


def get_current_mahasiswa(
    token_nim: str = Depends(get_current_nim),
    session: Session = Depends(get_session),
) -> Mahasiswa:
    mhs = session.get(Mahasiswa, token_nim)
    if not mhs:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Akun mahasiswa tidak ditemukan",
        )
    return mhs
