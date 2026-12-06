"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  History,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  approveTask,
  fetchMyTasks,
  fetchWorkflowDocumentPreview,
  getWorkflowDocumentViewUrl,
  rejectTask,
  sendBackTask,
  type WorkflowDocumentPreview,
  type WorkflowTaskData,
} from "@/services/workflow/workflow-service";

function formatMoney(amount?: number, currency = "BDT") {
  const val = Number(amount ?? 0);
  const symbol = currency === "BDT" ? "৳" : `${currency} `;
  return `${symbol}${val.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<WorkflowTaskData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<WorkflowTaskData | null>(null);
  const [docPreview, setDocPreview] = useState<WorkflowDocumentPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [remarks, setRemarks] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const loadData = () => {
    setLoading(true);
    fetchMyTasks()
      .then((list) => {
        setTasks(list);
        setSelectedTask((prev) =>
          prev ? list.find((item) => item.id === prev.id) || null : list[0] || null,
        );
      })
      .catch((err) => {
        console.error(err);
        setActionError(err instanceof Error ? err.message : "Failed to load pending tasks.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setActionError("");

    if (!selectedTask || !selectedTask.entityName || (!selectedTask.entityId && !selectedTask.documentNo)) {
      setDocPreview(null);
      setPreviewError("");
      setPreviewLoading(false);
      return;
    }

    async function loadDocumentPreview() {
      try {
        setPreviewLoading(true);
        setPreviewError("");
        const preview = await fetchWorkflowDocumentPreview(
          selectedTask!.entityName,
          selectedTask!.entityId,
          selectedTask!.documentNo,
        );
        if (!cancelled) {
          setDocPreview(preview);
        }
      } catch (err) {
        if (!cancelled) {
          setDocPreview(null);
          setPreviewError(
            err instanceof Error
              ? err.message
              : "Could not load document preview. Use 'View Full Document' to inspect it.",
          );
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    }

    void loadDocumentPreview();

    return () => {
      cancelled = true;
    };
  }, [selectedTask]);

  const executeAction = async (
    type: "APPROVE" | "REJECT" | "SEND_BACK",
    requireRemarks: boolean,
  ) => {
    if (!selectedTask) return;
    setActionError("");
    setActionSuccess("");

    if (requireRemarks && !remarks.trim()) {
      setActionError(
        type === "REJECT"
          ? "Remarks are required to reject a task."
          : "Remarks are required to send a task back.",
      );
      return;
    }

    setIsProcessing(true);
    try {
      if (type === "APPROVE") {
        await approveTask(selectedTask.id, remarks.trim());
        setActionSuccess(`Approved ${selectedTask.documentNo}.`);
      } else if (type === "REJECT") {
        await rejectTask(selectedTask.id, remarks.trim());
        setActionSuccess(`Rejected ${selectedTask.documentNo}.`);
      } else {
        await sendBackTask(selectedTask.id, remarks.trim());
        setActionSuccess(`Sent back ${selectedTask.documentNo}.`);
      }
      setSelectedTask(null);
      setDocPreview(null);
      setRemarks("");
      loadData();
    } catch (err) {
      console.error(err);
      setActionError(err instanceof Error ? err.message : "Failed to process workflow action.");
    } finally {
      setIsProcessing(false);
    }
  };

  const resolvedEntityId = selectedTask?.entityId || docPreview?.entityId || null;
  const fullDocUrl = selectedTask
    ? getWorkflowDocumentViewUrl(selectedTask.entityName, resolvedEntityId)
    : null;

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="flex items-center gap-3 text-2xl font-bold tracking-tight text-slate-900">
            <Clock className="text-indigo-600" />
            My Pending Tasks
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Inspect full document details and action your pending workflow approvals.
          </p>
        </div>

        {actionSuccess && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
            <CheckCircle size={16} />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <AlertTriangle size={16} />
            <span>{actionError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Pane: Pending Task List */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {loading ? (
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="animate-spin text-indigo-600" size={32} />
                </div>
              ) : tasks.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center p-8 text-center text-slate-500">
                  <CheckCircle size={48} className="mb-4 text-green-400" />
                  <p className="text-lg font-medium">All caught up!</p>
                  <p className="text-sm">You have no pending tasks to approve.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className={`cursor-pointer border-l-4 p-4 transition-colors hover:bg-slate-50 ${
                        selectedTask?.id === task.id
                          ? "border-indigo-500 bg-indigo-50/50"
                          : "border-transparent"
                      }`}
                      onClick={() => {
                        setSelectedTask(task);
                        setActionSuccess("");
                        setActionError("");
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {task.entityName} — {task.documentNo}
                          </p>
                          <p className="mt-1 text-xs font-medium text-slate-500">
                            Step {task.stepNo}: {task.stepName}
                          </p>
                          {task.workflowName && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {task.workflowName}
                            </p>
                          )}
                        </div>
                        <span className="inline-flex shrink-0 items-center rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">
                          {task.status}
                        </span>
                      </div>
                      <p className="mt-3 text-right text-xs text-slate-400">
                        Started:{" "}
                        {task.startedAt
                          ? new Date(task.startedAt).toLocaleString()
                          : "N/A"}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Right Pane: Document Preview + Approval History + Actions */}
          <div className="lg:col-span-7">
            {selectedTask ? (
              <div className="sticky top-8 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Action Required: {selectedTask.documentNo}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-slate-500">
                      {selectedTask.entityName} · Step {selectedTask.stepNo}:{" "}
                      {selectedTask.stepName}
                    </p>
                  </div>

                  {fullDocUrl && (
                    <Link
                      href={fullDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100"
                    >
                      <ExternalLink size={14} />
                      View Full Document
                    </Link>
                  )}
                </div>

                {/* Inline Document Preview */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      <FileText size={15} className="text-indigo-600" />
                      Document Details
                    </h3>
                    {docPreview?.status && (
                      <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                        {docPreview.status}
                      </span>
                    )}
                  </div>

                  {previewLoading ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                      <Loader2 className="animate-spin text-indigo-600" size={18} />
                      Loading document details...
                    </div>
                  ) : previewError ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                      {previewError}
                    </div>
                  ) : docPreview ? (
                    <div className="space-y-4">
                      {/* Summary Header Grid */}
                      <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200/80 bg-white p-3.5 text-xs sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            {docPreview.partnerLabel}
                          </span>
                          <span className="mt-0.5 block font-semibold text-slate-800">
                            {docPreview.partnerName}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            Document Date
                          </span>
                          <span className="mt-0.5 block font-semibold text-slate-800">
                            {docPreview.documentDate || "—"}
                          </span>
                        </div>
                        {docPreview.warehouseName && (
                          <div>
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Warehouse
                            </span>
                            <span className="mt-0.5 block font-semibold text-slate-800">
                              {docPreview.warehouseName}
                            </span>
                          </div>
                        )}
                        {docPreview.expectedDate && (
                          <div>
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Expected Delivery
                            </span>
                            <span className="mt-0.5 block font-semibold text-slate-800">
                              {docPreview.expectedDate}
                            </span>
                          </div>
                        )}
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400">
                            Total Amount
                          </span>
                          <span className="mt-0.5 block text-sm font-bold text-indigo-700">
                            {formatMoney(docPreview.totalAmount, docPreview.currency)}
                          </span>
                        </div>
                      </div>

                      {/* Line Items Table */}
                      {docPreview.lines.length > 0 && (
                        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                          <div className="max-h-56 overflow-auto">
                            <table className="w-full text-left text-xs">
                              <thead className="sticky top-0 bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
                                <tr>
                                  <th className="px-3 py-2">#</th>
                                  <th className="px-3 py-2">Product</th>
                                  <th className="px-3 py-2 text-right">Qty</th>
                                  <th className="px-3 py-2 text-right">Unit Price</th>
                                  {docPreview.lines.some((l) => (l.vatTotal ?? 0) > 0) && (
                                    <th className="px-3 py-2 text-right">VAT</th>
                                  )}
                                  <th className="px-3 py-2 text-right">Line Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-slate-700">
                                {docPreview.lines.map((line, idx) => (
                                  <tr key={line.id}>
                                    <td className="px-3 py-2 font-mono text-slate-400">
                                      {idx + 1}
                                    </td>
                                    <td className="px-3 py-2">
                                      <span className="font-semibold text-slate-800">
                                        {line.productLabel}
                                      </span>
                                      {line.sku && (
                                        <span className="ml-1.5 font-mono text-[10px] text-slate-400">
                                          ({line.sku})
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium">
                                      {line.quantity.toLocaleString()}
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {formatMoney(line.unitPrice, docPreview.currency)}
                                    </td>
                                    {docPreview.lines.some((l) => (l.vatTotal ?? 0) > 0) && (
                                      <td className="px-3 py-2 text-right">
                                        {formatMoney(line.vatTotal, docPreview.currency)}
                                      </td>
                                    )}
                                    <td className="px-3 py-2 text-right font-semibold text-slate-900">
                                      {formatMoney(line.lineTotal, docPreview.currency)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Totals Footer */}
                          <div className="flex flex-wrap justify-end gap-x-6 gap-y-1 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs">
                            {docPreview.subTotal !== undefined && (
                              <span className="text-slate-500">
                                Subtotal:{" "}
                                <strong className="text-slate-800">
                                  {formatMoney(docPreview.subTotal, docPreview.currency)}
                                </strong>
                              </span>
                            )}
                            {(docPreview.discountAmount ?? 0) > 0 && (
                              <span className="text-slate-500">
                                Discount:{" "}
                                <strong className="text-slate-800">
                                  -{formatMoney(docPreview.discountAmount, docPreview.currency)}
                                </strong>
                              </span>
                            )}
                            {(docPreview.taxAmount ?? 0) > 0 && (
                              <span className="text-slate-500">
                                VAT / Tax:{" "}
                                <strong className="text-slate-800">
                                  {formatMoney(docPreview.taxAmount, docPreview.currency)}
                                </strong>
                              </span>
                            )}
                            <span className="text-slate-700">
                              Grand Total:{" "}
                              <strong className="text-indigo-700">
                                {formatMoney(docPreview.totalAmount, docPreview.currency)}
                              </strong>
                            </span>
                          </div>
                        </div>
                      )}

                      {docPreview.remarks && (
                        <div className="rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                          <span className="font-bold uppercase text-[10px] text-slate-400">
                            Document Remarks:{" "}
                          </span>
                          {docPreview.remarks}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Inline preview is not configured for{" "}
                      <span className="font-semibold">{selectedTask.entityName}</span>.
                      {fullDocUrl ? " Use 'View Full Document' above." : ""}
                    </p>
                  )}
                </div>

                {/* Approval History */}
                {selectedTask.history && selectedTask.history.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      <History size={15} className="text-indigo-600" />
                      Previous Approval History
                    </h3>
                    <ul className="space-y-2.5">
                      {selectedTask.history.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-800">
                              Step {item.stepNo}
                            </span>
                            {item.username && (
                              <span className="ml-1.5 text-slate-500">
                                by {item.username}
                              </span>
                            )}
                            {item.remarks && (
                              <p className="mt-1 text-slate-600">&ldquo;{item.remarks}&rdquo;</p>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                item.action === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : item.action === "SENT_BACK"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-red-100 text-red-700"
                              }`}
                            >
                              {item.action}
                            </span>
                            {item.actionTime && (
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {new Date(item.actionTime).toLocaleString()}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Remarks & Action Buttons */}
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Remarks
                  </label>
                  <textarea
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-indigo-400 focus:ring-4 focus:ring-indigo-400/10"
                    placeholder="Enter approval, send-back, or rejection remarks..."
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => executeAction("APPROVE", false)}
                    disabled={isProcessing}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-green-700 disabled:opacity-50 hover:cursor-pointer"
                  >
                    {isProcessing ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <CheckCircle size={16} />
                    )}
                    Approve
                  </button>

                  {selectedTask.allowSendBack !== false && (
                    <button
                      type="button"
                      onClick={() => executeAction("SEND_BACK", true)}
                      disabled={isProcessing}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-amber-600 disabled:opacity-50 hover:cursor-pointer"
                    >
                      {isProcessing ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <RotateCcw size={16} />
                      )}
                      Send Back
                    </button>
                  )}

                  {selectedTask.allowReject !== false && (
                    <button
                      type="button"
                      onClick={() => executeAction("REJECT", true)}
                      disabled={isProcessing}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-red-700 disabled:opacity-50 hover:cursor-pointer"
                    >
                      {isProcessing ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <XCircle size={16} />
                      )}
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
                <p className="text-sm font-medium">
                  Select a task from the left to review document details and take action.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
