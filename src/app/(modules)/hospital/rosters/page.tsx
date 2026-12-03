"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CalendarClock } from "lucide-react";
import {
  createClinicalRoster,
  fetchClinicalRosters,
  fetchClinicians,
  fetchWards,
  updateClinicalRosterStatus,
} from "@/services/hospital/hospital-service";
import type {
  HmsClinicalRosterRecord,
  HmsClinicianRecord,
  HmsWardRecord,
} from "@/types/hospital/hospital";

export default function HospitalRostersPage() {
  const [rosters, setRosters] = useState<HmsClinicalRosterRecord[]>([]);
  const [clinicians, setClinicians] = useState<HmsClinicianRecord[]>([]);
  const [wards, setWards] = useState<HmsWardRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    clinicianId: "",
    wardId: "",
    dutyDate: new Date().toISOString().slice(0, 10),
    shiftName: "MORNING" as HmsClinicalRosterRecord["shiftName"],
    onCall: false,
    notes: "",
  });

  const reload = async () => {
    try {
      const [r, c, w] = await Promise.all([fetchClinicalRosters(), fetchClinicians(), fetchWards()]);
      setRosters(r);
      setClinicians(c);
      setWards(w);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load clinical rosters.");
    }
  };

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchClinicalRosters(), fetchClinicians(), fetchWards()])
      .then(([r, c, w]) => {
        if (cancelled) return;
        setRosters(r);
        setClinicians(c);
        setWards(w);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load rosters.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const clinicianMap = new Map(clinicians.map((c) => [c.id, c]));
  const wardMap = new Map(wards.map((w) => [w.id, w]));

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createClinicalRoster({
        clinicianId: Number(form.clinicianId),
        wardId: form.wardId ? Number(form.wardId) : null,
        dutyDate: form.dutyDate,
        shiftName: form.shiftName,
        onCall: form.onCall,
        notes: form.notes.trim() || undefined,
      });
      setNotice(
        created.status === "LEAVE_CONFLICT"
          ? "Roster saved with ERP HR LEAVE_CONFLICT warning! Reassign clinician before shift."
          : "Clinical duty shift scheduled."
      );
      setForm((prev) => ({ ...prev, notes: "" }));
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule roster.");
    }
  };

  const handleStatus = async (id: number, status: HmsClinicalRosterRecord["status"]) => {
    setError(null);
    try {
      await updateClinicalRosterStatus(id, status);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/hospital" className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <CalendarClock size={22} className="text-sky-600" />
            Clinical Duty Rosters (ERP HR Integrated)
          </h1>
          <p className="text-xs text-text-secondary">
            Doctor & nurse ward shifts linked to ERP HR employees with automatic approved-leave conflict detection (FR-HM-15)
          </p>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm">{notice}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      <form onSubmit={handleSchedule} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="text-[11px] font-bold uppercase text-text-secondary">Clinician (ERP HR Linked) *</label>
          <select
            required
            value={form.clinicianId}
            onChange={(e) => setForm({ ...form, clinicianId: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="">-- Select Clinician --</option>
            {clinicians.map((c) => (
              <option key={c.id} value={c.id}>{c.employeeName} ({c.clinicianRole})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Ward (Optional)</label>
          <select
            value={form.wardId}
            onChange={(e) => setForm({ ...form, wardId: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="">-- OPD / General --</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>{w.code} · {w.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Duty Date *</label>
          <input
            type="date"
            required
            value={form.dutyDate}
            onChange={(e) => setForm({ ...form, dutyDate: e.target.value })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase text-text-secondary">Shift</label>
          <select
            value={form.shiftName}
            onChange={(e) => setForm({ ...form, shiftName: e.target.value as HmsClinicalRosterRecord["shiftName"] })}
            className="w-full mt-1 rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm"
          >
            <option value="MORNING">MORNING (08:00-14:00)</option>
            <option value="EVENING">EVENING (14:00-20:00)</option>
            <option value="NIGHT">NIGHT (20:00-08:00)</option>
            <option value="ON_CALL">ON_CALL (24h)</option>
          </select>
        </div>
        <button type="submit" className="px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700">
          Assign Duty
        </button>
      </form>

      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-xs uppercase text-text-secondary">
            <tr>
              <th className="text-left px-4 py-3">Duty Date</th>
              <th className="text-left px-4 py-3">Clinician / HR Emp</th>
              <th className="text-left px-4 py-3">Shift / Ward</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Notes</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {rosters.map((r) => {
              const cl = clinicianMap.get(r.clinicianId);
              const w = r.wardId ? wardMap.get(r.wardId) : null;
              return (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">{r.dutyDate}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{cl?.employeeName || `Clinician #${r.clinicianId}`}</div>
                    <div className="text-text-secondary">HR Emp #{r.erpEmployeeId ?? "—"} · {r.departmentCode || "GENERAL"}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{r.shiftName} {r.onCall ? "(On-Call)" : ""}</div>
                    <div className="text-text-secondary">{w ? `${w.code} · ${w.name}` : "OPD / Department"}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      r.status === "LEAVE_CONFLICT"
                        ? "bg-red-100 text-red-800"
                        : r.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : r.status === "CANCELLED"
                            ? "bg-slate-200 text-slate-600"
                            : "bg-sky-100 text-sky-800"
                    }`}>
                      {r.status === "LEAVE_CONFLICT" && <AlertTriangle size={11} />}
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-text-secondary">{r.notes || "—"}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {r.status === "SCHEDULED" && (
                      <button
                        type="button"
                        onClick={() => void handleStatus(r.id, "COMPLETED")}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                      >
                        Mark Done
                      </button>
                    )}
                    {r.status !== "CANCELLED" && r.status !== "COMPLETED" && (
                      <button
                        type="button"
                        onClick={() => void handleStatus(r.id, "CANCELLED")}
                        className="px-2.5 py-1 rounded-lg border border-border-dim text-xs text-text-secondary"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {rosters.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-text-secondary text-sm">
                  No clinical duty shifts scheduled yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
