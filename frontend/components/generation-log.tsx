"use client";

import { useEffect, useRef } from "react";
import { Terminal } from "lucide-react";

interface GenerationLogProps {
  logs: string[];
  isLoading: boolean;
}

export function GenerationLog({ logs, isLoading }: GenerationLogProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  if (logs.length === 0 && !isLoading) {
    return null;
  }

  return (
    <div className="w-full bg-zinc-900 border border-zinc-700 rounded-lg overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2 bg-zinc-800 border-b border-zinc-700">
        <Terminal className="h-4 w-4 text-zinc-400" />
        <span className="text-sm text-zinc-400">生成ログ</span>
        {isLoading && (
          <span className="ml-auto text-xs text-emerald-400 animate-pulse">
            生成中...
          </span>
        )}
      </div>
      <div
        ref={scrollRef}
        className="p-4 h-[200px] overflow-y-auto font-mono text-sm"
      >
        {logs.map((log, index) => (
          <div key={index} className="text-zinc-300 whitespace-pre-wrap mb-1">
            {log}
          </div>
        ))}
        {isLoading && logs.length === 0 && (
          <div className="text-zinc-500">Claude Code が考えています...</div>
        )}
      </div>
    </div>
  );
}
