"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ListTree, Save, Settings2, Undo2 } from "lucide-react";
import {
  findMenu,
  menusSeed,
  modulesSeed,
} from "@/services/identity-access/iam-service";

type MenuFormMode = "create" | "edit" | "view";

type MenuFormProps = {
  mode?: MenuFormMode;
  id?: string | null;
};

const emptyMenuFormData = {
  id: 0,
  code: "",
  name: "",
  path: "",
  icon: "",
  displayOrder: 10,
  visible: true,
  module: modulesSeed[0]?.code ?? "",
  parent: "",
};

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function MenuForm({ mode = "create", id = null }: MenuFormProps) {
  const router = useRouter();

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState(() => emptyMenuFormData);

  useEffect(() => {
    if (mode === "create") {
      setFormData(emptyMenuFormData);
      return;
    }

    setFormData(findMenu(id) ?? emptyMenuFormData);
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Menu";
    if (isEditMode) return "Edit Menu";
    return "Create New Menu";
  }, [isEditMode, isViewMode]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating Menu:" : "Creating Menu:", {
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
              form="menu-form"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              Save now
            </button>
          )}
        </div>
      </div>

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
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="IAM_USER"
                  value={formData.code}
                  onChange={(event) =>
                    setFormData({ ...formData, code: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Menu Name</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="User Management"
                  value={formData.name}
                  onChange={(event) =>
                    setFormData({ ...formData, name: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Path</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="/identity-access/user"
                  value={formData.path}
                  onChange={(event) =>
                    setFormData({ ...formData, path: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Icon</label>
                <input
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  placeholder="UserRound"
                  value={formData.icon}
                  onChange={(event) =>
                    setFormData({ ...formData, icon: event.target.value })
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Module</label>
                <select
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  value={formData.module}
                  onChange={(event) =>
                    setFormData({ ...formData, module: event.target.value })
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
                <label className={labelClasses}>Parent Menu</label>
                <select
                  disabled={isViewMode}
                  className={simpleInputClasses}
                  value={formData.parent}
                  onChange={(event) =>
                    setFormData({ ...formData, parent: event.target.value })
                  }
                >
                  <option value="">No Parent</option>
                  {menusSeed.map((menu) => (
                    <option key={menu.code} value={menu.code}>
                      {menu.name}
                    </option>
                  ))}
                </select>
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
                  disabled={isViewMode}
                  type="number"
                  className={simpleInputClasses}
                  value={formData.displayOrder}
                  onChange={(event) =>
                    setFormData({
                      ...formData,
                      displayOrder: Number(event.target.value),
                    })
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
                  disabled={isViewMode}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                  checked={formData.visible}
                  onChange={(event) =>
                    setFormData({ ...formData, visible: event.target.checked })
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
