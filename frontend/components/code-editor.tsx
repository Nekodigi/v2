"use client";

import dynamic from "next/dynamic";
import { Code } from "lucide-react";

const Editor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

interface CodeEditorProps {
  content: string;
  language: string;
  path: string;
}

export function CodeEditor({ content, language, path }: CodeEditorProps) {
  return (
    <div className="h-full flex flex-col bg-zinc-900 rounded-lg overflow-hidden border border-zinc-700">
      <div className="flex items-center gap-2 px-4 py-2 bg-zinc-800 border-b border-zinc-700">
        <Code className="h-4 w-4 text-zinc-400" />
        <span className="text-sm text-zinc-300">{path}</span>
      </div>
      <div className="flex-1">
        <Editor
          height="100%"
          defaultLanguage={language}
          language={language}
          value={content}
          theme="vs-dark"
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 14,
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
          }}
        />
      </div>
    </div>
  );
}
