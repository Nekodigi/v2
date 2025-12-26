import { WebContainer } from "@webcontainer/api";
import type { FileInfo } from "./api-client";

let webcontainerInstance: WebContainer | null = null;

export async function getWebContainer(): Promise<WebContainer> {
  if (!webcontainerInstance) {
    webcontainerInstance = await WebContainer.boot();
  }
  return webcontainerInstance;
}

export async function mountFiles(files: FileInfo[]): Promise<void> {
  const container = await getWebContainer();

  // ファイルをWebContainerのファイルシステム形式に変換
  const fileTree: Record<string, { file: { contents: string } } | { directory: Record<string, unknown> }> = {};

  for (const file of files) {
    const parts = file.path.split("/");
    let current = fileTree;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!current[part]) {
        current[part] = { directory: {} };
      }
      current = (current[part] as { directory: Record<string, unknown> }).directory as typeof fileTree;
    }

    const fileName = parts[parts.length - 1];
    current[fileName] = {
      file: {
        contents: file.content,
      },
    };
  }

  await container.mount(fileTree);
}

export async function runDevServer(
  onOutput: (data: string) => void,
  onServerReady: (url: string) => void
): Promise<void> {
  const container = await getWebContainer();

  // npm installを実行
  const installProcess = await container.spawn("npm", ["install"]);
  installProcess.output.pipeTo(
    new WritableStream({
      write(data) {
        onOutput(data);
      },
    })
  );
  await installProcess.exit;

  // devサーバーを起動
  const devProcess = await container.spawn("npm", ["run", "dev"]);
  devProcess.output.pipeTo(
    new WritableStream({
      write(data) {
        onOutput(data);
      },
    })
  );

  // サーバー準備完了を監視
  container.on("server-ready", (port, url) => {
    onServerReady(url);
  });
}

export async function teardown(): Promise<void> {
  if (webcontainerInstance) {
    webcontainerInstance.teardown();
    webcontainerInstance = null;
  }
}
