"use client";

import { File, Folder } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FileInfo } from "@/lib/api-client";

interface FileTreeProps {
  files: FileInfo[];
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
}

interface TreeNode {
  name: string;
  path: string;
  isDirectory: boolean;
  children: TreeNode[];
  file?: FileInfo;
}

function buildTree(files: FileInfo[]): TreeNode[] {
  const root: TreeNode[] = [];

  for (const file of files) {
    const parts = file.path.split("/");
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const isLast = i === parts.length - 1;
      const path = parts.slice(0, i + 1).join("/");

      let node = current.find((n) => n.name === part);

      if (!node) {
        node = {
          name: part,
          path,
          isDirectory: !isLast,
          children: [],
          file: isLast ? file : undefined,
        };
        current.push(node);
      }

      current = node.children;
    }
  }

  // ソート: ディレクトリを先に、その後ファイル名順
  const sortNodes = (nodes: TreeNode[]): TreeNode[] => {
    return nodes
      .sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1;
        if (!a.isDirectory && b.isDirectory) return 1;
        return a.name.localeCompare(b.name);
      })
      .map((node) => ({
        ...node,
        children: sortNodes(node.children),
      }));
  };

  return sortNodes(root);
}

function TreeItem({
  node,
  depth,
  selectedFile,
  onSelectFile,
}: {
  node: TreeNode;
  depth: number;
  selectedFile: string | null;
  onSelectFile: (path: string) => void;
}) {
  const isSelected = selectedFile === node.path;

  return (
    <div>
      <button
        onClick={() => !node.isDirectory && onSelectFile(node.path)}
        className={cn(
          "flex items-center gap-2 w-full px-2 py-1 text-sm text-left hover:bg-zinc-800 rounded",
          isSelected && "bg-zinc-800 text-white",
          node.isDirectory && "cursor-default"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {node.isDirectory ? (
          <Folder className="h-4 w-4 text-zinc-400" />
        ) : (
          <File className="h-4 w-4 text-zinc-400" />
        )}
        <span className={cn("truncate", isSelected && "font-medium")}>
          {node.name}
        </span>
      </button>
      {node.isDirectory &&
        node.children.map((child) => (
          <TreeItem
            key={child.path}
            node={child}
            depth={depth + 1}
            selectedFile={selectedFile}
            onSelectFile={onSelectFile}
          />
        ))}
    </div>
  );
}

export function FileTree({ files, selectedFile, onSelectFile }: FileTreeProps) {
  const tree = buildTree(files);

  if (files.length === 0) {
    return (
      <div className="p-4 text-sm text-zinc-500">
        ファイルがありません
      </div>
    );
  }

  return (
    <div className="py-2">
      {tree.map((node) => (
        <TreeItem
          key={node.path}
          node={node}
          depth={0}
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
        />
      ))}
    </div>
  );
}
