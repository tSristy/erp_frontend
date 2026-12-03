"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Bell, CreditCard, Users } from "lucide-react";
import { fetchStudents } from "@/services/education/students-service";
import { fetchGuardianPortalData } from "@/services/education/phase1c-service";
import type { StudentGuardianRecord, StudentRecord } from "@/types/education/students";
import type { PublishedResultRecord } from "@/types/education/operations";
import type { AcademicNoticeRecord } from "@/types/education/phase1c";

interface GuardianPortalPayload {
  student: StudentRecord;
  guardians: StudentGuardianRecord[];
  attendance: Array<{ attendancePercent: number; attendedSessions: number; totalSessions: number; shortageFlagged: boolean }>;
  results: PublishedResultRecord[];
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
  notices: AcademicNoticeRecord[];
}

export default function GuardianPortalPage() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [portal, setPortal] = useState<GuardianPortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStudents(false)
      .then((list) => {
        if (cancelled) return;
        setStudents(list);
        if (list.length > 0) setSelectedId(String(list[0].id));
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
    fetchGuardianPortalData(Number(selectedId))
      .then((data) => {
        if (!cancelled) {
          setPortal(data as unknown as GuardianPortalPayload);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load guardian portal.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const att = portal?.attendance?.[0];

  return (
    <div className="min-h-screen bg-bg-surface p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-bg-card border border-border-dim rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Users size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">Parent / Guardian Portal</h1>
              <p className="text-xs text-text-secondary">
                Monitor ward attendance, report cards, institutional notices, and ERP fee status (School / College / Medical College)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="rounded-xl border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select Ward / Student --</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
            </select>
            <Link href="/education" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue">
              Back to ERP
            </Link>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

        {portal && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase">Registered Guardians</div>
                <div className="text-sm font-semibold mt-1">
                  {portal.guardians.length > 0
                    ? portal.guardians.map((g) => `${g.fullName} (${g.relationship})`).join(", ")
                    : "None linked"}
                </div>
              </div>
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase">Attendance Status</div>
                <div className={`text-lg font-bold mt-1 ${att?.shortageFlagged ? "text-red-600" : "text-emerald-700"}`}>
                  {att ? `${att.attendancePercent}% (${att.attendedSessions}/${att.totalSessions})` : "No Sessions Yet"}
                </div>
              </div>
              <div className="bg-bg-card border border-border-dim rounded-xl p-4">
                <div className="text-xs text-text-secondary uppercase flex items-center gap-1"><CreditCard size={12} /> Fee Balance</div>
                <div className="text-lg font-bold text-amber-700 mt-1">{portal.outstandingBalance}</div>
                <div className="text-xs text-text-secondary">Paid {portal.totalPaid} of {portal.totalBilled}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Award size={15} className="text-accent-blue" /> Published Grades</h2>
                {portal.results.length === 0 ? (
                  <p className="text-xs text-text-secondary">No published results yet.</p>
                ) : (
                  portal.results.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim flex justify-between text-xs">
                      <span>Subject #{r.subjectId} ({r.totalMarks}/{r.maxMarks})</span>
                      <span className="font-bold text-accent-blue">{r.gradeLetter}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Bell size={15} className="text-accent-blue" /> Notices</h2>
                {portal.notices.slice(0, 5).map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs">
                    <div className="font-semibold">{n.title}</div>
                    <div className="text-text-secondary mt-0.5">{n.content}</div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
