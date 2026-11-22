"use client";

import { useState } from "react";
import { getHyperJobsBrowserIdentity } from "../../lib/hyperjobs/browser-auth";

type SupportPacketResumeUploadProps = {
  extractedAt: string;
  extractedText: string;
  fileName: string;
  onExtract: (attachment: {
    extractedAt: string;
    fileName: string;
    text: string;
  }) => void;
};

type UploadState = "idle" | "uploading" | "done" | "error";

const ACCEPTED_EXTENSIONS = [".txt", ".docx", ".pdf"];

function getFileExtension(fileName: string) {
  return `.${fileName.split(".").pop()?.toLowerCase() ?? ""}`;
}

function formatExtractedAt(value: string) {
  if (!value) {
    return "";
  }

  return new Date(value).toLocaleString();
}

export default function SupportPacketResumeUpload({
  extractedAt,
  extractedText,
  fileName,
  onExtract,
}: SupportPacketResumeUploadProps) {
  const [status, setStatus] = useState<UploadState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const extractText = async (file: File) => {
    const extension = getFileExtension(file.name);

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
    const data = (await response.json()) as { error?: string; text?: string };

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
    setErrorMessage("");

    try {
      const text = await extractText(file);
      onExtract({
        extractedAt: new Date().toISOString(),
        fileName: file.name,
        text,
      });
      setStatus("done");
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Resume extraction failed.",
      );
    }
  };

  const extractedLabel =
    extractedText && fileName
      ? `${extractedText.length.toLocaleString()} characters extracted${
          extractedAt ? ` on ${formatExtractedAt(extractedAt)}` : ""
        }.`
      : "";

  return (
    <div>
      <label className="flex cursor-pointer flex-col rounded-2xl border border-dashed border-white/15 bg-black/30 p-5 transition hover:border-[#00ff41]/40">
        <span className="text-sm font-semibold text-white">Upload resume</span>
        <span className="mt-2 text-sm text-white/60">
          Add a .txt, .docx, or .pdf resume. FM extracts the text server-side and saves it into this packet.
        </span>
        <span className="mt-2 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          If your resume is old, outdated, or has employment gaps — that&apos;s 100% okay. Upload
          whatever you have and we will help you build from it.
        </span>
        <input
          accept={ACCEPTED_EXTENSIONS.join(",")}
          className="sr-only"
          disabled={status === "uploading"}
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0] ?? null;
            input.value = "";
            void handleFile(file);
          }}
          type="file"
        />
        <span className="mt-4 inline-flex w-fit rounded-xl bg-[#00ff41] px-4 py-3 text-sm font-semibold text-black">
          {status === "uploading" ? "Extracting..." : "Choose file"}
        </span>
      </label>
      <p className="mt-3 text-sm text-white/60">
        {fileName ? `Attached resume: ${fileName}` : "No resume attached yet."}
      </p>
      {extractedLabel ? (
        <p className="mt-2 text-sm text-[#00ff41]">{extractedLabel}</p>
      ) : null}
      {status === "error" ? (
        <p className="mt-2 text-sm text-red-200">{errorMessage}</p>
      ) : null}
    </div>
  );
}
