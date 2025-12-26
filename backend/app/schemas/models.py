from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class GenerateRequest(BaseModel):
    """コード生成リクエスト"""

    prompt: str = Field(..., min_length=1, description="生成プロンプト")


class SessionStatus(str, Enum):
    """セッション状態"""

    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    ERROR = "error"


class GenerateResponse(BaseModel):
    """コード生成レスポンス"""

    session_id: str
    status: SessionStatus


class FileInfo(BaseModel):
    """ファイル情報"""

    path: str
    content: str
    language: str = "plaintext"


class FilesResponse(BaseModel):
    """ファイル一覧レスポンス"""

    session_id: str
    files: list[FileInfo]


class StreamEvent(BaseModel):
    """SSEイベント"""

    event: str  # "log", "file", "complete", "error"
    data: dict[str, Any]
