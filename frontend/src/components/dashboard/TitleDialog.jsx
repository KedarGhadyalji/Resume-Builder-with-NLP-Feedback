import React from "react";
import { LoaderCircleIcon, UploadCloud, XIcon } from "lucide-react";
import AiNotice from "../AiNotice";
import { buttonClass } from "../AuthShell";
import Field from "../Field";

const HEADINGS = { create: "New resume", upload: "Import a PDF", rename: "Rename resume" };

// One dialog for creating, importing and renaming.
const TitleDialog = ({ mode, title, onTitle, file, onFile, busy, importUnavailable, onSubmit, onClose }) => {
  const blocked = mode === "upload" && importUnavailable;
  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center p-6 bg-desk/80"
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <form onSubmit={onSubmit} role="dialog" aria-modal="true" aria-label={HEADINGS[mode]} className="relative w-full max-w-md bg-paper text-ink p-8 shadow-2xl">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-4 right-4 p-1">
          <XIcon size={20} />
        </button>
        <h2 className="font-display text-2xl font-semibold">{HEADINGS[mode]}</h2>
        <Field label="Title" value={title} onChange={(e) => onTitle(e.target.value)} placeholder="e.g. Backend roles" autoFocus />

        {blocked && (
          <div className="mt-4">
            <AiNotice message="Importing a PDF uses AI, which is unavailable right now. You can still create a resume from scratch." />
          </div>
        )}
        {mode === "upload" && (
          <label className="mt-4 flex items-center gap-3 border border-dashed border-ink/40 p-4 cursor-pointer focus-within:outline-3">
            <UploadCloud size={22} />
            <span className="truncate">{file ? file.name : "Select your PDF"}</span>
            <input type="file" accept=".pdf" className="sr-only" onChange={(e) => onFile(e.target.files[0])} />
          </label>
        )}

        <button type="submit" className={`${buttonClass} flex items-center justify-center gap-2`} disabled={busy || blocked}>
          {busy && <LoaderCircleIcon className="animate-spin" size={18} />}
          {busy ? "Processing…" : "Confirm & Continue"}
        </button>
      </form>
    </div>
  );
};

export default TitleDialog;
