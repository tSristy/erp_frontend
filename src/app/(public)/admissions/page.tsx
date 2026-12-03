"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileUp, GraduationCap, Search, Send } from "lucide-react";
import {
  fetchPublicAdmissionCycles,
  submitPublicApplication,
  trackPublicApplication,
} from "@/services/education/admissions-service";
import {
  uploadPublicAdmissionDocument,
  type StoredDocumentRecord,
} from "@/services/shared/document-service";
import type { AdmissionCycleRecord } from "@/types/education/admissions";

export default function PublicAdmissionsPortalPage() {
  const [mode, setMode] = useState<"apply" | "track">("apply");
  const [cycles, setCycles] = useState<AdmissionCycleRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Application form
  const [admissionCycleId, setAdmissionCycleId] = useState("");
  const [applicantFullName, setApplicantFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("FEMALE");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [birthRegNo, setBirthRegNo] = useState("");
  const [address, setAddress] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianRelation, setGuardianRelation] = useState("FATHER");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [previousQualification, setPreviousQualification] = useState("");
  const [previousGpa, setPreviousGpa] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState<StoredDocumentRecord[]>([]);
  const [uploading, setUploading] = useState(false);

  const [submittedAppNo, setSubmittedAppNo] = useState<string | null>(null);

  // Tracker form
  const [trackAppNo, setTrackAppNo] = useState("");
  const [trackPhone, setTrackPhone] = useState("");
  const [trackResult, setTrackResult] = useState<{
    applicationNo: string;
    applicantFullName: string;
    status: string;
    meritScore?: number;
    meritRank?: number;
    enrolledStudentCode?: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPublicAdmissionCycles()
      .then((list) => {
        if (cancelled) return;
        setCycles(list);
        if (list.length === 1) {
          setAdmissionCycleId(String(list[0].id));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load open admission cycles.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!admissionCycleId) {
      setError("Please select an Admission Cycle before uploading documents.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const saved = await uploadPublicAdmissionDocument({
        file,
        admissionCycleId: Number(admissionCycleId),
        documentCategory: "SUPPORTING_DOCUMENT",
      });
      setUploadedDocs((prev) => [...prev, saved]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Document upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await submitPublicApplication({
        admissionCycleId: Number(admissionCycleId),
        applicantFullName: applicantFullName.trim(),
        dateOfBirth: dateOfBirth || undefined,
        gender,
        phone: phone.trim(),
        email: email.trim() || undefined,
        nationalId: nationalId.trim() || undefined,
        birthRegNo: birthRegNo.trim() || undefined,
        address: address.trim() || undefined,
        guardianName: guardianName.trim() || undefined,
        guardianRelation: guardianRelation || undefined,
        guardianPhone: guardianPhone.trim() || undefined,
        previousQualification: previousQualification.trim() || undefined,
        previousGpa: previousGpa ? Number(previousGpa) : undefined,
        supportingDocumentIds: uploadedDocs.map((d) => d.id).join(",") || undefined,
      });
      setSubmittedAppNo(created.applicationNo);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setTrackResult(null);
    try {
      const res = await trackPublicApplication(trackAppNo.trim(), trackPhone.trim());
      setTrackResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application not found.");
    }
  };

  return (
    <div className="min-h-screen bg-bg-surface py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-bg-card border border-border-dim rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-accent-blue/10 text-accent-blue flex items-center justify-center">
              <GraduationCap size={26} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary">Online Admission Portal</h1>
              <p className="text-xs text-text-secondary">
                Submit your admission application, upload supporting documents, or track status
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setMode("apply");
                setError(null);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                mode === "apply" ? "bg-accent-blue text-white" : "border border-border-dim text-text-secondary"
              }`}
            >
              Apply Online
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("track");
                setError(null);
              }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                mode === "track" ? "bg-accent-blue text-white" : "border border-border-dim text-text-secondary"
              }`}
            >
              Track Status
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {mode === "apply" && submittedAppNo && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center space-y-3">
            <CheckCircle2 size={40} className="text-emerald-600 mx-auto" />
            <h2 className="text-xl font-bold text-emerald-900">Application Submitted Successfully!</h2>
            <p className="text-sm text-emerald-800">
              Please save your Application Number to track your merit status and offer letter:
            </p>
            <div className="inline-block px-5 py-2.5 rounded-xl bg-white border border-emerald-300 font-mono text-lg font-bold text-emerald-900">
              {submittedAppNo}
            </div>
            <div className="pt-3">
              <button
                type="button"
                onClick={() => {
                  setTrackAppNo(submittedAppNo);
                  setTrackPhone(phone);
                  setSubmittedAppNo(null);
                  setMode("track");
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                Track This Application
              </button>
            </div>
          </div>
        )}

        {mode === "apply" && !submittedAppNo && (
          <form onSubmit={handleSubmit} className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-5 shadow-sm">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Admission Cycle / Programme *
              </label>
              <select
                value={admissionCycleId}
                onChange={(e) => setAdmissionCycleId(e.target.value)}
                required
                className="w-full rounded-xl border border-border-dim bg-bg-surface px-3 py-2.5 text-sm"
              >
                <option value="">-- Select Open Admission Cycle --</option>
                {cycles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.programName || c.code}) · Closes {c.closeDate}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Full Name *</label>
                <input value={applicantFullName} onChange={(e) => setApplicantFullName(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Mobile / Phone *</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="e.g. 017XXXXXXXX" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">Date of Birth</label>
                  <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-secondary mb-1">Gender</label>
                  <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">National ID (NID)</label>
                <input value={nationalId} onChange={(e) => setNationalId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Birth Registration No.</label>
                <input value={birthRegNo} onChange={(e) => setBirthRegNo(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Previous Qualification</label>
                <input value={previousQualification} onChange={(e) => setPreviousQualification(e.target.value)} placeholder="e.g. HSC Science / A-Level" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Previous GPA / Score</label>
                <input type="number" step="0.01" value={previousGpa} onChange={(e) => setPreviousGpa(e.target.value)} placeholder="e.g. 5.00" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border-dim pt-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Guardian / Parent Name</label>
                <input value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Relationship</label>
                <select value={guardianRelation} onChange={(e) => setGuardianRelation(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
                  <option value="FATHER">Father</option>
                  <option value="MOTHER">Mother</option>
                  <option value="GUARDIAN">Legal Guardian</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Guardian Phone</label>
                <input value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1">Present Address</label>
              <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
            </div>

            {/* Supporting Document Upload */}
            <div className="border-t border-border-dim pt-4 space-y-2">
              <label className="block text-xs font-semibold text-text-secondary">
                Supporting Documents (Transcripts, NID/Birth Cert, Photo — PDF/JPG/PNG up to 10 MB)
              </label>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-accent-blue text-accent-blue text-sm font-medium cursor-pointer hover:bg-accent-blue/5">
                <FileUp size={16} />
                {uploading ? "Uploading..." : "Attach Document"}
                <input type="file" onChange={handleFileUpload} disabled={uploading} className="hidden" />
              </label>
              {uploadedDocs.length > 0 && (
                <ul className="text-xs text-text-secondary space-y-1 pt-1">
                  {uploadedDocs.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 text-emerald-700">
                      <CheckCircle2 size={13} /> {d.originalFileName} ({Math.round(d.sizeBytes / 1024)} KB)
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60"
              >
                <Send size={15} />
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </div>
          </form>
        )}

        {mode === "track" && (
          <div className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-5 shadow-sm">
            <form onSubmit={handleTrack} className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Application No. *</label>
                <input value={trackAppNo} onChange={(e) => setTrackAppNo(e.target.value)} required placeholder="e.g. APP-2026-00001" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1">Phone Number *</label>
                <input value={trackPhone} onChange={(e) => setTrackPhone(e.target.value)} required placeholder="Phone used during application" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
                <Search size={15} /> Check Status
              </button>
            </form>

            {trackResult && (
              <div className="border border-border-dim rounded-xl p-5 bg-bg-surface space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-primary">{trackResult.applicantFullName}</span>
                  <span className="px-3 py-1 rounded-full bg-accent-blue/10 text-accent-blue text-xs font-bold">
                    {trackResult.status.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="text-xs text-text-secondary">
                  Application No: <strong>{trackResult.applicationNo}</strong>
                </div>
                {trackResult.meritRank && (
                  <div className="text-xs text-text-secondary">
                    Merit Score: <strong>{trackResult.meritScore}</strong> · Merit Rank: <strong>#{trackResult.meritRank}</strong>
                  </div>
                )}
                {trackResult.enrolledStudentCode && (
                  <div className="text-xs text-emerald-700 font-semibold">
                    Enrolled Student ID: {trackResult.enrolledStudentCode}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
