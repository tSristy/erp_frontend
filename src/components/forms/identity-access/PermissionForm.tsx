"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save, Settings2, Undo2 } from "lucide-react";
import { buildPermissionPayload, createPermission, emptyPermissionFormData, fetchPermissionModuleOptions, getPermissionById, updatePermission } from "@/services/identity-access/permission-service";
import type { IamSelectOption, PermissionFormData } from "@/types/identity-access/iam";

type PermissionFormMode = "create" | "edit" | "view";

type PermissionFormProps = {
  mode?: PermissionFormMode;
  id?: string | null;
};

const ACTION_TYPES = [
  "CREATE",
  "READ",
  "UPDATE",
  "DELETE",
  "APPROVE",
  "EXPORT",
];

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

function mergeCurrentModuleOption(
  options: IamSelectOption[],
  moduleCode: string,
): IamSelectOption[] {
  const normalized = moduleCode.trim();
  if (!normalized || options.some((option) => option.value === normalized)) {
    return options;
  }

  return [
    { value: normalized, label: normalized, meta: "Saved backend value" },
    ...options,
  ];
}

export default function PermissionForm({
  mode = "create",
  id = null,
}: PermissionFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<PermissionFormData>(
    emptyPermissionFormData,
  );
  const [moduleOptions, setModuleOptions] = useState<IamSelectOption[]>([]);
  const [moduleLookupError, setModuleLookupError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setErrorMessage("");
        setModuleLookupError("");

        let record: PermissionFormData = emptyPermissionFormData;
        if (mode !== "create") {
          if (!id) throw new Error("Permission ID is required to load this record.");
          record = await getPermissionById(id);
          if (cancelled) return;
          setFormData(record);
        } else {
          setFormData(emptyPermissionFormData);
        }

        try {
          const options = await fetchPermissionModuleOptions();
          if (cancelled) return;
          const mergedOptions = mergeCurrentModuleOption(options, record.moduleCode);
          setModuleOptions(mergedOptions);

          if (mode === "create" && !record.moduleCode && mergedOptions.length > 0) {
            setFormData((current) => ({
              ...current,
              moduleCode: mergedOptions[0].value,
            }));
          }
        } catch (moduleError) {
          if (cancelled) return;
          console.error("Failed to fetch permission module options:", moduleError);
          setModuleOptions(mergeCurrentModuleOption([], record.moduleCode));
          setModuleLookupError(
            moduleError instanceof Error
              ? moduleError.message
              : "Failed to fetch modules.",
          );
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load permission data:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load permission data.",
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Permission";
    if (isEditMode) return "Edit Permission";
    return "Create New Permission";
  }, [isEditMode, isViewMode]);

  const actionOptions = useMemo(() => {
    const current = formData.actionType.trim();
    return current && !ACTION_TYPES.includes(current)
      ? [current, ...ACTION_TYPES]
      : ACTION_TYPES;
  }, [formData.actionType]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildPermissionPayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Permission ID is required to update this record.");
        await updatePermission(id, payload);
      } else {
        await createPermission(payload);
      }

      router.push("/identity-access/permission");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode ? "Failed to update permission:" : "Failed to create permission:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update permission."
            : "Failed to create permission.",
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
            Loading permission data...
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
              form="permission-form"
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

      {moduleLookupError && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {moduleLookupError} Existing permission data remains available. Enter the backend module code manually if needed.
        </div>
      )}

      <form
        id="permission-form"
        onSubmit={handleSubmit}
        className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <KeyRound size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Permission Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Permission Code</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="USER_READ"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, code: event.target.value }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Permission Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="Read User"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Module Code</label>
                {moduleOptions.length > 0 ? (
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    required
                    className={simpleInputClasses}
                    value={formData.moduleCode}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        moduleCode: event.target.value,
                      }))
                    }
                  >
                    <option value="" disabled>Select module</option>
                    {moduleOptions.map((module) => (
                      <option key={module.value} value={module.value}>
                        {module.label}{module.meta ? ` · ${module.meta}` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                ) : (
                  <input
                    disabled={isViewMode || saving}
                    required
                    className={simpleInputClasses}
                    placeholder="IAM"
                    value={formData.moduleCode}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        moduleCode: event.target.value,
                      }))
                    }
                  />
                )}
              </div>

              <div>
                <label className={labelClasses}>Action Type</label>
                <select
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  value={formData.actionType}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      actionType: event.target.value,
                    }))
                  }
                >
                  {actionOptions.map((action) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Action Path</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="/api/v1/inventory/products/**"
                  value={formData.actionPath}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      actionPath: event.target.value,
                    }))
                  }
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Description</label>
                <textarea
                  disabled={isViewMode || saving}
                  rows={5}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Describe what this permission allows..."
                  value={formData.description}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      description: event.target.value,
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
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                  Action Guard
                </p>
                <p className="mt-1 text-[10px] text-slate-500">
                  Permissions map directly to backend authorization checks and Role assignments.
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
