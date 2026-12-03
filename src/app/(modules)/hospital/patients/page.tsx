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
  Users,
} from "lucide-react";
import {
  addPatientAllergy,
  checkPatientDuplicates,
  fetchPatientAllergies,
  fetchPatients,
  registerPatient,
  removePatientAllergy,
  resolvePatientDuplicate,
} from "@/services/hospital/hospital-service";
import type { HmsAllergyRecord, HmsPatientRecord } from "@/types/hospital/hospital";

export default function HospitalPatientsPage() {
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<HmsPatientRecord | null>(null);
  const [allergies, setAllergies] = useState<HmsAllergyRecord[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("FEMALE");
  const [bloodGroup, setBloodGroup] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [studentClinicPatient, setStudentClinicPatient] = useState(false);
  const [dupPreview, setDupPreview] = useState<HmsPatientRecord[]>([]);

  // Allergy form
  const [allergen, setAllergen] = useState("");
  const [allergyType, setAllergyType] = useState("DRUG");
  const [severity, setSeverity] = useState<"MILD" | "MODERATE" | "SEVERE" | "LIFE_THREATENING">("MODERATE");
  const [reaction, setReaction] = useState("");

  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async (onlyDups: boolean) => {
    try {
      const list = await fetchPatients(onlyDups);
      setPatients(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load patients.");
    }
  }, []);

  const selectPatient = useCallback(async (p: HmsPatientRecord) => {
    setSelectedPatient(p);
    try {
      const a = await fetchPatientAllergies(p.id);
      setAllergies(a);
    } catch {
      setAllergies([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchPatients(duplicatesOnly)
      .then((list) => {
        if (!cancelled) setPatients(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load patients.");
      });
    return () => {
      cancelled = true;
    };
  }, [duplicatesOnly]);

  const handleDuplicateCheck = async () => {
    const matches = await checkPatientDuplicates({
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
      nationalId: nationalId.trim() || undefined,
      dateOfBirth: dateOfBirth || undefined,
    });
    setDupPreview(matches);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await registerPatient({
        fullName: fullName.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth || undefined,
        gender,
        bloodGroup: bloodGroup || undefined,
        nationalId: nationalId.trim() || undefined,
        emergencyContactName: emergencyContactName.trim() || undefined,
        emergencyContactPhone: emergencyContactPhone.trim() || undefined,
        studentClinicPatient,
        portalConsentGranted: true,
      });
      setFullName("");
      setPhone("");
      setDateOfBirth("");
      setNationalId("");
      setEmergencyContactName("");
      setEmergencyContactPhone("");
      setStudentClinicPatient(false);
      setDupPreview([]);
      setNotice(
        created.duplicateFlagged
          ? `Patient ${created.patientCode} registered and flagged for manual duplicate review.`
          : `Patient ${created.patientCode} registered.`
      );
      await loadList(duplicatesOnly);
      await selectPatient(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to register patient.");
    }
  };

  const handleAddAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) return;
    try {
      await addPatientAllergy(selectedPatient.id, {
        allergen: allergen.trim(),
        allergyType,
        severity,
        reaction: reaction.trim() || undefined,
      });
      setAllergen("");
      setReaction("");
      await selectPatient(selectedPatient);
      setNotice("Allergy recorded (checked automatically during prescribing).");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add allergy.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <Users size={22} className="text-accent-blue" />
              Patient Registration & Master Index
            </h1>
            <p className="text-xs text-text-secondary">
              Unique Patient IDs, duplicate detection review queue (no silent merges), allergies & student clinic isolation (FR-HM-01, FR-X-03)
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDuplicatesOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border ${
              duplicatesOnly ? "bg-amber-500 text-white border-amber-500" : "bg-bg-card border-border-dim text-text-secondary"
            }`}
          >
            <AlertTriangle size={15} /> {duplicatesOnly ? "Showing Duplicates" : "Duplicate Queue"}
          </button>
          <button type="button" onClick={() => void loadList(duplicatesOnly)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm">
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

      {/* Register Patient Form */}
      <form onSubmit={handleRegister} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-text-primary">Register New Patient</h2>
          <button type="button" onClick={() => void handleDuplicateCheck()} className="text-xs font-semibold text-accent-blue hover:underline">
            Pre-Check Duplicates
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} required placeholder="Patient Full Name *" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="Mobile / Phone *" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <select value={gender} onChange={(e) => setGender(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm">
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
              <option value="OTHER">Other</option>
            </select>
            <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-sm">
              <option value="">Blood</option>
              {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((bg) => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
          <input value={nationalId} onChange={(e) => setNationalId(e.target.value)} placeholder="National ID (NID)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={emergencyContactName} onChange={(e) => setEmergencyContactName(e.target.value)} placeholder="Emergency Contact Name" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={emergencyContactPhone} onChange={(e) => setEmergencyContactPhone(e.target.value)} placeholder="Emergency Contact Phone" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs flex items-center gap-1.5 text-text-secondary">
              <input type="checkbox" checked={studentClinicPatient} onChange={(e) => setStudentClinicPatient(e.target.checked)} />
              Student Clinic
            </label>
            <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
              <Plus size={15} /> Register
            </button>
          </div>
        </div>
        {dupPreview.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs">
            <strong>Duplicate Alert:</strong> Found {dupPreview.length} matching patient(s):{" "}
            {dupPreview.map((d) => `${d.patientCode} (${d.fullName})`).join(", ")}.
          </div>
        )}
      </form>

      {/* Master-Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
              <tr>
                <th className="px-4 py-3 text-left">Patient ID & Name</th>
                <th className="px-4 py-3 text-left">Phone / Blood</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-dim">
              {patients.length === 0 ? (
                <tr><td colSpan={3} className="px-4 py-8 text-center text-text-secondary">No patients registered yet.</td></tr>
              ) : (
                patients.map((p) => (
                  <tr
                    key={p.id}
                    onClick={() => void selectPatient(p)}
                    className={`cursor-pointer hover:bg-bg-hover/50 ${selectedPatient?.id === p.id ? "bg-accent-blue/5" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-text-primary">{p.fullName}</div>
                      <div className="text-xs font-mono text-text-secondary">{p.patientCode} {p.studentClinicPatient ? "· Student Clinic (Clinical Isolated)" : ""}</div>
                      {p.duplicateFlagged && (
                        <span className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px]">
                          <AlertTriangle size={11} /> Review Duplicate
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-text-secondary">
                      <div>{p.phone}</div>
                      <div>{p.bloodGroup || "—"} · {p.gender || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2" onClick={(e) => e.stopPropagation()}>
                      {p.duplicateFlagged && (
                        <button
                          type="button"
                          onClick={() => void resolvePatientDuplicate(p.id, "Confirmed distinct patient").then(() => loadList(duplicatesOnly))}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                        >
                          <ShieldCheck size={12} /> Resolve
                        </button>
                      )}
                      <Link href={`/hospital/emr?patientId=${p.id}`} className="px-2.5 py-1 rounded-lg border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue">
                        Open EMR
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Allergies & Clinical Safety Panel */}
        <div className="lg:col-span-5 bg-bg-card border border-border-dim rounded-2xl p-5 space-y-4">
          {!selectedPatient ? (
            <div className="text-center text-sm text-text-secondary py-10">
              Select a patient to view/manage recorded Allergies (checked during prescribing).
            </div>
          ) : (
            <>
              <div>
                <h3 className="text-base font-bold text-text-primary">{selectedPatient.fullName}</h3>
                <p className="text-xs font-mono text-text-secondary">{selectedPatient.patientCode} · NID: {selectedPatient.nationalId || "—"}</p>
                {selectedPatient.duplicateNotes && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2 mt-2">
                    {selectedPatient.duplicateNotes}
                  </p>
                )}
              </div>

              <form onSubmit={handleAddAllergy} className="space-y-2 border-t border-border-dim pt-3">
                <h4 className="text-xs font-bold uppercase text-text-secondary">Record Allergy (FR-HM-11)</h4>
                <div className="grid grid-cols-2 gap-2">
                  <input value={allergen} onChange={(e) => setAllergen(e.target.value)} required placeholder="Allergen * (e.g. Penicillin)" className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                  <select value={severity} onChange={(e) => setSeverity(e.target.value as "MILD" | "MODERATE" | "SEVERE" | "LIFE_THREATENING")} className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="MILD">Mild</option>
                    <option value="MODERATE">Moderate</option>
                    <option value="SEVERE">Severe</option>
                    <option value="LIFE_THREATENING">Life Threatening</option>
                  </select>
                  <select value={allergyType} onChange={(e) => setAllergyType(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs">
                    <option value="DRUG">Drug</option>
                    <option value="FOOD">Food</option>
                    <option value="ENVIRONMENTAL">Environmental</option>
                  </select>
                  <input value={reaction} onChange={(e) => setReaction(e.target.value)} placeholder="Reaction (e.g. Rash / Anaphylaxis)" className="rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-xs" />
                </div>
                <button type="submit" className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700">
                  Add Allergy Alert
                </button>
              </form>

              <div className="space-y-2">
                {allergies.length === 0 ? (
                  <p className="text-xs text-text-secondary">No known allergies recorded.</p>
                ) : (
                  allergies.map((al) => (
                    <div key={al.id} className="p-2.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-red-900">{al.allergen} ({al.severity})</div>
                        <div className="text-red-700">{al.allergyType} {al.reaction ? `· ${al.reaction}` : ""}</div>
                      </div>
                      <button type="button" onClick={() => void removePatientAllergy(al.id).then(() => selectPatient(selectedPatient))} className="text-red-600">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
