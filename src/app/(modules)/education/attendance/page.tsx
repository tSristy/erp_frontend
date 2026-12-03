"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, CheckSquare, Plus, RefreshCw, Save } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createAttendanceSession,
  fetchAttendanceRecords,
  fetchAttendanceSessions,
  fetchAttendanceSummary,
  fetchOfferings,
  fetchRegistrations,
  saveAttendanceRecords,
} from "@/services/education/operations-service";
import { fetchStudents } from "@/services/education/students-service";
import type {
  AttendanceSessionRecord,
  AttendanceStatus,
  AttendanceSummaryRow,
  CourseOfferingRecord,
} from "@/types/education/operations";
import type { StudentRecord } from "@/types/education/students";

export default function EducationAttendancePage() {
  const { profile, labels } = useEducationProfile();
  const [offerings, setOfferings] = useState<CourseOfferingRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [sessions, setSessions] = useState<AttendanceSessionRecord[]>([]);
  const [summary, setSummary] = useState<AttendanceSummaryRow[]>([]);

  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessionType, setSessionType] = useState(profile.attendanceMode === "DAILY_HOMEROOM" ? "DAILY" : "LECTURE");
  const [topic, setTopic] = useState("");

  const [activeSession, setActiveSession] = useState<AttendanceSessionRecord | null>(null);
  const [rosterMap, setRosterMap] = useState<Record<number, AttendanceStatus>>({});
  const [rosterStudents, setRosterStudents] = useState<StudentRecord[]>([]);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBase = useCallback(async (ofrId?: string) => {
    try {
      const idNum = ofrId ? Number(ofrId) : undefined;
      const [ofr, st, sess, sum] = await Promise.all([
        fetchOfferings(),
        fetchStudents(false),
        fetchAttendanceSessions(idNum),
        fetchAttendanceSummary(idNum),
      ]);
      setOfferings(ofr);
      setStudents(st);
      setSessions(sess);
      setSummary(sum);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attendance data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const idNum = selectedOfferingId ? Number(selectedOfferingId) : undefined;
    Promise.all([
      fetchOfferings(),
      fetchStudents(false),
      fetchAttendanceSessions(idNum),
      fetchAttendanceSummary(idNum),
    ])
      .then(([ofr, st, sess, sum]) => {
        if (cancelled) return;
        setOfferings(ofr);
        setStudents(st);
        setSessions(sess);
        setSummary(sum);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load attendance.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOfferingId]);

  const openSessionRollCall = async (sess: AttendanceSessionRecord) => {
    setActiveSession(sess);
    setNotice(null);
    setError(null);
    try {
      const [existing, regs] = await Promise.all([
        fetchAttendanceRecords(sess.id),
        sess.offeringId ? fetchRegistrations({ offeringId: sess.offeringId }) : Promise.resolve([]),
      ]);

      const regStudentIds = new Set(regs.map((r) => r.studentId));
      const targetStudents =
        regStudentIds.size > 0
          ? students.filter((s) => regStudentIds.has(s.id))
          : students;

      const map: Record<number, AttendanceStatus> = {};
      for (const s of targetStudents) {
        map[s.id] = "PRESENT";
      }
      for (const rec of existing) {
        map[rec.studentId] = rec.status;
      }

      setRosterStudents(targetStudents);
      setRosterMap(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open roll call.");
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createAttendanceSession({
        offeringId: selectedOfferingId ? Number(selectedOfferingId) : null,
        sessionDate,
        sessionType,
        topic: topic.trim() || undefined,
      });
      setTopic("");
      setNotice("Attendance session created. Mark roll call below.");
      await loadBase(selectedOfferingId);
      await openSessionRollCall(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create session.");
    }
  };

  const handleSaveRollCall = async () => {
    if (!activeSession) return;
    setError(null);
    setNotice(null);
    try {
      const payload = rosterStudents.map((s) => ({
        studentId: s.id,
        status: rosterMap[s.id] || "PRESENT",
      }));
      await saveAttendanceRecords(activeSession.id, payload);
      setNotice(`Saved attendance for ${payload.length} ${labels.studentLabel.toLowerCase()}(s). Shortage flags refreshed.`);
      await loadBase(selectedOfferingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save attendance.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/education" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <CheckSquare size={22} className="text-accent-blue" />
              Attendance & Shortage Tracking
            </h1>
            <p className="text-xs text-text-secondary">
              Record daily or per-session attendance · Shortage threshold: <strong>{profile.attendanceMinPercent}%</strong>
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void loadBase(selectedOfferingId)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* New Session Form */}
      <form onSubmit={handleCreateSession} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.subjectLabel} Offering</label>
          <select value={selectedOfferingId} onChange={(e) => setSelectedOfferingId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">All / Daily Homeroom</option>
            {offerings.map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Date *</label>
          <input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Type</label>
          <select value={sessionType} onChange={(e) => setSessionType(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="LECTURE">Lecture</option>
            <option value="DAILY">Daily Homeroom</option>
            <option value="PRACTICAL">Practical / Lab</option>
            <option value="CLINICAL">Clinical / Ward</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Topic / Session Note</label>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Thorax Dissection" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
          <Plus size={16} /> Start Session
        </button>
      </form>

      {/* Split: Sessions + Roll Call vs Shortage Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-bg-card border border-border-dim rounded-2xl p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase text-text-secondary">Recent Sessions ({sessions.length})</h2>
            <div className="flex flex-wrap gap-2">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void openSessionRollCall(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                    activeSession?.id === s.id
                      ? "bg-accent-blue text-white border-accent-blue"
                      : "bg-bg-surface border-border-dim text-text-primary hover:border-accent-blue"
                  }`}
                >
                  {s.sessionDate} · {s.sessionType}{s.topic ? ` (${s.topic})` : ""}
                </button>
              ))}
            </div>
          </div>

          {activeSession && (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-text-primary">
                  Roll Call — {activeSession.sessionDate} ({activeSession.sessionType})
                </h3>
                <button
                  type="button"
                  onClick={() => void handleSaveRollCall()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Save size={14} /> Save Attendance
                </button>
              </div>
              <div className="divide-y divide-border-dim">
                {rosterStudents.map((st) => (
                  <div key={st.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-semibold">{st.fullName}</span>{" "}
                      <span className="text-xs font-mono text-text-secondary">({st.studentCode})</span>
                    </div>
                    <div className="flex gap-1">
                      {(["PRESENT", "ABSENT", "LATE", "EXCUSED"] as AttendanceStatus[]).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setRosterMap((prev) => ({ ...prev, [st.id]: status }))}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                            rosterMap[st.id] === status
                              ? status === "ABSENT"
                                ? "bg-red-600 text-white border-red-600"
                                : "bg-accent-blue text-white border-accent-blue"
                              : "bg-bg-surface border-border-dim text-text-secondary"
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Shortage Summary Panel */}
        <div className="lg:col-span-5 bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Attendance Summary & Shortage Alerts (Min {profile.attendanceMinPercent}%)
          </div>
          <table className="w-full text-xs">
            <tbody className="divide-y divide-border-dim">
              {summary.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary">No attendance recorded yet.</td></tr>
              ) : (
                summary.map((row) => (
                  <tr key={row.studentId} className={row.shortageFlagged ? "bg-red-50/60" : ""}>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-text-primary">{row.studentName}</div>
                      <div className="font-mono text-text-secondary">{row.studentCode}</div>
                    </td>
                    <td className="px-4 py-2.5 text-text-secondary">
                      {row.attendedSessions}/{row.totalSessions}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold">
                      <span className={row.shortageFlagged ? "text-red-600 inline-flex items-center gap-1" : "text-emerald-700"}>
                        {row.shortageFlagged && <AlertTriangle size={12} />}
                        {row.attendancePercent}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
