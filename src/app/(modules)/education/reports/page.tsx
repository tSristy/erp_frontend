"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart2, Download, Printer } from "lucide-react";
import { fetchAcademicReportOverview } from "@/services/education/phase1c-service";
import type { AcademicReportOverview } from "@/types/education/phase1c";

export default function EducationReportsPage() {
  const [report, setReport] = useState<AcademicReportOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAcademicReportOverview()
      .then((data) => {
        if (!cancelled) setReport(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load reports.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const exportShortageCsv = () => {
    if (!report) return;
    const rows = [
      ["Student Code", "Student Name", "Attendance %", "Threshold %"],
      ...report.attendanceShortageList.map((r) => [
        r.studentCode,
        r.studentName,
        String(r.attendancePercent),
        String(r.thresholdPercent),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "attendance-shortage-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/education" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <BarChart2 size={22} className="text-accent-blue" />
              Academic Reports & Analytics
            </h1>
            <p className="text-xs text-text-secondary">
              Scoped admission funnel, enrollment, attendance shortages, exam outcomes, clinical rotations & ERP finance reconciliation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={exportShortageCsv} disabled={!report} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-xs font-semibold hover:border-accent-blue">
            <Download size={14} /> Export Shortage CSV
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-blue text-white text-xs font-semibold hover:bg-blue-700">
            <Printer size={14} /> Print Summary
          </button>
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-bg-card border border-border-dim rounded-xl p-5">
              <div className="text-xs uppercase text-text-secondary">Admissions Funnel</div>
              <div className="text-2xl font-bold mt-1">{report.totalApplications}</div>
              <div className="text-xs text-text-secondary mt-1">Applications received</div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-xl p-5">
              <div className="text-xs uppercase text-text-secondary">Students & Enrollments</div>
              <div className="text-2xl font-bold mt-1">{report.totalStudents}</div>
              <div className="text-xs text-text-secondary mt-1">{report.activeEnrollments} enrollments · {report.duplicateFlaggedStudents} dup flags</div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-xl p-5">
              <div className="text-xs uppercase text-text-secondary">Published Results</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1">{report.resultsPassedCount} / {report.publishedResultsCount}</div>
              <div className="text-xs text-text-secondary mt-1">Passed · {report.resultsFailedCount} failed</div>
            </div>
            <div className="bg-bg-card border border-border-dim rounded-xl p-5">
              <div className="text-xs uppercase text-text-secondary">Clinical & Library</div>
              <div className="text-2xl font-bold mt-1">{report.clinicalRotationsCompleted}/{report.clinicalRotationsTotal}</div>
              <div className="text-xs text-text-secondary mt-1">Rotations done · {report.libraryActiveLoans} books out ({report.libraryOverdueLoans} overdue)</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-text-primary">Admission Funnel Breakdown</h2>
              <div className="space-y-2">
                {Object.entries(report.admissionFunnel).length === 0 ? (
                  <p className="text-xs text-text-secondary">No admission applications recorded yet.</p>
                ) : (
                  Object.entries(report.admissionFunnel).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between text-sm py-1 border-b border-border-dim last:border-0">
                      <span className="font-medium">{status.replaceAll("_", " ")}</span>
                      <span className="font-bold text-accent-blue">{count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-text-primary">
                Attendance Shortage List ({report.attendanceShortageCount})
              </h2>
              {report.attendanceShortageList.length === 0 ? (
                <p className="text-xs text-emerald-700">No students currently below the attendance threshold.</p>
              ) : (
                <table className="w-full text-xs">
                  <tbody className="divide-y divide-border-dim">
                    {report.attendanceShortageList.map((row) => (
                      <tr key={row.studentId}>
                        <td className="py-2 font-semibold">{row.studentCode} · {row.studentName}</td>
                        <td className="py-2 text-right font-bold text-red-600">{row.attendancePercent}% (Min {row.thresholdPercent}%)</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {report.financeReconciliation && (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-text-primary">ERP Finance Reconciliation Summary</h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Billed: <strong>{report.financeReconciliation.totalBilledAmount}</strong> · Collected:{" "}
                  <strong>{report.financeReconciliation.totalCollectedAmount}</strong> · Variance:{" "}
                  {report.financeReconciliation.billingVariance} / {report.financeReconciliation.collectionVariance}
                </p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${report.financeReconciliation.reconciled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                {report.financeReconciliation.reconciled ? "Reconciled with ERP GL" : "Reconciliation Action Required"}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
