"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  addStudentGuardian,
  checkStudentDuplicates,
  createStudent,
  createStudentEnrollment,
  deleteStudent,
  deleteStudentGuardian,
  fetchStudentEnrollments,
  fetchStudentGuardians,
  fetchStudents,
  resolveStudentDuplicate,
} from "@/services/education/students-service";
import {
  fetchCohorts,
  fetchCycles,
  fetchPrograms,
  fetchTerms,
} from "@/services/education/academic-structure-service";
import type {
  StudentEnrollmentRecord,
  StudentGuardianRecord,
  StudentRecord,
} from "@/types/education/students";
import type {
  AcademicCycleRecord,
  AcademicProgramRecord,
  AcademicTermRecord,
  StudentCohortRecord,
} from "@/types/education/academic-structure";

export default function EducationStudentsPage() {
  const { labels } = useEducationProfile();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [cycles, setCycles] = useState<AcademicCycleRecord[]>([]);
  const [terms, setTerms] = useState<AcademicTermRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);

  // Create Student form
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [birthRegNo, setBirthRegNo] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [dupPreview, setDupPreview] = useState<StudentRecord[]>([]);

  // Selected Student detail drawer
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);
  const [guardians, setGuardians] = useState<StudentGuardianRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentEnrollmentRecord[]>([]);

  // Add Guardian form
  const [gName, setGName] = useState("");
  const [gRelation, setGRelation] = useState("FATHER");
  const [gPhone, setGPhone] = useState("");

  // Add Enrollment form
  const [eProgramId, setEProgramId] = useState("");
  const [eCycleId, setECycleId] = useState("");
  const [eTermId, setETermId] = useState("");
  const [eCohortId, setECohortId] = useState("");
  const [eRollNo, setERollNo] = useState("");

  const loadList = useCallback(async (onlyDups: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const [s, p, cy, t, co] = await Promise.all([
        fetchStudents(onlyDups),
        fetchPrograms(),
        fetchCycles(),
        fetchTerms(),
        fetchCohorts(),
      ]);
      setStudents(s);
      setPrograms(p);
      setCycles(cy);
      setTerms(t);
      setCohorts(co);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load students.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStudentDetail = useCallback(async (student: StudentRecord) => {
    setSelectedStudent(student);
    try {
      const [g, e] = await Promise.all([
        fetchStudentGuardians(student.id),
        fetchStudentEnrollments(student.id),
      ]);
      setGuardians(g);
      setEnrollments(e);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load student details.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchStudents(duplicatesOnly),
      fetchPrograms(),
      fetchCycles(),
      fetchTerms(),
      fetchCohorts(),
    ])
      .then(([s, p, cy, t, co]) => {
        if (cancelled) return;
        setStudents(s);
        setPrograms(p);
        setCycles(cy);
        setTerms(t);
        setCohorts(co);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load students.");
      });
    return () => {
      cancelled = true;
    };
  }, [duplicatesOnly]);

  const handleCheckDuplicates = async () => {
    const matches = await checkStudentDuplicates({
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      nationalId: nationalId.trim() || undefined,
      birthRegNo: birthRegNo.trim() || undefined,
      dateOfBirth: dateOfBirth || undefined,
    });
    setDupPreview(matches);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createStudent({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        nationalId: nationalId.trim() || undefined,
        birthRegNo: birthRegNo.trim() || undefined,
        bloodGroup: bloodGroup || undefined,
        status: "ACTIVE",
      });
      setFullName("");
      setPhone("");
      setEmail("");
      setDateOfBirth("");
      setNationalId("");
      setBirthRegNo("");
      setBloodGroup("");
      setDupPreview([]);
      setNotice(
        created.duplicateFlagged
          ? `${labels.studentLabel} ${created.studentCode} created and flagged for duplicate review.`
          : `${labels.studentLabel} ${created.studentCode} created.`
      );
      await loadList(duplicatesOnly);
      await loadStudentDetail(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create student.");
    }
  };

  const handleAddGuardian = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      await addStudentGuardian(selectedStudent.id, {
        fullName: gName.trim(),
        relationship: gRelation,
        phone: gPhone.trim() || undefined,
        primaryContact: true,
        feePayer: true,
        portalEnabled: false,
      });
      setGName("");
      setGPhone("");
      await loadStudentDetail(selectedStudent);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add guardian.");
    }
  };

  const handleAddEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    try {
      await createStudentEnrollment({
        studentId: selectedStudent.id,
        programId: Number(eProgramId),
        cycleId: Number(eCycleId),
        termId: eTermId ? Number(eTermId) : null,
        cohortId: eCohortId ? Number(eCohortId) : null,
        rollNo: eRollNo.trim() || undefined,
      });
      setERollNo("");
      await loadStudentDetail(selectedStudent);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enroll student.");
    }
  };

  const handleResolveDuplicate = async (student: StudentRecord) => {
    try {
      const updated = await resolveStudentDuplicate(student.id, "Verified distinct record by registrar.");
      setNotice(`Cleared duplicate flag on ${updated.studentCode}.`);
      await loadList(duplicatesOnly);
      if (selectedStudent?.id === updated.id) {
        setSelectedStudent(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resolve duplicate.");
    }
  };

  const programMap = new Map(programs.map((p) => [p.id, `${p.code} · ${p.name}`]));
  const cycleMap = new Map(cycles.map((c) => [c.id, c.name]));
  const termMap = new Map(terms.map((t) => [t.id, t.name]));
  const cohortMap = new Map(cohorts.map((c) => [c.id, c.name]));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/education"
            className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <Users size={22} className="text-accent-blue" />
              {labels.studentLabel} & {labels.guardianLabel} Directory
            </h1>
            <p className="text-xs text-text-secondary">
              Manage {labels.studentLabel.toLowerCase()} records, duplicate review queue, {labels.guardianLabel.toLowerCase()} contacts, and {labels.programLabel.toLowerCase()} enrollments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDuplicatesOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border ${
              duplicatesOnly
                ? "bg-amber-500 text-white border-amber-500"
                : "bg-bg-card text-text-secondary border-border-dim hover:border-amber-400"
            }`}
          >
            <AlertTriangle size={15} />
            {duplicatesOnly ? "Showing Duplicate Queue" : "Duplicate Review Queue"}
          </button>
          <button
            type="button"
            onClick={() => void loadList(duplicatesOnly)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium hover:border-accent-blue"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Quick Create Student Form */}
      <form onSubmit={handleCreateStudent} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary">Register New {labels.studentLabel}</h2>
          <button
            type="button"
            onClick={() => void handleCheckDuplicates()}
            className="text-xs font-semibold text-accent-blue hover:underline"
          >
            Run Duplicate Pre-Check
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Full Name *" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Mobile / Phone" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} title="Date of Birth" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="National ID (NID)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={birthRegNo} onChange={(e) => setBirthRegNo(e.target.value)} placeholder="Birth Reg No." className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Blood Group</option>
            {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
            <Plus size={16} /> Register {labels.studentLabel}
          </button>
        </div>

        {dupPreview.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs">
            <strong>Duplicate Warning:</strong> Found {dupPreview.length} matching record(s):{" "}
            {dupPreview.map((d) => `${d.studentCode} (${d.fullName})`).join(", ")}.
          </div>
        )}
      </form>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
              <tr>
                <th className="px-4 py-3 text-left">ID & Name</th>
                <th className="px-4 py-3 text-left">Contact</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-text-secondary">
                    No {labels.studentLabel.toLowerCase()} records found.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr
                    key={st.id}
                    onClick={() => void loadStudentDetail(st)}
                    className={`cursor-pointer hover:bg-bg-hover/50 ${
                      selectedStudent?.id === st.id ? "bg-accent-blue/5" : ""
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{st.fullName}</div>
                      <div className="text-xs font-mono text-text-secondary">{st.studentCode}</div>
                      {st.duplicateFlagged && (
                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                          <AlertTriangle size={11} /> Review Duplicate
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      <div>{st.phone || "—"}</div>
                      <div>{st.email || ""}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {st.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                      {st.duplicateFlagged && (
                        <button
                          type="button"
                          onClick={() => void handleResolveDuplicate(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <ShieldCheck size={12} /> Resolve
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void deleteStudent(st.id).then(() => loadList(duplicatesOnly))}
                        className="erp-delete-icon-button"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Detail Panel: Guardians + Enrollments */}
        <div className="lg:col-span-5 space-y-5">
          {!selectedStudent ? (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-8 text-center text-sm text-text-secondary">
              Select a {labels.studentLabel.toLowerCase()} to manage {labels.guardianLabel.toLowerCase()} contacts and {labels.programLabel.toLowerCase()} enrollments.
            </div>
          ) : (
            <>
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-text-primary">{selectedStudent.fullName}</h3>
                  <span className="text-xs font-mono font-semibold text-accent-blue">{selectedStudent.studentCode}</span>
                </div>
                <p className="text-xs text-text-secondary">
                  NID: {selectedStudent.nationalId || "—"} · Birth Reg: {selectedStudent.birthRegNo || "—"} · Blood: {selectedStudent.bloodGroup || "—"}
                </p>
                {selectedStudent.duplicateNotes && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                    {selectedStudent.duplicateNotes}
                  </p>
                )}
              </div>

              {/* Guardians */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-text-primary">{labels.guardianLabel}s ({guardians.length})</h4>
                <form onSubmit={handleAddGuardian} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input value={gName} onChange={(e) => setGName(e.target.value)} required placeholder="Name *" className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                  <select value={gRelation} onChange={(e) => setGRelation(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="FATHER">Father</option>
                    <option value="MOTHER">Mother</option>
                    <option value="GUARDIAN">Guardian</option>
                  </select>
                  <div className="flex gap-1">
                    <input value={gPhone} onChange={(e) => setGPhone(e.target.value)} placeholder="Phone" className="flex-1 min-w-0 rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                    <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-accent-blue text-white text-xs font-semibold">Add</button>
                  </div>
                </form>
                <div className="space-y-2">
                  {guardians.map((g) => (
                    <div key={g.id} className="flex items-center justify-between p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs">
                      <div>
                        <div className="font-semibold">{g.fullName} ({g.relationship})</div>
                        <div className="text-text-secondary">{g.phone || "—"}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteStudentGuardian(g.id).then(() => loadStudentDetail(selectedStudent))}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Enrollments */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                  <UserCheck size={15} className="text-accent-blue" /> Enrollments ({enrollments.length})
                </h4>
                <form onSubmit={handleAddEnrollment} className="grid grid-cols-2 gap-2">
                  <select value={eProgramId} onChange={(e) => setEProgramId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="">{labels.programLabel} *</option>
                    {programs.map((p) => <option key={p.id} value={p.id}>{p.code}</option>)}
                  </select>
                  <select value={eCycleId} onChange={(e) => setECycleId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="">Academic Cycle *</option>
                    {cycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <select value={eTermId} onChange={(e) => setETermId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="">{labels.termLabel}</option>
                    {terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <select value={eCohortId} onChange={(e) => setECohortId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="">{labels.cohortLabel}</option>
                    {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <input value={eRollNo} onChange={(e) => setERollNo(e.target.value)} placeholder="Roll / Reg No." className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-accent-blue text-white text-xs font-semibold">
                    Enroll
                  </button>
                </form>
                <div className="space-y-2">
                  {enrollments.map((en) => (
                    <div key={en.id} className="p-2.5 rounded-xl bg-bg-surface border border-border-dim text-xs">
                      <div className="flex items-center justify-between font-semibold">
                        <span>{programMap.get(en.programId) || `#${en.programId}`}</span>
                        <span className="text-emerald-700">{en.status}</span>
                      </div>
                      <div className="text-text-secondary mt-0.5">
                        {cycleMap.get(en.cycleId) || `#${en.cycleId}`}
                        {en.termId ? ` · ${termMap.get(en.termId) || `#${en.termId}`}` : ""}
                        {en.cohortId ? ` · ${cohortMap.get(en.cohortId) || `#${en.cohortId}`}` : ""}
                        {en.rollNo ? ` · Roll ${en.rollNo}` : ""}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
