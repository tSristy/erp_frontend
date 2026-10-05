"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Map, Save, Settings2, Undo2 } from "lucide-react";
import { buildAreaPayload, createArea, emptyAreaFormData, getAreaById, updateArea } from "@/services/organizations/area-service";
import { fetchZoneOptions } from "@/services/organizations/zone-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import type { AreaFormData } from "@/types/organizations/area";

type ManageMode = "create" | "edit" | "view";
type AreaFormProps = { mode?: ManageMode; id?: string | null; };

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function AreaForm({ mode = "create", id = null }: AreaFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<AreaFormData>(emptyAreaFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [zoneOptions, setZoneOptions] = useState<InventorySelectOption[]>([]);
  const [zoneOptionsLoading, setZoneOptionsLoading] = useState(true);
  const [zoneOptionsError, setZoneOptionsError] = useState("");
  const [employeeOptions, setEmployeeOptions] = useState<any[]>([]);

  useEffect(() => {
    fetchEmployeeOptions().then(setEmployeeOptions).catch(console.error);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadZones() {
      try {
        setZoneOptionsLoading(true);
        setZoneOptionsError("");
        const options = await fetchZoneOptions();
        if (!cancelled) setZoneOptions(options);
      } catch (error) {
        console.error("Failed to load zones:", error);
        if (!cancelled) {
          setZoneOptions([]);
          setZoneOptionsError(error instanceof Error ? error.message : "Failed to load zones.");
        }
      } finally {
        if (!cancelled) setZoneOptionsLoading(false);
      }
    }

    void loadZones();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadArea() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyAreaFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Area ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getAreaById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load area:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load area.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadArea();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const set = (field: Partial<AreaFormData>) => {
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
      const payload = buildAreaPayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Area ID is required to update this record.");
        await updateArea(id, payload);
      } else {
        await createArea(payload);
      }

      router.push("/organizations/area");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update area:" : "Failed to create area:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update area."
            : "Failed to create area.",
      );
    } finally {
      setSaving(false);
    }
  };

  const pageTitle = isViewMode ? "View Area" : isEditMode ? "Edit Area" : "Create New Area";
  const selectedZoneLabel =
    zoneOptions.find((item) => item.value === formData.zoneId)?.label ||
    (formData.zoneId ? `Zone #${formData.zoneId}` : "Not selected");

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading area...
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
          <p className="text-xs font-medium text-slate-500">Settings · Area</p>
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

      {zoneOptionsError && (
        <div className="mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {zoneOptionsError}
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
                Area Profile
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Area Code</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="AREA-001"
                  value={formData.code}
                  onChange={(event) => set({ code: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Area Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="Gulshan Area"
                  value={formData.name}
                  onChange={(event) => set({ name: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Zone</label>
                <SearchableSelect
                  disabled={isViewMode || saving || zoneOptionsLoading}
                  className={simpleInputClasses}
                  value={formData.zoneId}
                  onChange={(event) => set({ zoneId: event.target.value })}
                >
                  <option value="">{zoneOptionsLoading ? "Loading zones..." : "Select zone"}</option>
                  {formData.zoneId && !zoneOptions.some((item) => item.value === formData.zoneId) && (
                    <option value={formData.zoneId}>Zone #{formData.zoneId}</option>
                  )}
                  {zoneOptions.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}{item.meta ? ` · ${item.meta}` : ""}
                    </option>
                  ))}
                </SearchableSelect>
              </div>

              <div>
                <label className={labelClasses}>Area Manager</label>
                <SearchableSelect
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="Select Manager"
                  options={employeeOptions}
                  value={formData.areaManagerId}
                  onChange={(event) => set({ areaManagerId: event.target.value })}
                />
                <p className="mt-1.5 ml-1 text-[10px] text-slate-400">
                  Optional area manager.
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
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Zone</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{selectedZoneLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
