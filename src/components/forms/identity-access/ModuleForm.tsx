"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LayoutGrid, Save, Settings2, Undo2 } from "lucide-react";
import {
  buildIamModulePayload,
  createIamModule,
  emptyIamModuleFormData,
  getIamModuleById,
  updateIamModule,
} from "@/services/identity-access/module-service";
import type { IamModuleFormData } from "@/types/identity-access/iam";

type ModuleFormMode = "create" | "edit" | "view";

type ModuleFormProps = {
  mode?: ModuleFormMode;
  id?: string | null;
};

const moduleConfigurationFields = [
  {
    key: "active",
    label: "Active",
    description: "Enable this module",
  },
  {
    key: "installed",
    label: "Installed",
    description: "Available in this ERP",
  },
  {
    key: "visibleInLauncher",
    label: "Visible in Launcher",
    description: "Show card in control center",
  },
] as const;

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function ModuleForm({
  mode = "create",
  id = null,
}: ModuleFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<IamModuleFormData>(
    emptyIamModuleFormData,
  );
  const [isLoading, setIsLoading] = useState(mode !== "create");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadModule() {
      if (mode === "create") {
        setFormData(emptyIamModuleFormData);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setErrorMessage("");
        if (!id) throw new Error("Module ID is required to load this record.");

        const data = await getIamModuleById(id);
        if (!cancelled) setFormData(data);
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load module:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load module.",
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadModule();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Module";
    if (isEditMode) return "Edit Module";
    return "Create New Module";
  }, [isEditMode, isViewMode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildIamModulePayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Module ID is required to update this record.");
        await updateIamModule(id, payload);
      } else {
        await createIamModule(payload);
      }

      router.push("/identity-access/module");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode ? "Failed to update module:" : "Failed to create module:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update module."
            : "Failed to create module.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading module data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {pageTitle}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Identity & Access Management
            </p>
          </div>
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
              form="module-form"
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

      <form
        id="module-form"
        onSubmit={handleSubmit}
        className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <LayoutGrid size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Module Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Module Code</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="IAM"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      code: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Module Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="Identity & Access"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Icon</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="ShieldCheck"
                  value={formData.icon}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      icon: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Route</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="/identity-access"
                  value={formData.route}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      route: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Display Order</label>
                <input
                  disabled={isViewMode || saving}
                  type="number"
                  className={simpleInputClasses}
                  value={formData.displayOrder}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      displayOrder: Number(event.target.value),
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Category</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="Administration"
                  value={formData.category}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                />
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
              {moduleConfigurationFields.map((field) => (
                <label
                  key={field.key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white"
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                      {field.label}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {field.description}
                    </p>
                  </div>
                  <input
                    disabled={isViewMode || saving}
                    type="checkbox"
                    className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                    checked={Boolean(formData[field.key])}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        [field.key]: event.target.checked,
                      }))
                    }
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
