import asyncio
import json
from typing import Any

from fastapi import APIRouter, HTTPException
from sse_starlette.sse import EventSourceResponse

from app.schemas.models import (
    FileInfo,
    FilesResponse,
    GenerateRequest,
    GenerateResponse,
    SessionStatus,
)
from app.services.claude_runner import claude_runner
from app.services.session_manager import session_manager

router = APIRouter(prefix="/generate", tags=["generate"])


@router.post("", response_model=GenerateResponse)
async def create_generation(request: GenerateRequest) -> GenerateResponse:
    """コード生成セッションを作成"""
    session = session_manager.create_session(prompt=request.prompt)

    # バックグラウンドで生成を開始
    asyncio.create_task(_run_generation(session.id))

    return GenerateResponse(session_id=session.id, status=session.status)


async def _run_generation(session_id: str) -> None:
    """バックグラウンドでコード生成を実行"""
    session = session_manager.get_session(session_id)
    if not session:
        return

    # 実行スロット取得
    await session_manager.acquire_slot()

    try:
        session_manager.update_session_status(session_id, SessionStatus.RUNNING)

        # Claude Agent SDKからのイベントをキューに追加
        async for event in claude_runner.generate(session.prompt, session.workspace_path):
            await session.event_queue.put(event)

            if event["event"] == "error":
                session_manager.update_session_status(
                    session_id, SessionStatus.ERROR, event["data"].get("message")
                )
                await session.event_queue.put(None)  # 終了シグナル
                return

        # 完了時にファイル一覧を送信
        files = session_manager.get_workspace_files(session_id)
        await session.event_queue.put({
            "event": "files",
            "data": {"files": files},
        })
        await session.event_queue.put({
            "event": "complete",
            "data": {"message": "Generation completed"},
        })

        session_manager.update_session_status(session_id, SessionStatus.COMPLETED)

    except Exception as e:
        session_manager.update_session_status(session_id, SessionStatus.ERROR, str(e))
        await session.event_queue.put({
            "event": "error",
            "data": {"message": str(e)},
        })

    finally:
        await session.event_queue.put(None)  # 終了シグナル
        session_manager.release_slot()


@router.get("/{session_id}/stream")
async def stream_generation(session_id: str) -> EventSourceResponse:
    """生成進捗をSSEでストリーミング"""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    async def event_generator():
        # キューからイベントを読み取って送信
        while True:
            try:
                event = await asyncio.wait_for(session.event_queue.get(), timeout=60.0)

                if event is None:  # 終了シグナル
                    break

                yield {
                    "event": event["event"],
                    "data": json.dumps(event["data"]),
                }

                if event["event"] in ("complete", "error"):
                    break

            except asyncio.TimeoutError:
                # タイムアウト時はキープアライブを送信
                yield {
                    "event": "ping",
                    "data": json.dumps({"message": "keepalive"}),
                }

    return EventSourceResponse(event_generator())


@router.get("/{session_id}/status")
async def get_session_status(session_id: str) -> dict[str, Any]:
    """セッション状態を取得"""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    return {
        "session_id": session.id,
        "status": session.status,
        "error_message": session.error_message,
    }


@router.get("/{session_id}/files", response_model=FilesResponse)
async def get_files(session_id: str) -> FilesResponse:
    """生成されたファイル一覧を取得"""
    session = session_manager.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    files_data = session_manager.get_workspace_files(session_id)
    files = [FileInfo(**f) for f in files_data]

    return FilesResponse(session_id=session_id, files=files)
