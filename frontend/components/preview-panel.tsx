"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { RefreshCw, ExternalLink, Loader2, Terminal } from "lucide-react";
import { Button } from "./ui/button";
import type { FileInfo } from "@/lib/api-client";
import { mountFiles, runDevServer, getWebContainer, teardown } from "@/lib/webcontainer";

interface PreviewPanelProps {
  files: FileInfo[];
}

type PreviewState = "idle" | "booting" | "installing" | "running" | "ready" | "error";

export function PreviewPanel({ files }: PreviewPanelProps) {
  const [state, setState] = useState<PreviewState>("idle");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);
  const logsEndRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((message: string) => {
    // ANSIエスケープシーケンスを除去
    const cleanMessage = message
      .replace(/\x1B\[[0-9;]*[A-Za-z]/g, "") // 標準ANSIエスケープ
      .replace(/\[[\d;]*[A-Za-z]/g, "")       // 不完全なエスケープ
      .replace(/[\x00-\x1F\x7F]/g, "");       // 制御文字

    // 改行で分割して、空行やスピナー文字のみの行を除外
    const lines = cleanMessage
      .split("\n")
      .map(line => line.trim())
      .filter(line => line && !/^[-\\|/]+$/.test(line));

    if (lines.length > 0) {
      setLogs((prev) => [...prev.slice(-100), ...lines]);
    }
  }, []);

  // ログが追加されたらスクロール
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const startPreview = useCallback(async () => {
    if (files.length === 0) return;

    try {
      setState("booting");
      setError(null);
      setLogs([]);
      setPreviewUrl(null);

      addLog("[System] WebContainer を起動中...");
      await getWebContainer();

      addLog("[System] ファイルをマウント中...");
      await mountFiles(files);

      setState("installing");
      addLog("[System] npm install を実行中...");

      setState("running");
      await runDevServer(
        (data) => addLog(data),
        (url) => {
          setPreviewUrl(url);
          setState("ready");
          addLog(`[System] サーバー準備完了: ${url}`);
        }
      );
    } catch (err) {
      console.error("Preview error:", err);
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      addLog(`[Error] ${errorMessage}`);
      setState("error");
    }
  }, [files, addLog]);

  const resetPreview = useCallback(async () => {
    await teardown();
    setState("idle");
    setPreviewUrl(null);
    setLogs([]);
    setError(null);
    hasStarted.current = false;
  }, []);

  // ファイルが変更されたら自動起動
  useEffect(() => {
    if (files.length > 0 && !hasStarted.current && state === "idle") {
      hasStarted.current = true;
      startPreview();
    }
  }, [files, state, startPreview]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      teardown();
    };
  }, []);

  if (files.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-zinc-900 rounded-lg border border-zinc-700">
        <p className="text-zinc-500">コードが生成されるとプレビューが表示されます</p>
      </div>
    );
  }

  const getStatusText = () => {
    switch (state) {
      case "booting": return "WebContainer を起動中...";
      case "installing": return "依存関係をインストール中...";
      case "running": return "開発サーバーを起動中...";
      case "ready": return "準備完了";
      case "error": return "エラー";
      default: return "待機中";
    }
  };

  const getStatusColor = () => {
    switch (state) {
      case "ready": return "text-emerald-400";
      case "error": return "text-red-400";
      default: return "text-zinc-400";
    }
  };

  return (
    <div className="h-full flex flex-col bg-zinc-900 rounded-lg overflow-hidden border border-zinc-700">
      {/* ヘッダー */}
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-800 border-b border-zinc-700">
        <div className="flex items-center gap-2">
          <span className="text-sm text-zinc-300">プレビュー</span>
          <span className={`text-xs ${getStatusColor()}`}>
            {(state === "booting" || state === "installing" || state === "running") && (
              <Loader2 className="inline h-3 w-3 animate-spin mr-1" />
            )}
            {getStatusText()}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {state !== "idle" && (
            <Button size="sm" variant="ghost" onClick={resetPreview} title="リセット">
              <RefreshCw className="h-3 w-3" />
            </Button>
          )}
          {previewUrl && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.open(previewUrl, "_blank")}
              title="新しいタブで開く"
            >
              <ExternalLink className="h-3 w-3" />
            </Button>
          )}
        </div>
      </div>

      {/* コンテンツ */}
      <div className="flex-1 flex flex-col">
        {state === "ready" && previewUrl ? (
          <iframe
            src={previewUrl}
            className="flex-1 w-full bg-white"
            title="Preview"
          />
        ) : (
          <div className="flex-1 flex flex-col">
            {/* ターミナル風ログ表示 */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800/50 border-b border-zinc-700">
              <Terminal className="h-3 w-3 text-zinc-500" />
              <span className="text-xs text-zinc-500">Terminal</span>
            </div>
            <div className="flex-1 p-3 overflow-y-auto bg-zinc-950 font-mono text-xs">
              {logs.length === 0 ? (
                <div className="text-zinc-600">
                  {state === "idle" ? "待機中..." : "処理を開始しています..."}
                </div>
              ) : (
                <>
                  {logs.map((log, i) => (
                    <div
                      key={i}
                      className={`whitespace-pre-wrap mb-0.5 ${
                        log.startsWith("[Error]")
                          ? "text-red-400"
                          : log.startsWith("[System]")
                            ? "text-cyan-400"
                            : "text-zinc-400"
                      }`}
                    >
                      {log}
                    </div>
                  ))}
                  <div ref={logsEndRef} />
                </>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="px-3 py-2 bg-red-900/20 border-t border-red-800 text-xs text-red-400">
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
