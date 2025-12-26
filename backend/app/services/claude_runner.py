import asyncio
import os
from collections.abc import AsyncGenerator
from pathlib import Path
from typing import Any

from app.config import settings


class ClaudeRunner:
    """Claude Agent SDK実行クラス"""

    # コード生成用のベースプロンプト
    BASE_PROMPT = """あなたはWebアプリケーション開発のエキスパートです。
ユーザーのリクエストに基づいて、動作するWebアプリケーションを生成してください。

制約事項:
- 必ずpackage.jsonを含めてください
- エントリーポイントはindex.htmlまたはsrc/main.tsxにしてください
- React + Viteの構成を推奨します
- 必要最小限のファイル構成にしてください
- 日本語でコメントを書いてください

生成するファイルは全てワークスペースディレクトリ内に作成してください。
"""

    def __init__(self):
        # APIキーが設定されている場合は環境変数にセット
        if settings.anthropic_api_key:
            os.environ["ANTHROPIC_API_KEY"] = settings.anthropic_api_key

    async def generate(
        self, prompt: str, workspace_path: Path
    ) -> AsyncGenerator[dict[str, Any], None]:
        """コード生成を実行し、進捗をストリーミング"""

        # モックモードの場合
        if settings.mock_mode:
            async for event in self._mock_generate(prompt, workspace_path):
                yield event
            return

        # 本番モード: Claude Agent SDKを使用
        async for event in self._real_generate(prompt, workspace_path):
            yield event

    async def _mock_generate(
        self, prompt: str, workspace_path: Path
    ) -> AsyncGenerator[dict[str, Any], None]:
        """モック生成（テスト用）"""

        yield {"event": "log", "data": {"message": f"プロンプトを受信しました: {prompt}"}}
        await asyncio.sleep(0.5)

        yield {"event": "log", "data": {"message": "プロジェクト構造を設計中..."}}
        await asyncio.sleep(0.5)

        yield {"event": "log", "data": {"message": "package.json を生成中..."}}
        await asyncio.sleep(0.3)

        # package.json を生成
        package_json = """{
  "name": "generated-app",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.2.0",
    "vite": "^5.0.0"
  }
}"""
        (workspace_path / "package.json").write_text(package_json, encoding="utf-8")

        yield {"event": "log", "data": {"message": "index.html を生成中..."}}
        await asyncio.sleep(0.3)

        # index.html を生成
        index_html = """<!DOCTYPE html>
<html lang="ja">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Generated App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>"""
        (workspace_path / "index.html").write_text(index_html, encoding="utf-8")

        yield {"event": "log", "data": {"message": "src/main.tsx を生成中..."}}
        await asyncio.sleep(0.3)

        # src ディレクトリ作成
        src_dir = workspace_path / "src"
        src_dir.mkdir(exist_ok=True)

        # main.tsx を生成
        main_tsx = """import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)"""
        (src_dir / "main.tsx").write_text(main_tsx, encoding="utf-8")

        yield {"event": "log", "data": {"message": "src/App.tsx を生成中..."}}
        await asyncio.sleep(0.3)

        # App.tsx を生成
        app_tsx = f"""import {{ useState }} from 'react'

function App() {{
  const [count, setCount] = useState(0)

  return (
    <div style={{{{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white'
    }}}}>
      <h1 style={{{{ fontSize: '2.5rem', marginBottom: '1rem' }}}}>
        Generated App
      </h1>
      <p style={{{{ marginBottom: '2rem', opacity: 0.9 }}}}>
        プロンプト: {prompt[:50]}{'...' if len(prompt) > 50 else ''}
      </p>
      <div style={{{{
        background: 'rgba(255,255,255,0.2)',
        padding: '2rem',
        borderRadius: '1rem',
        textAlign: 'center'
      }}}}>
        <p style={{{{ fontSize: '3rem', margin: '0 0 1rem 0' }}}}>{{count}}</p>
        <button
          onClick={{() => setCount((c) => c + 1)}}
          style={{{{
            padding: '0.75rem 2rem',
            fontSize: '1rem',
            background: 'white',
            color: '#764ba2',
            border: 'none',
            borderRadius: '0.5rem',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}}}
        >
          カウントアップ
        </button>
      </div>
    </div>
  )
}}

export default App"""
        (src_dir / "App.tsx").write_text(app_tsx, encoding="utf-8")

        yield {"event": "log", "data": {"message": "src/index.css を生成中..."}}
        await asyncio.sleep(0.2)

        # index.css を生成
        index_css = """* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}"""
        (src_dir / "index.css").write_text(index_css, encoding="utf-8")

        yield {"event": "log", "data": {"message": "vite.config.ts を生成中..."}}
        await asyncio.sleep(0.2)

        # vite.config.ts を生成
        vite_config = """import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
})"""
        (workspace_path / "vite.config.ts").write_text(vite_config, encoding="utf-8")

        # tsconfig.json を生成
        tsconfig = """{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}"""
        (workspace_path / "tsconfig.json").write_text(tsconfig, encoding="utf-8")

        yield {"event": "log", "data": {"message": "コード生成が完了しました！"}}

    async def _real_generate(
        self, prompt: str, workspace_path: Path
    ) -> AsyncGenerator[dict[str, Any], None]:
        """本番生成（Claude Agent SDK使用）"""

        try:
            from claude_agent_sdk import (
                AssistantMessage,
                ClaudeAgentOptions,
                ResultMessage,
                TextBlock,
                query,
            )
        except ImportError:
            yield {
                "event": "error",
                "data": {"message": "Claude Agent SDK がインストールされていません。MOCK_MODE=true で起動してください。"},
            }
            return

        # ワークスペースに移動してからClaude Agent SDKを実行
        original_cwd = Path.cwd()
        os.chdir(workspace_path)

        try:
            options = ClaudeAgentOptions(
                model="claude-sonnet-4-5-20250514",
                allowed_tools=["Read", "Write", "Bash"],
                permission_mode="acceptEdits",
            )

            full_prompt = f"{self.BASE_PROMPT}\n\nユーザーリクエスト:\n{prompt}"

            async for message in query(prompt=full_prompt, options=options):
                if isinstance(message, AssistantMessage):
                    for block in message.content:
                        if isinstance(block, TextBlock):
                            text = block.text.strip()
                            if text:
                                yield {"event": "log", "data": {"message": text}}

                elif isinstance(message, ResultMessage):
                    yield {
                        "event": "complete",
                        "data": {
                            "message": "コード生成が完了しました",
                            "cost": getattr(message, "cost", None),
                        },
                    }

        except Exception as e:
            error_message = str(e)
            if "Failed to start Claude Code" in error_message:
                error_message = "Claude Code を起動できませんでした。Claude Code サブスクリプションが有効か確認してください。テスト用には MOCK_MODE=true で起動できます。"
            yield {
                "event": "error",
                "data": {"message": error_message},
            }

        finally:
            os.chdir(original_cwd)


# シングルトンインスタンス
claude_runner = ClaudeRunner()
