"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Undo2, Factory } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { WorkCenterFormData } from "@/types/production/work-center";
import { createWorkCenter, emptyWorkCenterFormData, getWorkCenterById, updateWorkCenter } from "@/services/production/work-center-service";

export default function WorkCenterForm({ mode = "create", id = null }: { mode?: "create" | "edit" | "view"; id?: string | null; }) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const pageTitle = useMemo(() => isViewMode ? "View Work Center" : isEditMode ? "Edit Work Center" : "Create New Work Center", [isEditMode, isViewMode]);

  const router = useRouter();
  const [formData, setFormData] = useState<WorkCenterFormData>(emptyWorkCenterFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyWorkCenterFormData);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const record = await getWorkCenterById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load Work Center.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof WorkCenterFormData>(key: K, value: WorkCenterFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const fields: InventoryFieldConfig[] = [
    { key: "code", label: "Work Center Code", type: "text", required: true, colSpan: "half" },
    { key: "name", label: "Work Center Name", type: "text", required: true, colSpan: "half" },
    { key: "costPerHour", label: "Cost Per Hour", type: "number", required: true, colSpan: "half" },
    { key: "capacityPerHour", label: "Capacity Per Hour", type: "number", required: true, colSpan: "half" },
    {
      key: "active",
      label: "Status",
      type: "select",
      options: [
        { value: "true", label: "Active" },
        { value: "false", label: "Inactive" },
      ],
      colSpan: "half",
    },
  ];

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }
    try {
      setSaving(true);
      setErrorMessage("");
      if (isEditMode && id) {
        await updateWorkCenter(id, formData);
      } else {
        await createWorkCenter(formData);
      }
      router.push("/manufacturing/work-centers");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save Work Center.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="py-20 text-center">Loading...</div>;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Production Management</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50">
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700 disabled:opacity-70">
              <Save size={16} />
              {saving ? "Saving..." : "Save Work Center"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="mx-auto max-w-4xl">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><Factory size={18} /></div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Work Center Details</h3>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className={field.colSpan === "full" ? "md:col-span-2" : ""}>
                <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
                {field.type === "select" ? (
                  field.searchable ? (
                    <SearchableSelect
                      disabled={isViewMode}
                      required={field.required}
                      value={String(formData[field.key as keyof WorkCenterFormData])}
                      onChange={(e) => updateForm(field.key as keyof WorkCenterFormData, e.target.value === "true" ? true : e.target.value === "false" ? false : e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </SearchableSelect>
                  ) : (
                    <select
                      disabled={isViewMode}
                      required={field.required}
                      value={String(formData[field.key as keyof WorkCenterFormData])}
                      onChange={(e) => updateForm(field.key as keyof WorkCenterFormData, e.target.value === "true" ? true : e.target.value === "false" ? false : e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>
                  )
                ) : (
                  <input
                    type={field.type}
                    disabled={isViewMode}
                    required={field.required}
                    value={String(formData[field.key as keyof WorkCenterFormData])}
                    onChange={(e) => updateForm(field.key as keyof WorkCenterFormData, e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
