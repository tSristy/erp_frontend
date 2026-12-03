"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
  Users,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createCohort,
  createCycle,
  createProgram,
  createSubject,
  createTerm,
  deleteCohort,
  deleteCycle,
  deleteProgram,
  deleteSubject,
  deleteTerm,
  fetchCohorts,
  fetchCycles,
  fetchPrograms,
  fetchSubjects,
  fetchTerms,
} from "@/services/education/academic-structure-service";
import type {
  AcademicCycleRecord,
  AcademicProgramRecord,
  AcademicTermRecord,
  StudentCohortRecord,
  SubjectRecord,
  SubjectType,
} from "@/types/education/academic-structure";

type TabKey = "programs" | "cycles" | "terms" | "cohorts" | "subjects";

export default function EducationAcademicsPage() {
  const { labels, features } = useEducationProfile();
  const [activeTab, setActiveTab] = useState<TabKey>("programs");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [programs, setPrograms] = useState<AcademicProgramRecord[]>([]);
  const [cycles, setCycles] = useState<AcademicCycleRecord[]>([]);
  const [terms, setTerms] = useState<AcademicTermRecord[]>([]);
  const [cohorts, setCohorts] = useState<StudentCohortRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);

  // Quick-add form states
  const [progCode, setProgCode] = useState("");
  const [progName, setProgName] = useState("");
  const [progDuration, setProgDuration] = useState(5);
  const [progMinAtt, setProgMinAtt] = useState(75);

  const [cycleCode, setCycleCode] = useState("");
  const [cycleName, setCycleName] = useState("");
  const [cycleStart, setCycleStart] = useState("2026-01-01");
  const [cycleEnd, setCycleEnd] = useState("2026-12-31");

  const [termProgramId, setTermProgramId] = useState("");
  const [termCode, setTermCode] = useState("");
  const [termName, setTermName] = useState("");
  const [termSeq, setTermSeq] = useState(1);

  const [cohortProgramId, setCohortProgramId] = useState("");
  const [cohortCycleId, setCohortCycleId] = useState("");
  const [cohortTermId, setCohortTermId] = useState("");
  const [cohortCode, setCohortCode] = useState("");
  const [cohortName, setCohortName] = useState("");
  const [cohortCapacity, setCohortCapacity] = useState(60);

  const [subProgramId, setSubProgramId] = useState("");
  const [subTermId, setSubTermId] = useState("");
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [subType, setSubType] = useState<SubjectType>("THEORY");
  const [subCredits, setSubCredits] = useState(0);
  const [subMaxMarks, setSubMaxMarks] = useState(100);
  const [subPassMarks, setSubPassMarks] = useState(60);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, cy, t, co, s] = await Promise.all([
        fetchPrograms(),
        fetchCycles(),
        fetchTerms(),
        fetchCohorts(),
        fetchSubjects(),
      ]);
      setPrograms(p);
      setCycles(cy);
      setTerms(t);
      setCohorts(co);
      setSubjects(s);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach backend Academic Structure APIs. Ensure Spring Boot is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchPrograms(),
      fetchCycles(),
      fetchTerms(),
      fetchCohorts(),
      fetchSubjects(),
    ])
      .then(([p, cy, t, co, s]) => {
        if (cancelled) return;
        setPrograms(p);
        setCycles(cy);
        setTerms(t);
        setCohorts(co);
        setSubjects(s);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not reach backend Academic Structure APIs. Ensure Spring Boot is running."
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const programNameMap = new Map(programs.map((p) => [p.id, `${p.code} · ${p.name}`]));
  const cycleNameMap = new Map(cycles.map((c) => [c.id, c.name]));
  const termNameMap = new Map(terms.map((t) => [t.id, t.name]));

  const handleAddProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createProgram({
        code: progCode.trim(),
        name: progName.trim(),
        durationYears: Number(progDuration) || 1,
        totalCredits: 0,
        minAttendancePercent: Number(progMinAtt) || 75,
        active: true,
      });
      setProgCode("");
      setProgName("");
      setNotice(`${labels.programLabel} created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create.");
    }
  };

  const handleAddCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createCycle({
        code: cycleCode.trim(),
        name: cycleName.trim(),
        startDate: cycleStart,
        endDate: cycleEnd,
        currentCycle: true,
        active: true,
      });
      setCycleCode("");
      setCycleName("");
      setNotice("Academic cycle created.");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create cycle.");
    }
  };

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createTerm({
        programId: Number(termProgramId),
        code: termCode.trim(),
        name: termName.trim(),
        sequenceNo: Number(termSeq) || 1,
        active: true,
      });
      setTermCode("");
      setTermName("");
      setNotice(`${labels.termLabel} created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create term.");
    }
  };

  const handleAddCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createCohort({
        programId: Number(cohortProgramId),
        cycleId: Number(cohortCycleId),
        termId: cohortTermId ? Number(cohortTermId) : null,
        code: cohortCode.trim(),
        name: cohortName.trim(),
        maxCapacity: Number(cohortCapacity) || 60,
        active: true,
      });
      setCohortCode("");
      setCohortName("");
      setNotice(`${labels.cohortLabel} created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create cohort.");
    }
  };

  const handleAddSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createSubject({
        programId: subProgramId ? Number(subProgramId) : null,
        termId: subTermId ? Number(subTermId) : null,
        code: subCode.trim(),
        name: subName.trim(),
        subjectType: subType,
        creditHours: Number(subCredits) || 0,
        contactHours: 0,
        maxMarks: Number(subMaxMarks) || 100,
        passMarks: Number(subPassMarks) || 60,
        mandatory: true,
        active: true,
      });
      setSubCode("");
      setSubName("");
      setNotice(`${labels.subjectLabel} created.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subject.");
    }
  };

  const tabs: Array<{ key: TabKey; label: string; count: number; icon: React.ReactNode }> = [
    { key: "programs", label: `${labels.programLabel}s`, count: programs.length, icon: <BookOpen size={15} /> },
    { key: "cycles", label: "Academic Years / Cycles", count: cycles.length, icon: <Calendar size={15} /> },
    { key: "terms", label: `${labels.termLabel}s`, count: terms.length, icon: <Layers size={15} /> },
    { key: "cohorts", label: `${labels.cohortLabel}s`, count: cohorts.length, icon: <Users size={15} /> },
    { key: "subjects", label: `${labels.subjectLabel}s`, count: subjects.length, icon: <BookOpen size={15} /> },
  ];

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
            <h1 className="text-2xl font-bold text-text-primary">Academic Structure</h1>
            <p className="text-xs text-text-secondary">
              Configure {labels.programLabel}s, Academic Cycles, {labels.termLabel}s, {labels.cohortLabel}s, and {labels.subjectLabel}s
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium text-text-primary hover:border-accent-blue transition-colors"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border-dim pb-3">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-accent-blue text-white shadow-sm"
                : "bg-bg-card border border-border-dim text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.icon}
            {tab.label}
            <span
              className={`px-2 py-0.5 text-[11px] rounded-full ${
                activeTab === tab.key ? "bg-white/20 text-white" : "bg-bg-surface text-text-secondary"
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content: Programs */}
      {activeTab === "programs" && (
        <div className="space-y-5">
          <form onSubmit={handleAddProgram} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
              <input value={progCode} onChange={(e) => setProgCode(e.target.value)} required placeholder="e.g. MBBS" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.programLabel} Name *</label>
              <input value={progName} onChange={(e) => setProgName(e.target.value)} required placeholder="e.g. Bachelor of Medicine, Bachelor of Surgery" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Years</label>
                <input type="number" min={1} value={progDuration} onChange={(e) => setProgDuration(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Min Att %</label>
                <input type="number" min={0} max={100} value={progMinAtt} onChange={(e) => setProgMinAtt(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Add {labels.programLabel}
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Duration</th>
                  <th className="px-4 py-3 text-left">Min Attendance</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {programs.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No {labels.programLabel.toLowerCase()}s created yet.</td></tr>
                ) : (
                  programs.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3 font-semibold">{item.code}</td>
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3">{item.durationYears} yr(s)</td>
                      <td className="px-4 py-3">{item.minAttendancePercent}%</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void deleteProgram(item.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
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

      {/* Tab Content: Cycles */}
      {activeTab === "cycles" && (
        <div className="space-y-5">
          <form onSubmit={handleAddCycle} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
              <input value={cycleCode} onChange={(e) => setCycleCode(e.target.value)} required placeholder="e.g. AY-2026-27" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Cycle Name *</label>
              <input value={cycleName} onChange={(e) => setCycleName(e.target.value)} required placeholder="e.g. Session 2026–2027" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Start Date *</label>
              <input type="date" value={cycleStart} onChange={(e) => setCycleStart(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">End Date *</label>
              <input type="date" value={cycleEnd} onChange={(e) => setCycleEnd(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Add Cycle
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Start</th>
                  <th className="px-4 py-3 text-left">End</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {cycles.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No academic cycles created yet.</td></tr>
                ) : (
                  cycles.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3 font-semibold">{item.code}</td>
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3">{item.startDate}</td>
                      <td className="px-4 py-3">{item.endDate}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void deleteCycle(item.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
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

      {/* Tab Content: Terms */}
      {activeTab === "terms" && (
        <div className="space-y-5">
          <form onSubmit={handleAddTerm} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.programLabel} *</label>
              <select value={termProgramId} onChange={(e) => setTermProgramId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
              <input value={termCode} onChange={(e) => setTermCode(e.target.value)} required placeholder="e.g. PHASE-1" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.termLabel} Name *</label>
              <input value={termName} onChange={(e) => setTermName(e.target.value)} required placeholder="e.g. Phase 1 (Pre-Clinical)" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Sequence</label>
              <input type="number" min={1} value={termSeq} onChange={(e) => setTermSeq(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={16} /> Add {labels.termLabel}
            </button>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">{labels.programLabel}</th>
                  <th className="px-4 py-3 text-left">Seq</th>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {terms.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No {labels.termLabel.toLowerCase()}s created yet.</td></tr>
                ) : (
                  terms.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3">{programNameMap.get(item.programId) || `#${item.programId}`}</td>
                      <td className="px-4 py-3">{item.sequenceNo}</td>
                      <td className="px-4 py-3 font-semibold">{item.code}</td>
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void deleteTerm(item.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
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

      {/* Tab Content: Cohorts */}
      {activeTab === "cohorts" && (
        <div className="space-y-5">
          <form onSubmit={handleAddCohort} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.programLabel} *</label>
              <select value={cohortProgramId} onChange={(e) => setCohortProgramId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.code}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Cycle *</label>
              <select value={cohortCycleId} onChange={(e) => setCohortCycleId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Select --</option>
                {cycles.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.termLabel}</label>
              <select value={cohortTermId} onChange={(e) => setCohortTermId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Optional --</option>
                {terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
              <input value={cohortCode} onChange={(e) => setCohortCode(e.target.value)} required placeholder="e.g. MBBS-26" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.cohortLabel} Name *</label>
              <input value={cohortName} onChange={(e) => setCohortName(e.target.value)} required placeholder="e.g. Batch 2026" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="flex gap-2">
              <input type="number" min={1} value={cohortCapacity} onChange={(e) => setCohortCapacity(Number(e.target.value))} title="Max Capacity" className="w-20 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
                <Plus size={16} /> Add
              </button>
            </div>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">{labels.programLabel}</th>
                  <th className="px-4 py-3 text-left">Cycle</th>
                  <th className="px-4 py-3 text-left">{labels.termLabel}</th>
                  <th className="px-4 py-3 text-left">Capacity</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {cohorts.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-text-secondary">No {labels.cohortLabel.toLowerCase()}s created yet.</td></tr>
                ) : (
                  cohorts.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3 font-semibold">{item.code}</td>
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3">{programNameMap.get(item.programId) || `#${item.programId}`}</td>
                      <td className="px-4 py-3">{cycleNameMap.get(item.cycleId) || `#${item.cycleId}`}</td>
                      <td className="px-4 py-3">{item.termId ? (termNameMap.get(item.termId) || `#${item.termId}`) : "—"}</td>
                      <td className="px-4 py-3">{item.maxCapacity}</td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void deleteCohort(item.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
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

      {/* Tab Content: Subjects */}
      {activeTab === "subjects" && (
        <div className="space-y-5">
          <form onSubmit={handleAddSubject} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
              <input value={subCode} onChange={(e) => setSubCode(e.target.value)} required placeholder="e.g. ANAT-101" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.subjectLabel} Name *</label>
              <input value={subName} onChange={(e) => setSubName(e.target.value)} required placeholder="e.g. Human Anatomy" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Type</label>
              <select value={subType} onChange={(e) => setSubType(e.target.value as SubjectType)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="THEORY">Theory</option>
                <option value="PRACTICAL">Practical</option>
                <option value="CLINICAL">Clinical / Ward</option>
                <option value="LAB">Lab</option>
                <option value="ELECTIVE">Elective</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Max</label>
                <input type="number" value={subMaxMarks} onChange={(e) => setSubMaxMarks(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Pass</label>
                <input type="number" value={subPassMarks} onChange={(e) => setSubPassMarks(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              </div>
            </div>
            <div className="flex gap-2">
              {features.creditSystemEnabled && (
                <input type="number" step="0.5" value={subCredits} onChange={(e) => setSubCredits(Number(e.target.value))} placeholder="Cr" title="Credit Hours" className="w-16 rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
              )}
              <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
                <Plus size={16} /> Add
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.programLabel}</label>
              <select value={subProgramId} onChange={(e) => setSubProgramId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Any --</option>
                {programs.map((p) => <option key={p.id} value={p.id}>{p.code}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.termLabel}</label>
              <select value={subTermId} onChange={(e) => setSubTermId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                <option value="">-- Any --</option>
                {terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </form>

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
                <tr>
                  <th className="px-4 py-3 text-left">Code</th>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Type</th>
                  <th className="px-4 py-3 text-left">Marks (Pass/Max)</th>
                  {features.creditSystemEnabled && <th className="px-4 py-3 text-left">Credits</th>}
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {subjects.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-text-secondary">No {labels.subjectLabel.toLowerCase()}s created yet.</td></tr>
                ) : (
                  subjects.map((item) => (
                    <tr key={item.id} className="hover:bg-bg-hover/50">
                      <td className="px-4 py-3 font-semibold">{item.code}</td>
                      <td className="px-4 py-3">{item.name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-bg-surface border border-border-dim">
                          {item.subjectType}
                        </span>
                      </td>
                      <td className="px-4 py-3">{item.passMarks} / {item.maxMarks}</td>
                      {features.creditSystemEnabled && <td className="px-4 py-3">{item.creditHours}</td>}
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => void deleteSubject(item.id).then(loadAll)} className="erp-delete-icon-button" title="Delete">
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
    </div>
  );
}
