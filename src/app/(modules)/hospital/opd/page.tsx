"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, ArrowLeft, CheckCircle2, Lock, Pill, Plus, Save } from "lucide-react";
import {
  addClinicalAddendum,
  createPrescription,
  fetchClinicians,
  fetchEncounters,
  fetchPatients,
  fetchPrescriptions,
  saveEncounter,
  signEncounter,
} from "@/services/hospital/hospital-service";
import type {
  HmsClinicianRecord,
  HmsEncounterRecord,
  HmsPatientRecord,
  HmsPrescriptionRecord,
} from "@/types/hospital/hospital";

export default function HospitalOpdPage() {
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [clinicians, setClinicians] = useState<HmsClinicianRecord[]>([]);
  const [encounters, setEncounters] = useState<HmsEncounterRecord[]>([]);
  const [activeEncounter, setActiveEncounter] = useState<HmsEncounterRecord | null>(null);
  const [prescriptions, setPrescriptions] = useState<HmsPrescriptionRecord[]>([]);

  // New Consultation Form
  const [patientId, setPatientId] = useState("");
  const [clinicianId, setClinicianId] = useState("");
  const [bpSystolic, setBpSystolic] = useState("120");
  const [bpDiastolic, setBpDiastolic] = useState("80");
  const [heartRate, setHeartRate] = useState("76");
  const [temperatureC, setTemperatureC] = useState("36.8");
  const [spo2Percent, setSpo2Percent] = useState("99");
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [icdCode, setIcdCode] = useState("");
  const [diagnosisText, setDiagnosisText] = useState("");
  const [treatmentPlan, setTreatmentPlan] = useState("");

  // Prescription Form
  const [medName, setMedName] = useState("");
  const [dosage, setDosage] = useState("500mg");
  const [frequency, setFrequency] = useState("1+0+1 After Meal");
  const [durationDays, setDurationDays] = useState(5);
  const [qty, setQty] = useState(10);

  // Addendum Form (for Signed Encounters - FR-HM-19)
  const [addendumReason, setAddendumReason] = useState("");
  const [addendumText, setAddendumText] = useState("");

  const [notice, setNotice] = useState<string | null>(null);
  const [allergyAlert, setAllergyAlert] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [p, c, e] = await Promise.all([fetchPatients(false), fetchClinicians(), fetchEncounters()]);
      setPatients(p);
      setClinicians(c);
      setEncounters(e);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load OPD data.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchPatients(false), fetchClinicians(), fetchEncounters()])
      .then(([p, c, e]) => {
        if (cancelled) return;
        setPatients(p);
        setClinicians(c);
        setEncounters(e);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load OPD.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectEncounter = async (enc: HmsEncounterRecord) => {
    setActiveEncounter(enc);
    setAllergyAlert(null);
    try {
      const rx = await fetchPrescriptions({ encounterId: enc.id });
      setPrescriptions(rx);
    } catch {
      setPrescriptions([]);
    }
  };

  const handleCreateEncounter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const saved = await saveEncounter({
        patientId: Number(patientId),
        clinicianId: Number(clinicianId),
        encounterType: "OPD",
        bpSystolic: bpSystolic ? Number(bpSystolic) : null,
        bpDiastolic: bpDiastolic ? Number(bpDiastolic) : null,
        heartRate: heartRate ? Number(heartRate) : null,
        temperatureC: temperatureC ? Number(temperatureC) : null,
        spo2Percent: spo2Percent ? Number(spo2Percent) : null,
        chiefComplaint,
        clinicalNotes,
        icdCode: icdCode || undefined,
        diagnosisText,
        treatmentPlan,
      });
      setChiefComplaint("");
      setClinicalNotes("");
      setDiagnosisText("");
      setTreatmentPlan("");
      setNotice(`Consultation ${saved.encounterNo} saved (draft). Add prescriptions or Sign & Lock.`);
      await loadAll();
      await selectEncounter(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save consultation.");
    }
  };

  const handlePrescribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEncounter) return;
    setError(null);
    setAllergyAlert(null);
    try {
      const rx = await createPrescription({
        encounterId: activeEncounter.id,
        medicineName: medName.trim(),
        dosage,
        frequency,
        durationDays: Number(durationDays) || 5,
        quantityPrescribed: Number(qty) || 10,
      });
      setMedName("");
      if (rx.allergyWarningTriggered && rx.allergyWarningNote) {
        setAllergyAlert(rx.allergyWarningNote);
      } else {
        setNotice(`Prescription ${rx.prescriptionNo} added.`);
      }
      await selectEncounter(activeEncounter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to prescribe.");
    }
  };

  const handleSign = async () => {
    if (!activeEncounter) return;
    try {
      const signed = await signEncounter(activeEncounter.id);
      setNotice(`Encounter ${signed.encounterNo} signed & locked as immutable. Future corrections require an Addendum.`);
      await loadAll();
      await selectEncounter(signed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign encounter.");
    }
  };

  const handleAddAddendum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeEncounter) return;
    try {
      await addClinicalAddendum(activeEncounter.id, {
        reason: addendumReason.trim(),
        addendumText: addendumText.trim(),
      });
      setAddendumReason("");
      setAddendumText("");
      setNotice("Signed addendum appended to immutable encounter (audit logged).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add addendum.");
    }
  };

  const patientMap = new Map(patients.map((p) => [p.id, `${p.patientCode} · ${p.fullName}`]));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <Activity size={22} className="text-accent-blue" />
            OPD Consultation & Prescribing Workbench
          </h1>
          <p className="text-xs text-text-secondary">
            Record vitals, clinical notes, diagnosis, allergy-checked prescriptions, immutable sign-off & post-sign addenda
          </p>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</div>}
      {allergyAlert && <div className="bg-red-50 border border-red-300 text-red-900 px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2"><AlertTriangle size={18} /> {allergyAlert}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* New OPD Encounter Form */}
      <form onSubmit={handleCreateEncounter} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-text-primary">New Clinical Consultation</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={patientId} onChange={(e) => setPatientId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Select Patient *</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>)}
          </select>
          <select value={clinicianId} onChange={(e) => setClinicianId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">Select Clinician *</option>
            {clinicians.map((c) => <option key={c.id} value={c.id}>{c.employeeName}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-1.5">
            <input value={bpSystolic} onChange={(e) => setBpSystolic(e.target.value)} placeholder="Sys BP" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs" />
            <input value={bpDiastolic} onChange={(e) => setBpDiastolic(e.target.value)} placeholder="Dia BP" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs" />
            <input value={heartRate} onChange={(e) => setHeartRate(e.target.value)} placeholder="HR" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <input value={temperatureC} onChange={(e) => setTemperatureC(e.target.value)} placeholder="Temp °C" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs" />
            <input value={spo2Percent} onChange={(e) => setSpo2Percent(e.target.value)} placeholder="SpO2 %" className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)} required placeholder="Chief Complaint *" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={icdCode} onChange={(e) => setIcdCode(e.target.value)} placeholder="ICD-10 Code (Optional)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={diagnosisText} onChange={(e) => setDiagnosisText(e.target.value)} placeholder="Primary Diagnosis" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea rows={2} value={clinicalNotes} onChange={(e) => setClinicalNotes(e.target.value)} placeholder="Consultation / Examination Notes" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <textarea rows={2} value={treatmentPlan} onChange={(e) => setTreatmentPlan(e.target.value)} placeholder="Treatment Plan & Follow-up Advice" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
            <Save size={15} /> Save Consultation
          </button>
        </div>
      </form>

      {/* Encounters List + Active Prescription / Sign / Addendum Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <div className="px-4 py-3 bg-bg-surface border-b border-border-dim text-xs font-bold uppercase text-text-secondary">
            Recent Encounters ({encounters.length})
          </div>
          <div className="divide-y divide-border-dim max-h-[480px] overflow-auto">
            {encounters.map((enc) => (
              <div
                key={enc.id}
                onClick={() => void selectEncounter(enc)}
                className={`p-4 cursor-pointer hover:bg-bg-hover/50 ${activeEncounter?.id === enc.id ? "bg-accent-blue/5" : ""}`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold">{enc.encounterNo}</span>
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${enc.signed ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                    {enc.signed ? "SIGNED (LOCKED)" : "DRAFT"}
                  </span>
                </div>
                <div className="text-sm font-semibold mt-1">{patientMap.get(enc.patientId) || `Patient #${enc.patientId}`}</div>
                <div className="text-xs text-text-secondary mt-0.5">{enc.diagnosisText || enc.chiefComplaint}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          {!activeEncounter ? (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-10 text-center text-sm text-text-secondary">
              Select a consultation to prescribe medicines, sign/lock the encounter, or append an addendum.
            </div>
          ) : (
            <>
              <div className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold">{activeEncounter.encounterNo} · {patientMap.get(activeEncounter.patientId)}</h3>
                    <p className="text-xs text-text-secondary">
                      BP {activeEncounter.bpSystolic}/{activeEncounter.bpDiastolic} · HR {activeEncounter.heartRate} · Temp {activeEncounter.temperatureC}°C · SpO2 {activeEncounter.spo2Percent}%
                    </p>
                  </div>
                  {!activeEncounter.signed && (
                    <button type="button" onClick={() => void handleSign()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
                      <Lock size={14} /> Sign & Lock EMR
                    </button>
                  )}
                </div>

                {/* Prescribe Medicine (Allergy-Checked) */}
                <form onSubmit={handlePrescribe} className="border-t border-border-dim pt-3 space-y-2">
                  <h4 className="text-xs font-bold uppercase text-text-secondary flex items-center gap-1">
                    <Pill size={13} className="text-accent-blue" /> Add Prescription (Auto-Checks Patient Allergies)
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    <input value={medName} onChange={(e) => setMedName(e.target.value)} required placeholder="Medicine *" className="md:col-span-2 rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                    <input value={dosage} onChange={(e) => setDosage(e.target.value)} placeholder="Dosage" className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                    <input value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder="Freq" className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                    <div className="flex gap-1">
                      <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} title="Qty" className="w-14 rounded-lg border border-border-dim bg-bg-surface px-2 py-1.5 text-xs" />
                      <input type="number" min={1} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value))} title="Days" className="w-12 rounded-lg border border-border-dim bg-bg-surface px-1.5 py-1.5 text-xs" />
                      <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-accent-blue text-white text-xs font-semibold"><Plus size={14} /></button>
                    </div>
                  </div>
                </form>

                <div className="space-y-1.5">
                  {prescriptions.map((rx) => (
                    <div key={rx.id} className={`p-2.5 rounded-xl border text-xs ${rx.allergyWarningTriggered ? "bg-red-50 border-red-200" : "bg-bg-surface border-border-dim"}`}>
                      <div className="flex justify-between font-semibold">
                        <span>{rx.medicineName} {rx.dosage} · {rx.frequency} ({rx.durationDays}d, Qty {rx.quantityPrescribed})</span>
                        <span className="font-mono">{rx.prescriptionNo}</span>
                      </div>
                      {rx.allergyWarningNote && <div className="text-red-700 font-semibold mt-1">{rx.allergyWarningNote}</div>}
                    </div>
                  ))}
                </div>
              </div>

              {activeEncounter.signed && (
                <form onSubmit={handleAddAddendum} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
                  <h4 className="text-xs font-bold uppercase text-text-secondary">
                    Append Clinical Addendum (Signed Notes Are Immutable — FR-HM-19)
                  </h4>
                  <input value={addendumReason} onChange={(e) => setAddendumReason(e.target.value)} required placeholder="Correction / Addendum Reason *" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
                  <textarea rows={2} value={addendumText} onChange={(e) => setAddendumText(e.target.value)} required placeholder="Addendum clinical text *" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700">
                    Append Signed Addendum
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
