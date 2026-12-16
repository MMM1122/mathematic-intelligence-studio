/** Browser-only helpers for downloading files and recording canvases. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, filename: string, mime = "application/json"): void {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export function downloadJSON(data: unknown, filename: string): void {
  downloadText(JSON.stringify(data, null, 2), filename);
}

export function toCSV(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function exportCanvasPNG(canvas: HTMLCanvasElement, filename: string): void {
  canvas.toBlob((b) => b && downloadBlob(b, filename), "image/png");
}

export function recordingSupported(): boolean {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") return false;
  const c = document.createElement("canvas");
  return typeof c.captureStream === "function" && pickMime() !== null;
}

function pickMime(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const m of ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) if (MediaRecorder.isTypeSupported(m)) return m;
  return null;
}

/** Start recording a canvas to WebM. Returns a stop function that downloads the file. */
export function startCanvasRecording(canvas: HTMLCanvasElement, filename: string): () => void {
  const mime = pickMime();
  if (!mime) throw new Error("WebM recording is not supported in this browser.");
  const stream = canvas.captureStream(60);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => downloadBlob(new Blob(chunks, { type: "video/webm" }), filename);
  rec.start(250);
  return () => rec.state !== "inactive" && rec.stop();
}
