"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Undo2, ArrowRightLeft, Plus, Trash2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { RoutingFormData, RoutingOperationFormData } from "@/types/production/routing";
import { createRouting, emptyRoutingFormData, getRoutingById, updateRouting } from "@/services/production/routing-service";
import { fetchWorkCenterOptions } from "@/services/production/work-center-service";

export default function RoutingForm({ mode = "create", id = null }: { mode?: "create" | "edit" | "view"; id?: string | null; }) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const pageTitle = useMemo(() => isViewMode ? "View Routing" : isEditMode ? "Edit Routing" : "Create New Routing", [isEditMode, isViewMode]);

  const router = useRouter();
  const [formData, setFormData] = useState<RoutingFormData>(emptyRoutingFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [workCenters, setWorkCenters] = useState<{ value: string; label: string; }[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      try {
        const wcOptions = await fetchWorkCenterOptions();
        if (!cancelled) setWorkCenters(wcOptions);

        if (!id || (!isEditMode && !isViewMode)) {
          setFormData(emptyRoutingFormData);
          setLoading(false);
          return;
        }

        setLoading(true);
        const record = await getRoutingById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadData();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof RoutingFormData>(key: K, value: RoutingFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const addOperation = () => {
    if (isViewMode) return;
    const newOp: RoutingOperationFormData = {
      sequence: String((formData.operations.length + 1) * 10),
      operationName: "",
      workCenterId: "",
      durationMinutes: "0",
    };
    updateForm("operations", [...formData.operations, newOp]);
  };

  const updateOperation = (index: number, field: keyof RoutingOperationFormData, value: string) => {
    if (isViewMode) return;
    const newOps = [...formData.operations];
    newOps[index] = { ...newOps[index], [field]: value };
    updateForm("operations", newOps);
  };

  const removeOperation = (index: number) => {
    if (isViewMode) return;
    const newOps = [...formData.operations];
    newOps.splice(index, 1);
    updateForm("operations", newOps);
  };

  const fields: InventoryFieldConfig[] = [
    { key: "code", label: "Routing Code", type: "text", required: true, colSpan: "half" },

    { key: "name", label: "Routing Name", type: "text", required: true, colSpan: "half" },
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
        await updateRouting(id, formData);
      } else {
        await createRouting(formData);
      }
      router.push("/manufacturing/routings");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save Routing.");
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
              {saving ? "Saving..." : "Save Routing"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
          <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
            <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600"><ArrowRightLeft size={18} /></div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Routing Details</h3>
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
                      value={String(formData[field.key as keyof RoutingFormData])}
                      onChange={(e) => updateForm(field.key as keyof RoutingFormData, e.target.value === "true" ? true : e.target.value === "false" ? false : e.target.value as any)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50"
                    >
                      <option value="">Select...</option>
                      {field.options?.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </SearchableSelect>
                  ) : (
                    <select
                      disabled={isViewMode}
                      required={field.required}
                      value={String(formData[field.key as keyof RoutingFormData])}
                      onChange={(e) => updateForm(field.key as keyof RoutingFormData, e.target.value === "true" ? true : e.target.value === "false" ? false : e.target.value as any)}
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
                    value={String(formData[field.key as keyof RoutingFormData])}
                    onChange={(e) => updateForm(field.key as keyof RoutingFormData, e.target.value as any)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Operations Grid */}
        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/50 p-6">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Operations</h3>
              <p className="mt-1 text-xs text-slate-500">Define the sequence of operations for this routing.</p>
            </div>
            {!isViewMode && (
              <button type="button" onClick={addOperation} className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-bold text-indigo-600 shadow-sm border border-slate-200 transition-all hover:bg-slate-50">
                <Plus size={14} strokeWidth={3} /> Add Operation
              </button>
            )}
          </div>

          <div className="p-6">
            {formData.operations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-400">
                No operations added yet. Click "Add Operation" to begin.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <th className="pb-3 pl-4 pr-4 w-20">Seq</th>
                      <th className="pb-3 pr-4">Operation Name</th>
                      <th className="pb-3 pr-4 w-64">Work Center</th>
                      <th className="pb-3 pr-4 w-32">Duration (min)</th>
                      {!isViewMode && <th className="pb-3 pr-4 w-10"></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {formData.operations.map((op, index) => (
                      <tr key={index} className="group transition-colors hover:bg-slate-50/50">
                        <td className="py-2 pl-4 pr-4">
                          <input type="number" required disabled={isViewMode} value={op.sequence} onChange={(e) => updateOperation(index, "sequence", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50" />
                        </td>
                        <td className="py-2 pr-4">
                          <select required disabled={isViewMode} value={op.operationName} onChange={(e) => updateOperation(index, "operationName", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50">
                            <option value="">Select Operation</option>
                            <option value="ASSEMBLY">Assembly</option>
                            <option value="MACHINING">Machining</option>
                            <option value="WELDING">Welding</option>
                            <option value="PAINTING">Painting</option>
                            <option value="INSPECTION">Inspection</option>
                            <option value="PACKAGING">Packaging</option>
                            <option value="CUTTING">Cutting</option>
                            <option value="DRILLING">Drilling</option>
                            <option value="MILLING">Milling</option>
                            <option value="POLISHING">Polishing</option>
                            <option value="OTHER">Other</option>
                          </select>
                        </td>
                        <td className="py-2 pr-4">
                          <SearchableSelect required disabled={isViewMode} value={op.workCenterId} onChange={(e) => updateOperation(index, "workCenterId", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50">
                            <option value="">Select Work Center</option>
                            {workCenters.map((wc) => (
                              <option key={wc.value} value={wc.value}>{wc.label}</option>
                            ))}
                          </SearchableSelect>
                        </td>
                        <td className="py-2 pr-4">
                          <input type="number" required disabled={isViewMode} value={op.durationMinutes} onChange={(e) => updateOperation(index, "durationMinutes", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50" />
                        </td>
                        {!isViewMode && (
                          <td className="py-2 pr-4 text-right">
                            <button type="button" onClick={() => removeOperation(index)} className="erp-delete-icon-button opacity-0 group-hover:opacity-100">
                              <Trash2 size={16} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
