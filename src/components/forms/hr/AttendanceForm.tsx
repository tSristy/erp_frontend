"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, ChevronDown, Save, Undo2 } from "lucide-react";
import type { AttendanceFormData } from "@/types/hr/attendance";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchShiftOptions } from "@/services/hr/shift-service";
import { buildAttendancePayload, createAttendance, emptyAttendanceFormData, getAttendanceById, updateAttendance } from "@/services/hr/attendance-service";

type AttendanceFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function AttendanceForm({ mode = "create", id = null }: AttendanceFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<AttendanceFormData>({ ...emptyAttendanceFormData });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [shiftOptions, setShiftOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Attendance";
    if (isEditMode) return "Edit Attendance";
    return "Create New Attendance";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadAttendance() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyAttendanceFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Attendance ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getAttendanceById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load attendance:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load attendance.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadAttendance();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadLookupOptions() {
      setLookupError("");

      const [employees, shifts] = await Promise.allSettled([
        fetchEmployeeOptions(),
        fetchShiftOptions(),
      ]);

      if (cancelled) return;

      const failures: string[] = [];

      if (employees.status === "fulfilled") {
        setEmployeeOptions(employees.value);
      } else {
        console.error("Failed to load employee options:", employees.reason);
        setEmployeeOptions([]);
        failures.push("employees");
      }

      if (shifts.status === "fulfilled") {
        setShiftOptions(shifts.value);
      } else {
        console.error("Failed to load shift options:", shifts.reason);
        setShiftOptions([]);
        failures.push("shifts");
      }

      if (failures.length) {
        setLookupError(`Failed to load ${failures.join(", ")} lookup data.`);
      }
    }

    void loadLookupOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  const resolvedEmployeeOptions = useMemo(() => {
    if (!formData.employeeId) return employeeOptions;
    if (employeeOptions.some((option) => option.value === formData.employeeId)) {
      return employeeOptions;
    }

    return [
      {
        value: formData.employeeId,
        label: `Employee #${formData.employeeId}`,
        meta: "Saved backend relation",
      },
      ...employeeOptions,
    ];
  }, [employeeOptions, formData.employeeId]);

  const resolvedShiftOptions = useMemo(() => {
    if (!formData.shiftId) return shiftOptions;
    if (shiftOptions.some((option) => option.value === formData.shiftId)) {
      return shiftOptions;
    }

    return [
      {
        value: formData.shiftId,
        label: `Shift #${formData.shiftId}`,
        meta: "Saved backend relation",
      },
      ...shiftOptions,
    ];
  }, [formData.shiftId, shiftOptions]);

  const updateForm = <K extends keyof AttendanceFormData>(
    key: K,
    value: AttendanceFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildAttendancePayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Attendance ID is required to update this record.");
        await updateAttendance(id, payload);
      } else {
        await createAttendance(payload);
      }

      router.push("/hr/attendance");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update attendance:" : "Failed to create attendance:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update attendance."
            : "Failed to create attendance.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading attendance...</div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Attendance</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {(errorMessage || lookupError) && (
        <div className="mb-6 space-y-2">
          {errorMessage && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
              {errorMessage}
            </div>
          )}
          {lookupError && (
            <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
              Lookup data: {lookupError}
            </div>
          )}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <CalendarCheck size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Attendance Rules</h3>
                <p className="text-xs text-slate-500">Set employee, attendance date, shift, punch time and worked hours.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Employee *</label>
                <div className="relative">
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    required
                    value={formData.employeeId}
                    onChange={(event) => updateForm("employeeId", event.target.value)}
                    className={`${inputClasses} appearance-none pr-10`}
                  >
                    <option value="">Select Employee</option>
                    {resolvedEmployeeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}{option.meta ? ` — ${option.meta}` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Attendance Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.attendanceDate}
                  onChange={(event) => updateForm("attendanceDate", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Shift</label>
                <div className="relative">
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    value={formData.shiftId}
                    onChange={(event) => updateForm("shiftId", event.target.value)}
                    className={`${inputClasses} appearance-none pr-10`}
                  >
                    <option value="">Select Shift</option>
                    {resolvedShiftOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}{option.meta ? ` — ${option.meta}` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Worked Hours</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  value={formData.workedHours}
                  onChange={(event) => updateForm("workedHours", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>In Time</label>
                <input
                  type="datetime-local"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  value={formData.inTime}
                  onChange={(event) => updateForm("inTime", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Out Time</label>
                <input
                  type="datetime-local"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  value={formData.outTime}
                  onChange={(event) => updateForm("outTime", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Overtime Hours</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  value={formData.overtimeHours}
                  onChange={(event) => updateForm("overtimeHours", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <CalendarCheck size={18} className="text-accent-blue" />
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Attendance Flags</h3>
                <p className="text-xs text-slate-500">Mark exception status for this attendance record.</p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Late</span>
                <input
                  type="checkbox"
                  disabled={isViewMode || saving}
                  checked={formData.late}
                  onChange={(event) => updateForm("late", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>

              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Early Out</span>
                <input
                  type="checkbox"
                  disabled={isViewMode || saving}
                  checked={formData.earlyOut}
                  onChange={(event) => updateForm("earlyOut", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>

              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Absent</span>
                <input
                  type="checkbox"
                  disabled={isViewMode || saving}
                  checked={formData.absent}
                  onChange={(event) => updateForm("absent", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
