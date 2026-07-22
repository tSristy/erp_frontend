"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Save, Settings2, Undo2, Landmark } from "lucide-react";
import {
  createAccount,
  updateAccount,
  getAccountById,
} from "@/services/finance/account-service";
import type { AccountRecord } from "@/types/finance/account";

const simpleInputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

function ManageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "create";
  const id = searchParams.get("id");
  const isView = mode === "view";

  const [formData, setFormData] = useState<AccountRecord>({
    code: "",
    name: "",
    accountType: "ASSET",
    allowPosting: true,
    active: true,
  });

  const [loading, setLoading] = useState(mode === "edit" || mode === "view");

  useEffect(() => {
    async function fetchRecord() {
      if ((mode === "edit" || mode === "view") && id) {
        try {
          const record = await getAccountById(id);
          setFormData({
            ...record,
            // Ensure boolean values are correctly mapped if they come as null/undefined
            allowPosting: record.allowPosting ?? true,
            active: record.active ?? true,
          });
        } catch (error) {
          console.error("Failed to fetch account record:", error);
        } finally {
          setLoading(false);
        }
      }
    }
    fetchRecord();
  }, [id, mode]);

  const titlePrefix = mode === "edit" ? "Edit" : mode === "view" ? "View" : "Create New";

  const saveRecord = async () => {
    if (isView) return;
    try {
      if (mode === "edit" && id) {
        await updateAccount(id, formData);
      } else {
        await createAccount(formData);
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

  if (loading) {
    return <div className="p-10 text-sm text-slate-400">Loading record...</div>;
  }

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {titlePrefix} Account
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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} /> Discard
          </button>
          {!isView && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} /> Save now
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
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Account Details
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Account Code</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="Leave blank to auto-generate"
                  value={formData.code}
                  onChange={(event) => setFormData({ ...formData, code: event.target.value })}
                />
                <p className="mt-1 ml-1 text-[10px] text-slate-400">
                  Asset: 10000-19999, Liability: 20000-29999, Equity: 30000-39999, Income: 40000-49999, Expense: 50000-59999
                </p>
              </div>
              <div>
                <label className={labelClasses}>Account Name</label>
                <input
                  disabled={isView}
                  className={simpleInputClasses}
                  placeholder="Cash on Hand"
                  value={formData.name}
                  onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                  required
                />
              </div>
              <div>
                <label className={labelClasses}>Account Type</label>
                <select
                  disabled={isView}
                  className={simpleInputClasses}
                  value={formData.accountType || "ASSET"}
                  onChange={(event) => setFormData({ ...formData, accountType: event.target.value as any })}
                  required
                >
                  <option value="ASSET">Asset</option>
                  <option value="LIABILITY">Liability</option>
                  <option value="EQUITY">Equity</option>
                  <option value="INCOME">Income</option>
                  <option value="EXPENSE">Expense</option>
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
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Allow Posting
                  </p>
                </div>
                <input
                  disabled={isView}
                  type="checkbox"
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                  checked={formData.allowPosting}
                  onChange={(event) => setFormData({ ...formData, allowPosting: event.target.checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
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
              <Landmark size={18} className="text-accent-blue" />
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

export default function ManagePage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-slate-400">Loading form...</div>}>
      <ManageContent />
    </Suspense>
  );
}
