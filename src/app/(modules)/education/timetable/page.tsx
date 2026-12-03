"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Calendar, CheckCircle2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createTimetableSlot,
  deleteTimetableSlot,
  fetchOfferings,
  fetchTimetable,
} from "@/services/education/operations-service";
import { fetchCohorts, fetchSubjects } from "@/services/education/academic-structure-service";
import { fetchFacultyProfiles } from "@/services/education/faculty-service";
import type { CourseOfferingRecord, DayOfWeek, TimetableSlotRecord } from "@/types/education/operations";
import type { StudentCohortRecord, SubjectRecord } from "@/types/education/academic-structure";
import type { FacultyProfileRecord } from "@/types/education/students";

const DAYS: DayOfWeek[] = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

export default function EducationTimetablePage() {
  const { labels } = useEducationProfile();
  const [slots, setSlots] = useState<TimetableSlotRecord[]>([]);
  const [offerings, setOfferings] = useState<CourseOfferingRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);
  const [faculty, setFaculty] = useState<FacultyProfileRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [clashes, setClashes] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [offeringId, setOfferingId] = useState("");
  const [dayOfWeek, setDayOfWeek] = useState<DayOfWeek>("SUNDAY");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [roomCode, setRoomCode] = useState("");
  const [sessionType, setSessionType] = useState("LECTURE");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tt, ofr, sub, coh, fac] = await Promise.all([
        fetchTimetable(),
        fetchOfferings(),
        fetchSubjects(),
        fetchCohorts(),
        fetchFacultyProfiles(),
      ]);
      setSlots(tt);
      setOfferings(ofr);
      setSubjects(sub);
      setCohorts(coh);
      setFaculty(fac);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load timetable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchTimetable(), fetchOfferings(), fetchSubjects(), fetchCohorts(), fetchFacultyProfiles()])
      .then(([tt, ofr, sub, coh, fac]) => {
        if (cancelled) return;
        setSlots(tt);
        setOfferings(ofr);
        setSubjects(sub);
        setCohorts(coh);
        setFaculty(fac);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load timetable.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subjectMap = new Map(subjects.map((s) => [s.id, `${s.code} · ${s.name}`]));
  const offeringMap = new Map(offerings.map((o) => [o.id, `${o.code} (${subjectMap.get(o.subjectId) || o.subjectId})`]));
  const cohortMap = new Map(cohorts.map((c) => [c.id, c.name]));
  const facultyMap = new Map(faculty.map((f) => [f.id, f.employeeName]));

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setClashes([]);
    try {
      const res = await createTimetableSlot({
        offeringId: Number(offeringId),
        dayOfWeek,
        startTime,
        endTime,
        roomCode: roomCode.trim() || "LECTURE-HALL-1",
        sessionType,
      });
      if (res.clashDetected) {
        setClashes(res.clashes || ["Timetable clash detected!"]);
        return;
      }
      setNotice("Timetable slot added with zero clashes.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule slot.");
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
              <Calendar size={22} className="text-accent-blue" />
              Timetable & Clash Detector
            </h1>
            <p className="text-xs text-text-secondary">
              Schedules weekly classes with real-time 3-way clash detection across Room, {labels.instructorLabel}, and {labels.cohortLabel}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void loadAll()} disabled={loading} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}
      {clashes.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 rounded-xl text-sm space-y-1">
          <div className="font-bold flex items-center gap-2"><AlertTriangle size={16} /> Timetable Clash Blocked (FR-MC-06)</div>
          <ul className="list-disc pl-5 text-xs space-y-0.5">
            {clashes.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      )}

      {/* Add Slot Form */}
      <form onSubmit={handleAddSlot} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.subjectLabel} Offering *</label>
          <select value={offeringId} onChange={(e) => setOfferingId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Offering --</option>
            {offerings.map((o) => <option key={o.id} value={o.id}>{offeringMap.get(o.id)}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Day *</label>
          <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value as DayOfWeek)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Start</label>
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">End</label>
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Room / Type</label>
          <div className="flex gap-1.5">
            <input value={roomCode} onChange={(e) => setRoomCode(e.target.value)} placeholder="LH-101" className="w-full rounded-lg border border-border-dim bg-bg-surface px-2.5 py-2 text-sm" />
            <select value={sessionType} onChange={(e) => setSessionType(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs">
              <option value="LECTURE">LEC</option>
              <option value="LAB">LAB</option>
              <option value="PRACTICAL">PRAC</option>
              <option value="CLINICAL">WARD</option>
            </select>
          </div>
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
          <Plus size={16} /> Schedule
        </button>
      </form>

      {/* Weekly Timetable Table */}
      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">Day & Time</th>
              <th className="px-4 py-3 text-left">{labels.subjectLabel} Offering</th>
              <th className="px-4 py-3 text-left">Room & Type</th>
              <th className="px-4 py-3 text-left">{labels.cohortLabel} / {labels.instructorLabel}</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {slots.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No timetable slots scheduled yet.</td></tr>
            ) : (
              slots.map((slot) => (
                <tr key={slot.id} className="hover:bg-bg-hover/50">
                  <td className="px-4 py-3">
                    <div className="font-semibold">{slot.dayOfWeek}</div>
                    <div className="text-xs font-mono text-text-secondary">{slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}</div>
                  </td>
                  <td className="px-4 py-3 font-medium">{offeringMap.get(slot.offeringId) || `Offering #${slot.offeringId}`}</td>
                  <td className="px-4 py-3 text-xs">
                    <span className="font-semibold">{slot.roomCode}</span> · {slot.sessionType}
                  </td>
                  <td className="px-4 py-3 text-xs text-text-secondary">
                    <div>{slot.cohortId ? cohortMap.get(slot.cohortId) : "—"}</div>
                    <div>{slot.facultyId ? facultyMap.get(slot.facultyId) : "Unassigned"}</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => void deleteTimetableSlot(slot.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
                      <Trash2 size={14} />
                    </button>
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
