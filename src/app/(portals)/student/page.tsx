"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Bell, Calendar, CreditCard, GraduationCap, Library, Stethoscope } from "lucide-react";
import { fetchStudents } from "@/services/education/students-service";
import { fetchStudentPortalData } from "@/services/education/phase1c-service";
import type { StudentRecord } from "@/types/education/students";
import type { PublishedResultRecord, StudentFeeChargeRecord, TimetableSlotRecord } from "@/types/education/operations";
import type { AcademicNoticeRecord, ClinicalRotationRecord, LibraryLoanRecord } from "@/types/education/phase1c";

interface StudentPortalPayload {
  student: StudentRecord;
  timetable: TimetableSlotRecord[];
  attendance: Array<{ attendancePercent: number; attendedSessions: number; totalSessions: number; shortageFlagged: boolean }>;
  results: PublishedResultRecord[];
  charges: StudentFeeChargeRecord[];
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
  rotations: ClinicalRotationRecord[];
  libraryLoans: LibraryLoanRecord[];
  notices: AcademicNoticeRecord[];
}

export default function StudentPortalPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [portal, setPortal] = useState<StudentPortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStudents(false)
      .then((list) => {
        if (cancelled) return;
        setStudents(list);
        if (list.length > 0) {
          setSelectedId(String(list[0].id));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load students.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    fetchStudentPortalData(Number(selectedId))
      .then((data) => {
        if (!cancelled) {
          setPortal(data as unknown as StudentPortalPayload);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load student portal.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const att = portal?.attendance?.[0];

  return (
    <div className="min-h-screen bg-bg-surface p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-bg-card border border-border-dim rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-accent-blue/10 text-accent-blue flex items-center justify-center">
              <GraduationCap size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">Student Self-Service Portal</h1>
              <p className="text-xs text-text-secondary">
                Schedule, attendance, published results, clinical rotations, library loans, notices & authoritative ERP fee balance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-xl border border-border-dim bg-bg-surface px-3 py-2 text-sm"
            >
              <option value="">-- Select Student --</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>
              ))}
            </select>
            <Link href="/education" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue">
              Back to ERP
            </Link>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

        {portal && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase">Student ID</div>
                <div className="text-lg font-bold font-mono mt-1">{portal.student.studentCode}</div>
                <div className="text-xs text-text-secondary">{portal.student.fullName}</div>
              </div>
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase">Attendance</div>
                <div className={`text-lg font-bold mt-1 ${att?.shortageFlagged ? "text-red-600" : "text-emerald-700"}`}>
                  {att ? `${att.attendancePercent}%` : "No Data"}
                </div>
                <div className="text-xs text-text-secondary">{att ? `${att.attendedSessions}/${att.totalSessions} sessions` : "—"}</div>
              </div>
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase">Published Results</div>
                <div className="text-lg font-bold mt-1">{portal.results.length}</div>
                <div className="text-xs text-text-secondary">
                  <Link href="/education/credentials" className="text-accent-blue hover:underline">View Transcript</Link>
                </div>
              </div>
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase flex items-center gap-1"><CreditCard size={12} /> Outstanding Balance</div>
                <div className="text-lg font-bold text-amber-700 mt-1">{portal.outstandingBalance}</div>
                <div className="text-xs text-text-secondary">Paid {portal.totalPaid} / Billed {portal.totalBilled}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Calendar size={15} className="text-accent-blue" /> Weekly Timetable ({portal.timetable.length})</h2>
                {portal.timetable.length === 0 ? (
                  <p className="text-xs text-text-secondary">No scheduled slots yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {portal.timetable.map((t) => (
                      <div key={t.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim flex justify-between">
                        <span className="font-semibold">{t.dayOfWeek} · {t.startTime.slice(0, 5)}–{t.endTime.slice(0, 5)}</span>
                        <span className="text-text-secondary">{t.roomCode} ({t.sessionType})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Award size={15} className="text-accent-blue" /> Published Results ({portal.results.length})</h2>
                {portal.results.length === 0 ? (
                  <p className="text-xs text-text-secondary">No published results yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {portal.results.map((r) => (
                      <div key={r.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim flex justify-between">
                        <span className="font-semibold">Subject #{r.subjectId} · {r.totalMarks}/{r.maxMarks} ({r.percentage}%)</span>
                        <span className="font-bold text-accent-blue">{r.gradeLetter} ({r.gradePoint})</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Stethoscope size={15} className="text-emerald-600" /> Clinical Rotations & Library</h2>
                <div className="space-y-2 text-xs">
                  {portal.rotations.map((rot) => (
                    <div key={rot.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim flex justify-between">
                      <span className="font-semibold">{rot.departmentName} ({rot.startDate} → {rot.endDate})</span>
                      <span>{rot.attendedDays}/{rot.requiredDays}d · {rot.status}</span>
                    </div>
                  ))}
                  {portal.libraryLoans.map((loan) => (
                    <div key={loan.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim flex justify-between">
                      <span className="inline-flex items-center gap-1"><Library size={12} /> Loan {loan.loanNo} (Due {loan.dueDate})</span>
                      <span className="font-semibold">{loan.status}</span>
                    </div>
                  ))}
                  {portal.rotations.length === 0 && portal.libraryLoans.length === 0 && (
                    <p className="text-text-secondary">No active clinical rotations or library loans.</p>
                  )}
                </div>
              </div>

              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Bell size={15} className="text-accent-blue" /> Academic Notices ({portal.notices.length})</h2>
                <div className="space-y-2 text-xs">
                  {portal.notices.slice(0, 6).map((n) => (
                    <div key={n.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim">
                      <div className="font-semibold text-text-primary">{n.title}</div>
                      <div className="text-text-secondary mt-0.5 line-clamp-2">{n.content}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
