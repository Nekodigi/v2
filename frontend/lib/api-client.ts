const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface GenerateResponse {
  session_id: string;
  status: string;
}

export interface FileInfo {
  path: string;
  content: string;
  language: string;
}

export interface FilesResponse {
  session_id: string;
  files: FileInfo[];
}

export interface StreamEvent {
  event: string;
  data: {
    message?: string;
    files?: FileInfo[];
  };
}

export async function createGeneration(prompt: string): Promise<GenerateResponse> {
  const response = await fetch(`${API_URL}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create generation: ${response.statusText}`);
  }

  return response.json();
}

export async function getSessionStatus(sessionId: string): Promise<{
  session_id: string;
  status: string;
  error_message?: string;
}> {
  const response = await fetch(`${API_URL}/api/generate/${sessionId}/status`);

  if (!response.ok) {
    throw new Error(`Failed to get session status: ${response.statusText}`);
  }

  return response.json();
}

export async function getFiles(sessionId: string): Promise<FilesResponse> {
  const response = await fetch(`${API_URL}/api/generate/${sessionId}/files`);

  if (!response.ok) {
    throw new Error(`Failed to get files: ${response.statusText}`);
  }

  return response.json();
}

export function createEventSource(sessionId: string): EventSource {
  return new EventSource(`${API_URL}/api/generate/${sessionId}/stream`);
}
