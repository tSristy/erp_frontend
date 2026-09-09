"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Save, Undo2 } from "lucide-react";
import type { ShiftFormData } from "@/types/hr/shift";
import type { HrFormMode } from "@/types/hr/hr";
import {
  buildShiftPayload,
  createShift,
  emptyShiftFormData,
  getShiftById,
  updateShift,
} from "@/services/hr/shift-service";

type Props = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function ShiftForm({ mode = "create", id = null }: Props) {
  const router = useRouter(),
    isViewMode = mode === "view",
    isEditMode = mode === "edit";

  const [formData, setFormData] = useState<ShiftFormData>({
    ...emptyShiftFormData,
  });

  const [loading, setLoading] = useState(isEditMode || isViewMode),
    [saving, setSaving] = useState(false),
    [errorMessage, setErrorMessage] = useState("");

  const title = useMemo(
    () =>
      isViewMode
        ? "View Shift"
        : isEditMode
          ? "Edit Shift"
          : "Create New Shift",
    [isEditMode, isViewMode]
  );

  useEffect(() => {
    let c = false;

    (async () => {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Shift ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const r = await getShiftById(id);

        if (!c) setFormData(r);
      } catch (e) {
        if (!c)
          setErrorMessage(
            e instanceof Error ? e.message : "Failed to load shift."
          );
      } finally {
        if (!c) setLoading(false);
      }
    })();

    return () => {
      c = true;
    };
  }, [id, isEditMode, isViewMode]);

  const update = <K extends keyof ShiftFormData>(
    k: K,
    v: ShiftFormData[K]
  ) => setFormData((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const p = buildShiftPayload(formData);

      if (isEditMode) {
        if (!id)
          throw new Error("Shift ID is required to update this record.");

        await updateShift(id, p);
      } else await createShift(p);

      router.push("/hr/shift");
      router.refresh();
    } catch (e) {
      setErrorMessage(
        e instanceof Error ? e.message : "Failed to save shift."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-white p-10">
        <div className="animate-pulse py-20 text-center text-sm text-slate-400">
          Loading shift...
        </div>
      </div>
    );

  return (
    <form
      onSubmit={submit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          <p className="text-xs font-medium text-slate-500">
            HR Management · Shift
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white disabled:opacity-70 hover:bg-slate-50 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Clock size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase text-slate-800">
                  Shift Information
                </h3>
                <p className="text-xs text-slate-500">
                  Set shift code, timing and grace minutes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code *</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.code}
                  onChange={(e) => update("code", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>In Time *</label>
                <input
                  type="time"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.inTime}
                  onChange={(e) => update("inTime", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Out Time *</label>
                <input
                  type="time"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.outTime}
                  onChange={(e) => update("outTime", e.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Grace Minutes *</label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.graceMinutes}
                  onChange={(e) => update("graceMinutes", e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Clock size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase text-slate-800">
                Shift Setup
              </h3>
            </div>

            <p className="text-xs leading-relaxed text-slate-500">
              Shift master data is used by attendance and employee shift
              assignment.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}