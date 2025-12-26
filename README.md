# CC Web - AI Web Development Tool

v0のようなAI Web開発ツール。Claude Codeをバックエンドとして使用し、プロンプトからWebアプリケーションを生成します。

## 技術スタック

- **フロントエンド**: Next.js 15 + Tailwind CSS + Monaco Editor
- **バックエンド**: Python + FastAPI + Claude Agent SDK
- **プレビュー**: WebContainer API (Stackblitz)

## セットアップ

### 前提条件

- Node.js 20+
- Python 3.11+
- pnpm
- uv (Python package manager)
- Claude Code サブスクリプション

### バックエンド

```bash
cd backend

# 環境変数設定
cp .env.example .env

# 依存関係インストール
uv sync

# サーバー起動
uv run uvicorn app.main:app --reload --port 8000
```

### フロントエンド

```bash
cd frontend

# 環境変数設定
cp .env.local.example .env.local

# 依存関係インストール
pnpm install

# 開発サーバー起動
pnpm dev
```

## 使い方

1. フロントエンド (http://localhost:3000) にアクセス
2. プロンプト入力欄に作りたいものを説明
3. Claude Codeがコードを生成
4. 生成されたコードを確認・編集
5. プレビューパネルで動作確認

## アーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (Next.js)                      │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐    │
│  │ Prompt UI   │  │ Code Editor │  │ WebContainer     │    │
│  │             │  │ (Monaco)    │  │ Preview          │    │
│  └─────────────┘  └─────────────┘  └──────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                            ↕ Server-Sent Events (SSE)
┌─────────────────────────────────────────────────────────────┐
│                   Backend (FastAPI + Python)                 │
│  ┌─────────────┐  ┌─────────────┐  ┌──────────────────┐    │
│  │ API Routes  │  │ Session Mgr │  │ Claude Agent SDK │    │
│  └─────────────┘  └─────────────┘  └──────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

## ディレクトリ構造

```
v2/
├── frontend/           # Next.js フロントエンド
│   ├── app/           # App Router
│   ├── components/    # Reactコンポーネント
│   └── lib/           # ユーティリティ
├── backend/           # FastAPI バックエンド
│   └── app/
│       ├── routers/   # APIエンドポイント
│       ├── services/  # ビジネスロジック
│       └── schemas/   # Pydanticモデル
└── workspace/         # Claude生成コード用
```

## API エンドポイント

| Method | Path | 説明 |
|--------|------|------|
| POST | `/api/generate` | コード生成セッション作成 |
| GET | `/api/generate/{session_id}/stream` | SSEストリーム |
| GET | `/api/generate/{session_id}/status` | セッション状態取得 |
| GET | `/api/generate/{session_id}/files` | 生成ファイル一覧 |
| GET | `/health` | ヘルスチェック |

## 環境変数

### Backend (.env)

| 変数 | 説明 | デフォルト |
|------|------|-----------|
| ANTHROPIC_API_KEY | Claude API Key (空の場合はサブスク使用) | - |
| MAX_CONCURRENT_SESSIONS | 同時実行セッション数 | 5 |
| SESSION_TIMEOUT_MINUTES | セッションタイムアウト | 30 |
| CORS_ORIGINS | 許可オリジン | ["http://localhost:3000"] |

### Frontend (.env.local)

| 変数 | 説明 | デフォルト |
|------|------|-----------|
| NEXT_PUBLIC_API_URL | バックエンドURL | http://localhost:8000 |

## ライセンス

MIT
