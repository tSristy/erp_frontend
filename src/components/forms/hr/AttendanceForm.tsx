"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarCheck, ChevronDown, Save, Undo2 } from "lucide-react";
import type { AttendanceFormData, HrFormMode } from "@/types/hr/hr";
import {
  emptyAttendanceFormData,
  findAttendanceFormData,
  hrSelectOptions,
} from "@/services/hr/hr-service";

type AttendanceFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function AttendanceForm({ mode = "create", id = null }: AttendanceFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Attendance";
    if (isEditMode) return "Edit Attendance";
    return "Create New Attendance";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyAttendanceFormData } : findAttendanceFormData(id)),
    [id, mode],
  );

  return (
    <AttendanceManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function AttendanceManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: AttendanceFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<AttendanceFormData>(initialFormData);

  const updateForm = <K extends keyof AttendanceFormData>(key: K, value: AttendanceFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating attendance:" : "Creating attendance:", { id, ...formData });
    router.push("/hr/attendance");
  };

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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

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
                  <select
                    disabled={isViewMode}
                    required
                    value={formData.employee}
                    onChange={(event) => updateForm("employee", event.target.value)}
                    className={`${inputClasses} appearance-none pr-10`}
                  >
                    <option value="">Select Employee</option>
                    {hrSelectOptions.employees.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}{option.meta ? ` — ${option.meta}` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Attendance Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.attendanceDate}
                  onChange={(event) => updateForm("attendanceDate", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Shift *</label>
                <div className="relative">
                  <select
                    disabled={isViewMode}
                    required
                    value={formData.shift}
                    onChange={(event) => updateForm("shift", event.target.value)}
                    className={`${inputClasses} appearance-none pr-10`}
                  >
                    <option value="">Select Shift</option>
                    {hrSelectOptions.shifts.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}{option.meta ? ` — ${option.meta}` : ""}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Worked Hours</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.workedHours}
                  onChange={(event) => updateForm("workedHours", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>In Time</label>
                <input
                  type="datetime-local"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.inTime}
                  onChange={(event) => updateForm("inTime", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Out Time</label>
                <input
                  type="datetime-local"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.outTime}
                  onChange={(event) => updateForm("outTime", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Overtime Hours</label>
                <input
                  type="number"
                  disabled={isViewMode}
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
                  disabled={isViewMode}
                  checked={formData.late}
                  onChange={(event) => updateForm("late", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>

              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Early Out</span>
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.earlyOut}
                  onChange={(event) => updateForm("earlyOut", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>

              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Absent</span>
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.absent}
                  onChange={(event) => updateForm("absent", event.target.checked)}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
