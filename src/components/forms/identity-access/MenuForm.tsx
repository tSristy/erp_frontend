"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListTree, Save, Settings2, Undo2 } from "lucide-react";
import { buildMenuPayload, createMenu, emptyMenuFormData, fetchMenus, getMenuById, updateMenu } from "@/services/identity-access/menu-service";
import { fetchIamModuleOptions } from "@/services/identity-access/module-service";
import type { IamSelectOption, MenuData, MenuFormData } from "@/types/identity-access/iam";

type MenuFormMode = "create" | "edit" | "view";

type MenuFormProps = {
  mode?: MenuFormMode;
  id?: string | null;
};

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

function mergeCurrentModuleOption(
  options: IamSelectOption[],
  moduleId: string,
): IamSelectOption[] {
  const normalizedId = moduleId.trim();
  if (!normalizedId || options.some((option) => option.value === normalizedId)) {
    return options;
  }

  return [
    ...options,
    {
      value: normalizedId,
      label: `Module #${normalizedId}`,
      meta: "Saved backend relation",
    },
  ];
}

export default function MenuForm({ mode = "create", id = null }: MenuFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<MenuFormData>(emptyMenuFormData);
  const [modules, setModules] = useState<IamSelectOption[]>([]);
  const [menus, setMenus] = useState<MenuData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupWarning, setLookupWarning] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setIsLoading(true);
        setErrorMessage("");
        setLookupWarning("");

        let record: MenuFormData = { ...emptyMenuFormData };

        if (mode !== "create") {
          if (!id) throw new Error("Menu ID is required to load this record.");
          record = await getMenuById(id);
          if (cancelled) return;
          setFormData(record);
        } else {
          setFormData(record);
        }

        const [moduleResult, menuResult] = await Promise.allSettled([
          fetchIamModuleOptions(),
          fetchMenus({ page: 1, limit: 1000, search: "" }),
        ]);

        if (cancelled) return;

        const warnings: string[] = [];

        if (moduleResult.status === "fulfilled") {
          const availableModules = mergeCurrentModuleOption(
            moduleResult.value,
            record.moduleId,
          );
          setModules(availableModules);

          if (mode === "create" && !record.moduleId) {
            const firstEnabled =
              availableModules.find((option) => !option.disabled) ??
              availableModules[0];
            if (firstEnabled) {
              setFormData((current) => ({
                ...current,
                moduleId: firstEnabled.value,
              }));
            }
          }
        } else {
          console.error("Failed to fetch modules for menu:", moduleResult.reason);
          setModules(mergeCurrentModuleOption([], record.moduleId));
          warnings.push(
            moduleResult.reason instanceof Error
              ? moduleResult.reason.message
              : "Failed to fetch modules.",
          );
        }

        if (menuResult.status === "fulfilled") {
          setMenus(menuResult.value.data);
        } else {
          console.error("Failed to fetch parent menus:", menuResult.reason);
          setMenus([]);
          warnings.push(
            menuResult.reason instanceof Error
              ? menuResult.reason.message
              : "Failed to fetch parent menus.",
          );
        }

        setLookupWarning(Array.from(new Set(warnings)).join(" "));
      } catch (error) {
        if (cancelled) return;
        console.error("Failed to load menu data:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load menu data.",
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Menu";
    if (isEditMode) return "Edit Menu";
    return "Create New Menu";
  }, [isEditMode, isViewMode]);

  const parentMenus = useMemo(() => {
    const selectedModule = modules.find(
      (module) => module.value === formData.moduleId,
    );
    const moduleAliases = new Set(
      [
        selectedModule?.label,
        selectedModule?.value,
        ...(selectedModule?.aliases ?? []),
      ]
        .filter(Boolean)
        .map((value) => String(value).trim().toLowerCase()),
    );

    return menus.filter((menu) => {
      if (id && String(menu.id) === String(id)) return false;
      if (!formData.moduleId) return true;
      if (menu.moduleId) return menu.moduleId === formData.moduleId;
      if (!menu.module) return true;
      return moduleAliases.has(menu.module.trim().toLowerCase());
    });
  }, [formData.moduleId, id, menus, modules]);

  const parentOptions = useMemo(() => {
    const options = parentMenus.map((menu) => ({
      value: String(menu.id),
      label: menu.name || menu.code || `Menu #${menu.id}`,
      meta: menu.code,
    }));

    if (
      formData.parentId &&
      !options.some((option) => option.value === formData.parentId)
    ) {
      options.push({
        value: formData.parentId,
        label: `Menu #${formData.parentId}`,
        meta: "Saved backend relation",
      });
    }

    return options;
  }, [formData.parentId, parentMenus]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildMenuPayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Menu ID is required to update this record.");
        await updateMenu(id, payload);
      } else {
        await createMenu(payload);
      }

      router.push("/identity-access/menu");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode ? "Failed to update menu:" : "Failed to create menu:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update menu."
            : "Failed to create menu.",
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
            Loading menu data...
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
              form="menu-form"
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

      {lookupWarning && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {lookupWarning} Existing menu data remains available.
        </div>
      )}

      <form
        id="menu-form"
        onSubmit={handleSubmit}
        className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <ListTree size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Menu Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Menu Code</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="IAM_USER"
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
                <label className={labelClasses}>Menu Name</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="User Management"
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
                <label className={labelClasses}>Path</label>
                <input
                  disabled={isViewMode || saving}
                  required
                  className={simpleInputClasses}
                  placeholder="/identity-access/user"
                  value={formData.path}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      path: event.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Icon</label>
                <input
                  disabled={isViewMode || saving}
                  className={simpleInputClasses}
                  placeholder="UserRound"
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
                <label className={labelClasses}>Module</label>
                {modules.length > 0 ? (
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    required
                    className={simpleInputClasses}
                    value={formData.moduleId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        moduleId: event.target.value,
                        parentId: "",
                      }))
                    }
                  >
                    <option value="" disabled>Select module</option>
                    {modules.map((module) => (
                      <option
                        key={module.value}
                        value={module.value}
                        disabled={module.disabled && module.value !== formData.moduleId}
                      >
                        {module.label}{module.meta ? ` · ${module.meta}` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                ) : (
                  <input
                    disabled={isViewMode || saving}
                    required
                    type="number"
                    min={1}
                    className={simpleInputClasses}
                    placeholder="Module ID"
                    value={formData.moduleId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        moduleId: event.target.value,
                        parentId: "",
                      }))
                    }
                  />
                )}
              </div>

              <div>
                <label className={labelClasses}>Parent Menu</label>
                {parentOptions.length > 0 || !lookupWarning ? (
                  <SearchableSelect
                    disabled={isViewMode || saving}
                    className={simpleInputClasses}
                    value={formData.parentId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        parentId: event.target.value,
                      }))
                    }
                  >
                    <option value="">No Parent</option>
                    {parentOptions.map((menu) => (
                      <option key={menu.value} value={menu.value}>
                        {menu.label}{menu.meta ? ` · ${menu.meta}` : ""}
                      </option>
                    ))}
                  </SearchableSelect>
                ) : (
                  <input
                    disabled={isViewMode || saving}
                    type="number"
                    min={1}
                    className={simpleInputClasses}
                    placeholder="Optional parent menu ID"
                    value={formData.parentId}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        parentId: event.target.value,
                      }))
                    }
                  />
                )}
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

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Visible
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Show this menu in sidebar
                  </p>
                </div>
                <input
                  disabled={isViewMode || saving}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                  checked={formData.visible}
                  onChange={(event) =>
                    setFormData((current) => ({
                      ...current,
                      visible: event.target.checked,
                    }))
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
