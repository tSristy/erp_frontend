"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type { FinanceFormMode, FinanceSelectOption, StatementSetupAccountFormData, StatementSetupFormData } from "@/types/finance/finance";
import { createStatementSetupAccountRow, emptyStatementSetupFormData, financeSelectOptions, fetchStatementSetupById, createStatementSetup, updateStatementSetup } from "@/services/finance/finance-service";

type StatementSetupFormProps = {
  mode?: FinanceFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

import { api } from "@/utils/api.service";

export default function StatementSetupForm({ mode = "create", id = null }: StatementSetupFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [loading, setLoading] = useState(true);
  const [initialData, setInitialData] = useState<StatementSetupFormData>({ ...emptyStatementSetupFormData, accounts: [createStatementSetupAccountRow(1)] });
  const [accountOptions, setAccountOptions] = useState<FinanceSelectOption[]>([]);

  React.useEffect(() => {
    async function load() {
      try {
        const { data: accounts } = await api.get('/api/v1/finance/accounts');
        setAccountOptions(accounts.map((a: any) => ({ value: String(a.id), label: `${a.code} - ${a.name}`, meta: a.accountType })));

        if (mode !== "create" && id) {
          const data = await fetchStatementSetupById(id);
          if (!data.accounts || data.accounts.length === 0) {
            data.accounts = [createStatementSetupAccountRow(1)];
          }
          setInitialData(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Statement Setup";
    if (isEditMode) return "Edit Statement Setup";
    return "Create New Statement Setup";
  }, [isEditMode, isViewMode]);

  if (loading) return <div className="p-8 text-slate-500">Loading...</div>;

  return (
    <StatementSetupManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialData}
      accountOptions={accountOptions}
    />
  );
}

function StatementSetupManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
  accountOptions,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: StatementSetupFormData;
  accountOptions: FinanceSelectOption[];
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<StatementSetupFormData>(initialFormData);

  const updateForm = <K extends keyof StatementSetupFormData>(key: K, value: StatementSetupFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateAccount = <K extends keyof StatementSetupAccountFormData>(
    index: number,
    key: K,
    value: StatementSetupAccountFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      accounts: previous.accounts.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)),
    }));
  };

  const addAccountRow = () => {
    setFormData((previous) => ({
      ...previous,
      accounts: [...previous.accounts, createStatementSetupAccountRow(previous.accounts.length + 1)],
    }));
  };

  const removeAccountRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      accounts: previous.accounts.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      if (isEditMode && id) {
        await updateStatementSetup(id, formData);
      } else {
        await createStatementSetup(formData);
      }
      router.push("/settings/statementsetup");
    } catch (error) {
      console.error("Failed to save statement setup", error);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Finance Management · Statement Setup</p>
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
                <FileSpreadsheet size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Statement Information</h3>
                <p className="text-xs text-slate-500">Set report line, calculation and display rules.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className={labelClasses}>Serial No *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.serialNo ?? ""}
                  onChange={(event) => updateForm("serialNo", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Parent Serial No</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.parentSerialNo ?? ""}
                  onChange={(event) => updateForm("parentSerialNo", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Level No *</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.levelNo ?? ""}
                  onChange={(event) => updateForm("levelNo", event.target.value)}
                />
              </div>

              <SelectField
                label="Report Type *"
                disabled={isViewMode}
                value={formData.reportType ?? ""}
                onChange={(value) => updateForm("reportType", value)}
                options={financeSelectOptions.reportTypes}
                placeholder="Select Report Type"
              />

              <SelectField
                label="Calculation Type *"
                disabled={isViewMode}
                value={formData.calculationType ?? ""}
                onChange={(value) => updateForm("calculationType", value)}
                options={financeSelectOptions.calculationTypes}
                placeholder="Select Calculation Type"
              />

              <SelectField
                label="Balance Type *"
                disabled={isViewMode}
                value={formData.balanceType ?? ""}
                onChange={(value) => updateForm("balanceType", value)}
                options={financeSelectOptions.balanceTypes}
                placeholder="Select Balance Type"
              />

              <div className="md:col-span-3">
                <label className={labelClasses}>Particulars *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Current Assets"
                  value={formData.particulars ?? ""}
                  onChange={(event) => updateForm("particulars", event.target.value)}
                />
              </div>

              <div className="md:col-span-3">
                <label className={labelClasses}>Formula</label>
                <textarea
                  disabled={isViewMode}
                  rows={3}
                  className={`${inputClasses} resize-none`}
                  placeholder="110 + 120 - 130"
                  value={formData.formula ?? ""}
                  onChange={(event) => updateForm("formula", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <FileSpreadsheet size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Statement Accounts</h3>
                  <p className="text-xs text-slate-500">StatementSetupAccount rows are managed inside this setup.</p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addAccountRow}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Add Account
                </button>
              )}
            </div>

            <div className="space-y-3">
              {formData.accounts.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-11">
                    <SelectField
                      label="Account"
                      disabled={isViewMode}
                      value={row.account ?? ""}
                      onChange={(value) => updateAccount(index, "account", value)}
                      searchable
                      options={accountOptions}
                      placeholder="Select Account"
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && formData.accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeAccountRow(index)}
                        className="erp-delete-icon-button"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <FileSpreadsheet size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Statement Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Statement setup controls the report line layout and account mapping.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Display Flags</h3>
            <div className="space-y-4">
              <FlagCheckbox label="Bold" value={formData.bold} disabled={isViewMode} onChange={(value) => updateForm("bold", value)} />
              <FlagCheckbox label="Visible" value={formData.visible} disabled={isViewMode} onChange={(value) => updateForm("visible", value)} />
              <FlagCheckbox label="Bottom Line" value={formData.bottomLine} disabled={isViewMode} onChange={(value) => updateForm("bottomLine", value)} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">Account Summary</h3>
            <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-900">
              {formData.accounts.length} mapped account{formData.accounts.length === 1 ? "" : "s"}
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

  searchable,
}: {
  label: string;
  value: string;
  options: FinanceSelectOption[];
  disabled: boolean;
  onChange: (value: string) => void;
  placeholder: string;
  searchable?: boolean;
}) {
  return (
    <div>
      <label className={labelClasses}>{label}</label>
      {searchable ? (
        <SearchableSelect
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
        </SearchableSelect>
      ) : (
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
      )}
    </div>
  );
}

function FlagCheckbox({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        disabled={disabled}
        checked={value}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
      />
      <span>{label}</span>
    </label>
  );
}
