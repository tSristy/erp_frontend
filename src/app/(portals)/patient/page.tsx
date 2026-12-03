"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CreditCard,
  Download,
  FlaskConical,
  HeartPulse,
  Pill,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import { fetchPatientPortalSummary, fetchPatients } from "@/services/hospital/hospital-service";
import { downloadStoredDocument } from "@/services/shared/document-service";
import type { HmsPatientPortalPayload, HmsPatientRecord } from "@/types/hospital/hospital";

export default function PatientPortalPage() {
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [portal, setPortal] = useState<HmsPatientPortalPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPatients(false)
      .then((list) => {
        if (!cancelled) setPatients(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load patient list.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadPortal = async (pid: string) => {
    setSelectedId(pid);
    setError(null);
    if (!pid) {
      setPortal(null);
      return;
    }
    try {
      const data = await fetchPatientPortalSummary(Number(pid));
      setPortal(data);
    } catch (err) {
      setPortal(null);
      setError(err instanceof Error ? err.message : "Portal consent revoked or access denied.");
    }
  };

  return (
    <div className="min-h-screen bg-bg-surface p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
                <HeartPulse size={22} className="text-rose-600" />
                Patient Self-Service Portal
              </h1>
              <p className="text-xs text-text-secondary">
                Consent-gated view of appointments, clinician-released lab/radiology reports, prescriptions & bills (FR-HM-17)
              </p>
            </div>
          </div>

          <select
            value={selectedId}
            onChange={(e) => void loadPortal(e.target.value)}
            className="rounded-xl border border-border-dim bg-bg-card px-3.5 py-2 text-sm"
          >
            <option value="">-- Select Patient Account --</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.patientCode} · {p.fullName} {p.portalConsentGranted ? "" : "(Consent Revoked)"}
              </option>
            ))}
          </select>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>}

        {portal ? (
          <div className="space-y-6">
            <div className="bg-bg-card border border-border-dim rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-text-primary">{portal.patient.fullName}</h2>
                <p className="text-xs text-text-secondary font-mono">
                  {portal.patient.patientCode} · Blood: {portal.patient.bloodGroup || "—"} · Phone: {portal.patient.phone}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                <ShieldCheck size={14} /> Portal Consent Active · Access Audited
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Appointments */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Calendar size={16} className="text-sky-600" /> Appointments ({portal.appointments.length})
                </h3>
                {portal.appointments.length === 0 ? (
                  <p className="text-xs text-text-secondary">No appointments scheduled.</p>
                ) : (
                  portal.appointments.slice(0, 6).map((a) => (
                    <div key={a.id} className="text-xs bg-bg-surface border border-border-dim rounded-xl p-3 flex justify-between">
                      <div>
                        <div className="font-bold">{a.appointmentDate} · {a.slotStartTime}</div>
                        <div className="text-text-secondary">{a.appointmentNo} · Token #{a.queueTokenNo ?? "—"}</div>
                      </div>
                      <span className="px-2 py-0.5 h-fit rounded-full bg-white border border-border-dim font-semibold">{a.status}</span>
                    </div>
                  ))
                )}
              </div>

              {/* Released Lab Reports */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <FlaskConical size={16} className="text-cyan-600" /> Released Lab Reports ({portal.releasedLabReports.length})
                </h3>
                {portal.releasedLabReports.length === 0 ? (
                  <p className="text-xs text-text-secondary">No clinician-released lab reports yet (draft/unvalidated results are hidden).</p>
                ) : (
                  portal.releasedLabReports.map((l) => (
                    <div key={l.id} className="text-xs bg-bg-surface border border-border-dim rounded-xl p-3">
                      <div className="flex justify-between font-bold">
                        <span>{l.testCode} · {l.testName}</span>
                        <span className={l.abnormalFlag ? "text-red-700" : "text-emerald-700"}>
                          {l.resultValue} {l.unit || ""}
                        </span>
                      </div>
                      <div className="text-text-secondary mt-0.5">
                        Ref: {l.referenceRange || "—"} · Order {l.orderNo}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Released Radiology Reports */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <ScanLine size={16} className="text-purple-600" /> Released Radiology Reports ({portal.releasedRadiologyReports.length})
                </h3>
                {portal.releasedRadiologyReports.length === 0 ? (
                  <p className="text-xs text-text-secondary">No released radiology reports yet.</p>
                ) : (
                  portal.releasedRadiologyReports.map((r) => (
                    <div key={r.id} className="text-xs bg-bg-surface border border-border-dim rounded-xl p-3 space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span>{r.modality} · {r.studyName}</span>
                        {r.attachmentDocumentId && (
                          <button
                            type="button"
                            onClick={() => void downloadStoredDocument(r.attachmentDocumentId!, `${r.orderNo}-report`)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-100 text-purple-800"
                          >
                            <Download size={11} /> Download
                          </button>
                        )}
                      </div>
                      <div className="text-text-secondary">Impression: {r.impression || "—"}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Prescriptions & Bills */}
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <Pill size={16} className="text-rose-600" /> Prescriptions ({portal.prescriptions.length})
                  </h3>
                  {portal.prescriptions.slice(0, 5).map((rx) => (
                    <div key={rx.id} className="text-xs bg-bg-surface border border-border-dim rounded-xl p-2.5">
                      <strong>{rx.medicineName}</strong> {rx.dosage} · {rx.frequency} ({rx.durationDays}d) [{rx.status}]
                    </div>
                  ))}
                </div>
                <div className="space-y-2 border-t border-border-dim pt-3">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <CreditCard size={16} className="text-emerald-600" /> Bills & Receipts ({portal.bills.length})
                  </h3>
                  {portal.bills.slice(0, 5).map((b) => (
                    <div key={b.id} className="text-xs bg-bg-surface border border-border-dim rounded-xl p-2.5 flex justify-between">
                      <span className="font-mono font-semibold">{b.billNo} ({b.billType})</span>
                      <span>Net {b.netAmount} · Paid {b.paidAmount} [{b.status}]</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-bg-card border border-border-dim rounded-2xl p-12 text-center text-sm text-text-secondary">
            Select a patient above to open their consent-gated Patient Self-Service Portal.
          </div>
        )}
      </div>
    </div>
  );
}
