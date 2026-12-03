"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileEdit, RefreshCw, ShieldCheck, XCircle } from "lucide-react";
import {
  decideResultCorrection,
  fetchPublishedResults,
  fetchResultCorrections,
  submitResultCorrection,
} from "@/services/education/operations-service";
import { fetchStudents } from "@/services/education/students-service";
import type { PublishedResultRecord, ResultCorrectionRecord } from "@/types/education/operations";
import type { StudentRecord } from "@/types/education/students";

export default function EducationResultCorrectionsPage() {
  const [results, setResults] = useState<PublishedResultRecord[]>([]);
  const [corrections, setCorrections] = useState<ResultCorrectionRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);

  const [publishedResultId, setPublishedResultId] = useState("");
  const [afterMarks, setAfterMarks] = useState("");
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [res, corr, st] = await Promise.all([
        fetchPublishedResults(),
        fetchResultCorrections(),
        fetchStudents(false),
      ]);
      setResults(res);
      setCorrections(corr);
      setStudents(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load result corrections.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchPublishedResults(), fetchResultCorrections(), fetchStudents(false)])
      .then(([res, corr, st]) => {
        if (cancelled) return;
        setResults(res);
        setCorrections(corr);
        setStudents(st);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load corrections.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const studentMap = new Map(students.map((s) => [s.id, `${s.studentCode} · ${s.fullName}`]));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await submitResultCorrection({
        publishedResultId: Number(publishedResultId),
        afterMarks: Number(afterMarks),
        reason: reason.trim(),
      });
      setPublishedResultId("");
      setAfterMarks("");
      setReason("");
      setNotice(`Correction request ${created.requestNo} submitted to ERP Workflow for approval.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit correction.");
    }
  };

  const handleDecision = async (id: number, approve: boolean) => {
    setError(null);
    setNotice(null);
    try {
      await decideResultCorrection(
        id,
        approve,
        approve ? "Approved by authorized Exam Controller" : "Rejected by Exam Controller"
      );
      setNotice(
        approve
          ? "Correction approved — new immutable versioned result snapshot created with full audit trail."
          : "Correction request rejected."
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed.");
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/education/examinations" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <FileEdit size={22} className="text-accent-blue" />
              Post-Publication Result Corrections (AC-06)
            </h1>
            <p className="text-xs text-text-secondary">
              Published results are never silently overwritten; every amendment records reason, approver, workflow ID, and before/after snapshots
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void loadAll()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <form onSubmit={handleSubmit} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-text-secondary mb-1">Published Result *</label>
          <select value={publishedResultId} onChange={(e) => setPublishedResultId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Published Result --</option>
            {results.map((r) => (
              <option key={r.id} value={r.id}>
                #{r.id} · {studentMap.get(r.studentId) || r.studentId} · {r.totalMarks}/{r.maxMarks} ({r.gradeLetter}, v{r.versionNo})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Revised Marks *</label>
          <input type="number" step="0.5" value={afterMarks} onChange={(e) => setAfterMarks(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
          Submit Correction
        </button>
        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-text-secondary mb-1">Justification / Audit Reason *</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="e.g. Recount verification approved by Exam Board memo #2026-14" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
      </form>

      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">Request</th>
              <th className="px-4 py-3 text-left">Student</th>
              <th className="px-4 py-3 text-left">Before → After</th>
              <th className="px-4 py-3 text-left">Reason & Status</th>
              <th className="px-4 py-3 text-right">Approval</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {corrections.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No result correction requests recorded.</td></tr>
            ) : (
              corrections.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {c.requestNo}
                    {c.workflowInstanceId && <div className="text-text-secondary">WF #{c.workflowInstanceId}</div>}
                  </td>
                  <td className="px-4 py-3">{studentMap.get(c.studentId) || `#${c.studentId}`}</td>
                  <td className="px-4 py-3 font-semibold">
                    {c.beforeMarks} ({c.beforeGrade}) → <span className="text-accent-blue">{c.afterMarks} ({c.afterGrade})</span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>{c.reason}</div>
                    <div className="font-semibold mt-0.5 text-text-secondary">{c.status}</div>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {c.status === "PENDING_APPROVAL" && (
                      <>
                        <button type="button" onClick={() => void handleDecision(c.id, true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          <ShieldCheck size={13} /> Approve
                        </button>
                        <button type="button" onClick={() => void handleDecision(c.id, false)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold">
                          <XCircle size={13} /> Reject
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
