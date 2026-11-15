"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Landmark, Save, Undo2, Settings2 } from "lucide-react";
import { createAccount, updateAccount, getAccountById, fetchAccounts } from "@/services/finance/account-service";
import type { AccountFormData } from "@/types/finance/account";
import type { FinanceFormMode, FinanceSelectOption } from "@/types/finance/finance";
import { financeSelectOptions } from "@/services/finance/finance-service";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function AccountForm({ mode = "create", id }: { mode?: FinanceFormMode; id?: string; }) {
  const router = useRouter();
  const isView = mode === "view";
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(isView || isEdit);
  const [accountOptions, setAccountOptions] = useState<FinanceSelectOption[]>([]);
  const [formData, setFormData] = useState<AccountFormData>({
    code: "",
    name: "",
    accountType: "ASSET",
    allowPosting: true,
    active: true,
    businessPartnerRequired: false,
    costCenterRequired: false,
    projectRequired: false,
    internalOrderRequired: false,
    lcRequired: false,
    loanRequired: false,
  });

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  useEffect(() => {
    async function loadData() {
      if (id && (isView || isEdit)) {
        try {
          const data = await getAccountById(id);
          setFormData({
            ...data,
            parentId: data.parent?.id, // map backend nested parent object to parentId
          });
        } catch (error) {
          console.error("Failed to load account:", error);
        } finally {
          setLoading(false);
        }
      }
    }
    loadData();

    async function loadAccounts() {
      try {
        const { data } = await fetchAccounts({ limit: 2000 });

        // Build tree
        const map = new Map<number, any>();
        const roots: any[] = [];

        data.forEach((acc: any) => {
          map.set(acc.id, { ...acc, children: [] });
        });

        data.forEach((acc: any) => {
          const node = map.get(acc.id);
          const parentId = acc.parent?.id || acc.parentId;
          if (parentId && map.has(parentId)) {
            map.get(parentId).children.push(node);
          } else {
            roots.push(node);
          }
        });

        // Flatten tree for select
        const options: FinanceSelectOption[] = [];

        function traverse(node: any, level: number, isDisabled: boolean = false) {
          const prefix = level > 0 ? "\u00A0\u00A0\u00A0\u00A0".repeat(level) + "└─ " : "";
          // Disable if the account is the current one (to prevent cyclical parents) or if its parent is disabled
          const disableNode = isDisabled || (id && String(node.id) === String(id));

          options.push({
            value: String(node.id),
            label: prefix + node.code + " - " + node.name,
            meta: node.accountType,
            disabled: disableNode
          } as any);
          node.children.forEach((child: any) => traverse(child, level + 1, disableNode as boolean));
        }

        roots.forEach(root => traverse(root, 0));

        setAccountOptions(options);
      } catch (e) {
        console.error("Failed to load parent accounts:", e);
      }
    }
    loadAccounts();

  }, [id, isView, isEdit]);

  const saveRecord = async () => {
    if (isView) return;
    try {
      // Map parentId back to nested object if backend requires it
      const payload: any = { ...formData };
      if (payload.parentId) {
        payload.parent = { id: payload.parentId };
      } else {
        payload.parent = null;
      }
      delete payload.parentId;

      if (mode === "edit" && id) {
        await updateAccount(id, payload);
      } else {
        await createAccount(payload);
      }
      router.push("/finance/account");
    } catch (error) {
      console.error("Error saving account:", error);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  if (loading) return <div className="p-10 text-slate-500">Loading...</div>;

  return (
    <div className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{titlePrefix} Account</h1>
          <p className="text-xs font-medium text-slate-500">Finance Management · Chart of Accounts</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} /> {isView ? "Back" : "Discard"}
          </button>
          {!isView && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
            >
              <Save size={16} /> {isEdit ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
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
                <label className={labelClasses}>Code</label>
                <input
                  type="text"
                  disabled={isView || isEdit}
                  required={!isEdit}
                  className={simpleInputClasses}
                  placeholder="Auto-generated if left blank"
                  value={formData.code || ""}
                  onChange={(event) => setFormData({ ...formData, code: event.target.value })}
                />
              </div>

              <div>
                <label className={labelClasses}>Name *</label>
                <input
                  type="text"
                  disabled={isView}
                  required
                  className={simpleInputClasses}
                  placeholder="Cash in Hand"
                  value={formData.name || ""}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                />
              </div>

              <SelectField
                label="Account Type *"
                disabled={isView || isEdit}
                value={formData.accountType || ""}
                onChange={(value) => setFormData({ ...formData, accountType: value as any })}
                options={financeSelectOptions.accountTypes}
                placeholder="Select Account Type"
              />

              <SelectField
                label="Parent Account"
                disabled={isView}
                value={formData.parentId ? String(formData.parentId) : ""}
                onChange={(value) => setFormData({ ...formData, parentId: value ? Number(value) : undefined })}
                searchable
                options={accountOptions}
                placeholder="Select Parent Account"
              />
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Settings2 size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Account Flags</h3>
            </div>
            <div className="space-y-4">
              <CheckboxField
                label="Allow Posting"
                description="Enable direct journal posting for this account."
                disabled={isView}
                checked={formData.allowPosting}
                onChange={(checked) => setFormData({ ...formData, allowPosting: checked })}
              />
              <CheckboxField
                label="Active"
                description="Show this account in financial transactions."
                disabled={isView}
                checked={formData.active}
                onChange={(checked) => setFormData({ ...formData, active: checked })}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Landmark size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Dimension Rules</h3>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-slate-500">
              Mandatory dimensions when posting journals to this account.
            </p>
            <div className="space-y-4">
              <CheckboxField
                label="Business Partner"
                description="Require Customer/Vendor tag."
                disabled={isView}
                checked={formData.businessPartnerRequired}
                onChange={(checked) => setFormData({ ...formData, businessPartnerRequired: checked })}
              />
              <CheckboxField
                label="Cost Center"
                description="Require Cost Center tag."
                disabled={isView}
                checked={formData.costCenterRequired}
                onChange={(checked) => setFormData({ ...formData, costCenterRequired: checked })}
              />
              <CheckboxField
                label="Project"
                description="Require Project tag."
                disabled={isView}
                checked={formData.projectRequired}
                onChange={(checked) => setFormData({ ...formData, projectRequired: checked })}
              />
              <CheckboxField
                label="Internal Order"
                description="Require Internal Order tag."
                disabled={isView}
                checked={formData.internalOrderRequired}
                onChange={(checked) => setFormData({ ...formData, internalOrderRequired: checked })}
              />
              <CheckboxField
                label="Letter of Credit"
                description="Require L/C tag."
                disabled={isView}
                checked={formData.lcRequired}
                onChange={(checked) => setFormData({ ...formData, lcRequired: checked })}
              />
              <CheckboxField
                label="Loan"
                description="Require Loan tag."
                disabled={isView}
                checked={formData.loanRequired}
                onChange={(checked) => setFormData({ ...formData, loanRequired: checked })}
              />
            </div>
          </div>
        </div>
      </form>
    </div>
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
          className={simpleInputClasses}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((option: any) => (
            <option key={option.value || option.label} value={option.value} disabled={option.disabled}>
              {option.label}{option.meta ? ` · ${option.meta}` : ""}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          disabled={disabled}
          className={simpleInputClasses}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((option: any) => (
            <option key={option.value || option.label} value={option.value} disabled={option.disabled}>
              {option.label}{option.meta ? ` · ${option.meta}` : ""}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function CheckboxField({
  label,
  description,
  disabled,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  disabled: boolean;
  checked?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 rounded-xl border border-slate-100 p-4 text-sm font-medium text-slate-700">
      <input
        type="checkbox"
        disabled={disabled}
        checked={checked || false}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-accent-blue focus:ring-accent-blue"
      />
      <span>
        {label}
        <span className="block text-xs font-normal text-slate-500">{description}</span>
      </span>
    </label>
  );
}
