"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState, useId } from "react";
import { useRouter } from "next/navigation";
import { BookOpenCheck, Plus, Save, Send, Trash2, Undo2 } from "lucide-react";
import { fetchAccounts } from "@/services/finance/account-service";
import { fetchCostCenters } from "@/services/finance/cost-center-service";
import { fetchProfitCenters } from "@/services/finance/profit-center-service";
import { fetchInternalOrders } from "@/services/finance/internal-order-service";
import type { AccountRecord } from "@/types/finance/account";
import type { CostCenterRecord } from "@/types/finance/cost-center";
import type { ProfitCenterRecord } from "@/types/finance/profit-center";
import type { InternalOrderData } from "@/types/finance/internal-order";
import type { FinanceFormMode, FinanceSelectOption } from "@/types/finance/finance";
import type { JournalEntryFormData, JournalEntryLineFormData } from "@/types/finance/journal";
import { createJournalEntryLineRow, emptyJournalEntryFormData, financeSelectOptions } from "@/services/finance/finance-service";
import { buildJournalEntryPayload, createJournalEntry, getJournalEntryById, postJournalEntry, updateJournalEntry } from "@/services/finance/journal-entry-service";

type JournalEntryFormProps = {
  mode?: FinanceFormMode;
  id?: string | null;
};

type JournalEntrySelectOptions = {
  accounts: FinanceSelectOption[];
  costCenters: FinanceSelectOption[];
  profitCenters: FinanceSelectOption[];
  branches: FinanceSelectOption[];
  businessPartners: FinanceSelectOption[];
  projects: FinanceSelectOption[];
  internalOrders: FinanceSelectOption[];
  lettersOfCredit: FinanceSelectOption[];
  loans: FinanceSelectOption[];
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const defaultJournalEntryFormData = (): JournalEntryFormData => ({
  ...emptyJournalEntryFormData,
  postingDate: getTodayDateString(),
  lines: [createJournalEntryLineRow(1)],
});

export default function JournalEntryForm({
  mode = "create",
  id = null,
}: JournalEntryFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Journal Entry";
    if (isEditMode) return "Edit Journal Entry";
    return "Create New Journal Entry";
  }, [isEditMode, isViewMode]);

  return (
    <JournalEntryManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function JournalEntryManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<JournalEntryFormData>(
    defaultJournalEntryFormData,
  );
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [posting, setPosting] = useState(false);
  const [loadedStatus, setLoadedStatus] = useState<string>("DRAFT");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectOptions, setSelectOptions] =
    useState<JournalEntrySelectOptions>({
      accounts: financeSelectOptions.accounts,
      costCenters: financeSelectOptions.costCenters,
      profitCenters: financeSelectOptions.profitCenters,
      branches: financeSelectOptions.branches,
      businessPartners: financeSelectOptions.businessPartners || [],
      projects: financeSelectOptions.projects || [],
      internalOrders: financeSelectOptions.internalOrders || [],
      lettersOfCredit: financeSelectOptions.lettersOfCredit || [],
      loans: financeSelectOptions.loans || [],
    });
  const [rawAccounts, setRawAccounts] = useState<AccountRecord[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadSelectOptions() {
      try {
        const [accountResult, costCenterResult, profitCenterResult, internalOrderResult] =
          await Promise.allSettled([
            fetchAccounts({ page: 1, limit: 500 }),
            fetchCostCenters({ page: 1, limit: 500 }),
            fetchProfitCenters({ page: 1, limit: 500 }),
            fetchInternalOrders({ page: 1, limit: 500 }),
          ]);

        if (cancelled) return;

        setSelectOptions((previous) => {
          const accounts: AccountRecord[] =
            accountResult.status === "fulfilled"
              ? accountResult.value.data
              : [];
          setRawAccounts(accounts);

          // Build hierarchy
          const accMap = new Map<number, any>();
          const accRoots: any[] = [];

          accounts.forEach((acc: any) => {
            accMap.set(acc.id, { ...acc, children: [] });
          });

          accounts.forEach((acc: any) => {
            const node = accMap.get(acc.id);
            const parentId = acc.parent?.id || acc.parentId;
            if (parentId && accMap.has(parentId)) {
              accMap.get(parentId).children.push(node);
            } else {
              accRoots.push(node);
            }
          });

          const accountHierarchicalOptions: any[] = [];
          function traverse(node: any, level: number) {
            const prefix = level > 0 ? "\u00A0\u00A0\u00A0\u00A0".repeat(level) + "└─ " : "";
            accountHierarchicalOptions.push({
              value: String(node.id),
              label: prefix + node.code + " - " + node.name,
              meta: node.accountType,
              disabled: !node.allowPosting
            });
            if (node.children) {
              node.children.forEach((child: any) => traverse(child, level + 1));
            }
          }
          accRoots.forEach(root => traverse(root, 0));

          const costCenters: CostCenterRecord[] =
            costCenterResult.status === "fulfilled"
              ? costCenterResult.value.data
              : [];

          const profitCenters: ProfitCenterRecord[] =
            profitCenterResult.status === "fulfilled"
              ? profitCenterResult.value.data
              : [];

          const internalOrders: InternalOrderData[] =
            internalOrderResult.status === "fulfilled"
              ? internalOrderResult.value.data
              : [];

          return {
            ...previous,
            accounts: accountHierarchicalOptions.length
              ? accountHierarchicalOptions
              : previous.accounts,

            costCenters: costCenters.length
              ? costCenters
                .filter((costCenter: CostCenterRecord) => costCenter.id)
                .map((costCenter: CostCenterRecord) => ({
                  value: String(costCenter.id),
                  label: costCenter.name,
                  meta: costCenter.code,
                }))
              : previous.costCenters,

            profitCenters: profitCenters.length
              ? profitCenters
                .filter((profitCenter: ProfitCenterRecord) => profitCenter.id)
                .map((profitCenter: ProfitCenterRecord) => ({
                  value: String(profitCenter.id),
                  label: profitCenter.name,
                  meta: profitCenter.code,
                }))
              : previous.profitCenters,

            internalOrders: internalOrders.length
              ? internalOrders
                .filter((io: InternalOrderData) => io.id)
                .map((io: InternalOrderData) => {
                  const available =
                    io.availableBudget !== undefined
                      ? Number(io.availableBudget)
                      : Number(io.budget || 0) - Number(io.utilizedAmount || 0);
                  return {
                    value: String(io.id),
                    label: `${io.code} - ${io.description || io.name || ""}`,
                    meta: `Avail: $${available.toFixed(2)}`,
                    disabled: io.active === false,
                  };
                })
              : previous.internalOrders,
          };
        });
      } catch (error) {
        console.error("Failed to load journal entry dropdown data:", error);
      }
    }

    loadSelectOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadJournalEntry() {
      if (!id || (!isEditMode && !isViewMode)) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getJournalEntryById(id);

        if (!cancelled) {
          setLoadedStatus(String(record.status || "DRAFT").toUpperCase());
          setFormData({
            ...record,
            lines: record.lines.length
              ? record.lines
              : [createJournalEntryLineRow(1)],
          });
        }
      } catch (error) {
        console.error("Failed to load journal entry:", error);

        if (!cancelled) {
          setErrorMessage("Failed to load journal entry. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadJournalEntry();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const totalDebit = formData.lines.reduce(
    (total, row) => total + (Number(row.debit) || 0),
    0,
  );
  const totalCredit = formData.lines.reduce(
    (total, row) => total + (Number(row.credit) || 0),
    0,
  );
  const difference = totalDebit - totalCredit;

  const updateForm = <K extends keyof JournalEntryFormData>(
    key: K,
    value: JournalEntryFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateLine = <K extends keyof JournalEntryLineFormData>(
    index: number,
    key: K,
    value: JournalEntryLineFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      lines: previous.lines.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const addLineRow = () => {
    setFormData((previous) => ({
      ...previous,
      lines: [
        ...previous.lines,
        createJournalEntryLineRow(previous.lines.length + 1),
      ],
    }));
  };

  const removeLineRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      lines: previous.lines.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    if (!formData.lines || formData.lines.length === 0) {
      setErrorMessage("At least one journal line item is required.");
      return;
    }

    for (let i = 0; i < formData.lines.length; i += 1) {
      const line = formData.lines[i];
      const debit = Number(line.debit) || 0;
      const credit = Number(line.credit) || 0;
      if (!String(line.account || "").trim()) {
        setErrorMessage(`Please select an account for journal line ${i + 1}.`);
        return;
      }
      if (debit < 0 || credit < 0) {
        setErrorMessage(`Debit and credit amounts cannot be negative on journal line ${i + 1}.`);
        return;
      }
      if (debit === 0 && credit === 0) {
        setErrorMessage(`Journal line ${i + 1} must have a non-zero debit or credit amount.`);
        return;
      }
    }

    if (totalDebit <= 0 || totalCredit <= 0) {
      setErrorMessage("Total debit and credit must be greater than zero.");
      return;
    }

    if (Math.abs(totalDebit - totalCredit) > 0.001) {
      setErrorMessage(
        `Journal entry is unbalanced. Debit: ${totalDebit.toFixed(2)}, Credit: ${totalCredit.toFixed(2)}.`,
      );
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildJournalEntryPayload({
        ...formData,
        totalDebit: totalDebit.toFixed(2),
        totalCredit: totalCredit.toFixed(2),
      });

      if (isEditMode && id) {
        await updateJournalEntry(id, payload);
      } else {
        await createJournalEntry(payload);
      }

      router.push("/finance/journal-voucher");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode
          ? "Failed to update journal entry:"
          : "Failed to create journal entry:",
        error,
      );

      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update journal entry. Please try again."
            : "Failed to create journal entry. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const isPersistedDraft = loadedStatus === "DRAFT";
  const canPost = Boolean(id && (isEditMode || isViewMode) && isPersistedDraft);
  const canSave = !isViewMode && (!isEditMode || isPersistedDraft);

  const handlePostJournal = async () => {
    if (!id || !isPersistedDraft) return;
    const label = formData.journalNo || `#${id}`;
    if (
      !confirm(
        `Post journal entry ${label}? This will update general ledger balances and lock the voucher from editing.`,
      )
    ) {
      return;
    }

    try {
      setPosting(true);
      setErrorMessage("");
      await postJournalEntry(id);
      router.push("/finance/journal-voucher");
      router.refresh();
    } catch (error) {
      console.error("Failed to post journal entry:", error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to post journal entry.",
      );
    } finally {
      setPosting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading journal entry...
          </div>
        </div>
      </div>
    );
  }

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
            Finance Management · Journal Entry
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

          {canPost && (
            <button
              type="button"
              onClick={() => void handlePostJournal()}
              disabled={saving || posting}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Send size={15} />
              {posting ? "Posting..." : "Post Journal"}
            </button>
          )}

          {canSave && (
            <button
              type="submit"
              disabled={saving || posting}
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

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <BookOpenCheck size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                  Journal Information
                </h3>
                <p className="text-xs text-slate-500">
                  Set posting date, reference and journal status.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <label className={labelClasses}>Journal No</label>
                <input
                  type="text"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  placeholder="JV-2026-0001"
                  value={formData.journalNo}
                  onChange={(event) =>
                    updateForm("journalNo", event.target.value)
                  }
                />
              </div>

              <div>
                <label className={labelClasses}>Posting Date *</label>
                <input
                  type="date"
                  disabled={isViewMode || saving}
                  required
                  className={inputClasses}
                  value={formData.postingDate}
                  onChange={(event) =>
                    updateForm("postingDate", event.target.value)
                  }
                />
              </div>

              <SelectField
                label="Status *"
                disabled={isViewMode || saving}
                value={formData.status}
                onChange={(value) => updateForm("status", value)}
                options={financeSelectOptions.journalStatuses}
                placeholder="Select Status"
              />

              <SelectField
                label="Reference Type"
                disabled={isViewMode || saving}
                value={formData.referenceType}
                onChange={(value) => updateForm("referenceType", value)}
                options={financeSelectOptions.referenceTypes}
                placeholder="Select Reference Type"
              />

              <div>
                <label className={labelClasses}>Reference ID</label>
                <input
                  type="number"
                  disabled={isViewMode || saving}
                  className={inputClasses}
                  value={formData.referenceId}
                  onChange={(event) =>
                    updateForm("referenceId", event.target.value)
                  }
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                  <BookOpenCheck size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                    Journal Entry Lines
                  </h3>
                  <p className="text-xs text-slate-500">
                    JournalEntryLine rows are managed inside this journal entry.
                  </p>
                </div>
              </div>

              {!isViewMode && (
                <button
                  type="button"
                  onClick={addLineRow}
                  disabled={saving}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
                >
                  <Plus size={15} />
                  Add Line
                </button>
              )}
            </div>

            <div className="space-y-4">
              {formData.lines.map((row, index) => {
                const selectedAccount = rawAccounts.find(
                  (account) => String(account.id) === String(row.account),
                );

                return (
                  <div
                    key={row.id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5"
                  >
                    <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Journal line {String(index + 1).padStart(2, "0")}
                        </p>
                        <p className="text-xs text-slate-500">
                          Assign the posting account, branch and debit or credit amount.
                        </p>
                      </div>

                      {!isViewMode && formData.lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLineRow(index)}
                          disabled={saving}
                          title="Delete line"
                          className="erp-delete-icon-button"
                        >
                          <Trash2 size={17} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <SearchableSelectField
                        label="Account"
                        disabled={isViewMode || saving}
                        value={String(row.account)}
                        onChange={(value) => updateLine(index, "account", value)}
                        options={selectOptions.accounts}
                        placeholder="Select Account"
                      />

                      <SelectField
                        label="Branch"
                        disabled={isViewMode || saving}
                        value={String(row.branch)}
                        onChange={(value) => updateLine(index, "branch", value)}
                        searchable
                        options={selectOptions.branches}
                        placeholder="Select Branch"
                      />
                    </div>

                    <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
                      <div>
                        <label className={labelClasses}>Debit</label>
                        <input
                          type="number"
                          disabled={isViewMode || saving}
                          className={inputClasses}
                          value={row.debit}
                          onChange={(event) =>
                            updateLine(index, "debit", event.target.value)
                          }
                        />
                      </div>

                      <div>
                        <label className={labelClasses}>Credit</label>
                        <input
                          type="number"
                          disabled={isViewMode || saving}
                          className={inputClasses}
                          value={row.credit}
                          onChange={(event) =>
                            updateLine(index, "credit", event.target.value)
                          }
                        />
                      </div>

                      <SelectField
                        label="Profit Center"
                        disabled={isViewMode || saving}
                        value={String(row.profitCenter)}
                        onChange={(value) =>
                          updateLine(index, "profitCenter", value)
                        }
                        searchable
                        options={selectOptions.profitCenters}
                        placeholder="Select Profit Center (Optional)"
                      />

                      <SelectField
                        label={selectedAccount?.internalOrderRequired ? "Internal Order *" : "Internal Order"}
                        disabled={isViewMode || saving}
                        value={String(row.internalOrder)}
                        onChange={(value) =>
                          updateLine(index, "internalOrder", value)
                        }
                        searchable
                        options={selectOptions.internalOrders}
                        placeholder={
                          selectedAccount?.internalOrderRequired
                            ? "Select Internal Order (Required)"
                            : "Select Internal Order (Optional)"
                        }
                      />
                    </div>

                    {(selectedAccount?.costCenterRequired ||
                      selectedAccount?.businessPartnerRequired ||
                      selectedAccount?.projectRequired ||
                      selectedAccount?.lcRequired ||
                      selectedAccount?.loanRequired) && (
                        <div className="mt-5 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 md:grid-cols-3">
                          {selectedAccount?.costCenterRequired && (
                            <SelectField
                              label="Cost Center *"
                              disabled={isViewMode || saving}
                              value={String(row.costCenter)}
                              onChange={(value) =>
                                updateLine(index, "costCenter", value)
                              }
                              searchable
                              options={selectOptions.costCenters}
                              placeholder="Select Cost Center"
                            />
                          )}

                          {selectedAccount?.businessPartnerRequired && (
                            <SelectField
                              label="Business Partner *"
                              disabled={isViewMode || saving}
                              value={String(row.businessPartner)}
                              onChange={(value) =>
                                updateLine(index, "businessPartner", value)
                              }
                              searchable
                              options={selectOptions.businessPartners}
                              placeholder="Select Business Partner"
                            />
                          )}

                          {selectedAccount?.projectRequired && (
                            <SelectField
                              label="Project *"
                              disabled={isViewMode || saving}
                              value={String(row.project)}
                              onChange={(value) =>
                                updateLine(index, "project", value)
                              }
                              searchable
                              options={selectOptions.projects}
                              placeholder="Select Project"
                            />
                          )}

                          {selectedAccount?.lcRequired && (
                            <SelectField
                              label="Letter of Credit *"
                              disabled={isViewMode || saving}
                              value={String(row.letterOfCredit)}
                              onChange={(value) =>
                                updateLine(index, "letterOfCredit", value)
                              }
                              searchable
                              options={selectOptions.lettersOfCredit}
                              placeholder="Select LC"
                            />
                          )}

                          {selectedAccount?.loanRequired && (
                            <SelectField
                              label="Loan *"
                              disabled={isViewMode || saving}
                              value={String(row.loan)}
                              onChange={(value) => updateLine(index, "loan", value)}
                              searchable
                              options={selectOptions.loans}
                              placeholder="Select Loan"
                            />
                          )}
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <BookOpenCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Journal Setup
              </h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Journal entry must balance debit and credit before posting.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <h3 className="mb-4 text-sm font-bold uppercase tracking-tight text-slate-800">
              Journal Summary
            </h3>
            <div className="space-y-3 text-sm">
              <SummaryRow label="Total Debit" value={totalDebit.toFixed(2)} />
              <SummaryRow
                label="Total Credit"
                value={totalCredit.toFixed(2)}
              />
              <SummaryRow label="Difference" value={difference.toFixed(2)} />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SearchableSelectField({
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
  const [inputValue, setInputValue] = useState("");
  const uniqueId = useId();
  const listId = `datalist-${uniqueId}`;

  useEffect(() => {
    const matched = options.find((o) => o.value === value);
    if (matched) {
      setInputValue(matched.label + (matched.meta ? ` · ${matched.meta}` : ""));
    } else {
      setInputValue("");
    }
  }, [value, options]);

  return (
    <div>
      <label className={labelClasses}>{label}</label>
      <input
        type="text"
        list={listId}
        disabled={disabled}
        className={inputClasses}
        placeholder={placeholder}
        value={inputValue}
        onChange={(e) => {
          const val = e.target.value;
          setInputValue(val);
          const matched = options.find((o) => (o.label + (o.meta ? ` · ${o.meta}` : "")) === val);
          if (matched && !matched.disabled) {
            onChange(matched.value);
          } else if (val === "") {
            onChange("");
          }
        }}
        onBlur={(e) => {
          const matched = options.find((o) => (o.label + (o.meta ? ` · ${o.meta}` : "")) === e.target.value);
          if (!matched || matched.disabled) {
            const original = options.find((o) => o.value === value);
            setInputValue(original ? original.label + (original.meta ? ` · ${original.meta}` : "") : "");
          }
        }}
      />
      <datalist id={listId}>
        {options.map((option) => (
          <option
            key={option.value}
            value={option.label + (option.meta ? ` · ${option.meta}` : "")}
            disabled={option.disabled}
          >
            {option.disabled ? "[NO POSTING] " : ""}{option.label}
          </option>
        ))}
      </datalist>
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
          className={inputClasses}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value || option.label} value={option.value} disabled={option.disabled}>
              {option.label}
              {option.meta ? ` · ${option.meta}` : ""}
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
            <option key={option.value || option.label} value={option.value} disabled={option.disabled}>
              {option.label}
              {option.meta ? ` · ${option.meta}` : ""}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string; }) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
      <span className="text-xs font-bold uppercase text-slate-500">
        {label}
      </span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}