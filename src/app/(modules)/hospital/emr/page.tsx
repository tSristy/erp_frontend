"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, FileText, Lock, ShieldAlert } from "lucide-react";
import {
  fetchPatientEmr,
  fetchPatients,
  requestBreakGlass,
} from "@/services/hospital/hospital-service";
import type { HmsPatientEmrPayload, HmsPatientRecord } from "@/types/hospital/hospital";

export default function HospitalEmrPage() {
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [emr, setEmr] = useState<HmsPatientEmrPayload | null>(null);
  const [breakGlassReason, setBreakGlassReason] = useState("");
  const [showBreakGlass, setShowBreakGlass] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const initialPid =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("patientId") || ""
        : "";
    fetchPatients(false)
      .then((list) => {
        if (cancelled) return;
        setPatients(list);
        if (initialPid) {
          setSelectedPatientId(initialPid);
          fetchPatientEmr(Number(initialPid), "CLINICAL_CARE")
            .then((data) => {
              if (!cancelled) setEmr(data);
            })
            .catch((err) => {
              if (!cancelled) {
                setError(err instanceof Error ? err.message : "Access denied or failed to load EMR.");
              }
            });
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load patients.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadEmr = async (pid: string, purpose = "CLINICAL_CARE") => {
    setSelectedPatientId(pid);
    setError(null);
    setNotice(null);
    if (!pid) {
      setEmr(null);
      return;
    }
    try {
      const data = await fetchPatientEmr(Number(pid), purpose);
      setEmr(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Access denied or failed to load EMR.");
    }
  };

  const handleBreakGlass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setError(null);
    try {
      await requestBreakGlass(Number(selectedPatientId), breakGlassReason.trim());
      setBreakGlassReason("");
      setShowBreakGlass(false);
      setNotice("Emergency Break-Glass access granted for 2 hours and queued for mandatory compliance review.");
      await loadEmr(selectedPatientId, "EMERGENCY");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Break-glass request failed.");
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <FileText size={22} className="text-emerald-600" />
              Chronological Electronic Medical Record (EMR)
            </h1>
            <p className="text-xs text-text-secondary">
              Every EMR read is audit-logged (FR-HM-18) · Emergency Break-Glass requires mandatory clinical reason & review (FR-HM-16)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedPatientId}
            onChange={(e) => void loadEmr(e.target.value)}
            className="rounded-xl border border-border-dim bg-bg-card px-3 py-2 text-sm"
          >
            <option value="">-- Select Patient --</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>
            ))}
          </select>
          {selectedPatientId && (
            <button
              type="button"
              onClick={() => setShowBreakGlass((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold hover:bg-amber-100"
            >
              <ShieldAlert size={14} /> Emergency Break-Glass
            </button>
          )}
        </div>
      </div>

      {notice && <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {showBreakGlass && selectedPatientId && (
        <form onSubmit={handleBreakGlass} className="bg-amber-50 border border-amber-300 rounded-2xl p-5 space-y-3">
          <div className="font-bold text-sm text-amber-900 flex items-center gap-2">
            <ShieldAlert size={16} /> Emergency Break-Glass Justification (Audited & Reviewed)
          </div>
          <input
            value={breakGlassReason}
            onChange={(e) => setBreakGlassReason(e.target.value)}
            required
            minLength={5}
            placeholder="Mandatory clinical emergency justification (e.g. ER trauma patient unconscious, immediate allergy/history check)"
            className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowBreakGlass(false)} className="px-3 py-1.5 rounded-lg border border-amber-300 text-xs">
              Cancel
            </button>
            <button type="submit" className="px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold">
              Confirm Break-Glass Override
            </button>
          </div>
        </form>
      )}

      {emr ? (
        <div className="space-y-6">
          {/* Patient Header + Allergies Banner */}
          <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-text-primary">{emr.patient.fullName}</h2>
                <p className="text-xs text-text-secondary font-mono">
                  {emr.patient.patientCode} · {emr.patient.gender || "—"} · Blood: {emr.patient.bloodGroup || "—"} · Phone: {emr.patient.phone}
                </p>
              </div>
              {emr.accessedViaBreakGlass && (
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                  ACCESSED VIA BREAK-GLASS
                </span>
              )}
            </div>

            {emr.allergies.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs text-red-900">
                <AlertTriangle size={15} className="text-red-600 shrink-0" />
                <strong>Recorded Allergies:</strong>
                {emr.allergies.map((a) => (
                  <span key={a.id} className="px-2 py-0.5 rounded bg-red-100 border border-red-300 font-semibold">
                    {a.allergen} ({a.severity})
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Encounters + Addenda Timeline */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase text-text-secondary">
              Chronological Encounters ({emr.encounters.length})
            </h3>
            {emr.encounters.length === 0 ? (
              <div className="bg-bg-card border border-border-dim rounded-2xl p-8 text-center text-sm text-text-secondary">
                No clinical encounters recorded yet.
              </div>
            ) : (
              emr.encounters.map((enc) => {
                const encAddenda = emr.addenda.filter((a) => a.encounterId === enc.id);
                const encRx = emr.prescriptions.filter((r) => r.encounterId === enc.id);
                return (
                  <div key={enc.id} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-sm">
                        {enc.encounterNo} · {enc.encounterType} ({new Date(enc.visitAt).toLocaleString()})
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-bg-surface border border-border-dim">
                        {enc.signed && <Lock size={11} />}
                        {enc.signed ? "Signed & Immutable" : "Draft"}
                      </span>
                    </div>
                    <div className="text-xs text-text-secondary">
                      Vitals: BP {enc.bpSystolic ?? "—"}/{enc.bpDiastolic ?? "—"} · HR {enc.heartRate ?? "—"} · Temp {enc.temperatureC ?? "—"}°C · SpO2 {enc.spo2Percent ?? "—"}%
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div><strong>Complaint:</strong> {enc.chiefComplaint || "—"}</div>
                      <div><strong>Diagnosis:</strong> {enc.icdCode ? `[${enc.icdCode}] ` : ""}{enc.diagnosisText || "—"}</div>
                      <div><strong>Notes:</strong> {enc.clinicalNotes || "—"}</div>
                      <div><strong>Plan:</strong> {enc.treatmentPlan || "—"}</div>
                    </div>

                    {encRx.length > 0 && (
                      <div className="border-t border-border-dim pt-2 space-y-1">
                        <div className="text-[11px] font-bold uppercase text-text-secondary">Prescriptions</div>
                        {encRx.map((rx) => (
                          <div key={rx.id} className="text-xs">
                            • <strong>{rx.medicineName}</strong> {rx.dosage} — {rx.frequency} ({rx.durationDays}d, Qty {rx.quantityPrescribed}) [{rx.status}]
                          </div>
                        ))}
                      </div>
                    )}

                    {encAddenda.length > 0 && (
                      <div className="border-t border-amber-200 bg-amber-50/60 rounded-xl p-3 space-y-1">
                        <div className="text-[11px] font-bold uppercase text-amber-900">Signed Clinical Addenda</div>
                        {encAddenda.map((ad) => (
                          <div key={ad.id} className="text-xs text-amber-900">
                            <strong>{ad.addendumReason}:</strong> {ad.addendumText}{" "}
                            <span className="text-[10px] text-amber-700">({new Date(ad.authoredAt).toLocaleString()})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="bg-bg-card border border-border-dim rounded-2xl p-12 text-center text-sm text-text-secondary">
          Select a patient above to open their audited Chronological EMR.
        </div>
      )}
    </div>
  );
}
