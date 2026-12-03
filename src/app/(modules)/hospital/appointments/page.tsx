"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Calendar, CheckCircle2, Plus, RefreshCw, Stethoscope } from "lucide-react";
import {
  bookAppointment,
  fetchAppointments,
  fetchClinicians,
  fetchPatients,
  saveClinician,
  updateAppointmentStatus,
} from "@/services/hospital/hospital-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import type { HmsAppointmentRecord, HmsClinicianRecord, HmsPatientRecord } from "@/types/hospital/hospital";

interface HrOption {
  value: string;
  label: string;
}

export default function HospitalAppointmentsPage() {
  const [appointments, setAppointments] = useState<HmsAppointmentRecord[]>([]);
  const [patients, setPatients] = useState<HmsPatientRecord[]>([]);
  const [clinicians, setClinicians] = useState<HmsClinicianRecord[]>([]);
  const [employees, setEmployees] = useState<HrOption[]>([]);
  const [departments, setDepartments] = useState<HrOption[]>([]);

  const [filterDate, setFilterDate] = useState(() => new Date().toISOString().slice(0, 10));

  // Book Appointment Form
  const [patientId, setPatientId] = useState("");
  const [clinicianId, setClinicianId] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slotStartTime, setSlotStartTime] = useState("10:00");
  const [slotEndTime, setSlotEndTime] = useState("10:15");
  const [visitType, setVisitType] = useState("OPD");
  const [chiefComplaint, setChiefComplaint] = useState("");

  // Register ERP HR Clinician Form
  const [erpEmployeeId, setErpEmployeeId] = useState("");
  const [erpDeptId, setErpDeptId] = useState("");
  const [hmsDeptCode, setHmsDeptCode] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [bmdcRegNo, setBmdcRegNo] = useState("");
  const [roomNo, setRoomNo] = useState("");
  const [consultFee, setConsultFee] = useState(500);

  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async (dt?: string) => {
    try {
      const [appts, pats, clins, empRes, deptRes] = await Promise.allSettled([
        fetchAppointments(dt ? { date: dt } : undefined),
        fetchPatients(false),
        fetchClinicians(),
        fetchEmployeeOptions(),
        fetchDepartmentOptions(),
      ]);
      if (appts.status === "fulfilled") setAppointments(appts.value);
      if (pats.status === "fulfilled") setPatients(pats.value);
      if (clins.status === "fulfilled") setClinicians(clins.value);
      if (empRes.status === "fulfilled") setEmployees(empRes.value.map((e) => ({ value: String(e.value), label: e.label })));
      if (deptRes.status === "fulfilled") setDepartments(deptRes.value.map((d) => ({ value: String(d.value), label: d.label })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load appointments.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetchAppointments(filterDate ? { date: filterDate } : undefined),
      fetchPatients(false),
      fetchClinicians(),
      fetchEmployeeOptions(),
      fetchDepartmentOptions(),
    ]).then(([appts, pats, clins, empRes, deptRes]) => {
      if (cancelled) return;
      if (appts.status === "fulfilled") setAppointments(appts.value);
      if (pats.status === "fulfilled") setPatients(pats.value);
      if (clins.status === "fulfilled") setClinicians(clins.value);
      if (empRes.status === "fulfilled") setEmployees(empRes.value.map((e) => ({ value: String(e.value), label: e.label })));
      if (deptRes.status === "fulfilled") setDepartments(deptRes.value.map((d) => ({ value: String(d.value), label: d.label })));
    });
    return () => {
      cancelled = true;
    };
  }, [filterDate]);

  const patientMap = new Map(patients.map((p) => [p.id, `${p.patientCode} · ${p.fullName}`]));
  const clinicianMap = new Map(clinicians.map((c) => [c.id, `${c.employeeName} (${c.specialty || c.clinicianRole})`]));

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setConflictMsg(null);
    try {
      const res = await bookAppointment({
        patientId: Number(patientId),
        clinicianId: Number(clinicianId),
        appointmentDate,
        slotStartTime,
        slotEndTime,
        visitType,
        chiefComplaint: chiefComplaint.trim() || undefined,
      });
      if (res.slotConflict) {
        setConflictMsg(res.message || "Double-booking prevented for this clinician slot.");
        return;
      }
      setChiefComplaint("");
      setNotice(`Booked ${res.appointment?.appointmentNo} · Queue Token #${res.appointment?.queueTokenNo}`);
      await loadAll(filterDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed.");
    }
  };

  const handleAddClinician = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const emp = employees.find((item) => item.value === erpEmployeeId);
    const dept = departments.find((item) => item.value === erpDeptId);
    try {
      await saveClinician({
        erpEmployeeId: Number(erpEmployeeId),
        employeeName: emp?.label || `Employee #${erpEmployeeId}`,
        erpDepartmentId: erpDeptId ? Number(erpDeptId) : null,
        departmentName: dept?.label,
        hmsDepartmentCode: hmsDeptCode.trim() || undefined,
        specialty: specialty.trim() || undefined,
        bmdcRegNo: bmdcRegNo.trim() || undefined,
        roomNo: roomNo.trim() || undefined,
        consultationFee: Number(consultFee) || 500,
      });
      setErpEmployeeId("");
      setSpecialty("");
      setBmdcRegNo("");
      setNotice("Clinician registered from ERP HR employee.");
      await loadAll(filterDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save clinician.");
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
              <Calendar size={22} className="text-accent-blue" />
              Clinicians, Appointments & OPD Queue
            </h1>
            <p className="text-xs text-text-secondary">
              Concurrency-safe slot booking (pessimistic lock prevents double-booking — AC-07) & OPD token queue
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className="rounded-xl border border-border-dim bg-bg-card px-3 py-2 text-sm" />
          <button type="button" onClick={() => void loadAll(filterDate)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border-dim bg-bg-card text-sm">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {notice && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"><CheckCircle2 size={16} /> {notice}</div>}
      {conflictMsg && <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2"><AlertTriangle size={16} /> {conflictMsg}</div>}
      {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">{error}</div>}

      {/* Book Appointment */}
      <form onSubmit={handleBook} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Patient *</label>
          <select value={patientId} onChange={(e) => setPatientId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Patient --</option>
            {patients.map((p) => <option key={p.id} value={p.id}>{p.patientCode} · {p.fullName}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Clinician *</label>
          <select value={clinicianId} onChange={(e) => setClinicianId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Clinician --</option>
            {clinicians.map((c) => <option key={c.id} value={c.id}>{c.employeeName} ({c.specialty || c.clinicianRole})</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Date & Slot *</label>
          <div className="grid grid-cols-3 gap-1">
            <input type="date" value={appointmentDate} onChange={(e) => setAppointmentDate(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-1.5 py-2 text-xs" />
            <input type="time" value={slotStartTime} onChange={(e) => setSlotStartTime(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-1.5 py-2 text-xs" />
            <input type="time" value={slotEndTime} onChange={(e) => setSlotEndTime(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-1.5 py-2 text-xs" />
          </div>
        </div>
        <div className="flex gap-2">
          <select value={visitType} onChange={(e) => setVisitType(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-2 py-2 text-xs">
            <option value="OPD">OPD</option>
            <option value="FOLLOW_UP">Follow-Up</option>
            <option value="EMERGENCY">Emergency</option>
            <option value="STUDENT_CLINIC">Student Clinic</option>
          </select>
          <input value={chiefComplaint} onChange={(e) => setChiefComplaint(e.target.value)} placeholder="Complaint" className="flex-1 min-w-0 rounded-lg border border-border-dim bg-bg-surface px-2.5 py-2 text-sm" />
          <button type="submit" className="px-3.5 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">Book</button>
        </div>
      </form>

      {/* Queue & Appointments Table */}
      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">Token / No</th>
              <th className="px-4 py-3 text-left">Patient</th>
              <th className="px-4 py-3 text-left">Clinician & Slot</th>
              <th className="px-4 py-3 text-left">Queue / Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {appointments.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-text-secondary">No appointments booked for {filterDate}.</td></tr>
            ) : (
              appointments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent-blue/10 text-accent-blue font-bold text-sm mr-2">
                      #{a.queueTokenNo ?? "-"}
                    </span>
                    <span className="font-mono text-xs">{a.appointmentNo}</span>
                  </td>
                  <td className="px-4 py-3 font-medium">{patientMap.get(a.patientId) || `Patient #${a.patientId}`}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{clinicianMap.get(a.clinicianId) || `Clinician #${a.clinicianId}`}</div>
                    <div className="text-text-secondary">{a.appointmentDate} · {a.slotStartTime.slice(0, 5)}–{a.slotEndTime.slice(0, 5)} ({a.visitType})</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold">
                    {a.queueStatus} · <span className="text-text-secondary">{a.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {a.status === "BOOKED" && (
                      <button type="button" onClick={() => void updateAppointmentStatus(a.id, { status: "CHECKED_IN", queueStatus: "CALLED" }).then(() => loadAll(filterDate))} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                        Check-In / Call
                      </button>
                    )}
                    {a.status !== "CANCELLED" && a.status !== "COMPLETED" && (
                      <button type="button" onClick={() => void updateAppointmentStatus(a.id, { status: "CANCELLED", queueStatus: "NO_SHOW" }).then(() => loadAll(filterDate))} className="px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-xs font-semibold">
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Link Clinician from ERP HR */}
      <form onSubmit={handleAddClinician} className="bg-bg-card border border-border-dim rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
          <Stethoscope size={15} className="text-emerald-600" /> Link Clinician from Existing ERP HR Employee (AC-02)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select value={erpEmployeeId} onChange={(e) => setErpEmployeeId(e.target.value)} required className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select HR Employee * --</option>
            {employees.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
          </select>
          <select value={erpDeptId} onChange={(e) => setErpDeptId(e.target.value)} className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- ERP Department --</option>
            {departments.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
          </select>
          <input value={specialty} onChange={(e) => setSpecialty(e.target.value)} placeholder="Specialty (e.g. Cardiology)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={bmdcRegNo} onChange={(e) => setBmdcRegNo(e.target.value)} placeholder="BMDC Reg No." className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={hmsDeptCode} onChange={(e) => setHmsDeptCode(e.target.value)} placeholder="HMS Dept Code (links Track 1)" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input value={roomNo} onChange={(e) => setRoomNo(e.target.value)} placeholder="OPD Room No." className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <input type="number" min={0} value={consultFee} onChange={(e) => setConsultFee(Number(e.target.value))} placeholder="Consult Fee" className="rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">
            <Plus size={15} /> Link Clinician
          </button>
        </div>
      </form>
    </div>
  );
}
