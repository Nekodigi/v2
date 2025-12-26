"use client";

import { useState, useCallback } from "react";
import { PromptInput } from "@/components/prompt-input";
import { GenerationLog } from "@/components/generation-log";
import { FileTree } from "@/components/file-tree";
import { CodeEditor } from "@/components/code-editor";
import { PreviewPanel } from "@/components/preview-panel";
import { createGeneration, getFiles, type FileInfo } from "@/lib/api-client";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function Home() {
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedFileData = files.find((f) => f.path === selectedFile);

  const handleSubmit = useCallback(async (prompt: string) => {
    setIsLoading(true);
    setLogs([]);
    setFiles([]);
    setSelectedFile(null);
    setError(null);

    let eventSource: EventSource | null = null;

    try {
      // 生成セッション作成
      const response = await createGeneration(prompt);
      const sessionId = response.session_id;

      // SSEでストリーミング受信
      eventSource = new EventSource(`${API_URL}/api/generate/${sessionId}/stream`);

      // ログイベント
      eventSource.addEventListener("log", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data.message) {
            setLogs((prev) => [...prev, data.message]);
          }
        } catch (e) {
          console.error("Failed to parse log event:", e);
        }
      });

      // ファイル一覧イベント
      eventSource.addEventListener("files", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data.files && Array.isArray(data.files)) {
            setFiles(data.files);
            if (data.files.length > 0) {
              setSelectedFile(data.files[0].path);
            }
          }
        } catch (e) {
          console.error("Failed to parse files event:", e);
        }
      });

      // 完了イベント
      eventSource.addEventListener("complete", () => {
        setIsLoading(false);
        eventSource?.close();
      });

      // エラーイベント（サーバーから送信される明示的なエラー）
      eventSource.addEventListener("error", (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          setError(data.message || "エラーが発生しました");
        } catch {
          // MessageEventではない場合は接続エラー
        }
        setIsLoading(false);
        eventSource?.close();
      });

      // 接続エラー（ネットワークエラーなど）
      eventSource.onerror = async (event) => {
        // readyState が CLOSED (2) の場合は正常終了の可能性
        if (eventSource?.readyState === EventSource.CLOSED) {
          // 正常終了後にファイルを取得
          try {
            const filesResponse = await getFiles(sessionId);
            if (filesResponse.files.length > 0) {
              setFiles(filesResponse.files);
              setSelectedFile(filesResponse.files[0].path);
            }
          } catch (e) {
            console.error("Failed to fetch files:", e);
          }
        } else {
          // 接続エラー
          console.error("EventSource connection error:", event);
          setError("サーバーとの接続に失敗しました");
        }
        setIsLoading(false);
        eventSource?.close();
      };

    } catch (err) {
      console.error("Generation error:", err);
      setError(err instanceof Error ? err.message : "エラーが発生しました");
      setIsLoading(false);
      eventSource?.close();
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      {/* ヘッダー */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <h1 className="text-xl font-bold">CC Web</h1>
        <p className="text-sm text-zinc-500">AI Web Development powered by Claude Code</p>
      </header>

      {/* メインコンテンツ */}
      <main className="flex-1 flex">
        {/* 左サイドバー: プロンプト入力 + ファイルツリー */}
        <aside className="w-80 border-r border-zinc-800 flex flex-col">
          <div className="p-4 border-b border-zinc-800">
            <PromptInput onSubmit={handleSubmit} isLoading={isLoading} />
          </div>

          {(isLoading || logs.length > 0) && (
            <div className="p-4 border-b border-zinc-800">
              <GenerationLog logs={logs} isLoading={isLoading} />
            </div>
          )}

          {error && (
            <div className="p-4 border-b border-zinc-800">
              <div className="p-3 bg-red-900/20 border border-red-800 rounded-lg text-sm text-red-400">
                {error}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            <div className="px-4 py-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">
              ファイル
            </div>
            <FileTree
              files={files}
              selectedFile={selectedFile}
              onSelectFile={setSelectedFile}
            />
          </div>
        </aside>

        {/* 中央: コードエディタ */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 p-4">
            {selectedFileData ? (
              <CodeEditor
                content={selectedFileData.content}
                language={selectedFileData.language}
                path={selectedFileData.path}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-zinc-900 rounded-lg border border-zinc-700">
                <p className="text-zinc-500">
                  {files.length > 0
                    ? "ファイルを選択してください"
                    : "コードが生成されるとここに表示されます"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 右サイドバー: プレビュー */}
        <aside className="w-[500px] border-l border-zinc-800 p-4">
          <PreviewPanel files={files} />
        </aside>
      </main>
    </div>
  );
}
