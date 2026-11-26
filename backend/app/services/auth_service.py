from datetime import datetime, timedelta, timezone

import hashlib

import bcrypt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database import get_db
from app.models import OfficialUser

bearer_scheme = HTTPBearer(auto_error=False)


def _signing_key() -> bytes:
    """Garantiza clave de al menos 32 bytes conforme a RFC 7518 Sección 3.2 para HS256."""
    raw = settings.jwt_secret_key.encode("utf-8")
    return raw if len(raw) >= 32 else hashlib.sha256(raw).digest()


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Compara de forma segura en tiempo constante una contraseña con su hash bcrypt."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(user: OfficialUser) -> str:
    """Emite un token JWT firmado (HS256) con expiración acotada para el funcionario."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "username": user.username,
        "role": user.role,
        "institution_id": user.institution_id,
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_expire_minutes),
    }
    return jwt.encode(payload, _signing_key(), algorithm="HS256")


def get_current_official(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> OfficialUser:
    """Valida el token Bearer JWT y carga el perfil activo del funcionario autorizado."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=401, detail="Autenticación institucional requerida"
        )

    try:
        payload = jwt.decode(
            credentials.credentials,
            _signing_key(),
            algorithms=["HS256"],
        )
        user_id = int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=401, detail="Token institucional inválido o expirado"
        ) from exc

    official = db.scalar(
        select(OfficialUser)
        .options(joinedload(OfficialUser.institution))
        .where(OfficialUser.id == user_id, OfficialUser.is_active.is_(True))
    )
    if official is None:
        raise HTTPException(
            status_code=401, detail="Cuenta de funcionario inactiva o inexistente"
        )
    return official


def assert_institution_access(official: OfficialUser, target_institution_id: int) -> None:
    """Verifica control de acceso basado en rol/ente (RBAC)."""
    if official.role == "admin":
        return
    if official.institution_id != target_institution_id:
        raise HTTPException(
            status_code=403,
            detail="Acceso denegado: solo puedes gestionar trámites de tu propia institución.",
        )
