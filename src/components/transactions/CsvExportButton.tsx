"use client";
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";

export default function CsvExportButton({ onExport, label = "Download CSV" }: {
  onExport: () => Promise<unknown>;
  label?: string;
}) {
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" disabled={working} onClick={async () => {
        setWorking(true);
        setError("");
        try { await onExport(); }
        catch (failure) { setError(failure instanceof Error ? failure.message : "Download failed."); }
        finally { setWorking(false); }
      }} className="inline-flex h-10 whitespace-nowrap items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-60">
        {working ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
        {working ? "Preparing CSV…" : label}
      </button>
      {error && <p role="alert" className="max-w-80 text-right text-xs text-red-600">{error}</p>}
    </div>
  );
}
