"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ShieldCheck, Undo2 } from "lucide-react";
import { findRole } from "@/services/identity-access/iam-service";

type RoleFormMode = "create" | "edit" | "view";

type RoleFormProps = {
  mode?: RoleFormMode;
  id?: string | null;
};

const emptyRoleFormData = {
  id: 0,
  code: "",
  name: "",
  active: true,
};

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function RoleForm({ mode = "create", id = null }: RoleFormProps) {
  const router = useRouter();

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState(() => emptyRoleFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyRoleFormData);
      return;
    }

    setFormData(findRole(id) ?? emptyRoleFormData);
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Role";
    if (isEditMode) return "Edit Role";
    return "Create New Role";
  }, [isEditMode, isViewMode]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating Role:" : "Creating Role:", {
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
              form="role-form"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              Save now
            </button>
          )}
        </div>
      </div>

      <form
        id="role-form"
        onSubmit={handleSubmit}
        className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <ShieldCheck size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Role Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Role Code</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="SUPER_ADMIN"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData({ ...formData, code: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Role Name</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="Super Admin"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <ShieldCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Configuration
              </h3>
            </div>

            <div className="space-y-3">
              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Allow this role to be assigned to ERP users
                  </p>
                </div>
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                  checked={formData.active}
                  onChange={(event) =>
                    setFormData({ ...formData, active: event.target.checked })
                  }
                />
              </label>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
