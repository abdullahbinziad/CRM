"use client";

import { LoaderCircle, Upload } from "lucide-react";
import { useRef, useState } from "react";

type Props = { brandId: string; accept: string; label?: string; onUploaded: (url: string) => void };

/** Uploads one file to the proposal file store and returns its URL. */
export function UploadButton({ brandId, accept, label = "Upload", onUploaded }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("brandId", brandId);
      const res = await fetch("/api/proposals/files", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !json.url) throw new Error(json.error ?? "Upload failed");
      onUploaded(json.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="shrink-0">
      <input ref={input} type="file" accept={accept} className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      <button type="button" className="btn-secondary" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Upload className="size-4" />}
        {busy ? "Uploading…" : label}
      </button>
      {error && <p className="mt-1 max-w-60 text-xs text-red-600">{error}</p>}
    </div>
  );
}
