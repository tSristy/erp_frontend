"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Map, Save, Settings2, Undo2 } from "lucide-react";
import { fetchAreaOptions } from "@/services/organizations/area-service";
import { buildTerritoryPayload, createTerritory, emptyTerritoryFormData, getTerritoryById, updateTerritory } from "@/services/organizations/territory-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { TerritoryFormData } from "@/types/organizations/territory";

type ManageMode = "create" | "edit" | "view";
type TerritoryFormProps = { mode?: ManageMode; id?: string | null; };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function TerritoryForm({ mode = "create", id = null }: TerritoryFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<TerritoryFormData>(emptyTerritoryFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [areaOptions, setAreaOptions] = useState<InventorySelectOption[]>([]);
  const [areaOptionsLoading, setAreaOptionsLoading] = useState(true);
  const [areaOptionsError, setAreaOptionsError] = useState("");
  const [employeeOptions, setEmployeeOptions] = useState<any[]>([]);

  useEffect(() => {
    fetchEmployeeOptions().then(setEmployeeOptions).catch(console.error);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadAreas() {
      try {
        setAreaOptionsLoading(true);
        setAreaOptionsError("");
        const options = await fetchAreaOptions();
        if (!cancelled) setAreaOptions(options);
      } catch (error) {
        console.error("Failed to load areas:", error);
        if (!cancelled) {
          setAreaOptions([]);
          setAreaOptionsError(error instanceof Error ? error.message : "Failed to load areas.");
        }
      } finally {
        if (!cancelled) setAreaOptionsLoading(false);
      }
    }

    void loadAreas();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadTerritory() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyTerritoryFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Territory ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getTerritoryById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load territory:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load territory.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadTerritory();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<TerritoryFormData>) => {
    setFormData((previous) => ({ ...previous, ...field }));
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
      const payload = buildTerritoryPayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Territory ID is required to update this record.");
        await updateTerritory(id, payload);
      } else {
        await createTerritory(payload);
      }

      router.push("/organizations/territory");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode ? "Failed to update territory:" : "Failed to create territory:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update territory."
            : "Failed to create territory.",
      );
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode
    ? "View Territory"
    : isEditMode
      ? "Edit Territory"
      : "Create New Territory";
  const selectedAreaLabel =
    areaOptions.find((item) => item.value === formData.areaId)?.label ||
    (formData.areaId ? `Area #${formData.areaId}` : "Not selected");

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading territory...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Settings · Territory</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} /> {isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} /> {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {areaOptionsError && (
        <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {areaOptionsError}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Map size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Territory Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Territory Code</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="TERR-001"
                  value={formData.code}
                  onChange={(event) => set({ code: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Territory Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="Dhaka North Territory"
                  value={formData.name}
                  onChange={(event) => set({ name: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Sales Type</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="Retail"
                  value={formData.salesType}
                  onChange={(event) => set({ salesType: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Area</label>
                <SearchableSelect
                  disabled={isViewMode || saving || areaOptionsLoading}
                  className={simpleInputClasses}
                  value={formData.areaId}
                  onChange={(event) => set({ areaId: event.target.value })}
                >
                  <option value="">{areaOptionsLoading ? "Loading areas..." : "Select area"}</option>
                  {formData.areaId && !areaOptions.some((item) => item.value === formData.areaId) && (
                    <option value={formData.areaId}>Area #{formData.areaId}</option>
                  )}
                  {areaOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}{item.meta ? ` · ${item.meta}` : ""}
                    </option>
                  ))}
                </SearchableSelect>
              </div>

              <div>
                <label className={labelClasses}>Territory Manager</label>
                <SearchableSelect
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="Select Manager"
                  options={employeeOptions}
                  value={formData.territoryManagerId}
                  onChange={(event) => set({ territoryManagerId: event.target.value })}
                />
                <p className="mt-1.5 ml-1 text-[10px] text-slate-400">
                  Optional territory manager.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Configuration
              </h3>
            </div>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</p>
                </div>
                <input
                  disabled={isViewMode || saving}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                  checked={formData.active}
                  onChange={(event) => set({ active: event.target.checked })}
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Map size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Assignment</h3>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Area</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{selectedAreaLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
