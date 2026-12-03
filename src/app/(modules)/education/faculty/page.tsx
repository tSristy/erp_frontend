"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Plus, RefreshCw, Stethoscope, Trash2, UserCheck } from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  deleteFacultyProfile,
  fetchFacultyProfiles,
  saveFacultyProfile,
} from "@/services/education/faculty-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import type { FacultyProfileRecord } from "@/types/education/students";

interface HrOption {
  value: string;
  label: string;
}

export default function EducationFacultyPage() {
  const { labels, features } = useEducationProfile();
  const [faculty, setFaculty] = useState<FacultyProfileRecord[]>([]);
  const [employees, setEmployees] = useState<HrOption[]>([]);
  const [departments, setDepartments] = useState<HrOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [erpEmployeeId, setErpEmployeeId] = useState("");
  const [erpDepartmentId, setErpDepartmentId] = useState("");
  const [academicRank, setAcademicRank] = useState("");
  const [qualification, setQualification] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [regulatoryRegNo, setRegulatoryRegNo] = useState("");
  const [maxWeeklyHours, setMaxWeeklyHours] = useState(18);
  const [clinicalSupervisor, setClinicalSupervisor] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fac, empRes, deptRes] = await Promise.allSettled([
        fetchFacultyProfiles(),
        fetchEmployeeOptions(),
        fetchDepartmentOptions(),
      ]);

      if (fac.status === "fulfilled") {
        setFaculty(fac.value);
      } else {
        setError(fac.reason instanceof Error ? fac.reason.message : "Failed to load faculty profiles.");
      }

      if (empRes.status === "fulfilled") {
        setEmployees(empRes.value.map((e) => ({ value: String(e.value), label: e.label })));
      }
      if (deptRes.status === "fulfilled") {
        setDepartments(deptRes.value.map((d) => ({ value: String(d.value), label: d.label })));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      fetchFacultyProfiles(),
      fetchEmployeeOptions(),
      fetchDepartmentOptions(),
    ]).then(([fac, empRes, deptRes]) => {
      if (cancelled) return;
      if (fac.status === "fulfilled") {
        setFaculty(fac.value);
        setError(null);
      } else {
        setError(fac.reason instanceof Error ? fac.reason.message : "Failed to load faculty profiles.");
      }
      if (empRes.status === "fulfilled") {
        setEmployees(empRes.value.map((e) => ({ value: String(e.value), label: e.label })));
      }
      if (deptRes.status === "fulfilled") {
        setDepartments(deptRes.value.map((d) => ({ value: String(d.value), label: d.label })));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const selectedEmp = employees.find((emp) => emp.value === erpEmployeeId);
    const selectedDept = departments.find((d) => d.value === erpDepartmentId);

    try {
      await saveFacultyProfile({
        erpEmployeeId: Number(erpEmployeeId),
        employeeName: selectedEmp?.label || `Employee #${erpEmployeeId}`,
        erpDepartmentId: erpDepartmentId ? Number(erpDepartmentId) : null,
        departmentName: selectedDept?.label || undefined,
        academicRank: academicRank.trim() || undefined,
        qualification: qualification.trim() || undefined,
        specialization: specialization.trim() || undefined,
        regulatoryRegNo: regulatoryRegNo.trim() || undefined,
        maxWeeklyHours: Number(maxWeeklyHours) || 18,
        clinicalSupervisor,
        active: true,
      });
      setErpEmployeeId("");
      setAcademicRank("");
      setQualification("");
      setSpecialization("");
      setRegulatoryRegNo("");
      setClinicalSupervisor(false);
      setNotice(`${labels.instructorLabel} linked to ERP HR employee.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save faculty profile.");
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/education"
            className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <UserCheck size={22} className="text-accent-blue" />
              {labels.instructorLabel} & Academic Staff
            </h1>
            <p className="text-xs text-text-secondary">
              Extends existing ERP HR Employees with academic rank, qualifications & regulatory registration (zero duplicate HR master)
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-dim bg-bg-card text-sm font-medium hover:border-accent-blue"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} /> {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* Link HR Employee Form */}
      <form onSubmit={handleSave} className="bg-bg-card border border-border-dim rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">ERP HR Employee *</label>
          <select value={erpEmployeeId} onChange={(e) => setErpEmployeeId(e.target.value)} required className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select HR Employee --</option>
            {employees.map((emp) => (
              <option key={emp.value} value={emp.value}>{emp.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">ERP Department</label>
          <select value={erpDepartmentId} onChange={(e) => setErpDepartmentId(e.target.value)} className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm">
            <option value="">-- Select Department --</option>
            {departments.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Academic Rank / Title</label>
          <input value={academicRank} onChange={(e) => setAcademicRank(e.target.value)} placeholder="e.g. Professor / Senior Lecturer" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Qualification</label>
          <input value={qualification} onChange={(e) => setQualification(e.target.value)} placeholder="e.g. MBBS, FCPS, MD" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">Specialization</label>
          <input value={specialization} onChange={(e) => setSpecialization(e.target.value)} placeholder="e.g. Anatomy / Internal Medicine" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-text-secondary mb-1">BMDC / Regulatory Reg No.</label>
          <input value={regulatoryRegNo} onChange={(e) => setRegulatoryRegNo(e.target.value)} placeholder="e.g. BMDC-A-12345" className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-24">
            <label className="block text-xs font-semibold text-text-secondary mb-1">Max Hrs/Wk</label>
            <input type="number" min={1} max={60} value={maxWeeklyHours} onChange={(e) => setMaxWeeklyHours(Number(e.target.value))} className="w-full rounded-lg border border-border-dim bg-bg-surface px-2.5 py-2 text-sm" />
          </div>
          {features.clinicalTrainingEnabled && (
            <label className="flex items-center gap-2 text-xs font-medium text-text-primary mt-5 cursor-pointer">
              <input type="checkbox" checked={clinicalSupervisor} onChange={(e) => setClinicalSupervisor(e.target.checked)} className="h-4 w-4 accent-blue-600" />
              Clinical Supervisor
            </label>
          )}
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
          <Plus size={16} /> Link {labels.instructorLabel}
        </button>
      </form>

      {/* Faculty Table */}
      <div className="bg-bg-card border border-border-dim rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-bg-surface text-text-secondary text-xs uppercase border-b border-border-dim">
            <tr>
              <th className="px-4 py-3 text-left">{labels.instructorLabel} (ERP HR)</th>
              <th className="px-4 py-3 text-left">Rank & Qualification</th>
              <th className="px-4 py-3 text-left">Department / Specialization</th>
              <th className="px-4 py-3 text-left">Reg No. / Load</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-dim">
            {faculty.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-text-secondary">
                  No {labels.instructorLabel.toLowerCase()} profiles linked yet. Select an ERP HR employee above.
                </td>
              </tr>
            ) : (
              faculty.map((f) => (
                <tr key={f.id} className="hover:bg-bg-hover/50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-text-primary flex items-center gap-2">
                      {f.employeeName}
                      {f.clinicalSupervisor && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Stethoscope size={11} /> Clinical Supervisor
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-text-secondary font-mono">ERP Emp #{f.erpEmployeeId}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{f.academicRank || "—"}</div>
                    <div className="text-text-secondary">{f.qualification || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>{f.departmentName || "—"}</div>
                    <div className="text-text-secondary">{f.specialization || ""}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-mono">{f.regulatoryRegNo || "—"}</div>
                    <div className="text-text-secondary">{f.maxWeeklyHours} hrs/wk</div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteFacultyProfile(f.id).then(loadAll)}
                      className="erp-delete-icon-button"
                      title="Unlink"
                    >
                      <Trash2 size={15} />
                    </button>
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
