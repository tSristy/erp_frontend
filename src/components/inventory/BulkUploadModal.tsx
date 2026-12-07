"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import type { BulkUploadResult } from "@/types/inventory/inventory";

interface ColumnHint {
  name: string;
  required?: boolean;
}

interface BulkUploadModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  identifierLabel: string;
  updateExistingLabel?: string;
  createdDocumentLabel?: string;
  secondaryDocumentLabel?: string;
  columns: ColumnHint[];
  onDownloadTemplate: (format: "xlsx" | "csv") => Promise<void>;
  onUpload: (file: File, updateExisting: boolean) => Promise<BulkUploadResult>;
  onUploadSuccess?: () => void;
}

function parseCsvPreview(text: string): { headers: string[]; rows: string[][] } {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return { headers: [], rows: [] };

  const splitLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = splitLine(lines[0]);
  const rows = lines.slice(1, 6).map(splitLine);
  return { headers, rows };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function BulkUploadModal({
  open,
  onClose,
  title,
  description,
  identifierLabel,
  updateExistingLabel,
  createdDocumentLabel = "Document No",
  secondaryDocumentLabel,
  columns,
  onDownloadTemplate,
  onUpload,
  onUploadSuccess,
}: BulkUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvPreview, setCsvPreview] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [downloadingFormat, setDownloadingFormat] = useState<"xlsx" | "csv" | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<BulkUploadResult | null>(null);

  if (!open) return null;

  const resetState = () => {
    setSelectedFile(null);
    setCsvPreview(null);
    setErrorMessage("");
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClose = () => {
    if (uploading) return;
    resetState();
    onClose();
  };

  const acceptFile = (file: File | undefined | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".xlsx") && !lower.endsWith(".xls") && !lower.endsWith(".csv")) {
      setErrorMessage("Unsupported file type. Please select an Excel (.xlsx, .xls) or CSV (.csv) file.");
      return;
    }

    setErrorMessage("");
    setResult(null);
    setSelectedFile(file);

    if (lower.endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        setCsvPreview(parseCsvPreview(text));
      };
      reader.readAsText(file);
    } else {
      setCsvPreview(null);
    }
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const droppedFile = event.dataTransfer.files?.[0];
    acceptFile(droppedFile);
  };

  const handleDownload = async (format: "xlsx" | "csv") => {
    try {
      setDownloadingFormat(format);
      setErrorMessage("");
      await onDownloadTemplate(format);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to download template.");
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select a spreadsheet file first.");
      return;
    }

    try {
      setUploading(true);
      setErrorMessage("");
      const uploadResult = await onUpload(selectedFile, updateExisting);
      setResult(uploadResult);
      if ((uploadResult.createdCount > 0 || uploadResult.updatedCount > 0) && onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to upload file.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-accent-blue">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">{title}</h2>
              <p className="text-xs text-slate-500">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={uploading}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 hover:cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!result ? (
            <>
              {/* Step 1: Download Template */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      1. Download Template
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Use the Excel template (includes an Instructions sheet) or CSV template to prepare your data.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDownload("xlsx")}
                      disabled={downloadingFormat !== null || uploading}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-accent-blue hover:text-accent-blue disabled:opacity-60 hover:cursor-pointer"
                    >
                      {downloadingFormat === "xlsx" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Download size={14} />
                      )}
                      Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload("csv")}
                      disabled={downloadingFormat !== null || uploading}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all hover:border-accent-blue hover:text-accent-blue disabled:opacity-60 hover:cursor-pointer"
                    >
                      {downloadingFormat === "csv" ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Download size={14} />
                      )}
                      CSV (.csv)
                    </button>
                  </div>
                </div>

                {/* Column Hints */}
                <div className="mt-3 border-t border-slate-200/70 pt-3">
                  <p className="mb-2 text-[11px] font-semibold text-slate-500">
                    Supported columns (<span className="text-red-500">*</span> required):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {columns.map((col) => (
                      <span
                        key={col.name}
                        className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${
                          col.required
                            ? "border border-blue-200 bg-blue-50 font-semibold text-blue-700"
                            : "border border-slate-200 bg-white text-slate-600"
                        }`}
                      >
                        {col.name}
                        {col.required && <span className="ml-0.5 text-red-500">*</span>}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 2: Upload File */}
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                  2. Select File to Upload
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-all hover:cursor-pointer ${
                    isDragging
                      ? "border-accent-blue bg-blue-50/50"
                      : selectedFile
                        ? "border-emerald-300 bg-emerald-50/30"
                        : "border-slate-200 bg-slate-50/40 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => acceptFile(e.target.files?.[0])}
                  />
                  <div
                    className={`mb-3 flex h-12 w-12 items-center justify-center rounded-full ${
                      selectedFile ? "bg-emerald-100 text-emerald-600" : "bg-blue-50 text-accent-blue"
                    }`}
                  >
                    {selectedFile ? <FileSpreadsheet size={22} /> : <Upload size={22} />}
                  </div>

                  {selectedFile ? (
                    <>
                      <p className="text-sm font-semibold text-slate-900">{selectedFile.name}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatBytes(selectedFile.size)} · Click or drag another file to replace
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-semibold text-slate-800">
                        Drag and drop your Excel or CSV file here
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        or click to browse · Supports <span className="font-semibold">.xlsx</span>,{" "}
                        <span className="font-semibold">.xls</span>, and <span className="font-semibold">.csv</span> (up to 10 MB)
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* CSV Preview */}
              {csvPreview && csvPreview.headers.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-4 py-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Quick CSV Preview (first {csvPreview.rows.length} rows)
                    </p>
                  </div>
                  <div className="max-h-44 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold text-slate-600">
                        <tr>
                          {csvPreview.headers.map((header, idx) => (
                            <th key={idx} className="whitespace-nowrap border-b border-slate-100 px-3 py-2">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {csvPreview.rows.map((row, rowIdx) => (
                          <tr key={rowIdx} className="hover:bg-slate-50/70">
                            {csvPreview.headers.map((_, colIdx) => (
                              <td key={colIdx} className="max-w-[180px] truncate whitespace-nowrap px-3 py-1.5">
                                {row[colIdx] || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Option: Update existing */}
              {updateExistingLabel && (
                <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 hover:cursor-pointer">
                  <input
                    type="checkbox"
                    checked={updateExisting}
                    onChange={(e) => setUpdateExisting(e.target.checked)}
                    disabled={uploading}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
                  />
                  <div>
                    <span className="block text-xs font-semibold text-slate-800">
                      {updateExistingLabel}
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      When unchecked, rows matching an existing {identifierLabel} will be skipped instead of updated.
                    </span>
                  </div>
                </label>
              )}
            </>
          ) : (
            /* Upload Result View */
            <div className="space-y-5">
              <div
                className={`flex items-start gap-3 rounded-xl border p-4 ${
                  result.failedCount === 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                {result.failedCount === 0 ? (
                  <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                ) : (
                  <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {result.failedCount === 0
                      ? "Bulk upload completed successfully!"
                      : "Bulk upload completed with some warnings/errors."}
                  </p>
                  <p className="mt-0.5 text-xs opacity-90">
                    Processed {result.totalRows} data row{result.totalRows === 1 ? "" : "s"} from{" "}
                    <span className="font-semibold">{selectedFile?.name}</span>.
                  </p>
                </div>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <StatCard label="Total Rows" value={result.totalRows} tone="slate" />
                <StatCard label="Created" value={result.createdCount} tone="emerald" />
                <StatCard label="Updated" value={result.updatedCount} tone="blue" />
                <StatCard label="Skipped" value={result.skippedCount} tone="amber" />
                <StatCard label="Failed" value={result.failedCount} tone="red" />
              </div>

              {/* Created Documents Table */}
              {result.createdRecords && result.createdRecords.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-white">
                  <div className="border-b border-emerald-100 bg-emerald-50/50 px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Created Documents ({result.createdRecords.length})
                    </p>
                  </div>
                  <div className="max-h-56 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="border-b border-slate-100 px-4 py-2">{identifierLabel}</th>
                          <th className="border-b border-slate-100 px-4 py-2">{createdDocumentLabel}</th>
                          {secondaryDocumentLabel && (
                            <th className="border-b border-slate-100 px-4 py-2">{secondaryDocumentLabel}</th>
                          )}
                          <th className="border-b border-slate-100 px-4 py-2">Lines</th>
                          <th className="border-b border-slate-100 px-4 py-2">Status / Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.createdRecords.map((rec, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-2 font-medium text-slate-700">{rec.groupKey}</td>
                            <td className="whitespace-nowrap px-4 py-2 font-mono font-semibold text-slate-900">{rec.documentNo}</td>
                            {secondaryDocumentLabel && (
                              <td className="whitespace-nowrap px-4 py-2 font-mono font-semibold text-accent-blue">
                                {rec.secondaryDocumentNo || "—"}
                              </td>
                            )}
                            <td className="whitespace-nowrap px-4 py-2 text-slate-600">{rec.lineCount}</td>
                            <td className="px-4 py-2 text-emerald-700">{rec.summary || "Created"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Row Errors / Skipped Table */}
              {result.errors && result.errors.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Row Details ({result.errors.length})
                    </p>
                  </div>
                  <div className="max-h-60 overflow-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                        <tr>
                          <th className="border-b border-slate-100 px-4 py-2">Row #</th>
                          <th className="border-b border-slate-100 px-4 py-2">{identifierLabel}</th>
                          <th className="border-b border-slate-100 px-4 py-2">Message</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {result.errors.map((err, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="whitespace-nowrap px-4 py-2 font-mono font-semibold text-slate-700">
                              {err.rowNumber}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 font-medium text-slate-800">
                              {err.identifier || "—"}
                            </td>
                            <td className="px-4 py-2 text-red-600">{err.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          {!result ? (
            <>
              <button
                type="button"
                onClick={handleClose}
                disabled={uploading}
                className="rounded-lg px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50 hover:cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUploadSubmit}
                disabled={!selectedFile || uploading}
                className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
              >
                {uploading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload size={15} />
                    Upload &amp; Import
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={resetState}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-700 transition-colors hover:bg-slate-50 hover:cursor-pointer"
              >
                <RefreshCw size={14} />
                Upload Another
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-blue-700 hover:cursor-pointer"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "slate" | "emerald" | "blue" | "amber" | "red";
}) {
  const styles: Record<typeof tone, string> = {
    slate: "border-slate-200 bg-slate-50 text-slate-800",
    emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
    blue: "border-blue-200 bg-blue-50 text-blue-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    red: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <div className={`rounded-xl border px-3.5 py-3 text-center ${styles[tone]}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
