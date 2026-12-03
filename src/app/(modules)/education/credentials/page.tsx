"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileBadge, Printer } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import { fetchStudents } from "@/services/education/students-service";
import { fetchStudentTranscript } from "@/services/education/operations-service";
import type { StudentRecord } from "@/types/education/students";

interface TranscriptRow {
  resultId: number;
  subjectCode: string;
  subjectName: string;
  creditHours: number;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  gradeLetter: string;
  gradePoint: number;
  passed: boolean;
  versionNo: number;
  verificationCode: string;
}

interface TranscriptPayload {
  institutionName: string;
  institutionType: string;
  gradingMode: string;
  student: StudentRecord;
  results: TranscriptRow[];
  cgpa: number;
  totalMarksObtained: number;
  totalMaxMarks: number;
  generatedAt: string;
}

export default function EducationCredentialsPage() {
  const { labels } = useEducationProfile();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [transcript, setTranscript] = useState<TranscriptPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchStudents(false)
      .then((list) => {
        if (!cancelled) setStudents(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load students.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoadTranscript = async (studentId: string) => {
    setSelectedStudentId(studentId);
    setError(null);
    if (!studentId) {
      setTranscript(null);
      return;
    }
    try {
      const data = await fetchStudentTranscript(Number(studentId));
      setTranscript(data as unknown as TranscriptPayload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load transcript.");
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/education" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <FileBadge size={22} className="text-accent-blue" />
              Transcripts, Marksheets & Certificates
            </h1>
            <p className="text-xs text-text-secondary">
              Generate official printable academic credentials with tamper-evident verification codes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedStudentId}
            onChange={(e) => void handleLoadTranscript(e.target.value)}
            className="rounded-xl border border-border-dim bg-bg-card px-3 py-2 text-sm"
          >
            <option value="">-- Select {labels.studentLabel} --</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentCode} · {s.fullName}
              </option>
            ))}
          </select>
          {transcript && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700"
            >
              <Printer size={15} /> Print Official Copy
            </button>
          )}
        </div>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm print:hidden">{error}</div>}

      {transcript ? (
        <div className="bg-white border border-border-dim rounded-2xl p-10 space-y-6 shadow-sm print:border-0 print:shadow-none">
          <div className="text-center border-b border-border-dim pb-5">
            <h2 className="text-2xl font-bold text-text-primary uppercase tracking-wide">
              {transcript.institutionName}
            </h2>
            <p className="text-sm font-semibold text-text-secondary mt-1">
              OFFICIAL ACADEMIC TRANSCRIPT / MARKSHEET
            </p>
            <p className="text-xs text-text-muted mt-1">
              Grading System: {transcript.gradingMode.replaceAll("_", " ")} · Generated {new Date(transcript.generatedAt).toLocaleDateString()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm bg-bg-surface p-4 rounded-xl border border-border-dim">
            <div><span className="text-text-secondary">{labels.studentLabel} Name:</span> <strong>{transcript.student.fullName}</strong></div>
            <div><span className="text-text-secondary">{labels.studentLabel} ID:</span> <strong className="font-mono">{transcript.student.studentCode}</strong></div>
            <div><span className="text-text-secondary">Status:</span> <strong>{transcript.student.status}</strong></div>
            <div><span className="text-text-secondary">Overall CGPA / GPA:</span> <strong className="text-accent-blue">{transcript.cgpa}</strong></div>
          </div>

          <table className="w-full text-sm border border-border-dim">
            <thead className="bg-bg-surface text-xs uppercase text-text-secondary border-b border-border-dim">
              <tr>
                <th className="px-3 py-2.5 text-left">Code</th>
                <th className="px-3 py-2.5 text-left">{labels.subjectLabel}</th>
                <th className="px-3 py-2.5 text-right">Marks</th>
                <th className="px-3 py-2.5 text-right">%</th>
                <th className="px-3 py-2.5 text-center">Grade</th>
                <th className="px-3 py-2.5 text-right">GP</th>
                <th className="px-3 py-2.5 text-right">Verify Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim">
              {transcript.results.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-text-secondary">No published results available for this student yet.</td></tr>
              ) : (
                transcript.results.map((r) => (
                  <tr key={r.resultId}>
                    <td className="px-3 py-2 font-mono text-xs">{r.subjectCode}</td>
                    <td className="px-3 py-2 font-medium">{r.subjectName}</td>
                    <td className="px-3 py-2 text-right">{r.totalMarks} / {r.maxMarks}</td>
                    <td className="px-3 py-2 text-right">{r.percentage}%</td>
                    <td className="px-3 py-2 text-center font-bold">{r.gradeLetter}</td>
                    <td className="px-3 py-2 text-right">{r.gradePoint}</td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] text-text-secondary">{r.verificationCode}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div className="flex justify-between pt-8 text-xs text-text-secondary">
            <div className="border-t border-border-bright pt-2 w-48 text-center">Prepared By (Registrar)</div>
            <div className="border-t border-border-bright pt-2 w-48 text-center">Controller of Examinations</div>
          </div>
        </div>
      ) : (
        <div className="bg-bg-card border border-border-dim rounded-2xl p-12 text-center text-sm text-text-secondary">
          Select a {labels.studentLabel.toLowerCase()} above to preview and print their official transcript.
        </div>
      )}
    </div>
  );
}
