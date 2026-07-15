"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Save, Undo2 } from "lucide-react";
import type { AccountFormData, FinanceFormMode, FinanceSelectOption } from "@/types/finance/finance";
import { emptyAccountFormData, financeSelectOptions, findAccountFormData } from "@/services/finance/finance-service";

type AccountFormProps = {
  mode?: FinanceFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function AccountForm({ mode = "create", id = null }: AccountFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Account";
    if (isEditMode) return "Edit Account";
    return "Create New Account";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyAccountFormData } : findAccountFormData(id)),
    [id, mode],
  );

  return (
    <AccountManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function AccountManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: AccountFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<AccountFormData>(initialFormData);

  const updateForm = <K extends keyof AccountFormData>(key: K, value: AccountFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating account:" : "Creating account:", { id, ...formData });
    router.push("/finance/account");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Finance Management · Chart of Accounts</p>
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
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Landmark size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Account Information</h3>
                <p className="text-xs text-slate-500">Set account code, name, type and hierarchy.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Code *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="1000"
                  value={formData.code}
                  onChange={(event) => updateForm("code", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Cash in Hand"
                  value={formData.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                />
              </div>

              <SelectField
                label="Account Type *"
                disabled={isViewMode}
                value={formData.accountType}
                onChange={(value) => updateForm("accountType", value)}
                options={financeSelectOptions.accountTypes}
                placeholder="Select Account Type"
              />

              <SelectField
                label="Parent Account"
                disabled={isViewMode}
                value={formData.parent}
                onChange={(value) => updateForm("parent", value)}
                options={financeSelectOptions.parentAccounts}
                placeholder="Select Parent Account"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Landmark size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Account Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Account is used for journal posting, balances and statement mapping.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Account Flags</h3>
            <div className="space-y-4">
              <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.allowPosting}
                  onChange={(event) => updateForm("allowPosting", event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
                />
                <span>
                  Allow Posting
                  <span className="block text-xs font-normal text-slate-500">Enable direct journal posting for this account.</span>
                </span>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  checked={formData.active}
                  onChange={(event) => updateForm("active", event.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
                />
                <span>
                  Active
                  <span className="block text-xs font-normal text-slate-500">Show this account in financial transactions.</span>
                </span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({
  label,
  value,
  options,
  disabled,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  options: FinanceSelectOption[];
  disabled: boolean;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <select
        disabled={disabled}
        className={inputClasses}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value || option.label} value={option.value}>
            {option.label}{option.meta ? ` · ${option.meta}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}
