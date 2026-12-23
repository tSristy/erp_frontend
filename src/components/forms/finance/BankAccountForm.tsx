"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Settings2, Undo2, Library, Landmark } from "lucide-react";
import { createBankAccount, updateBankAccount, getBankAccountById, fetchBankAccounts } from "@/services/finance/bank-account-service";
import { fetchAccounts } from "@/services/finance/account-service";
import type { BankAccountRecord } from "@/types/finance/bank-account";
import type { AccountRecord } from "@/types/finance/account";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";
import type { FinanceFormMode } from "@/types/finance/finance";

export default function BankAccountForm({ mode = "create", id }: { mode?: FinanceFormMode; id?: string; }) {
  const router = useRouter();
  const isView = mode === "view";

  const [formData, setFormData] = useState<BankAccountRecord>({
    accountName: "",
    bankName: "",
    branchName: "",
    accountNumber: "",
    routingNumber: "",
    currencyCode: "USD",
    active: true,
  });

  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [mappedAccountOwners, setMappedAccountOwners] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(mode === "edit" || mode === "view");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [accountsRes, bankAccountsRes] = await Promise.all([
          fetchAccounts({ page: 1, limit: 500 }),
          fetchBankAccounts({ page: 1, limit: 500 }).catch(() => ({ data: [] as BankAccountRecord[], total: 0 })),
        ]);
        setAccounts(accountsRes.data);

        const currentIdNum = id ? Number(id) : null;
        const ownerMap: Record<number, string> = {};
        for (const ba of bankAccountsRes.data) {
          if (ba.account?.id && (currentIdNum === null || Number(ba.id) !== currentIdNum)) {
            ownerMap[Number(ba.account.id)] = ba.accountName || `Bank Account #${ba.id}`;
          }
        }
        setMappedAccountOwners(ownerMap);

        if ((mode === "edit" || mode === "view") && id) {
          const record = await getBankAccountById(id);
          setFormData({
            ...record,
            active: record.active ?? true,
          });
        }
      } catch (error) {
        console.error("Failed to fetch initial data:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to load bank account.",
        );
      } finally {
        setLoading(false);
      }
    }
    loadInitialData();
  }, [id, mode]);

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  const saveRecord = async () => {
    if (isView || saving) return;

    const selectedAccountId = formData.account?.id ? Number(formData.account.id) : null;
    if (selectedAccountId && mappedAccountOwners[selectedAccountId]) {
      setErrorMessage(
        `GL Account "${formData.account?.name || selectedAccountId}" is already mapped to "${mappedAccountOwners[selectedAccountId]}". Create or select a separate GL account head for this bank account.`,
      );
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      if (mode === "edit" && id) {
        await updateBankAccount(id, formData);
      } else {
        await createBankAccount(formData);
      }

      router.push("/finance/bank-account");
      router.refresh();
    } catch (error) {
      console.error("Error saving bank account:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save bank account.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  if (loading) {
    return <div className="p-10 text-sm text-slate-400">Loading record...</div>;
  }

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {titlePrefix} Bank Account
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Finance Management
            </p>
          </div>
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
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Save size={16} /> {saving ? "Saving..." : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Library size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Bank Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClasses}>Account Name</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="Main Operating Account"
                  value={formData.accountName}
                  onChange={(event) => setFormData({ ...formData, accountName: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className={labelClasses}>Bank Name</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="Chase Bank"
                  value={formData.bankName}
                  onChange={(event) => setFormData({ ...formData, bankName: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className={labelClasses}>Branch Name</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="Downtown Branch"
                  value={formData.branchName || ""}
                  onChange={(event) => setFormData({ ...formData, branchName: event.target.value })}
                />
              </div>
              <div>
                <label className={labelClasses}>Account Number</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="XXXXXXXX1234"
                  value={formData.accountNumber}
                  onChange={(event) => setFormData({ ...formData, accountNumber: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className={labelClasses}>Routing Number</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="123456789"
                  value={formData.routingNumber || ""}
                  onChange={(event) => setFormData({ ...formData, routingNumber: event.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                <Landmark size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                General Ledger Mapping
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className={labelClasses}>Map to GL Account</label>
                <SearchableSelect
                  disabled={isView}
                  className={simpleInputClasses}
                  value={formData.account?.id || ""}
                  onChange={(e) => {
                    const accId = e.target.value ? Number(e.target.value) : undefined;
                    const selectedAcc = accounts.find(a => a.id === accId);
                    setFormData({ ...formData, account: selectedAcc });
                  }}
                >
                  <option value="">-- Select GL Account --</option>
                  {accounts.map(acc => {
                    const owner = acc.id ? mappedAccountOwners[Number(acc.id)] : undefined;
                    return (
                      <option key={acc.id} value={acc.id} disabled={Boolean(owner)}>
                        {acc.name} ({acc.code}){owner ? ` — Already mapped to ${owner}` : ""}
                      </option>
                    );
                  })}
                </SearchableSelect>
                <p className="mt-1 ml-1 text-[10px] text-slate-400">
                  Select the Chart of Accounts ledger where transactions for this bank will be posted.
                </p>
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

            <div className="space-y-4">
              <div>
                <label className={labelClasses}>Currency Code</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="USD, EUR, BDT"
                  value={formData.currencyCode || ""}
                  onChange={(event) => setFormData({ ...formData, currencyCode: event.target.value })}
                  maxLength={3}
                />
              </div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active Account
                  </p>
                </div>
                <input
                  disabled={isView}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                  checked={formData.active}
                  onChange={(event) => setFormData({ ...formData, active: event.target.checked })}
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Library size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                System Info
              </h3>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Mode
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {mode.toUpperCase()}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Record ID
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-700">
                  {formData.id ? String(formData.id) : "New"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}


