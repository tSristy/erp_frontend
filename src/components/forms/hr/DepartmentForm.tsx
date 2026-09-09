"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Save, Undo2 } from "lucide-react";
import type { DepartmentFormData } from "@/types/hr/department";
import type { HrFormMode } from "@/types/hr/hr";
import {
  buildDepartmentPayload,
  createDepartment,
  emptyDepartmentFormData,
  getDepartmentById,
  updateDepartment,
} from "@/services/hr/department-service";

type DepartmentFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function DepartmentForm({ mode = "create", id = null }: DepartmentFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<DepartmentFormData>({ ...emptyDepartmentFormData });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Department";
    if (isEditMode) return "Edit Department";
    return "Create New Department";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadDepartment() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyDepartmentFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Department ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getDepartmentById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load department:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load department.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadDepartment();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof DepartmentFormData>(
    key: K,
    value: DepartmentFormData[K],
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
      const payload = buildDepartmentPayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Department ID is required to update this record.");
        await updateDepartment(id, payload);
      } else {
        await createDepartment(payload);
      }

      router.push("/hr/department");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update department:" : "Failed to create department:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update department."
            : "Failed to create department.",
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
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading department...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Department</p>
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

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Building2 size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Department Information</h3>
                <p className="text-xs text-slate-500">Set department code, name and description.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code *</label>
                <input
                  type="text"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  placeholder="HR"
                  value={formData.code}
                  onChange={(event) => updateForm("code", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  type="text"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  placeholder="Human Resources"
                  value={formData.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Description</label>
                <textarea
                  disabled={isViewMode || saving}
                  rows={4}
                  className={`${inputClasses} resize-none`}
                  value={formData.description}
                  onChange={(event) => updateForm("description", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Building2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Department Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Department is used to group employees and organize HR reporting.
            </p>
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
