"use client";

import React from "react";
import { Calculator, Plus, Trash2 } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  COST_BASIS_OPTIONS,
  COST_TREATMENT_OPTIONS,
  createPurchaseCostRow,
  inferDefaultsForCostHead,
  type CostAccountingTreatment,
  type CostCalculationBasis,
  type CostHeadOptionMeta,
  type PurchaseCostFormData,
  type PurchaseCostSummary,
} from "@/utils/purchase-costs";

interface LineLabelOption {
  index: number;
  label: string;
}

interface VendorOption {
  value: string;
  label: string;
  meta?: string;
}

interface PurchaseCostsSectionProps {
  title?: string;
  subtitle?: string;
  modeBadge: "ESTIMATED" | "ACTUAL";
  costs: PurchaseCostFormData[];
  costHeadOptions: CostHeadOptionMeta[];
  vendorOptions?: VendorOption[];
  mainVendorId?: string;
  lineOptions: LineLabelOption[];
  summary: PurchaseCostSummary;
  disabled: boolean;
  onChange: (costs: PurchaseCostFormData[]) => void;
}

function formatMoney(value: number): string {
  return `৳ ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function PurchaseCostsSection({
  title = "Additional Costs & Taxes",
  subtitle,
  modeBadge,
  costs,
  costHeadOptions,
  vendorOptions = [],
  mainVendorId = "",
  lineOptions,
  summary,
  disabled,
  onChange,
}: PurchaseCostsSectionProps) {
  const handleAdd = () => {
    onChange([...costs, createPurchaseCostRow(`${Date.now()}-${Math.random()}`)]);
  };

  const handleRemove = (index: number) => {
    onChange(costs.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, patch: Partial<PurchaseCostFormData>) => {
    const next = costs.map((row, current) => {
      if (current !== index) return row;
      const updated = { ...row, ...patch };

      // When Cost Head changes, apply its configured defaults
      if (patch.costHead !== undefined && patch.costHead !== row.costHead) {
        const selectedHead = costHeadOptions.find((h) => String(h.value) === String(patch.costHead));
        const defaults = inferDefaultsForCostHead(selectedHead);
        updated.accountingTreatment = defaults.accountingTreatment;
        updated.calculationBasis = defaults.calculationBasis;
        updated.includedInInventoryCost = defaults.includedInInventoryCost;
        updated.payableToVendor = defaults.payableToVendor;
        if (
          updated.accountingTreatment !== "RECOVERABLE_VAT" &&
          updated.accountingTreatment !== "NON_RECOVERABLE_TAX"
        ) {
          updated.isVatInclusive = false;
        }
      }

      // Enforce consistent flags when Accounting Treatment changes manually
      if (patch.accountingTreatment !== undefined) {
        const t = patch.accountingTreatment;
        if (t === "INVENTORY_COST") {
          updated.includedInInventoryCost = true;
          updated.isVatInclusive = false;
        } else if (t === "DIRECT_EXPENSE") {
          updated.includedInInventoryCost = false;
          updated.isVatInclusive = false;
        } else if (t === "RECOVERABLE_VAT") {
          updated.includedInInventoryCost = false;
          updated.payableToVendor = true;
        } else if (t === "NON_RECOVERABLE_TAX") {
          // User explicitly chooses Is Inventory Cost? for Non-recoverable Tax
          updated.payableToVendor = updated.payableToVendor ?? true;
        } else if (t === "WITHHOLDING_DEDUCTION") {
          updated.includedInInventoryCost = false;
          updated.payableToVendor = false;
          updated.costVendor = "";
          updated.isVatInclusive = false;
        }
      }

      if (patch.payableToVendor === false) {
        updated.costVendor = "";
      }

      return updated;
    });
    onChange(next);
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-accent-blue disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
            <Calculator size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  modeBadge === "ESTIMATED"
                    ? "bg-amber-50 text-amber-700 border border-amber-200"
                    : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                }`}
              >
                {modeBadge}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {subtitle ||
                (modeBadge === "ESTIMATED"
                  ? "Enter estimated VAT (inclusive/exclusive), VDS (on VAT), TDS, freight, duty, and direct expenses."
                  : "Enter actual VAT (inclusive/exclusive), VDS (on VAT), TDS, freight, duty, and direct expenses for GL posting.")}
            </p>
          </div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-colors hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={14} /> Add Cost / Tax
          </button>
        )}
      </div>

      {costs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-7 text-center text-xs font-medium text-slate-400">
          No {modeBadge.toLowerCase()} costs or taxes added yet. Click &ldquo;Add Cost / Tax&rdquo; to include VAT, VDS, TDS, Freight, Duty, or Direct Expenses.
        </div>
      ) : (
        <div className="space-y-4">
          {costs.map((row, index) => {
            const isTaxRow =
              row.accountingTreatment === "RECOVERABLE_VAT" ||
              row.accountingTreatment === "NON_RECOVERABLE_TAX";
            const isWithholding = row.accountingTreatment === "WITHHOLDING_DEDUCTION";
            const isNonRecoverable = row.accountingTreatment === "NON_RECOVERABLE_TAX";
            const isPercentage = row.calculationBasis !== "FIXED_AMOUNT";

            return (
              <div
                key={row.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/40 p-4 transition-all hover:border-blue-200"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Cost / Tax #{index + 1}
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemove(index)}
                      className="erp-delete-icon-button"
                      title="Remove cost row"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
                  {/* Cost Head */}
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Cost Head
                    </label>
                    <SearchableSelect
                      disabled={disabled}
                      value={row.costHead}
                      onChange={(e) => updateRow(index, { costHead: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Select Cost Head</option>
                      {costHeadOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                          {opt.meta ? ` (${opt.meta})` : ""}
                        </option>
                      ))}
                    </SearchableSelect>
                  </div>

                  {/* Accounting Treatment */}
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Accounting Treatment
                    </label>
                    <select
                      disabled={disabled}
                      value={row.accountingTreatment}
                      onChange={(e) =>
                        updateRow(index, {
                          accountingTreatment: e.target.value as CostAccountingTreatment,
                        })
                      }
                      className={inputClass}
                    >
                      {COST_TREATMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Apply To Line */}
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Apply To
                    </label>
                    <select
                      disabled={disabled}
                      value={row.detailLineIndex}
                      onChange={(e) => updateRow(index, { detailLineIndex: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">All Lines (Document Level)</option>
                      {lineOptions.map((line) => (
                        <option key={line.index} value={String(line.index)}>
                          Line {line.index + 1}: {line.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Calculation Basis */}
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Calculation Basis
                    </label>
                    <select
                      disabled={disabled}
                      value={row.calculationBasis}
                      onChange={(e) =>
                        updateRow(index, {
                          calculationBasis: e.target.value as CostCalculationBasis,
                        })
                      }
                      className={inputClass}
                    >
                      {COST_BASIS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Rate (%) */}
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={disabled || !isPercentage}
                      value={isPercentage ? row.rate : ""}
                      placeholder={isPercentage ? "e.g. 15" : "—"}
                      onChange={(e) => updateRow(index, { rate: e.target.value })}
                      className={inputClass}
                    />
                  </div>

                  {/* Amount (৳) */}
                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Amount (৳)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      disabled={disabled}
                      readOnly={isPercentage}
                      value={row.amount}
                      onChange={(e) => updateRow(index, { amount: e.target.value })}
                      className={`${inputClass} ${isPercentage ? "bg-slate-100 font-semibold text-slate-700 cursor-not-allowed" : ""}`}
                    />
                  </div>

                  {/* Remarks */}
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Notes
                    </label>
                    <input
                      type="text"
                      disabled={disabled}
                      value={row.remarks}
                      placeholder="Optional description"
                      onChange={(e) => updateRow(index, { remarks: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* Contextual Treatment Options */}
                <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-slate-200/70 pt-3">
                  {isTaxRow && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={Boolean(row.isVatInclusive)}
                        onChange={(e) => updateRow(index, { isVatInclusive: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-accent-blue"
                      />
                      VAT Inclusive (inside item price)
                    </label>
                  )}

                  {isNonRecoverable && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 hover:cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={Boolean(row.includedInInventoryCost)}
                        onChange={(e) =>
                          updateRow(index, { includedInInventoryCost: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                      />
                      Is Inventory Cost? (Uncheck to post as Tax Expense)
                    </label>
                  )}

                  {row.accountingTreatment === "INVENTORY_COST" && (
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      Capitalized to Inventory Cost
                    </span>
                  )}

                  {!isWithholding ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={Boolean(row.payableToVendor)}
                          onChange={(e) => updateRow(index, { payableToVendor: e.target.checked })}
                          className="h-4 w-4 rounded border-slate-300 accent-accent-blue"
                        />
                        Payable to Vendor / Supplier
                      </label>

                      {row.payableToVendor && vendorOptions.length > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Cost Vendor:
                          </span>
                          <div className="min-w-[210px]">
                            <SearchableSelect
                              disabled={disabled}
                              value={row.costVendor || ""}
                              onChange={(e) => updateRow(index, { costVendor: e.target.value })}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-accent-blue disabled:cursor-not-allowed disabled:bg-slate-50"
                            >
                              <option value="">Same as Main Vendor</option>
                              {vendorOptions.map((v) => (
                                <option key={v.value} value={v.value}>
                                  {v.label}
                                  {mainVendorId && String(v.value) === String(mainVendorId) ? " (Main)" : ""}
                                </option>
                              ))}
                            </SearchableSelect>
                          </div>
                          {row.costVendor && String(row.costVendor) !== String(mainVendorId || "") && (
                            <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700 border border-violet-200">
                              {modeBadge === "ACTUAL"
                                ? "Auto-creates separate Vendor Bill on Post"
                                : "Separate Cost Vendor"}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                      Deducted from Vendor Payable (Govt. Treasury Liability)
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Breakdown Footer */}
      {costs.length > 0 && (
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3 lg:grid-cols-7">
          <MiniStat label="Inventory Cost" value={formatMoney(summary.inventoryCostTotal)} tone="blue" />
          <MiniStat label="Direct Expense" value={formatMoney(summary.directExpenseTotal)} tone="slate" />
          <MiniStat label="Recoverable VAT" value={formatMoney(summary.recoverableVat)} tone="emerald" />
          <MiniStat label="Non-Rec. Tax" value={formatMoney(summary.nonRecoverableTax)} tone="amber" />
          <MiniStat
            label="VDS / TDS (-)"
            value={`- ${formatMoney(summary.withholdingTotal)}`}
            tone="rose"
          />
          <MiniStat
            label="Other Vendor(s)"
            value={formatMoney(summary.otherVendorPayableTotal)}
            tone="violet"
          />
          <MiniStat
            label="Main Vendor Net"
            value={formatMoney(summary.netPayableAmount)}
            tone="indigo"
          />
        </div>
      )}
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "blue" | "slate" | "emerald" | "amber" | "rose" | "violet" | "indigo";
}) {
  const toneStyles: Record<typeof tone, string> = {
    blue: "text-blue-700",
    slate: "text-slate-700",
    emerald: "text-emerald-700",
    amber: "text-amber-700",
    rose: "text-rose-700",
    violet: "text-violet-700",
    indigo: "text-indigo-700",
  };
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-0.5 font-mono text-xs font-bold ${toneStyles[tone]}`}>{value}</p>
    </div>
  );
}
