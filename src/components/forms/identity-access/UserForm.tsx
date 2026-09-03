"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { API_CONFIG } from "@/config/api";
import {
  AlertCircle,
  Building2,
  ChevronDown,
  Factory,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  Search,
  ShieldCheck,
  Store,
  Undo2,
  User,
  UsersRound,
  Warehouse,
  X,
} from "lucide-react";
import type {
  IamSelectOption,
  UserAssignmentKey,
  UserFormData,
} from "@/types/identity-access/iam";
import {
  buildUserPayload,
  createUser,
  emptyUserFormData,
  fetchUserAssignmentOptions,
  getUserById,
  mergeSelectedAssignmentOptions,
  reconcileUserAssignments,
  updateUser,
} from "@/services/identity-access/user-service";

type UserFormMode = "create" | "edit" | "view";

type AssignmentField = {
  key: UserAssignmentKey;
  label: string;
  description: string;
  icon: React.ReactNode;
};

const assignmentFields: AssignmentField[] = [
  {
    key: "roles",
    label: "Roles",
    description: "Connect this user with one or more IAM roles.",
    icon: <UsersRound size={16} />,
  },
  {
    key: "companies",
    label: "Companies",
    description: "Limit company-level access for this user.",
    icon: <Building2 size={16} />,
  },
  {
    key: "branches",
    label: "Branches",
    description: "Assign allowed branches for daily operation.",
    icon: <MapPin size={16} />,
  },
  {
    key: "warehouses",
    label: "Warehouses",
    description: "Control store and warehouse access.",
    icon: <Warehouse size={16} />,
  },
  {
    key: "profitCenters",
    label: "Profit Centers",
    description: "Assign revenue reporting scope.",
    icon: <Factory size={16} />,
  },
  {
    key: "costCenters",
    label: "Cost Centers",
    description: "Assign cost tracking responsibility.",
    icon: <Store size={16} />,
  },
];

type UserFormProps = {
  mode?: UserFormMode;
  id?: string | null;
};

export default function UserForm({ mode = "create", id = null }: UserFormProps) {
  const router = useRouter();

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const isAdmin = true;

  const [formData, setFormData] = useState<UserFormData>(emptyUserFormData);
  const [assignmentOptions, setAssignmentOptions] = useState<Record<UserAssignmentKey, IamSelectOption[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [assignmentWarnings, setAssignmentWarnings] = useState<string[]>([]);
  
  const [openAssignmentKey, setOpenAssignmentKey] = useState<UserAssignmentKey | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoading(true);
      setErrorMessage("");
      setAssignmentWarnings([]);
      setAssignmentOptions(null);

      if (mode !== "create" && !id) {
        if (!cancelled) {
          setErrorMessage("User ID is required for View or Edit mode.");
          setLoading(false);
        }
        return;
      }

      let userData: UserFormData;

      try {
        // Load persisted User data first. Role/company/etc. lookups are optional
        // dependencies and must never hide a successful User GET response.
        userData =
          mode !== "create" && id
            ? await getUserById(id)
            : { ...emptyUserFormData };

        if (cancelled) return;
        setFormData(userData);
        setLoading(false);
      } catch (error) {
        console.error("Failed to load user form data", error);
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Failed to load user form data.",
          );
          setLoading(false);
        }
        return;
      }

      try {
        const assignmentResult = await fetchUserAssignmentOptions();
        if (cancelled) return;

        const reconciledData = reconcileUserAssignments(
          userData,
          assignmentResult.options,
        );
        setFormData((current) => ({
          ...current,
          roles: reconciledData.roles,
          companies: reconciledData.companies,
          branches: reconciledData.branches,
          warehouses: reconciledData.warehouses,
          profitCenters: reconciledData.profitCenters,
          costCenters: reconciledData.costCenters,
        }));
        setAssignmentOptions(
          mergeSelectedAssignmentOptions(
            reconciledData,
            assignmentResult.options,
          ),
        );
        setAssignmentWarnings(
          Object.values(assignmentResult.errors).filter(
            (message): message is string => Boolean(message),
          ),
        );
      } catch (error) {
        console.error("Failed to load user assignment lookups", error);
        if (!cancelled) {
          setAssignmentWarnings([
            error instanceof Error
              ? error.message
              : "Some assignment lookups could not be loaded.",
          ]);
        }
      }
    }

    void init();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View User";
    if (isEditMode) return "Edit User";
    return "Create New User";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof UserFormData>(
    key: K,
    value: UserFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      const url = isEditMode 
        ? `${API_CONFIG.baseUrl}/api/identity-access/users/${id}`
        : `${API_CONFIG.baseUrl}/api/identity-access/users`;
        
      const response = await fetch(url, {
        method: isEditMode ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        throw new Error("Failed to save user");
      }

      router.push("/identity-access/user");
      router.refresh();
    } catch (error) {
      console.error(error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save user.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center">Loading...</div>;
  }

  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

  const labelClasses =
    "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

  return (
    <form
      onSubmit={handleSubmit}
      className="min-h-screen bg-white px-10 pb-36 font-sans"
    >
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            {pageTitle}
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Identity & Access Management
          </p>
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
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving
                ? "Saving..."
                : isEditMode
                  ? "Update now"
                  : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {!errorMessage && assignmentWarnings.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Some assignment lookups are unavailable.</span>{" "}
          Basic User Create, View, and Edit remain available. {assignmentWarnings.join(" ")}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <User size={18} />
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Account Credentials
                </h3>
                <p className="text-xs text-slate-500">
                  Basic login and contact information.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClasses}>Username</label>

                <div className="relative">
                  <User
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="text"
                    required
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="Enter unique username"
                    value={formData.username || ""}
                    onChange={(event) =>
                      updateForm("username", event.target.value)
                    }
                  />
                </div>
              </div>

              {!isViewMode && (
                <div className="md:col-span-2">
                  <label className={labelClasses}>Password</label>

                  <div className="relative">
                    <Lock
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                      size={16}
                    />
                    <input
                      type="password"
                      required={!isEditMode}
                      className={inputClasses}
                      placeholder={
                        isEditMode
                          ? "Leave blank to keep current password"
                          : "••••••••••••"
                      }
                      value={formData.password || ""}
                      onChange={(event) =>
                        updateForm("password", event.target.value)
                      }
                    />
                  </div>
                </div>
              )}

              <div>
                <label className={labelClasses}>Email Address</label>

                <div className="relative">
                  <Mail
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="email"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="user@example.com"
                    value={formData.email || ""}
                    onChange={(event) => updateForm("email", event.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Mobile Number</label>

                <div className="relative">
                  <Phone
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={16}
                  />
                  <input
                    type="text"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="+880 1XXX XXXXXX"
                    value={formData.mobile || ""}
                    onChange={(event) =>
                      updateForm("mobile", event.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {isAdmin && assignmentOptions && (
            <div className="grid grid-cols-1 gap-5">
              {assignmentFields.map((field) => (
                <SearchableMultiSelect
                  key={field.key}
                  fieldKey={field.key}
                  label={field.label}
                  description={field.description}
                  icon={field.icon}
                  options={assignmentOptions[field.key]}
                  values={formData[field.key] || []}
                  disabled={isViewMode}
                  open={openAssignmentKey === field.key}
                  onOpenChange={(open) =>
                    setOpenAssignmentKey(open ? field.key : null)
                  }
                  onChange={(values) => updateForm(field.key, values)}
                />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <ShieldCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Access Control
              </h3>
            </div>

            <div className="space-y-3">
              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Allow user to log in
                  </p>
                </div>

                <input
                  type="checkbox"
                  disabled={isViewMode}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
                  checked={formData.active}
                  onChange={(event) =>
                    updateForm("active", event.target.checked)
                  }
                />
              </label>

              <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Locked
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Block all access
                  </p>
                </div>

                <input
                  type="checkbox"
                  disabled={isViewMode}
                  className="h-5 w-5 rounded-md border-slate-300 accent-red-500 disabled:cursor-not-allowed"
                  checked={formData.locked}
                  onChange={(event) =>
                    updateForm("locked", event.target.checked)
                  }
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
            <div className="mb-4 flex items-center gap-2 text-blue-700/70">
              <AlertCircle size={18} />
              <h3 className="text-[11px] font-black uppercase tracking-widest">
                Security Log
              </h3>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-white p-3">
              <span className="text-[10px] font-bold uppercase text-slate-500">
                Failed Logins
              </span>
              <span className="text-lg">{formData.failedLoginAttempts}</span>
            </div>

            <p className="mt-3 text-[10px] leading-relaxed text-blue-700/70 italic">
              * This count will reset automatically upon a successful
              administrative password reset.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}

function SearchableMultiSelect({
  label,
  description,
  icon,
  options,
  values,
  disabled,
  open,
  onOpenChange,
  onChange,
}: {
  fieldKey: UserAssignmentKey;
  label: string;
  description: string;
  icon: React.ReactNode;
  options: IamSelectOption[];
  values: string[];
  disabled?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChange: (values: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setSearch("");
        onOpenChange(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onOpenChange]);

  const selectedOptions = options.filter((option) =>
    values.includes(option.value),
  );

  const filteredOptions = options.filter((option) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      option.label.toLowerCase().includes(query) ||
      option.value.toLowerCase().includes(query) ||
      option.meta?.toLowerCase().includes(query)
    );
  });

  const toggleValue = (value: string) => {
    const option = options.find((item) => item.value === value);
    if (disabled || option?.disabled) return;

    if (values.includes(value)) {
      onChange(values.filter((item) => item !== value));
      return;
    }

    onChange([...values, value]);
  };

  const removeValue = (value: string) => {
    if (disabled) return;

    onChange(values.filter((item) => item !== value));
  };

  return (
    <div
      ref={dropdownRef}
      className="relative overflow-visible rounded-2xl border border-slate-100 bg-white p-5 shadow-sm shadow-slate-100/50"
    >
      <div className="mb-4 flex items-start justify-between gap-4">
         <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                {icon}
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  {label}
                </h3>
                <p className="text-xs text-slate-500">
                  {description}
                </p>
              </div>
            </div>

        <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[10px] font-black text-slate-500">
          {values.length} selected
        </span>
      </div>

      {selectedOptions.length > 0 ? (
        <div className="mb-4 flex flex-wrap gap-2">
          {selectedOptions.map((option) => (
            <span
              key={option.value}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700"
            >
              {option.label}

              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeValue(option.value)}
                  className="rounded-full text-blue-500 transition-colors hover:text-blue-800"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      ) : (
        <p className="mb-4 text-xs font-bold text-slate-400">
          No {label.toLowerCase()} assigned yet
        </p>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => { if (open) setSearch(""); onOpenChange(!open); }}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-700 transition-all hover:border-accent-blue disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
      >
        Search and assign {label}

        <ChevronDown
          size={16}
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && !disabled && (
        <div className="absolute left-5 right-5 top-[calc(100%-14px)] z-40 rounded-2xl border border-slate-100 bg-white p-3 shadow-2xl shadow-slate-300/70">
          <div className="relative mb-3">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              size={16}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${label.toLowerCase()}...`}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => {
                const selected = values.includes(option.value);

                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={option.disabled}
                    onClick={() => toggleValue(option.value)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {option.label}
                      </p>

                      {option.meta && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          {option.meta}
                        </p>
                      )}
                    </div>

                    <span
                      className={`h-5 w-5 rounded-md border ${
                        selected
                          ? "border-accent-blue bg-accent-blue"
                          : "border-slate-200 bg-white"
                      }`}
                    />
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-6 text-center text-xs font-medium text-slate-400">
                No options found.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}