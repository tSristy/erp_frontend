"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ExternalLink,
  FileDown,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createAdmissionCycle,
  deleteAdmissionCycle,
  enrollApplication,
  fetchAdmissionApplications,
  fetchAdmissionCycles,
  rankCycleMeritList,
  reviewApplication,
} from "@/services/education/admissions-service";
import {
  fetchCohorts,
  fetchCycles,
  fetchPrograms,
  fetchTerms,
} from "@/services/education/academic-structure-service";
import { downloadStoredDocument } from "@/services/shared/document-service";
import type {
  AdmissionApplicationRecord,
  AdmissionApplicationStatus,
  AdmissionCycleRecord,
  DuplicateMatchSummary,
} from "@/types/education/admissions";
import type {
  AcademicCycleRecord,
  AcademicProgramRecord,
  AcademicTermRecord,
  StudentCohortRecord,
} from "@/types/education/academic-structure";

type TabKey = "applications" | "cycles";

const STATUS_BADGE: Record<AdmissionApplicationStatus, string> = {
  SUBMITTED: "bg-slate-100 text-slate-700 border-slate-200",
  UNDER_REVIEW: "bg-blue-50 text-blue-700 border-blue-200",
  SHORTLISTED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  MERIT_LISTED: "bg-amber-50 text-amber-800 border-amber-200",
  OFFERED: "bg-purple-50 text-purple-700 border-purple-200",
  ENROLLED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  REJECTED: "bg-red-50 text-red-700 border-red-200",
  WITHDRAWN: "bg-gray-100 text-gray-600 border-gray-200",
};

export default function EducationAdmissionsPage() {
  const { labels } = useEducationProfile();
  const [activeTab, setActiveTab] = useState<TabKey>("applications");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [cycles, setCycles] = useState<AdmissionCycleRecord[]>([]);
  const [applications, setApplications] = useState<AdmissionApplicationRecord[]>([]);
  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [academicCycles, setAcademicCycles] = useState<AcademicCycleRecord[]>([]);
  const [terms, setTerms] = useState<AcademicTermRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);

  const [filterCycleId, setFilterCycleId] = useState<string>("");

  // New Cycle Form
  const [cycleCode, setCycleCode] = useState("");
  const [cycleName, setCycleName] = useState("");
  const [cycleProgramId, setCycleProgramId] = useState("");
  const [cycleAcademicCycleId, setCycleAcademicCycleId] = useState("");
  const [openDate, setOpenDate] = useState("2026-01-01");
  const [closeDate, setCloseDate] = useState("2026-12-31");
  const [seatQuota, setSeatQuota] = useState(100);
  const [applicationFee, setApplicationFee] = useState(1000);
  const [minMeritScore, setMinMeritScore] = useState(50);

  // Review / Enroll Modal State
  const [selectedApp, setSelectedApp] = useState<AdmissionApplicationRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState<AdmissionApplicationStatus>("UNDER_REVIEW");
  const [entryTestScore, setEntryTestScore] = useState("");
  const [reviewRemarks, setReviewRemarks] = useState("");

  const [enrollTarget, setEnrollTarget] = useState<AdmissionApplicationRecord | null>(null);
  const [enrollTermId, setEnrollTermId] = useState("");
  const [enrollCohortId, setEnrollCohortId] = useState("");
  const [enrollRollNo, setEnrollRollNo] = useState("");
  const [duplicateMatches, setDuplicateMatches] = useState<DuplicateMatchSummary[]>([]);

  const loadAll = useCallback(async (selectedCycleId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const cid = selectedCycleId ? Number(selectedCycleId) : undefined;
      const [admCycles, apps, progs, acCycles, tms, cohs] = await Promise.all([
        fetchAdmissionCycles(),
        fetchAdmissionApplications(cid ? { cycleId: cid } : undefined),
        fetchPrograms(),
        fetchCycles(),
        fetchTerms(),
        fetchCohorts(),
      ]);
      setCycles(admCycles);
      setApplications(apps);
      setPrograms(progs);
      setAcademicCycles(acCycles);
      setTerms(tms);
      setCohorts(cohs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load admissions data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const cid = filterCycleId ? Number(filterCycleId) : undefined;
    Promise.all([
      fetchAdmissionCycles(),
      fetchAdmissionApplications(cid ? { cycleId: cid } : undefined),
      fetchPrograms(),
      fetchCycles(),
      fetchTerms(),
      fetchCohorts(),
    ])
      .then(([admCycles, apps, progs, acCycles, tms, cohs]) => {
        if (cancelled) return;
        setCycles(admCycles);
        setApplications(apps);
        setPrograms(progs);
        setAcademicCycles(acCycles);
        setTerms(tms);
        setCohorts(cohs);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load admissions data.");
      });
    return () => {
      cancelled = true;
    };
  }, [filterCycleId]);

  const programMap = new Map(programs.map((p) => [p.id, `${p.code} · ${p.name}`]));
  const cycleMap = new Map(cycles.map((c) => [c.id, c.name]));

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createAdmissionCycle({
        code: cycleCode.trim(),
        name: cycleName.trim(),
        programId: Number(cycleProgramId),
        academicCycleId: Number(cycleAcademicCycleId),
        openDate,
        closeDate,
        seatQuota: Number(seatQuota) || 100,
        applicationFee: Number(applicationFee) || 0,
        minMeritScore: Number(minMeritScore) || 0,
        publishPublicly: true,
        active: true,
      });
      setCycleCode("");
      setCycleName("");
      setNotice("Admission cycle created and published to the public portal.");
      await loadAll(filterCycleId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create admission cycle.");
    }
  };

  const handleRankMerit = async (cycleId: number) => {
    setError(null);
    setNotice(null);
    try {
      const ranked = await rankCycleMeritList(cycleId);
      setNotice(`Merit list generated for ${ranked.length} application(s).`);
      await loadAll(filterCycleId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rank merit list.");
    }
  };

  const openReviewModal = (app: AdmissionApplicationRecord) => {
    setSelectedApp(app);
    setReviewStatus(app.status === "SUBMITTED" ? "UNDER_REVIEW" : app.status);
    setEntryTestScore(app.entryTestScore !== undefined && app.entryTestScore !== null ? String(app.entryTestScore) : "");
    setReviewRemarks(app.reviewRemarks || "");
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    setError(null);
    setNotice(null);
    try {
      await reviewApplication(selectedApp.id, {
        status: reviewStatus,
        entryTestScore: entryTestScore !== "" ? Number(entryTestScore) : undefined,
        remarks: reviewRemarks,
      });
      setNotice(`Updated review for ${selectedApp.applicationNo}.`);
      setSelectedApp(null);
      await loadAll(filterCycleId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save review.");
    }
  };

  const openEnrollModal = (app: AdmissionApplicationRecord) => {
    setEnrollTarget(app);
    setEnrollTermId("");
    setEnrollCohortId("");
    setEnrollRollNo("");
    setDuplicateMatches([]);
  };

  const handleEnroll = async (confirmNotDuplicate: boolean) => {
    if (!enrollTarget) return;
    setError(null);
    setNotice(null);
    try {
      const res = await enrollApplication(enrollTarget.id, {
        termId: enrollTermId ? Number(enrollTermId) : null,
        cohortId: enrollCohortId ? Number(enrollCohortId) : null,
        rollNo: enrollRollNo.trim() || undefined,
        confirmNotDuplicate,
      });

      if (res.duplicateDetected && res.matches) {
        setDuplicateMatches(res.matches);
        return;
      }

      setNotice(
        `Enrolled ${enrollTarget.applicantFullName} as ${labels.studentLabel} ${res.student?.studentCode || ""}.`
      );
      setEnrollTarget(null);
      setDuplicateMatches([]);
      await loadAll(filterCycleId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to enroll applicant.");
    }
  };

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
              <UserPlus size={22} className="text-accent-blue" />
              Admissions & Enrollment
            </h1>
            <p className="text-xs text-text-secondary">
              Admission cycles, online applications, merit list generation, duplicate review & {labels.studentLabel.toLowerCase()} enrollment
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admissions"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-accent-blue text-accent-blue text-sm font-semibold hover:bg-accent-blue/5"
          >
            <ExternalLink size={15} />
            Public Application Portal
          </Link>
          <button
            type="button"
            onClick={() => void loadAll(filterCycleId)}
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

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-dim pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("applications")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === "applications"
                ? "bg-accent-blue text-white"
                : "bg-bg-card border border-border-dim text-text-secondary"
            }`}
          >
            Applications & Merit List ({applications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cycles")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              activeTab === "cycles"
                ? "bg-accent-blue text-white"
                : "bg-bg-card border border-border-dim text-text-secondary"
            }`}
          >
            Admission Cycles ({cycles.length})
          </button>
        </div>

        {activeTab === "applications" && (
          <div className="flex items-center gap-2">
            <select
              value={filterCycleId}
              onChange={(e) => setFilterCycleId(e.target.value)}
              className="rounded-xl border border-border-dim bg-bg-card px-3 py-2 text-sm"
            >
              <option value="">All Admission Cycles</option>
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name}
                </option>
              ))}
            </select>
            {filterCycleId && (
              <button
                type="button"
                onClick={() => void handleRankMerit(Number(filterCycleId))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600"
              >
                <Award size={15} />
                Generate Merit List
              </button>
            )}
          </div>
        )}
      </div>

      {/* Applications Tab */}
      {activeTab === "applications" && (
        <div className="bg-bg-card border border-border-dim rounded-2xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
              <tr>
                <th className="px-4 py-3 text-left">App No.</th>
                <th className="px-4 py-3 text-left">Applicant</th>
                <th className="px-4 py-3 text-left">Cycle / {labels.programLabel}</th>
                <th className="px-4 py-3 text-left">Merit & Rank</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim">
              {applications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-text-secondary">
                    No applications found. Create an Admission Cycle and share the Public Application Portal.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id} className="hover:bg-bg-hover/50">
                    <td className="px-4 py-3 font-mono font-semibold text-xs">
                      {app.applicationNo}
                      {app.duplicateFlagged && (
                        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px]">
                          <AlertTriangle size={11} /> Possible Duplicate
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{app.applicantFullName}</div>
                      <div className="text-xs text-text-secondary">
                        {app.phone} {app.email ? `· ${app.email}` : ""}
                      </div>
                      {app.supportingDocumentIds && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {app.supportingDocumentIds.split(",").filter(Boolean).map((docId) => (
                            <button
                              key={docId}
                              type="button"
                              onClick={() => void downloadStoredDocument(Number(docId), `doc-${docId}`)}
                              className="inline-flex items-center gap-1 text-[11px] text-accent-blue hover:underline"
                            >
                              <FileDown size={11} /> Doc #{docId}
                            </button>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{cycleMap.get(app.admissionCycleId) || `Cycle #${app.admissionCycleId}`}</div>
                      <div className="text-text-secondary">{programMap.get(app.programId) || `#${app.programId}`}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>Score: <strong>{app.meritScore ?? "—"}</strong></div>
                      <div className="text-text-secondary">Rank: {app.meritRank ? `#${app.meritRank}` : "Unranked"}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${STATUS_BADGE[app.status]}`}>
                        {app.status.replaceAll("_", " ")}
                      </span>
                      {app.enrolledStudentCode && (
                        <div className="text-[11px] text-emerald-700 font-mono mt-1">
                          ID: {app.enrolledStudentCode}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {app.status !== "ENROLLED" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openReviewModal(app)}
                            className="px-3 py-1.5 rounded-lg border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue"
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            onClick={() => openEnrollModal(app)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            <UserCheck size={13} /> Enroll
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
      )}

      {/* Cycles Tab */}
      {activeTab === "cycles" && (
        <div className="space-y-5">
          <form onSubmit={handleCreateCycle} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Cycle Code *</label>
              <input value={cycleCode} onChange={(e) => setCycleCode(e.target.value)} required placeholder="e.g. ADM-MBBS-2026" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Cycle Name *</label>
              <input value={cycleName} onChange={(e) => setCycleName(e.target.value)} required placeholder="e.g. MBBS Intake 2026–27" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.programLabel} *</label>
              <select value={cycleProgramId} onChange={(e) => setCycleProgramId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Academic Cycle *</label>
              <select value={cycleAcademicCycleId} onChange={(e) => setCycleAcademicCycleId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {academicCycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Open Date *</label>
              <input type="date" value={openDate} onChange={(e) => setOpenDate(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Close Date *</label>
              <input type="date" value={closeDate} onChange={(e) => setCloseDate(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">Quota</label>
                <input type="number" min={1} value={seatQuota} onChange={(e) => setSeatQuota(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">Fee</label>
                <input type="number" min={0} value={applicationFee} onChange={(e) => setApplicationFee(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-text-secondary mb-1">Min Score</label>
                <input type="number" min={0} value={minMeritScore} onChange={(e) => setMinMeritScore(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Create Cycle
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code & Name</th>
                  <th className="px-4 py-3 text-left">{labels.programLabel}</th>
                  <th className="px-4 py-3 text-left">Window</th>
                  <th className="px-4 py-3 text-left">Quota / Fee</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {cycles.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No admission cycles created yet.</td></tr>
                ) : (
                  cycles.map((c) => (
                    <tr key={c.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3">
                        <div className="font-semibold">{c.name}</div>
                        <div className="text-xs font-mono text-text-secondary">{c.code}</div>
                      </td>
                      <td className="px-4 py-3">{programMap.get(c.programId) || `#${c.programId}`}</td>
                      <td className="px-4 py-3 text-xs">{c.openDate} → {c.closeDate}</td>
                      <td className="px-4 py-3 text-xs">{c.seatQuota} seats · Fee {c.applicationFee}</td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => void handleRankMerit(c.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                        >
                          <Award size={13} /> Rank Merit
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteAdmissionCycle(c.id).then(() => loadAll(filterCycleId))}
                          className="erp-delete-icon-button"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form onSubmit={handleSaveReview} className="bg-bg-card border border-border-dim rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-text-primary">
              Review Application · {selectedApp.applicationNo}
            </h2>
            <p className="text-xs text-text-secondary">
              Applicant: <strong>{selectedApp.applicantFullName}</strong> · Prev GPA: {selectedApp.previousGpa ?? "—"}
            </p>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Decision Status</label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value as AdmissionApplicationStatus)}
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="SHORTLISTED">Shortlisted</option>
                <option value="MERIT_LISTED">Merit Listed</option>
                <option value="OFFERED">Issue Offer</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Admission Test Score</label>
              <input
                type="number"
                step="0.01"
                value={entryTestScore}
                onChange={(e) => setEntryTestScore(e.target.value)}
                placeholder="e.g. 78.5"
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Remarks</label>
              <textarea
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelectedApp(null)} className="px-4 py-2 rounded-lg border border-border-dim text-sm">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold">
                Save Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Enroll Modal (with Duplicate Person Warning Gate) */}
      {enrollTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-bg-card border border-border-dim rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-bold text-text-primary">
              Enroll Applicant as {labels.studentLabel}
            </h2>
            <p className="text-xs text-text-secondary">
              Converting <strong>{enrollTarget.applicantFullName}</strong> ({enrollTarget.applicationNo}) into a unique {labels.studentLabel.toLowerCase()} record with initial enrollment.
            </p>

            {duplicateMatches.length > 0 && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                  <AlertTriangle size={16} /> Potential Duplicate Person Detected
                </div>
                <p className="text-xs text-amber-800">
                  Existing student record(s) matched by NID / Birth Reg / Phone / Name+DOB. Records are never merged automatically. Verify before continuing:
                </p>
                <ul className="text-xs space-y-1 text-amber-900 list-disc pl-5">
                  {duplicateMatches.map((m) => (
                    <li key={m.id}>
                      <strong>{m.studentCode}</strong> — {m.fullName} ({m.phone || m.nationalId})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.termLabel}</label>
                <select value={enrollTermId} onChange={(e) => setEnrollTermId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                  <option value="">-- Optional --</option>
                  {terms.filter((t) => t.programId === enrollTarget.programId).map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.cohortLabel}</label>
                <select value={enrollCohortId} onChange={(e) => setEnrollCohortId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                  <option value="">-- Optional --</option>
                  {cohorts.filter((c) => c.programId === enrollTarget.programId).map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Roll / Class No. (Optional)</label>
              <input value={enrollRollNo} onChange={(e) => setEnrollRollNo(e.target.value)} placeholder="e.g. 2026-001" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEnrollTarget(null)} className="px-4 py-2 rounded-lg border border-border-dim text-sm">
                Cancel
              </button>
              {duplicateMatches.length > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleEnroll(true)}
                  className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700"
                >
                  Confirm Distinct Person & Enroll
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleEnroll(false)}
                  className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                >
                  Enroll Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
