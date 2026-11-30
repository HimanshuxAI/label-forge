from pathlib import Path
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # App
    APP_NAME: str = "LabelForge"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False
    PORT: int = 8080
    HOST: str = "0.0.0.0"

    # Data directory (override with LF_DATA_DIR)
    DATA_DIR: Path = Path.home() / ".labelforge"

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./label_forge.db"

    # Security
    SECRET_KEY: str = "change-me-in-production-use-strong-random"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 30  # 30 days

    # File upload
    MAX_UPLOAD_SIZE: int = 500 * 1024 * 1024  # 500 MB
    ALLOWED_VIDEO_EXTS: tuple = (".mp4", ".mov", ".avi", ".mkv", ".webm")
    ALLOWED_IMAGE_EXTS: tuple = (".jpg", ".jpeg", ".png", ".webm", ".bmp", ".tiff")

    # Frame extraction
    DEFAULT_STRIDE: int = 5
    MAX_FRAMES_PER_MEDIA: int = 5000

    # Plugins
    PLUGIN_DIRS: tuple = ("plugins",)  # relative to DATA_DIR

    @property
    def db_path(self) -> Path:
        if self.DATABASE_URL.startswith("sqlite"):
            return Path(self.DATABASE_URL.split("///")[-1])
        return self.DATA_DIR / "label_forge.db"

    def ensure_dirs(self):
        self.DATA_DIR.mkdir(parents=True, exist_ok=True)
        (self.DATA_DIR / "media").mkdir(exist_ok=True)
        (self.DATA_DIR / "frames").mkdir(exist_ok=True)
        (self.DATA_DIR / "exports").mkdir(exist_ok=True)
        (self.DATA_DIR / "plugins").mkdir(exist_ok=True)
        (self.DATA_DIR / "logs").mkdir(exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    return Settings()