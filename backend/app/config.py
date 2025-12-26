from pathlib import Path

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """アプリケーション設定"""

    # Claude Agent SDK
    anthropic_api_key: str = ""
    mock_mode: bool = False  # テスト用モックモード

    # セッション管理
    max_concurrent_sessions: int = 5
    session_timeout_minutes: int = 30
    workspace_base_path: Path = Path("./workspace")

    # サーバー設定
    cors_origins: list[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
