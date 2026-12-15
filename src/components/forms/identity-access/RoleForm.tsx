"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ShieldCheck, Undo2 } from "lucide-react";
import {
  buildRolePayload,
  createRole,
  emptyRoleFormData,
  fetchRolePermissionCatalog,
  fetchRolePermissions,
  getRoleById,
  updateRole,
} from "@/services/identity-access/role-service";
import type {
  PermissionData,
  RoleFormData,
} from "@/types/identity-access/iam";

type RoleFormMode = "create" | "edit" | "view";

type RoleFormProps = {
  mode?: RoleFormMode;
  id?: string | null;
};

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

function mergeMissingAssignedPermissions(
  catalog: PermissionData[],
  assignedCodes: string[],
): PermissionData[] {
  const knownCodes = new Set(catalog.map((permission) => permission.code));
  const missing = assignedCodes
    .filter((code) => !knownCodes.has(code))
    .map((code) => ({
      id: 0,
      code,
      name: code,
      moduleCode: "ASSIGNED",
      actionType: "",
      description: "Assigned by the backend but not present in the current permission catalog.",
    }));

  return [...catalog, ...missing];
}

export default function RoleForm({ mode = "create", id = null }: RoleFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RoleFormData>(emptyRoleFormData);
  const [permissions, setPermissions] = useState<PermissionData[]>([]);
  const [permissionSearch, setPermissionSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setErrorMessage("");

        const permissionCatalog = await fetchRolePermissionCatalog();
        if (cancelled) return;

        if (mode !== "create") {
          if (!id) throw new Error("Role ID is required to load this record.");

          const [role, assignedPermissions] = await Promise.all([
            getRoleById(id),
            fetchRolePermissions(id, permissionCatalog),
          ]);

          if (cancelled) return;

          setPermissions(
            mergeMissingAssignedPermissions(permissionCatalog, assignedPermissions),
          );
          setFormData({
            code: role.code,
            name: role.name,
            active: role.active,
            permissions: assignedPermissions,
          });
        } else {
          setPermissions(permissionCatalog);
          setFormData(emptyRoleFormData);
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load role data:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load role data.",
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
    if (isViewMode) return "View Role";
    if (isEditMode) return "Edit Role";
    return "Create New Role";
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
      const payload = buildRolePayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Role ID is required to update this record.");
        await updateRole(id, payload);
      } else {
        await createRole(payload);
      }

      router.push("/identity-access/role");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update role:" : "Failed to create role:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update role."
            : "Failed to create role.",
      );
    } finally {
      setSaving(false);
    }
  };

  const isSuperAdminRole = useMemo(() => {
    const normalized = formData.code.trim().toUpperCase().replace(/_/g, "-").replace(/\s+/g, "-");
    return normalized === "SUPER-ADMIN" || normalized === "SUPERADMIN";
  }, [formData.code]);

  const togglePermission = (code: string) => {
    if (isViewMode || saving) return;

    setFormData((current) => ({
      ...current,
      permissions: current.permissions.includes(code)
        ? current.permissions.filter((permission) => permission !== code)
        : [...current.permissions, code],
    }));
  };

  const toggleModulePermissions = (modulePermissions: PermissionData[], selectAll: boolean) => {
    if (isViewMode || saving) return;
    const moduleCodes = modulePermissions.map((p) => p.code);
    setFormData((current) => {
      const next = new Set(current.permissions);
      if (selectAll) {
        moduleCodes.forEach((c) => next.add(c));
      } else {
        moduleCodes.forEach((c) => next.delete(c));
      }
      return { ...current, permissions: Array.from(next) };
    });
  };

  const filteredPermissions = useMemo(() => {
    const q = permissionSearch.trim().toLowerCase();
    if (!q) return permissions;
    return permissions.filter((p) =>
      (p.code || "").toLowerCase().includes(q) ||
      (p.name || "").toLowerCase().includes(q) ||
      (p.moduleCode || "").toLowerCase().includes(q) ||
      (p.actionType || "").toLowerCase().includes(q) ||
      (p.actionPath || "").toLowerCase().includes(q),
    );
  }, [permissions, permissionSearch]);

  const groupedPermissions = filteredPermissions.reduce((groups, permission) => {
    const moduleCode = permission.moduleCode || "GLOBAL";
    if (!groups[moduleCode]) groups[moduleCode] = [];
    groups[moduleCode].push(permission);
    return groups;
  }, {} as Record<string, PermissionData[]>);

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading role data...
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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50  hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              form="role-form"
              disabled={saving || Boolean(errorMessage && permissions.length === 0)}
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
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="SUPER_ADMIN"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, code: event.target.value }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Role Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="Super Admin"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Permissions Configuration
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {formData.permissions.length} of {permissions.length} permissions assigned
                  </p>
                </div>
              </div>

              {!isSuperAdminRole && permissions.length > 0 && (
                <input
                  type="text"
                  value={permissionSearch}
                  onChange={(e) => setPermissionSearch(e.target.value)}
                  placeholder="Filter by module, action, code, or API path..."
                  className="w-full max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-accent-blue"
                />
              )}
            </div>

            {isSuperAdminRole ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-medium text-emerald-800">
                <strong>Super Admin</strong> automatically has unrestricted access to all modules, menus, companies, and API actions. No permissions need to be assigned to this role.
              </div>
            ) : permissions.length === 0 ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
                No permissions returned by the backend.
              </div>
            ) : Object.keys(groupedPermissions).length === 0 ? (
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-500">
                No permissions match &ldquo;{permissionSearch}&rdquo;.
              </div>
            ) : (
              <div className="space-y-8">
                {Object.entries(groupedPermissions)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([moduleCode, modulePermissions]) => {
                    const selectedInModule = modulePermissions.filter((p) =>
                      formData.permissions.includes(p.code),
                    ).length;
                    const allSelected = selectedInModule === modulePermissions.length;
                    return (
                  <div key={moduleCode}>
                    <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                        {moduleCode === "null" || !moduleCode ? "GLOBAL" : moduleCode}{" "}
                        <span className="font-normal text-slate-400">
                          ({selectedInModule}/{modulePermissions.length})
                        </span>
                      </h4>
                      {!isViewMode && (
                        <button
                          type="button"
                          onClick={() => toggleModulePermissions(modulePermissions, !allSelected)}
                          className="text-[11px] font-semibold text-accent-blue hover:underline hover:cursor-pointer"
                        >
                          {allSelected ? "Clear module" : "Select all"}
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {modulePermissions.map((permission) => {
                        const isSelected = formData.permissions.includes(permission.code);
                        return (
                          <label
                            key={`${permission.id}-${permission.code}`}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-all ${
                              isSelected
                                ? "border-accent-blue bg-blue-50/30"
                                : "border-slate-100 bg-slate-50/50 hover:border-slate-300"
                            } ${isViewMode ? "cursor-not-allowed opacity-80" : ""}`}
                          >
                            <input
                              type="checkbox"
                              disabled={isViewMode || saving}
                              checked={isSelected}
                              onChange={() => togglePermission(permission.code)}
                              className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p
                                  className={`truncate text-xs font-bold ${
                                    isSelected ? "text-accent-blue" : "text-slate-700"
                                  }`}
                                >
                                  {permission.name || permission.code}
                                </p>
                                {permission.actionType && (
                                  <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-600">
                                    {permission.actionType}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 truncate font-mono text-[10px] font-medium text-slate-400">
                                {permission.code}
                              </p>
                              {permission.actionPath && (
                                <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400" title={permission.actionPath}>
                                  {permission.actionPath}
                                </p>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                    );
                  })}
              </div>
            )}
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
                  disabled={isViewMode || saving}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                  checked={formData.active}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, active: event.target.checked }))
                  }
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Assignment Summary
              </h3>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Selected Permissions
              </span>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formData.permissions.length}
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
