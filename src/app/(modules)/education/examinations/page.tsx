"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, CheckCircle2, Lock, Plus, RefreshCw, Save, Send } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  createAssessment,
  fetchAssessments,
  fetchMarks,
  fetchOfferings,
  fetchPublishedResults,
  fetchRegistrations,
  publishOfferingResults,
  saveMarks,
} from "@/services/education/operations-service";
import { fetchStudents } from "@/services/education/students-service";
import type {
  AssessmentRecord,
  CourseOfferingRecord,
  PublishedResultRecord,
} from "@/types/education/operations";
import type { StudentRecord } from "@/types/education/students";

export default function EducationExaminationsPage() {
  const { profile, labels } = useEducationProfile();
  const [offerings, setOfferings] = useState<CourseOfferingRecord[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [published, setPublished] = useState<PublishedResultRecord[]>([]);
  const [students, setStudents] = useState<StudentRecord[]>([]);

  const [selectedOfferingId, setSelectedOfferingId] = useState("");
  const [asmCode, setAsmCode] = useState("");
  const [asmName, setAsmName] = useState("");
  const [asmType, setAsmType] = useState("WRITTEN");
  const [asmMax, setAsmMax] = useState(100);
  const [asmPass, setAsmPass] = useState(60);

  const [activeAssessment, setActiveAssessment] = useState<AssessmentRecord | null>(null);
  const [markStudents, setMarkStudents] = useState<StudentRecord[]>([]);
  const [marksMap, setMarksMap] = useState<Record<number, { marks: number; absent: boolean }>>({});

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (ofrId?: string) => {
    try {
      const idNum = ofrId ? Number(ofrId) : undefined;
      const [ofr, asm, pub, st] = await Promise.all([
        fetchOfferings(),
        fetchAssessments(idNum),
        fetchPublishedResults(idNum ? { offeringId: idNum } : undefined),
        fetchStudents(false),
      ]);
      setOfferings(ofr);
      setAssessments(asm);
      setPublished(pub);
      setStudents(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load examination data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const idNum = selectedOfferingId ? Number(selectedOfferingId) : undefined;
    Promise.all([
      fetchOfferings(),
      fetchAssessments(idNum),
      fetchPublishedResults(idNum ? { offeringId: idNum } : undefined),
      fetchStudents(false),
    ])
      .then(([ofr, asm, pub, st]) => {
        if (cancelled) return;
        setOfferings(ofr);
        setAssessments(asm);
        setPublished(pub);
        setStudents(st);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load exams.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedOfferingId]);

  const studentMap = new Map(students.map((s) => [s.id, `${s.studentCode} · ${s.fullName}`]));

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createAssessment({
        offeringId: Number(selectedOfferingId),
        code: asmCode.trim(),
        name: asmName.trim(),
        componentType: asmType,
        maxMarks: Number(asmMax) || 100,
        passMarks: Number(asmPass) || 60,
        weightPercent: 100,
      });
      setAsmCode("");
      setAsmName("");
      setNotice("Assessment component created.");
      await loadAll(selectedOfferingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create assessment.");
    }
  };

  const openMarksEditor = async (asm: AssessmentRecord) => {
    setActiveAssessment(asm);
    setError(null);
    setNotice(null);
    try {
      const [existing, regs] = await Promise.all([
        fetchMarks(asm.id),
        fetchRegistrations({ offeringId: asm.offeringId }),
      ]);
      const regIds = new Set(regs.map((r) => r.studentId));
      const target = regIds.size > 0 ? students.filter((s) => regIds.has(s.id)) : students;
      const map: Record<number, { marks: number; absent: boolean }> = {};
      for (const s of target) {
        map[s.id] = { marks: 0, absent: false };
      }
      for (const m of existing) {
        map[m.studentId] = { marks: Number(m.marksObtained || 0), absent: Boolean(m.absent) };
      }
      setMarkStudents(target);
      setMarksMap(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load marks.");
    }
  };

  const handleSaveMarks = async () => {
    if (!activeAssessment) return;
    setError(null);
    setNotice(null);
    try {
      const payload = markStudents.map((s) => ({
        studentId: s.id,
        marksObtained: marksMap[s.id]?.absent ? 0 : Number(marksMap[s.id]?.marks || 0),
        absent: Boolean(marksMap[s.id]?.absent),
        verified: true,
      }));
      await saveMarks(activeAssessment.id, payload);
      setNotice(`Saved marks for ${payload.length} ${labels.studentLabel.toLowerCase()}(s).`);
      await loadAll(selectedOfferingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save marks.");
    }
  };

  const handlePublish = async () => {
    if (!selectedOfferingId) return;
    setError(null);
    setNotice(null);
    try {
      const res = await publishOfferingResults(Number(selectedOfferingId));
      setNotice(`Published & locked ${res.length} immutable result record(s). Post-publication changes require a Result Correction Request.`);
      setActiveAssessment(null);
      await loadAll(selectedOfferingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish results.");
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
              <Award size={22} className="text-accent-blue" />
              Examinations & Immutable Results
            </h1>
            <p className="text-xs text-text-secondary">
              Grading Mode: <strong>{profile.gradingMode.replaceAll("_", " ")}</strong> · Published results are immutable (amendable only via workflow correction)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/education/result-corrections" className="px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-semibold hover:border-accent-blue">
            Result Corrections
          </Link>
          <button type="button" onClick={() => void loadAll(selectedOfferingId)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* Offering Selector + Create Assessment */}
      <form onSubmit={handleCreateAssessment} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">{labels.subjectLabel} Offering *</label>
          <select value={selectedOfferingId} onChange={(e) => setSelectedOfferingId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Offering --</option>
            {offerings.map((o) => <option key={o.id} value={o.id}>{o.code}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Code *</label>
          <input value={asmCode} onChange={(e) => setAsmCode(e.target.value)} required placeholder="e.g. PROF1-WR" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Assessment Name *</label>
          <input value={asmName} onChange={(e) => setAsmName(e.target.value)} required placeholder="e.g. 1st Prof Written" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Component Type</label>
          <select value={asmType} onChange={(e) => setAsmType(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="WRITTEN">Written</option>
            <option value="ORAL_VIVA">Oral / Viva</option>
            <option value="PRACTICAL">Practical</option>
            <option value="OSPE_OSCE">OSPE / OSCE</option>
            <option value="CONTINUOUS">Continuous Assessment</option>
            <option value="LAB">Lab</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Max</label>
            <input type="number" value={asmMax} onChange={(e) => setAsmMax(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-secondary mb-1">Pass</label>
            <input type="number" value={asmPass} onChange={(e) => setAsmPass(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm" />
          </div>
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
          <Plus size={16} /> Add Component
        </button>
      </form>

      {/* Assessments & Publish Bar */}
      <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-text-primary">Assessment Components ({assessments.length})</h2>
          {selectedOfferingId && assessments.length > 0 && (
            <button
              type="button"
              onClick={() => void handlePublish()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
            >
              <Send size={14} /> Publish & Lock Offering Results
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {assessments.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => void openMarksEditor(a)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                activeAssessment?.id === a.id
                  ? "bg-accent-blue text-white border-accent-blue"
                  : "bg-bg-surface border-border-dim text-text-primary hover:border-accent-blue"
              }`}
            >
              {a.status === "PUBLISHED" && <Lock size={12} />}
              {a.code} · {a.name} ({a.componentType}, Max {a.maxMarks})
            </button>
          ))}
        </div>

        {activeAssessment && (
          <div className="border-t border-border-dim pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                Marks Entry — {activeAssessment.name} (Pass: {activeAssessment.passMarks} / Max: {activeAssessment.maxMarks})
              </h3>
              {activeAssessment.status !== "PUBLISHED" && (
                <button
                  type="button"
                  onClick={() => void handleSaveMarks()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-xs font-semibold hover:bg-blue-700"
                >
                  <Save size={14} /> Save Marks
                </button>
              )}
            </div>
            <div className="divide-y divide-border-dim">
              {markStudents.map((st) => (
                <div key={st.id} className="py-2 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <span className="font-semibold">{st.fullName}</span>{" "}
                    <span className="text-xs font-mono text-text-secondary">({st.studentCode})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="text-xs flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        disabled={activeAssessment.status === "PUBLISHED"}
                        checked={Boolean(marksMap[st.id]?.absent)}
                        onChange={(e) =>
                          setMarksMap((prev) => ({
                            ...prev,
                            [st.id]: { marks: prev[st.id]?.marks ?? 0, absent: e.target.checked },
                          }))
                        }
                      />
                      Absent
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={activeAssessment.maxMarks}
                      step="0.5"
                      disabled={activeAssessment.status === "PUBLISHED" || Boolean(marksMap[st.id]?.absent)}
                      value={marksMap[st.id]?.marks ?? 0}
                      onChange={(e) =>
                        setMarksMap((prev) => ({
                          ...prev,
                          [st.id]: { marks: Number(e.target.value), absent: false },
                        }))
                      }
                      className="w-24 rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-sm text-right"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Published Immutable Results Table */}
      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary flex items-center gap-1.5">
          <Lock size={13} /> Published Immutable Results ({published.length})
        </div>
        <table className="w-full text-sm">
          <thead className="bg-bg-surface/60 text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-2.5 text-left">{labels.studentLabel}</th>
              <th className="px-4 py-2.5 text-left">Marks / %</th>
              <th className="px-4 py-2.5 text-left">Grade & Point</th>
              <th className="px-4 py-2.5 text-left">Ver / Code</th>
              <th className="px-4 py-2.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {published.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No published results yet.</td></tr>
            ) : (
              published.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium">{studentMap.get(r.studentId) || `Student #${r.studentId}`}</td>
                  <td className="px-4 py-3">{r.totalMarks} / {r.maxMarks} ({r.percentage}%)</td>
                  <td className="px-4 py-3 font-bold">{r.gradeLetter} ({r.gradePoint})</td>
                  <td className="px-4 py-3 font-mono text-xs text-text-secondary">v{r.versionNo} · {r.verificationCode}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${r.passed ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                      {r.passed ? "PASSED" : "FAILED"}
                    </span>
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
