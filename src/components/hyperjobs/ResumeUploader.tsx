"use client";

import { useRef, useState } from "react";
import { getHyperJobsBrowserIdentity } from "../../lib/hyperjobs/browser-auth";

type ResumeUploaderProps = {
  onResumeParsed: (text: string, fileName: string) => void;
};

type UploaderState = "idle" | "uploading" | "done" | "error";

const ACCEPTED_EXTENSIONS = [".txt", ".docx", ".pdf"];

export default function ResumeUploader({ onResumeParsed }: ResumeUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [status, setStatus] = useState<UploaderState>("idle");
  const [fileName, setFileName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const extractText = async (file: File) => {
    const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;

    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      throw new Error("Use a .txt, .docx, or .pdf resume.");
    }

    const identity = await getHyperJobsBrowserIdentity();
    const formData = new FormData();
    formData.append("file", file);

    const headers: Record<string, string> = {};
    if (identity.accessToken) {
      headers.Authorization = `Bearer ${identity.accessToken}`;
    }

    const response = await fetch("/api/hyperjobs/extract-text", {
      method: "POST",
      headers,
      body: formData,
    });

    const data = (await response.json()) as { text?: string; error?: string };

    if (!response.ok || !data.text) {
      throw new Error(data.error || "Resume extraction failed.");
    }

    return data.text;
  };

  const handleFile = async (file: File | null) => {
    if (!file) {
      return;
    }

    setStatus("uploading");
    setFileName(file.name);
    setErrorMessage("");

    try {
      const text = await extractText(file);
      setStatus("done");
      onResumeParsed(text, file.name);
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Resume extraction failed.",
      );
    }
  };

  return (
    <div className="grid gap-3">
      <input
        accept={ACCEPTED_EXTENSIONS.join(",")}
        className="hidden"
        onChange={(event) => {
          const nextFile = event.target.files?.[0] ?? null;
          event.currentTarget.value = "";
          void handleFile(nextFile);
        }}
        ref={fileInputRef}
        type="file"
      />
      <button
        className={`grid min-h-64 place-items-center rounded-lg border border-dashed px-6 py-8 text-left transition ${
          dragActive
            ? "border-[var(--fm-border-accent)] bg-[var(--fm-melon-dim)]"
            : "border-[var(--fm-border)] bg-black/20 hover:border-[var(--fm-border-accent)] hover:bg-white/[0.03]"
        }`}
        onClick={() => fileInputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragActive(false);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          void handleFile(event.dataTransfer.files?.[0] ?? null);
        }}
        type="button"
      >
        <div className="max-w-md text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--fm-melon)]">
            Resume Upload
          </p>
          {status === "uploading" ? (
            <>
              <div className="mx-auto mt-5 h-10 w-10 animate-spin rounded-full border-2 border-[var(--fm-border-accent)] border-t-transparent" />
              <p className="mt-4 text-lg font-black text-white">Extracting text from {fileName}</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                HyperJobs handles parsing server-side so PDF and DOCX behave the same in Vercel and locally.
              </p>
            </>
          ) : status === "done" ? (
            <>
              <p className="mt-4 text-2xl font-black text-white">{fileName}</p>
              <p className="mt-2 text-sm leading-6 text-emerald-200">
                Resume loaded. Drop a new file anytime to replace it.
              </p>
            </>
          ) : status === "error" ? (
            <>
              <p className="mt-4 text-lg font-black text-white">Upload needs another pass.</p>
              <p className="mt-2 text-sm leading-6 text-red-200">{errorMessage}</p>
            </>
          ) : (
            <>
              <p className="mt-4 text-2xl font-black text-white">
                Drag your resume here
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Or click to browse. HyperJobs accepts .txt, .docx, and .pdf files.
              </p>
              <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">
                If your resume is old, outdated, or has gaps — that&apos;s 100% okay. Upload what
                you have and we will help you build from it.
              </p>
            </>
          )}
        </div>
      </button>
    </div>
  );
}
