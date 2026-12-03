"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BookOpen, Calendar, Stethoscope, UserCheck } from "lucide-react";
import { fetchFacultyProfiles } from "@/services/education/faculty-service";
import { fetchFacultyPortalData } from "@/services/education/phase1c-service";
import type { FacultyProfileRecord } from "@/types/education/students";
import type { CourseOfferingRecord, TimetableSlotRecord } from "@/types/education/operations";
import type { AcademicNoticeRecord, ClinicalRotationRecord, CompetencyLogRecord } from "@/types/education/phase1c";

interface FacultyPortalPayload {
  faculty: FacultyProfileRecord;
  offerings: CourseOfferingRecord[];
  timetable: TimetableSlotRecord[];
  supervisedRotations: ClinicalRotationRecord[];
  supervisedCompetencies: CompetencyLogRecord[];
  notices: AcademicNoticeRecord[];
}

export default function FacultyPortalPage() {
  const [facultyList, setFacultyList] = useState<FacultyProfileRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [portal, setPortal] = useState<FacultyPortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchFacultyProfiles()
      .then((list) => {
        if (cancelled) return;
        setFacultyList(list);
        if (list.length > 0) setSelectedId(String(list[0].id));
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load faculty.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    fetchFacultyPortalData(Number(selectedId))
      .then((data) => {
        if (!cancelled) {
          setPortal(data as unknown as FacultyPortalPayload);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load faculty portal.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  return (
    <div className="min-h-screen bg-bg-surface p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-bg-card border border-border-dim rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <UserCheck size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">Faculty & Clinical Supervisor Portal</h1>
              <p className="text-xs text-text-secondary">
                My teaching assignments, weekly schedule, attendance/marks shortcuts, supervised rotations & competency sign-offs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)} className="rounded-xl border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">-- Select Faculty --</option>
              {facultyList.map((f) => <option key={f.id} value={f.id}>{f.employeeName} ({f.academicRank || "Faculty"})</option>)}
            </select>
            <Link href="/education" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue">
              Back to ERP
            </Link>
          </div>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

        {portal && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><BookOpen size={15} className="text-accent-blue" /> Assigned Offerings ({portal.offerings.length})</h2>
                <div className="flex gap-2 text-xs">
                  <Link href="/education/attendance" className="text-accent-blue hover:underline">Take Attendance</Link>
                  <Link href="/education/examinations" className="text-accent-blue hover:underline">Enter Marks</Link>
                </div>
              </div>
              {portal.offerings.length === 0 ? (
                <p className="text-xs text-text-secondary">No assigned offerings yet.</p>
              ) : (
                portal.offerings.map((o) => (
                  <div key={o.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs flex justify-between">
                    <span className="font-semibold">{o.code} (Subject #{o.subjectId})</span>
                    <span className="text-text-secondary">{o.roomLabel || "TBD"}</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-bold flex items-center gap-1.5"><Calendar size={15} className="text-accent-blue" /> Teaching Timetable ({portal.timetable.length})</h2>
              {portal.timetable.length === 0 ? (
                <p className="text-xs text-text-secondary">No scheduled slots yet.</p>
              ) : (
                portal.timetable.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs flex justify-between">
                    <span className="font-semibold">{t.dayOfWeek} · {t.startTime.slice(0, 5)}–{t.endTime.slice(0, 5)}</span>
                    <span className="text-text-secondary">{t.roomCode} ({t.sessionType})</span>
                  </div>
                ))
              )}
            </div>

            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold flex items-center gap-1.5"><Stethoscope size={15} className="text-emerald-600" /> Clinical Supervision ({portal.supervisedRotations.length})</h2>
                <Link href="/education/clinical-training" className="text-xs text-accent-blue hover:underline">Sign Off Logbook</Link>
              </div>
              {portal.supervisedRotations.length === 0 ? (
                <p className="text-xs text-text-secondary">No supervised rotations assigned.</p>
              ) : (
                portal.supervisedRotations.map((r) => (
                  <div key={r.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs flex justify-between">
                    <span className="font-semibold">{r.rotationCode} · {r.departmentName} (Student #{r.studentId})</span>
                    <span>{r.attendedDays}/{r.requiredDays}d · {r.status}</span>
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
        )}
      </div>
    </div>
  );
}
