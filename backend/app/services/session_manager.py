import asyncio
import shutil
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from app.config import settings
from app.schemas.models import SessionStatus


@dataclass
class Session:
    """セッション情報"""

    id: str
    status: SessionStatus
    workspace_path: Path
    prompt: str = ""
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)
    error_message: str | None = None
    event_queue: asyncio.Queue[dict[str, Any] | None] = field(default_factory=asyncio.Queue)


class SessionManager:
    """セッション管理クラス"""

    def __init__(self):
        self._sessions: dict[str, Session] = {}
        self._semaphore = asyncio.Semaphore(settings.max_concurrent_sessions)
        self._lock = asyncio.Lock()

    def create_session(self, prompt: str = "") -> Session:
        """新規セッション作成"""
        session_id = str(uuid.uuid4())
        workspace_path = settings.workspace_base_path / session_id
        workspace_path.mkdir(parents=True, exist_ok=True)

        session = Session(
            id=session_id,
            status=SessionStatus.PENDING,
            workspace_path=workspace_path,
            prompt=prompt,
        )
        self._sessions[session_id] = session
        return session

    def get_session(self, session_id: str) -> Session | None:
        """セッション取得"""
        return self._sessions.get(session_id)

    def update_session_status(
        self, session_id: str, status: SessionStatus, error_message: str | None = None
    ) -> None:
        """セッション状態更新"""
        session = self._sessions.get(session_id)
        if session:
            session.status = status
            session.updated_at = datetime.now()
            if error_message:
                session.error_message = error_message

    async def acquire_slot(self) -> bool:
        """実行スロット取得"""
        return await self._semaphore.acquire()

    def release_slot(self) -> None:
        """実行スロット解放"""
        self._semaphore.release()

    async def cleanup_old_sessions(self) -> None:
        """古いセッションのクリーンアップ"""
        async with self._lock:
            cutoff = datetime.now() - timedelta(minutes=settings.session_timeout_minutes)
            expired_ids = [
                sid
                for sid, session in self._sessions.items()
                if session.updated_at < cutoff
                and session.status in (SessionStatus.COMPLETED, SessionStatus.ERROR)
            ]

            for sid in expired_ids:
                session = self._sessions.pop(sid, None)
                if session and session.workspace_path.exists():
                    shutil.rmtree(session.workspace_path, ignore_errors=True)

    def start_cleanup_task(self) -> asyncio.Task:
        """定期クリーンアップタスク開始"""

        async def cleanup_loop():
            while True:
                await asyncio.sleep(300)  # 5分ごと
                await self.cleanup_old_sessions()

        return asyncio.create_task(cleanup_loop())

    def get_workspace_files(self, session_id: str) -> list[dict]:
        """ワークスペース内のファイル一覧取得"""
        session = self._sessions.get(session_id)
        if not session:
            return []

        files = []
        workspace = session.workspace_path
        if not workspace.exists():
            return []

        for file_path in workspace.rglob("*"):
            if file_path.is_file() and not file_path.name.startswith("."):
                try:
                    relative_path = file_path.relative_to(workspace)
                    content = file_path.read_text(encoding="utf-8")
                    language = self._detect_language(file_path.suffix)
                    files.append(
                        {
                            "path": str(relative_path).replace("\\", "/"),
                            "content": content,
                            "language": language,
                        }
                    )
                except (UnicodeDecodeError, OSError):
                    # バイナリファイルや読み取り不可ファイルはスキップ
                    pass

        return files

    @staticmethod
    def _detect_language(suffix: str) -> str:
        """ファイル拡張子から言語を検出"""
        mapping = {
            ".py": "python",
            ".js": "javascript",
            ".ts": "typescript",
            ".tsx": "typescriptreact",
            ".jsx": "javascriptreact",
            ".html": "html",
            ".css": "css",
            ".json": "json",
            ".md": "markdown",
            ".yaml": "yaml",
            ".yml": "yaml",
            ".txt": "plaintext",
        }
        return mapping.get(suffix.lower(), "plaintext")


# シングルトンインスタンス
session_manager = SessionManager()
