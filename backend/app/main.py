from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routers import generate
from app.services.session_manager import session_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """アプリケーションライフサイクル管理"""
    # 起動時: ワークスペースディレクトリ作成
    settings.workspace_base_path.mkdir(parents=True, exist_ok=True)
    # クリーンアップタスク開始
    cleanup_task = session_manager.start_cleanup_task()
    yield
    # 終了時: クリーンアップタスク停止
    cleanup_task.cancel()


app = FastAPI(
    title="CC Web API",
    description="v0-like AI Web Development Tool with Claude Code Backend",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS設定
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ルーター登録
app.include_router(generate.router, prefix="/api")


@app.get("/health")
async def health_check():
    """ヘルスチェック"""
    return {"status": "healthy"}
