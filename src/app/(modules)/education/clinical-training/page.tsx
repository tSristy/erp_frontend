"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  addCompetency,
  createClinicalRotation,
  createPracticumSite,
  deletePracticumSite,
  fetchClinicalRotations,
  fetchCompetencies,
  fetchPracticumSites,
  signOffCompetency,
  updateRotationProgress,
} from "@/services/education/phase1c-service";
import { fetchStudents } from "@/services/education/students-service";
import { fetchFacultyProfiles } from "@/services/education/faculty-service";
import type {
  ClinicalRotationRecord,
  CompetencyLogRecord,
  PracticumSiteRecord,
  RotationStatus,
} from "@/types/education/phase1c";
import type { FacultyProfileRecord, StudentRecord } from "@/types/education/students";

type TabKey = "rotations" | "competencies" | "sites";

export default function EducationClinicalTrainingPage() {
  const { labels } = useEducationProfile();
  const [activeTab, setActiveTab] = useState<TabKey>("rotations");
  const [sites, setSites] = useState<PracticumSiteRecord[]>([]);
  const [rotations, setRotations] = useState<ClinicalRotationRecord[]>([]);
  const [competencies, setCompetencies] = useState<CompetencyLogRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [faculty, setFaculty] = useState<FacultyProfileRecord[]>([]);

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Site form
  const [siteCode, setSiteCode] = useState("");
  const [siteName, setSiteName] = useState("");
  const [siteType, setSiteType] = useState("TEACHING_HOSPITAL");
  const [siteDept, setSiteDept] = useState("");
  const [hmsDeptRef, setHmsDeptRef] = useState("");

  // Rotation form
  const [rotStudentId, setRotStudentId] = useState("");
  const [rotSiteId, setRotSiteId] = useState("");
  const [rotDept, setRotDept] = useState("");
  const [rotSupervisorId, setRotSupervisorId] = useState("");
  const [rotStart, setRotStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [rotEnd, setRotEnd] = useState(() => new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
  const [rotReqDays, setRotReqDays] = useState(14);

  // Competency form
  const [compRotId, setCompRotId] = useState("");
  const [compCode, setCompCode] = useState("");
  const [compTitle, setCompTitle] = useState("");
  const [compReqCount, setCompReqCount] = useState(3);

  const loadAll = useCallback(async () => {
    try {
      const [s, r, c, st, fac] = await Promise.all([
        fetchPracticumSites(),
        fetchClinicalRotations(),
        fetchCompetencies(),
        fetchStudents(false),
        fetchFacultyProfiles(),
      ]);
      setSites(s);
      setRotations(r);
      setCompetencies(c);
      setStudents(st);
      setFaculty(fac);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clinical training data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchPracticumSites(),
      fetchClinicalRotations(),
      fetchCompetencies(),
      fetchStudents(false),
      fetchFacultyProfiles(),
    ])
      .then(([s, r, c, st, fac]) => {
        if (cancelled) return;
        setSites(s);
        setRotations(r);
        setCompetencies(c);
        setStudents(st);
        setFaculty(fac);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load clinical training.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const studentMap = new Map(students.map((s) => [s.id, `${s.studentCode} · ${s.fullName}`]));
  const siteMap = new Map(sites.map((s) => [s.id, `${s.name} (${s.siteType})`]));
  const facultyMap = new Map(faculty.map((f) => [f.id, f.employeeName]));
  const rotMap = new Map(rotations.map((r) => [r.id, `${r.rotationCode} · ${r.departmentName}`]));

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createPracticumSite({
        code: siteCode.trim(),
        name: siteName.trim(),
        siteType,
        departmentName: siteDept.trim() || undefined,
        hmsDepartmentRef: hmsDeptRef.trim() || undefined,
        maxTrainees: 20,
        active: true,
      });
      setSiteCode("");
      setSiteName("");
      setSiteDept("");
      setHmsDeptRef("");
      setNotice("Practicum / Clinical training site added.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add site.");
    }
  };

  const handleAddRotation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createClinicalRotation({
        studentId: Number(rotStudentId),
        siteId: Number(rotSiteId),
        departmentName: rotDept.trim(),
        supervisorFacultyId: rotSupervisorId ? Number(rotSupervisorId) : null,
        startDate: rotStart,
        endDate: rotEnd,
        requiredDays: Number(rotReqDays) || 14,
      });
      setRotDept("");
      setNotice("Clinical rotation scheduled (zero-PHI educational record; does not grant EMR access).");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule rotation.");
    }
  };

  const handleAddCompetency = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await addCompetency({
        rotationId: Number(compRotId),
        competencyCode: compCode.trim(),
        competencyTitle: compTitle.trim(),
        requiredCount: Number(compReqCount) || 3,
      });
      setCompCode("");
      setCompTitle("");
      setNotice("Competency logbook item added.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add competency.");
    }
  };

  const handleSignOff = async (comp: CompetencyLogRecord) => {
    try {
      await signOffCompetency(comp.id, {
        completedCount: comp.requiredCount,
        assessmentStatus: "COMPETENT",
        supervisorRemarks: "Verified and signed off by clinical supervisor.",
      });
      setNotice(`Competency ${comp.competencyCode} signed off as COMPETENT.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign off competency.");
    }
  };

  const handleCompleteRotation = async (rot: ClinicalRotationRecord, status: RotationStatus) => {
    try {
      await updateRotationProgress(rot.id, {
        attendedDays: status === "COMPLETED" ? rot.requiredDays : rot.attendedDays + 1,
        status,
      });
      setNotice(`Updated rotation ${rot.rotationCode} → ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update rotation.");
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
              <Stethoscope size={22} className="text-emerald-600" />
              Clinical Rotations & Internship Competency Logbook
            </h1>
            <p className="text-xs text-text-secondary flex items-center gap-1.5 mt-0.5">
              <Lock size={12} className="text-emerald-600" />
              Zero-PHI educational boundary enforced (FR-MC-18) · Track 2 Hospital plug-in ready via Practicum Site HMS hook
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border-dim pb-3">
        {(
          [
            ["rotations", `Clinical Rotations (${rotations.length})`],
            ["competencies", `Competency Logbook (${competencies.length})`],
            ["sites", `Practicum / Hospital Sites (${sites.length})`],
          ] as Array<[TabKey, string]>
        ).map(([k, title]) => (
          <button
            key={k}
            type="button"
            onClick={() => setActiveTab(k)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === k ? "bg-accent-blue text-white" : "bg-bg-card border border-border-dim text-text-secondary"
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      {/* Tab 1: Clinical Rotations */}
      {activeTab === "rotations" && (
        <div className="space-y-5">
          <form onSubmit={handleAddRotation} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <select value={rotStudentId} onChange={(e) => setRotStudentId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Select {labels.studentLabel} / Intern *</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.studentCode} · {s.fullName}</option>)}
            </select>
            <select value={rotSiteId} onChange={(e) => setRotSiteId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Select Practicum Site *</option>
              {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input value={rotDept} onChange={(e) => setRotDept(e.target.value)} required placeholder="Ward / Department * (e.g. Internal Medicine)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <select value={rotSupervisorId} onChange={(e) => setRotSupervisorId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Clinical Supervisor (Optional)</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.employeeName}</option>)}
            </select>
            <input type="date" value={rotStart} onChange={(e) => setRotStart(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input type="date" value={rotEnd} onChange={(e) => setRotEnd(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input type="number" min={1} value={rotReqDays} onChange={(e) => setRotReqDays(Number(e.target.value))} placeholder="Required Days" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Schedule Rotation
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Rotation</th>
                  <th className="px-4 py-3 text-left">{labels.studentLabel}</th>
                  <th className="px-4 py-3 text-left">Site & Ward / Supervisor</th>
                  <th className="px-4 py-3 text-left">Dates & Attendance</th>
                  <th className="px-4 py-3 text-right">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {rotations.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No clinical rotations scheduled yet.</td></tr>
                ) : (
                  rotations.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        {r.rotationCode}
                        <div className="text-[11px] font-sans text-text-secondary">{r.status}</div>
                      </td>
                      <td className="px-4 py-3 font-medium">{studentMap.get(r.studentId) || `#${r.studentId}`}</td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold">{r.departmentName}</div>
                        <div className="text-text-secondary">{siteMap.get(r.siteId) || `Site #${r.siteId}`} · {r.supervisorFacultyId ? facultyMap.get(r.supervisorFacultyId) : "Unassigned"}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{r.startDate} → {r.endDate}</div>
                        <div className="font-semibold text-accent-blue">{r.attendedDays} / {r.requiredDays} days</div>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                        {r.status !== "COMPLETED" && (
                          <>
                            <button type="button" onClick={() => void handleCompleteRotation(r, "IN_PROGRESS")} className="px-2.5 py-1 rounded-lg border border-border-dim text-xs font-semibold">
                              +1 Day
                            </button>
                            <button type="button" onClick={() => void handleCompleteRotation(r, "COMPLETED")} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                              Complete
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
      )}

      {/* Tab 2: Internship Competency Logbook */}
      {activeTab === "competencies" && (
        <div className="space-y-5">
          <form onSubmit={handleAddCompetency} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <select value={compRotId} onChange={(e) => setCompRotId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="">Select Rotation *</option>
              {rotations.map((r) => <option key={r.id} value={r.id}>{r.rotationCode} · {studentMap.get(r.studentId) || r.studentId}</option>)}
            </select>
            <input value={compCode} onChange={(e) => setCompCode(e.target.value)} required placeholder="Code * (e.g. PROC-IV)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={compTitle} onChange={(e) => setCompTitle(e.target.value)} required placeholder="Clinical Competency * (e.g. IV Cannulation)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input type="number" min={1} value={compReqCount} onChange={(e) => setCompReqCount(Number(e.target.value))} placeholder="Required Count" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold">
              <ClipboardCheck size={15} /> Log Competency
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Competency</th>
                  <th className="px-4 py-3 text-left">{labels.studentLabel} & Rotation</th>
                  <th className="px-4 py-3 text-left">Progress</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-right">Supervisor Sign-Off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {competencies.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{c.competencyTitle}</div>
                      <div className="font-mono text-xs text-text-secondary">{c.competencyCode}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{studentMap.get(c.studentId) || `#${c.studentId}`}</div>
                      <div className="text-text-secondary">{rotMap.get(c.rotationId) || `Rot #${c.rotationId}`}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">{c.completedCount} / {c.requiredCount}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${c.assessmentStatus === "COMPETENT" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                        {c.assessmentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {c.assessmentStatus !== "COMPETENT" ? (
                        <button type="button" onClick={() => void handleSignOff(c)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                          <ShieldCheck size={13} /> Sign Off Competent
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-700 font-semibold">Signed Off</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Practicum Sites */}
      {activeTab === "sites" && (
        <div className="space-y-5">
          <form onSubmit={handleAddSite} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <input value={siteCode} onChange={(e) => setSiteCode(e.target.value)} required placeholder="Code * (e.g. TH-MED)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <input value={siteName} onChange={(e) => setSiteName(e.target.value)} required placeholder="Site Name * (e.g. Teaching Hospital)" className="md:col-span-2 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <select value={siteType} onChange={(e) => setSiteType(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
              <option value="TEACHING_HOSPITAL">Teaching Hospital</option>
              <option value="EXTERNAL_HOSPITAL">External Hospital</option>
              <option value="COMMUNITY_CLINIC">Community Clinic</option>
              <option value="LAB_PARTNER">Lab / Industry Partner</option>
            </select>
            <input value={hmsDeptRef} onChange={(e) => setHmsDeptRef(e.target.value)} placeholder="HMS Dept Ref (Track 2)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold">
              <Plus size={15} /> Add Site
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border-dim">
                {sites.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3 font-semibold">{s.code} · {s.name}</td>
                    <td className="px-4 py-3 text-xs">{s.siteType}</td>
                    <td className="px-4 py-3 text-xs font-mono text-text-secondary">
                      {s.hmsDepartmentRef ? `Track 2 HMS Hook: ${s.hmsDepartmentRef}` : "Standalone Site"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => void deletePracticumSite(s.id).then(loadAll)} className="erp-delete-icon-button">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
