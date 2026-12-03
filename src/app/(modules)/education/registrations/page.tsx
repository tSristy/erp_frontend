"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ClipboardList, Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  autoEnrollCohort,
  createOffering,
  dropRegistration,
  fetchOfferings,
  fetchRegistrations,
  registerStudentForOffering,
} from "@/services/education/operations-service";
import {
  fetchCohorts,
  fetchCycles,
  fetchPrograms,
  fetchSubjects,
  fetchTerms,
} from "@/services/education/academic-structure-service";
import { fetchStudents } from "@/services/education/students-service";
import { fetchFacultyProfiles } from "@/services/education/faculty-service";
import type { CourseOfferingRecord, CourseRegistrationRecord } from "@/types/education/operations";
import type {
  AcademicCycleRecord,
  AcademicProgramRecord,
  AcademicTermRecord,
  StudentCohortRecord,
  SubjectRecord,
} from "@/types/education/academic-structure";
import type { FacultyProfileRecord, StudentRecord } from "@/types/education/students";

export default function EducationRegistrationsPage() {
  const { labels } = useEducationProfile();
  const [offerings, setOfferings] = useState<CourseOfferingRecord[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistrationRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [cycles, setCycles] = useState<AcademicCycleRecord[]>([]);
  const [terms, setTerms] = useState<AcademicTermRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);
  const [faculty, setFaculty] = useState<FacultyProfileRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create Offering Form
  const [offCode, setOffCode] = useState("");
  const [offSubjectId, setOffSubjectId] = useState("");
  const [offProgramId, setOffProgramId] = useState("");
  const [offCycleId, setOffCycleId] = useState("");
  const [offTermId, setOffTermId] = useState("");
  const [offCohortId, setOffCohortId] = useState("");
  const [offFacultyId, setOffFacultyId] = useState("");
  const [offRoom, setOffRoom] = useState("");

  // Register Student Form
  const [regStudentId, setRegStudentId] = useState("");
  const [regOfferingId, setRegOfferingId] = useState("");
  const [autoCohortId, setAutoCohortId] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [o, r, s, p, cy, t, co, f, st] = await Promise.all([
        fetchOfferings(),
        fetchRegistrations(),
        fetchSubjects(),
        fetchPrograms(),
        fetchCycles(),
        fetchTerms(),
        fetchCohorts(),
        fetchFacultyProfiles(),
        fetchStudents(false),
      ]);
      setOfferings(o);
      setRegistrations(r);
      setSubjects(s);
      setPrograms(p);
      setCycles(cy);
      setTerms(t);
      setCohorts(co);
      setFaculty(f);
      setStudents(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load registration data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchOfferings(),
      fetchRegistrations(),
      fetchSubjects(),
      fetchPrograms(),
      fetchCycles(),
      fetchTerms(),
      fetchCohorts(),
      fetchFacultyProfiles(),
      fetchStudents(false),
    ])
      .then(([o, r, s, p, cy, t, co, f, st]) => {
        if (cancelled) return;
        setOfferings(o);
        setRegistrations(r);
        setSubjects(s);
        setPrograms(p);
        setCycles(cy);
        setTerms(t);
        setCohorts(co);
        setFaculty(f);
        setStudents(st);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load data.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subjectMap = new Map(subjects.map((s) => [s.id, `${s.code} · ${s.name}`]));
  const cohortMap = new Map(cohorts.map((c) => [c.id, c.name]));
  const facultyMap = new Map(faculty.map((f) => [f.id, f.employeeName]));
  const studentMap = new Map(students.map((s) => [s.id, `${s.studentCode} · ${s.fullName}`]));
  const offeringMap = new Map(offerings.map((o) => [o.id, `${o.code} (${subjectMap.get(o.subjectId) || o.subjectId})`]));

  const handleCreateOffering = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createOffering({
        code: offCode.trim(),
        subjectId: Number(offSubjectId),
        programId: Number(offProgramId),
        cycleId: Number(offCycleId),
        termId: offTermId ? Number(offTermId) : null,
        cohortId: offCohortId ? Number(offCohortId) : null,
        facultyId: offFacultyId ? Number(offFacultyId) : null,
        roomLabel: offRoom.trim() || undefined,
      });
      setOffCode("");
      setOffRoom("");
      setNotice(`${labels.subjectLabel} offering created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create offering.");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await registerStudentForOffering({
        studentId: Number(regStudentId),
        offeringId: Number(regOfferingId),
      });
      setNotice("Registration completed (prerequisite & seat checks passed).");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    }
  };

  const handleAutoEnroll = async () => {
    if (!autoCohortId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await autoEnrollCohort(Number(autoCohortId));
      setNotice(
        `Auto-enrolled ${res.studentsProcessed ?? 0} ${labels.studentLabel.toLowerCase()}(s) across ${res.offeringsProcessed ?? 0} offerings (${res.newRegistrationsCreated ?? 0} new registrations).`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cohort auto-enrollment failed.");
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
              <ClipboardList size={22} className="text-accent-blue" />
              {labels.subjectLabel} Offerings & Registrations
            </h1>
            <p className="text-xs text-text-secondary">
              Create {labels.subjectLabel.toLowerCase()} offerings, bulk auto-enroll {labels.cohortLabel.toLowerCase()}s, or register individual {labels.studentLabel.toLowerCase()}s with prerequisite checks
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
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>
      )}

      {/* Create Course Offering */}
      <form onSubmit={handleCreateOffering} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-text-primary">1. Create {labels.subjectLabel} Offering</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={offCode} onChange={(e) => setOffCode(e.target.value)} required placeholder="Offering Code * (e.g. ANAT-26-A)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <select value={offSubjectId} onChange={(e) => setOffSubjectId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Select {labels.subjectLabel} *</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.name}</option>)}
          </select>
          <select value={offProgramId} onChange={(e) => setOffProgramId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Select {labels.programLabel} *</option>
            {programs.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
          </select>
          <select value={offCycleId} onChange={(e) => setOffCycleId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Academic Cycle *</option>
            {cycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={offTermId} onChange={(e) => setOffTermId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">{labels.termLabel} (Optional)</option>
            {terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <select value={offCohortId} onChange={(e) => setOffCohortId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">{labels.cohortLabel} (Optional)</option>
            {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={offFacultyId} onChange={(e) => setOffFacultyId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Assign {labels.instructorLabel}</option>
            {faculty.map((f) => <option key={f.id} value={f.id}>{f.employeeName}</option>)}
          </select>
          <div className="flex gap-2">
            <input value={offRoom} onChange={(e) => setOffRoom(e.target.value)} placeholder="Room / Hall" className="flex-1 min-w-0 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={15} /> Add
            </button>
          </div>
        </div>
      </form>

      {/* Registration Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleRegister} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-text-primary">2A. Individual Registration (Checks Prerequisites & Seats)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={regStudentId} onChange={(e) => setRegStudentId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">{labels.studentLabel} *</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
            </select>
            <select value={regOfferingId} onChange={(e) => setRegOfferingId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Offering *</option>
              {offerings.map((o) => <option key={o.id} value={o.id}>{o.code} ({subjectMap.get(o.subjectId) || o.subjectId})</option>)}
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              Register
            </button>
          </div>
        </form>

        <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
            <Users size={15} className="text-emerald-600" /> 2B. Bulk {labels.cohortLabel} Auto-Enrollment
          </h2>
          <div className="flex gap-2">
            <select value={autoCohortId} onChange={(e) => setAutoCohortId(e.target.value)} className="flex-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Select {labels.cohortLabel} to auto-enroll...</option>
              {cohorts.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
            </select>
            <button type="button" onClick={() => void handleAutoEnroll()} disabled={!autoCohortId} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50">
              Auto-Enroll All
            </button>
          </div>
        </div>
      </div>

      {/* Offerings + Registrations Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Active Offerings ({offerings.length})
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-border-dim">
              {offerings.length === 0 ? (
                <tr><td className="px-4 py-6 text-center text-text-secondary">No offerings yet.</td></tr>
              ) : (
                offerings.map((o) => (
                  <tr key={o.id} className="hover:bg-bg-hover/50">
                    <td className="px-4 py-3">
                      <div className="font-semibold">{o.code} · {subjectMap.get(o.subjectId) || `#${o.subjectId}`}</div>
                      <div className="text-xs text-text-secondary">
                        {o.cohortId ? cohortMap.get(o.cohortId) : "Open"} · {o.facultyId ? facultyMap.get(o.facultyId) : "Unassigned"} · {o.roomLabel || "TBD"}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Registrations ({registrations.length})
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-border-dim">
              {registrations.length === 0 ? (
                <tr><td className="px-4 py-6 text-center text-text-secondary">No registrations yet.</td></tr>
              ) : (
                registrations.map((r) => (
                  <tr key={r.id} className="hover:bg-bg-hover/50">
                    <td className="px-4 py-3">
                      <div className="font-semibold">{studentMap.get(r.studentId) || `Student #${r.studentId}`}</div>
                      <div className="text-xs text-text-secondary">{offeringMap.get(r.offeringId) || `Offering #${r.offeringId}`} · {r.status}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status === "REGISTERED" && (
                        <button type="button" onClick={() => void dropRegistration(r.id).then(loadAll)} className="erp-delete-icon-button" title="Drop">
                          <Trash2 size={14} />
                        </button>
                      )}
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
