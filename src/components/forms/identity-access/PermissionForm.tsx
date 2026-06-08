"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save, Settings2, Undo2 } from "lucide-react";
import {
  findPermission,
  modulesSeed,
} from "@/services/identity-access/iam-service";

type PermissionFormMode = "create" | "edit" | "view";

type PermissionFormProps = {
  mode?: PermissionFormMode;
  id?: string | null;
};

const emptyPermissionFormData = {
  id: 0,
  code: "",
  name: "",
  moduleCode: modulesSeed[0]?.code ?? "",
  actionType: "READ",
  description: "",
};

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function PermissionForm({
  mode = "create",
  id = null,
}: PermissionFormProps) {
  const router = useRouter();

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState(() => emptyPermissionFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyPermissionFormData);
      return;
    }

    setFormData(findPermission(id) ?? emptyPermissionFormData);
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Permission";
    if (isEditMode) return "Edit Permission";
    return "Create New Permission";
  }, [isEditMode, isViewMode]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating Permission:" : "Creating Permission:", {
      ...formData,
      recordId: id,
    });
  };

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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              form="permission-form"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              Save now
            </button>
          )}
        </div>
      </div>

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
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="USER_CREATE"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData({ ...formData, code: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Permission Name</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="Create User"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Module Code</label>
                <select
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  value={formData.moduleCode}
                  onChange={(event) =>
                    setFormData({ ...formData, moduleCode: event.target.value })
                  }
                >
                  {modulesSeed.map((module) => (
                    <option key={module.code} value={module.code}>
                      {module.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClasses}>Action Type</label>
                <select
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  value={formData.actionType}
                  onChange={(event) =>
                    setFormData({ ...formData, actionType: event.target.value })
                  }
                >
                  {[
                    "CREATE",
                    "READ",
                    "UPDATE",
                    "DELETE",
                    "APPROVE",
                    "EXPORT",
                  ].map((action) => (
                    <option key={action} value={action}>
                      {action}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Description</label>
                <textarea
                  disabled={isViewMode}
                  rows={5}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder="Describe what this permission allows..."
                  value={formData.description}
                  onChange={(event) =>
                    setFormData({ ...formData, description: event.target.value })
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
                  Permissions should map directly to backend authorization checks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
