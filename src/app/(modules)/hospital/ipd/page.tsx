"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BedDouble, Plus, RefreshCw, ArrowRightLeft, LogOut } from "lucide-react";
import {
  admitPatient,
  createBed,
  createWard,
  dischargePatient,
  fetchAdmissions,
  fetchBeds,
  fetchClinicians,
  fetchPatients,
  fetchWards,
  transferBed,
  updateBedStatus,
} from "@/services/hospital/hospital-service";
import type {
  BedStatus,
  HmsAdmissionRecord,
  HmsBedRecord,
  HmsClinicianRecord,
  HmsPatientRecord,
  HmsWardRecord,
} from "@/types/hospital/hospital";

export default function HospitalIpdPage() {
  const [wards, setWards] = useState<HmsWardRecord[]>([]);
  const [beds, setBeds] = useState<HmsBedRecord[]>([]);
  const [admissions, setAdmissions] = useState<HmsAdmissionRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [clinicians, setClinicians] = useState<HmsClinicianRecord[]>([]);
  const [tab, setTab] = useState<"board" | "admissions" | "setup">("board");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Ward & Bed forms
  const [wardForm, setWardForm] = useState({
    code: "",
    name: "",
    wardType: "GENERAL" as HmsWardRecord["wardType"],
    departmentCode: "MEDICINE",
    floor: "2F",
    dailyCharge: "1500",
  });
  const [bedForm, setBedForm] = useState({ wardId: "", bedCode: "" });

  // Admission form
  const [admitForm, setAdmitForm] = useState({
    patientId: "",
    attendingClinicianId: "",
    bedId: "",
    admissionReason: "",
  });

  // Transfer & Discharge modals inline
  const [transferId, setTransferId] = useState<number | null>(null);
  const [transferTargetBedId, setTransferTargetBedId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  const [dischargeId, setDischargeId] = useState<number | null>(null);
  const [dischargeForm, setDischargeForm] = useState({
    dischargeDiagnosis: "",
    dischargeSummary: "",
    dischargeMedications: "",
  });

  const refreshAll = async () => {
    try {
      const [w, b, a, p, c] = await Promise.all([
        fetchWards(),
        fetchBeds(),
        fetchAdmissions(false),
        fetchPatients(false),
        fetchClinicians(),
      ]);
      setWards(w);
      setBeds(b);
      setAdmissions(a);
      setPatients(p);
      setClinicians(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load IPD data.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchWards(), fetchBeds(), fetchAdmissions(false), fetchPatients(false), fetchClinicians()])
      .then(([w, b, a, p, c]) => {
        if (cancelled) return;
        setWards(w);
        setBeds(b);
        setAdmissions(a);
        setPatients(p);
        setClinicians(c);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load IPD workspace.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const wardMap = new Map(wards.map((w) => [w.id, w]));
  const bedMap = new Map(beds.map((b) => [b.id, b]));
  const availableBeds = beds.filter((b) => b.status === "AVAILABLE");

  const handleCreateWard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createWard({
        code: wardForm.code.trim(),
        name: wardForm.name.trim(),
        wardType: wardForm.wardType,
        departmentCode: wardForm.departmentCode.trim() || undefined,
        floor: wardForm.floor.trim() || undefined,
        dailyCharge: Number(wardForm.dailyCharge) || 0,
      });
      setWardForm({ code: "", name: "", wardType: "GENERAL", departmentCode: "MEDICINE", floor: "2F", dailyCharge: "1500" });
      setNotice("Ward created.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ward.");
    }
  };

  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await createBed({
        wardId: Number(bedForm.wardId),
        bedCode: bedForm.bedCode.trim(),
      });
      setBedForm((prev) => ({ ...prev, bedCode: "" }));
      setNotice("Bed added to ward.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add bed.");
    }
  };

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const adm = await admitPatient({
        patientId: Number(admitForm.patientId),
        attendingClinicianId: admitForm.attendingClinicianId ? Number(admitForm.attendingClinicianId) : undefined,
        bedId: Number(admitForm.bedId),
        admissionReason: admitForm.admissionReason.trim(),
      });
      setAdmitForm({ patientId: "", attendingClinicianId: "", bedId: "", admissionReason: "" });
      setNotice(`Patient admitted under ${adm.admissionNo}.`);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to admit patient.");
    }
  };

  const handleBedStatus = async (bedId: number, status: BedStatus) => {
    setError(null);
    try {
      await updateBedStatus(bedId, status);
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update bed status.");
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferId || !transferTargetBedId) return;
    setError(null);
    try {
      await transferBed(transferId, Number(transferTargetBedId), transferReason.trim() || undefined);
      setTransferId(null);
      setTransferTargetBedId("");
      setTransferReason("");
      setNotice("Patient transferred; previous bed moved to CLEANING.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bed transfer failed.");
    }
  };

  const handleDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dischargeId) return;
    setError(null);
    try {
      await dischargePatient(dischargeId, dischargeForm);
      setDischargeId(null);
      setDischargeForm({ dischargeDiagnosis: "", dischargeSummary: "", dischargeMedications: "" });
      setNotice("Patient discharged with summary; bed moved to CLEANING.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discharge failed.");
    }
  };

  const bedBadge = (status: BedStatus) => {
    if (status === "AVAILABLE") return "bg-emerald-100 text-emerald-800 border-emerald-200";
    if (status === "OCCUPIED") return "bg-rose-100 text-rose-800 border-rose-200";
    if (status === "CLEANING") return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-slate-200 text-slate-700 border-slate-300";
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
              <BedDouble size={22} className="text-indigo-600" />
              IPD, Wards & Bed Board
            </h1>
            <p className="text-xs text-text-secondary">
              Atomic bed occupancy locking, housekeeping turnover, ward transfers & discharge summaries (FR-HM-06)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {(["board", "admissions", "setup"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize border ${
                tab === t
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-bg-card text-text-secondary border-border-dim"
              }`}
            >
              {t === "board" ? "Live Bed Board" : t === "admissions" ? "Admissions & Discharge" : "Wards & Beds Setup"}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="p-2 rounded-xl border border-border-dim bg-bg-card text-text-secondary hover:text-text-primary"
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {tab === "board" && (
        <div className="space-y-6">
          {/* Quick Admit Bar */}
          <form onSubmit={handleAdmit} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Patient *</label>
              <select
                required
                value={admitForm.patientId}
                onChange={(e) => setAdmitForm({ ...admitForm, patientId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select Patient --</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Available Bed *</label>
              <select
                required
                value={admitForm.bedId}
                onChange={(e) => setAdmitForm({ ...admitForm, bedId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Select Available Bed --</option>
                {availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {wardMap.get(b.wardId)?.code || "WARD"} / {b.bedCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Attending Doctor</label>
              <select
                value={admitForm.attendingClinicianId}
                onChange={(e) => setAdmitForm({ ...admitForm, attendingClinicianId: e.target.value })}
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="">-- Optional --</option>
                {clinicians.map((c) => (
                  <option key={c.id} value={c.id}>{c.employeeName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase text-text-secondary">Admission Reason</label>
              <input
                value={admitForm.admissionReason}
                onChange={(e) => setAdmitForm({ ...admitForm, admissionReason: e.target.value })}
                placeholder="e.g. Acute Dengue Fever"
                className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700">
              Admit Patient
            </button>
          </form>

          {/* Ward Cards */}
          {wards.length === 0 ? (
            <div className="bg-bg-card border border-border-dim rounded-2xl p-10 text-center text-sm text-text-secondary">
              No wards configured yet. Switch to <strong>Wards & Beds Setup</strong> to add wards and beds.
            </div>
          ) : (
            wards.map((w) => {
              const wardBeds = beds.filter((b) => b.wardId === w.id);
              return (
                <div key={w.id} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-base text-text-primary">
                        {w.code} — {w.name}
                      </h2>
                      <p className="text-xs text-text-secondary">
                        Type: {w.wardType} · Floor: {w.floor || "—"} · Daily Charge: {w.dailyCharge}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-text-secondary">
                      {wardBeds.filter((b) => b.status === "OCCUPIED").length}/{wardBeds.length} Occupied
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    {wardBeds.map((b) => (
                      <div key={b.id} className={`rounded-xl border p-3 space-y-2 ${bedBadge(b.status)}`}>
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-sm">{b.bedCode}</span>
                          <span className="text-[10px] font-bold uppercase">{b.status}</span>
                        </div>
                        {b.status === "CLEANING" && (
                          <button
                            type="button"
                            onClick={() => void handleBedStatus(b.id, "AVAILABLE")}
                            className="w-full py-1 rounded-lg bg-white/90 text-emerald-800 text-[11px] font-bold border border-emerald-300"
                          >
                            Mark Clean / Available
                          </button>
                        )}
                        {b.status === "AVAILABLE" && (
                          <button
                            type="button"
                            onClick={() => void handleBedStatus(b.id, "MAINTENANCE")}
                            className="w-full py-1 rounded-lg bg-white/80 text-slate-700 text-[11px] font-semibold border border-slate-300"
                          >
                            Set Maintenance
                          </button>
                        )}
                        {b.status === "MAINTENANCE" && (
                          <button
                            type="button"
                            onClick={() => void handleBedStatus(b.id, "AVAILABLE")}
                            className="w-full py-1 rounded-lg bg-white/90 text-emerald-800 text-[11px] font-bold border border-emerald-300"
                          >
                            Restore Available
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "admissions" && (
        <div className="space-y-4">
          {transferId && (
            <form onSubmit={handleTransfer} className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap gap-3 items-end">
              <div className="font-bold text-sm text-amber-900 w-full">Transfer Bed for Admission #{transferId}</div>
              <select
                required
                value={transferTargetBedId}
                onChange={(e) => setTransferTargetBedId(e.target.value)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm"
              >
                <option value="">-- Target Available Bed --</option>
                {availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {wardMap.get(b.wardId)?.code || "WARD"} / {b.bedCode}
                  </option>
                ))}
              </select>
              <input
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="Transfer reason (e.g. Step-down from ICU)"
                className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-sm"
              />
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold">Confirm Transfer</button>
              <button type="button" onClick={() => setTransferId(null)} className="px-3 py-1.5 rounded-lg border border-amber-300 text-xs">Cancel</button>
            </form>
          )}

          {dischargeId && (
            <form onSubmit={handleDischarge} className="bg-emerald-50 border border-emerald-300 rounded-2xl p-5 space-y-3">
              <div className="font-bold text-sm text-emerald-900">Discharge Summary for Admission #{dischargeId}</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  required
                  value={dischargeForm.dischargeDiagnosis}
                  onChange={(e) => setDischargeForm({ ...dischargeForm, dischargeDiagnosis: e.target.value })}
                  placeholder="Final Discharge Diagnosis *"
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  value={dischargeForm.dischargeMedications}
                  onChange={(e) => setDischargeForm({ ...dischargeForm, dischargeMedications: e.target.value })}
                  placeholder="Discharge Medications & Follow-up"
                  className="rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <textarea
                required
                rows={3}
                value={dischargeForm.dischargeSummary}
                onChange={(e) => setDischargeForm({ ...dischargeForm, dischargeSummary: e.target.value })}
                placeholder="Clinical course, procedures performed & home care instructions *"
                className="w-full rounded-lg border border-emerald-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDischargeId(null)} className="px-3 py-1.5 rounded-lg border border-emerald-300 text-xs">Cancel</button>
                <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Complete Discharge</button>
              </div>
            </form>
          )}

          <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
                <tr>
                  <th className="text-left px-4 py-3">Admission No</th>
                  <th className="text-left px-4 py-3">Patient</th>
                  <th className="text-left px-4 py-3">Ward / Bed</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Reason / Summary</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-dim">
                {admissions.map((adm) => {
                  const pt = patientMap.get(adm.patientId);
                  const w = wardMap.get(adm.wardId);
                  const b = bedMap.get(adm.bedId);
                  return (
                    <tr key={adm.id}>
                      <td className="px-4 py-3 font-mono font-semibold text-xs">{adm.admissionNo}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{pt?.fullName || `Patient #${adm.patientId}`}</div>
                        <div className="text-xs text-text-secondary">{pt?.patientCode}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{w?.code || adm.wardId} / {b?.bedCode || adm.bedId}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          adm.status === "ADMITTED" ? "bg-indigo-100 text-indigo-800" : "bg-emerald-100 text-emerald-800"
                        }`}>
                          {adm.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-text-secondary max-w-xs truncate">
                        {adm.status === "DISCHARGED" ? adm.dischargeDiagnosis || adm.dischargeSummary : adm.admissionReason || "—"}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {adm.status === "ADMITTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setTransferId(adm.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold"
                            >
                              <ArrowRightLeft size={12} /> Transfer
                            </button>
                            <button
                              type="button"
                              onClick={() => setDischargeId(adm.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold"
                            >
                              <LogOut size={12} /> Discharge
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {admissions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-text-secondary text-sm">
                      No IPD admissions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "setup" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handleCreateWard} className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Plus size={16} /> Create Ward
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="Ward Code (e.g. ICU-1)"
                value={wardForm.code}
                onChange={(e) => setWardForm({ ...wardForm, code: e.target.value })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Ward Name"
                value={wardForm.name}
                onChange={(e) => setWardForm({ ...wardForm, name: e.target.value })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
              <select
                value={wardForm.wardType}
                onChange={(e) => setWardForm({ ...wardForm, wardType: e.target.value as HmsWardRecord["wardType"] })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              >
                <option value="GENERAL">GENERAL</option>
                <option value="SEMI_PRIVATE">SEMI_PRIVATE</option>
                <option value="PRIVATE">PRIVATE</option>
                <option value="ICU">ICU</option>
                <option value="NICU">NICU</option>
                <option value="EMERGENCY">EMERGENCY</option>
                <option value="MATERNITY">MATERNITY</option>
              </select>
              <input
                type="number"
                placeholder="Daily Charge"
                value={wardForm.dailyCharge}
                onChange={(e) => setWardForm({ ...wardForm, dailyCharge: e.target.value })}
                className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold">
              Save Ward
            </button>
          </form>

          <form onSubmit={handleCreateBed} className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-4">
            <h2 className="font-bold text-base flex items-center gap-2">
              <Plus size={16} /> Add Bed to Ward
            </h2>
            <select
              required
              value={bedForm.wardId}
              onChange={(e) => setBedForm({ ...bedForm, wardId: e.target.value })}
              className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
            >
              <option value="">-- Select Ward --</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>{w.code} — {w.name}</option>
              ))}
            </select>
            <input
              required
              placeholder="Bed Code (e.g. B-101)"
              value={bedForm.bedCode}
              onChange={(e) => setBedForm({ ...bedForm, bedCode: e.target.value })}
              className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold">
              Add Bed
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
