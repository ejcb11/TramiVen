from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuración centralizada cargada desde variables de entorno o .env."""

    app_name: str = "Gestor Digital de Trámites Públicos API"
    database_url: str = "sqlite:///./tramites_dev.db"
    interop_api_url: str = "http://localhost:8001"
    jwt_secret_key: str = "ven-tramites-dev-secret-key-min-32-bytes-rfc7518"
    jwt_expire_minutes: int = 120
    max_upload_mb: int = 5

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
