"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import {
  fetchClinicalAuditLogs,
  reviewClinicalAuditLog,
} from "@/services/hospital/hospital-service";
import type { HmsClinicalAuditLogRecord } from "@/types/hospital/hospital";

export default function HospitalBreakGlassAuditPage() {
  const [logs, setLogs] = useState<HmsClinicalAuditLogRecord[]>([]);
  const [breakGlassOnly, setBreakGlassOnly] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async (onlyBg: boolean) => {
    try {
      const list = await fetchClinicalAuditLogs(onlyBg);
      setLogs(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clinical audit logs.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchClinicalAuditLogs(breakGlassOnly)
      .then((list) => {
        if (!cancelled) setLogs(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load audit logs.");
      });
    return () => {
      cancelled = true;
    };
  }, [breakGlassOnly]);

  const handleReview = async (id: number, status: "REVIEWED_OK" | "FLAGGED") => {
    setError(null);
    try {
      await reviewClinicalAuditLog(id, {
        reviewStatus: status,
        reviewNotes:
          status === "REVIEWED_OK"
            ? "Emergency access justified and verified by compliance officer."
            : "Flagged for formal privacy investigation.",
      });
      setNotice(`Audit entry #${id} marked ${status}.`);
      await loadLogs(breakGlassOnly);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit review.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <ShieldAlert size={22} className="text-amber-600" />
              Clinical Read Audit & Break-Glass Review Console
            </h1>
            <p className="text-xs text-text-secondary">
              Tamper-resistant audit trail for EMR reads, clinical mutations, prescriptions & emergency break-glass reviews (FR-HM-16, FR-HM-18, AC-08)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBreakGlassOnly((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
              breakGlassOnly ? "bg-amber-600 text-white border-amber-600" : "bg-bg-card border-border-dim text-text-secondary"
            }`}
          >
            {breakGlassOnly ? "Break-Glass Only" : "Show All Clinical Events"}
          </button>
          <button type="button" onClick={() => void loadLogs(breakGlassOnly)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">Time & Action</th>
              <th className="px-4 py-3 text-left">Patient / Ref</th>
              <th className="px-4 py-3 text-left">Actor & Purpose</th>
              <th className="px-4 py-3 text-left">Reason / Review Status</th>
              <th className="px-4 py-3 text-right">Compliance Review</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {logs.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No clinical audit events recorded yet.</td></tr>
            ) : (
              logs.map((item) => (
                <tr key={item.id} className={item.breakGlass ? "bg-amber-50/60" : ""}>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-bold text-text-primary">{item.actionType}</div>
                    <div className="text-text-secondary">{new Date(item.occurredAt).toLocaleString()}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">
                    Patient #{item.patientId}
                    <div className="text-text-secondary">{item.resourceRef || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>User #{item.actorUserId ?? "System"}</div>
                    <div className="text-text-secondary">{item.purpose}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>{item.reason || "—"}</div>
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      item.reviewStatus === "PENDING_REVIEW"
                        ? "bg-amber-100 text-amber-900"
                        : item.reviewStatus === "FLAGGED"
                          ? "bg-red-100 text-red-800"
                          : "bg-bg-surface text-text-secondary"
                    }`}>
                      {item.reviewStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {item.reviewStatus === "PENDING_REVIEW" && (
                      <>
                        <button type="button" onClick={() => void handleReview(item.id, "REVIEWED_OK")} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          <ShieldCheck size={12} /> Approve
                        </button>
                        <button type="button" onClick={() => void handleReview(item.id, "FLAGGED")} className="px-2.5 py-1 rounded-lg border border-red-300 text-red-700 text-xs font-semibold">
                          Flag
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
