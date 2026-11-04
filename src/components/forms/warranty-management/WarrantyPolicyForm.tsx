"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, ShieldCheck } from "lucide-react";
import SearchableSelect, {
  type SearchableSelectOption,
} from "@/components/ui/SearchableSelect";
import { fetchAccounts } from "@/services/finance/account-service";
import {
  getWarrantyPolicyById,
  saveWarrantyPolicy,
} from "@/services/warranty-management/warranty-management-service";
import type { AccountRecord } from "@/types/finance/account";
import type {
  ReplacementWarrantyRule,
  WarrantyAccountingMethod,
  WarrantyCoverageScope,
  WarrantyPolicyRecord,
  WarrantyStartTrigger,
  WarrantyType,
} from "@/types/warranty-management/warranty-management";
import WarrantyFormLayout, {
  WarrantyField,
  WarrantyFormSection,
  WarrantyStatusBadge,
  WarrantySummary,
  formatWarrantyStatus,
  warrantyFieldGridClassName,
  warrantyInputClassName,
  type WarrantyManageMode,
} from "./WarrantyFormLayout";

type PolicyFormData = Omit<
  WarrantyPolicyRecord,
  | "id"
  | "warrantyExpenseAccountId"
  | "warrantyProvisionAccountId"
  | "inventoryAccountId"
  | "salvageAccountId"
> & {
  warrantyExpenseAccountId: string | number;
  warrantyProvisionAccountId: string | number;
  inventoryAccountId: string | number;
  salvageAccountId: string | number;
};

function emptyPolicy(accounts: AccountRecord[] = []): PolicyFormData {
  return {
    code: "",
    name: "",
    description: "",
    warrantyType: "STANDARD",
    productId: null,
    productName: "All Applicable Products",
    categoryId: null,
    categoryName: "General Products",
    durationMonths: 12,
    bufferDays: 15,
    startTrigger: "SALE_DATE",
    coverageScope: "FULL_REPLACEMENT",
    allowAdvanceReplacement: true,
    advanceReturnDaysLimit: 14,
    replacementWarrantyRule: "REMAINING_ORIGINAL",
    accountingMethod: "DIRECT_EXPENSE",
    warrantyExpenseAccountId:
      accounts.find((a) => a.code === "6050" || a.code === "5030")?.id || "",
    warrantyProvisionAccountId:
      accounts.find((a) => a.code === "2050" || a.code === "2100")?.id || "",
    inventoryAccountId:
      accounts.find((a) => a.code === "1040" || a.code === "1410")?.id || "",
    salvageAccountId:
      accounts.find((a) => a.code === "1045" || a.code === "1420")?.id || "",
    active: true,
  };
}

export default function WarrantyPolicyForm({
  mode = "create",
  id = null,
}: {
  mode?: WarrantyManageMode;
  id?: string | null;
}) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<PolicyFormData>(() => emptyPolicy());
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const saveLock = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setReady(false);
      setErrorMessage("");
      try {
        if (mode !== "create" && !id) {
          throw new Error("No warranty policy was selected.");
        }
        const [accountResult, record] = await Promise.all([
          fetchAccounts({ size: 200 }).catch(() => ({ data: [] })),
          mode === "create" ? Promise.resolve(null) : getWarrantyPolicyById(id!),
        ]);
        if (cancelled) return;
        const loadedAccounts = Array.isArray(accountResult.data)
          ? accountResult.data
          : [];
        setAccounts(loadedAccounts);
        if (mode === "create") {
          setFormData(emptyPolicy(loadedAccounts));
        } else if (record) {
          setFormData({
            code: record.code || "",
            name: record.name || "",
            description: record.description || "",
            warrantyType: record.warrantyType || "STANDARD",
            productId: record.productId ?? null,
            productName: record.productName || "All Applicable Products",
            categoryId: record.categoryId ?? null,
            categoryName: record.categoryName || "General Products",
            durationMonths: Number(record.durationMonths ?? 12),
            bufferDays: Number(record.bufferDays ?? 15),
            startTrigger: record.startTrigger || "SALE_DATE",
            coverageScope: record.coverageScope || "FULL_REPLACEMENT",
            allowAdvanceReplacement: Boolean(record.allowAdvanceReplacement),
            advanceReturnDaysLimit: Number(record.advanceReturnDaysLimit ?? 14),
            replacementWarrantyRule:
              record.replacementWarrantyRule || "REMAINING_ORIGINAL",
            accountingMethod: record.accountingMethod || "DIRECT_EXPENSE",
            warrantyExpenseAccountId: record.warrantyExpenseAccountId ?? "",
            warrantyProvisionAccountId: record.warrantyProvisionAccountId ?? "",
            inventoryAccountId: record.inventoryAccountId ?? "",
            salvageAccountId: record.salvageAccountId ?? "",
            active: record.active !== false,
          });
        } else {
          throw new Error("The requested warranty policy could not be found.");
        }
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load warranty policy.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const update = <K extends keyof PolicyFormData>(
    key: K,
    value: PolicyFormData[K],
  ) => setFormData((prev) => ({ ...prev, [key]: value }));

  const accountOptions = (
    selectedId: string | number,
    defaultLabel: string,
  ): SearchableSelectOption[] => {
    const options: SearchableSelectOption[] = [
      { value: "", label: `Default (${defaultLabel})` },
      ...accounts.map((acc) => ({
        value: String(acc.id),
        label: `${acc.code} - ${acc.name}`,
      })),
    ];
    const selectedValue = selectedId ? String(selectedId) : "";
    if (
      selectedValue &&
      !options.some((opt) => String(opt.value) === selectedValue)
    ) {
      options.push({
        value: selectedValue,
        label: `Account #${selectedValue}`,
      });
    }
    return options;
  };

  const accountLabel = (selectedId: string | number, fallback: string) => {
    if (!selectedId) return fallback;
    const found = accounts.find((acc) => Number(acc.id) === Number(selectedId));
    return found ? `${found.code} - ${found.name}` : `Account #${selectedId}`;
  };

  const handleSubmit = async () => {
    if (!ready || saveLock.current) return;
    if (!formData.name.trim()) {
      setErrorMessage("Policy name is required.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveWarrantyPolicy(
        {
          ...formData,
          durationMonths: Math.max(0, Number(formData.durationMonths || 0)),
          bufferDays: Math.max(0, Number(formData.bufferDays || 0)),
          advanceReturnDaysLimit: Math.max(
            1,
            Number(formData.advanceReturnDaysLimit || 14),
          ),
          warrantyExpenseAccountId: formData.warrantyExpenseAccountId
            ? Number(formData.warrantyExpenseAccountId)
            : null,
          warrantyProvisionAccountId: formData.warrantyProvisionAccountId
            ? Number(formData.warrantyProvisionAccountId)
            : null,
          inventoryAccountId: formData.inventoryAccountId
            ? Number(formData.inventoryAccountId)
            : null,
          salvageAccountId: formData.salvageAccountId
            ? Number(formData.salvageAccountId)
            : null,
        },
        mode === "edit" && id ? id : undefined,
      );
      router.push("/warranty-management/policies");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save warranty policy.",
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };

  const disabled = !ready || isView || saving;

  return (
    <WarrantyFormLayout
      title={
        mode === "create"
          ? "New Warranty Policy & GL Configuration"
          : mode === "edit"
            ? "Edit Warranty Policy"
            : "Warranty Policy Details"
      }
      subtitle="Define coverage duration, Buffer Warranty Days, Advance Replacement rules, and Finance GL accounts."
      backHref="/warranty-management/policies"
      mode={mode}
      icon={ShieldCheck}
      loading={loading}
      saving={saving}
      submitDisabled={!ready}
      submitLabel={mode === "edit" ? "Update Policy" : "Save Policy"}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      actions={
        isView && id ? (
          <Link
            href={`/warranty-management/policies/${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700"
          >
            <Pencil size={14} />
            Edit
          </Link>
        ) : undefined
      }
      aside={
        <WarrantySummary
          title="Policy & Financial Summary"
          rows={[
            {
              label: "Code",
              value: formData.code || "Auto-generated",
            },
            {
              label: "Warranty Type",
              value: formatWarrantyStatus(formData.warrantyType),
            },
            {
              label: "Standard Duration",
              value: `${Number(formData.durationMonths || 0)} Months`,
            },
            {
              label: "Buffer Grace Period",
              value: `+${Number(formData.bufferDays || 0)} Days`,
            },
            {
              label: "Advance Replacement",
              value: formData.allowAdvanceReplacement
                ? `Allowed (${formData.advanceReturnDaysLimit}d Return Limit)`
                : "Not Allowed",
            },
            {
              label: "Replacement Rule",
              value: formatWarrantyStatus(formData.replacementWarrantyRule),
            },
            {
              label: "Accounting Method",
              value: formatWarrantyStatus(formData.accountingMethod),
            },
            {
              label: "Expense GL",
              value: accountLabel(
                formData.warrantyExpenseAccountId,
                "6050 - Warranty Claim Expense",
              ),
            },
            {
              label: "Provision GL",
              value: accountLabel(
                formData.warrantyProvisionAccountId,
                "2050 - Accrued Warranty Provision",
              ),
            },
            {
              label: "Inventory GL",
              value: accountLabel(
                formData.inventoryAccountId,
                "1040 - Finished Goods Inventory",
              ),
            },
            {
              label: "Status",
              value: (
                <WarrantyStatusBadge
                  status={formData.active ? "ACTIVE" : "VOIDED"}
                />
              ),
            },
          ]}
        />
      }
    >
      <WarrantyFormSection
        title="Policy Identity & Coverage Scope"
        description="Configure generic warranty coverage applicable to products or product categories."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wp-code" label="Policy Code">
            <input
              id="wp-code"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.code}
              onChange={(e) => update("code", e.target.value)}
              placeholder="WP-STD-12M"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wp-name" label="Policy Name" required>
            <input
              id="wp-name"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Standard 12M + 15D Buffer Policy"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wp-type" label="Warranty Type">
            <select
              id="wp-type"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.warrantyType}
              onChange={(e) =>
                update("warrantyType", e.target.value as WarrantyType)
              }
            >
              <option value="STANDARD">Standard Manufacturer / Seller Warranty</option>
              <option value="EXTENDED">Extended Commercial Warranty / AMC</option>
              <option value="LIMITED">Limited Parts / Conditional Warranty</option>
              <option value="VENDOR_BACKED">Vendor / OEM Backed Warranty</option>
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wp-scope" label="Coverage Scope">
            <select
              id="wp-scope"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.coverageScope}
              onChange={(e) =>
                update("coverageScope", e.target.value as WarrantyCoverageScope)
              }
            >
              <option value="FULL_REPLACEMENT">Full Replacement or Repair</option>
              <option value="PARTS_AND_LABOR">Parts & Service Labor Covered</option>
              <option value="PARTS_ONLY">Spare Parts Only (Labor Billable)</option>
              <option value="PRORATED">Pro-Rated Coverage (Customer Co-Pay)</option>
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wp-product" label="Applicable Product / Line">
            <input
              id="wp-product"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.productName || ""}
              onChange={(e) => update("productName", e.target.value)}
              placeholder="All Commercial Hardware / Specific Product Line"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wp-category" label="Product Category">
            <input
              id="wp-category"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.categoryName || ""}
              onChange={(e) => update("categoryName", e.target.value)}
              placeholder="General Electronics & Equipment"
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-desc"
            label="Policy Description & Terms"
            className="md:col-span-2"
          >
            <textarea
              id="wp-desc"
              rows={2}
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Specify coverage terms, exclusions, and claim documentation requirements."
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Duration, Buffer Warranty Days & Advance Replacement Rules"
        description="Final Claim Deadline = Start Date + Duration (Months) + Buffer Warranty Days."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField
            htmlFor="wp-months"
            label="Standard Warranty Duration (Months)"
            required
          >
            <input
              id="wp-months"
              type="number"
              min={0}
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.durationMonths}
              onChange={(e) => update("durationMonths", Number(e.target.value))}
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-buffer"
            label="Buffer Warranty Days (Grace Period)"
            required
            hint="Extra grace days added after Standard Expiry Date for transit or delayed reporting."
          >
            <input
              id="wp-buffer"
              type="number"
              min={0}
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.bufferDays}
              onChange={(e) => update("bufferDays", Number(e.target.value))}
            />
          </WarrantyField>

          <WarrantyField htmlFor="wp-trigger" label="Warranty Start Trigger">
            <select
              id="wp-trigger"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.startTrigger}
              onChange={(e) =>
                update("startTrigger", e.target.value as WarrantyStartTrigger)
              }
            >
              <option value="SALE_DATE">Invoice / Retail Sale Date</option>
              <option value="DELIVERY_DATE">Delivery / Handover Date</option>
              <option value="INSTALLATION_DATE">Commissioning / Installation Date</option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-rep-rule"
            label="Replacement Item Warranty Rule"
          >
            <select
              id="wp-rep-rule"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.replacementWarrantyRule}
              onChange={(e) =>
                update(
                  "replacementWarrantyRule",
                  e.target.value as ReplacementWarrantyRule,
                )
              }
            >
              <option value="REMAINING_ORIGINAL">
                Inherit Remaining Original Warranty Period
              </option>
              <option value="NEW_FULL_WARRANTY">
                Start Fresh Full Warranty Period on Replacement
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-adv-allow"
            label="Advance Replacement Option"
          >
            <select
              id="wp-adv-allow"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.allowAdvanceReplacement ? "true" : "false"}
              onChange={(e) =>
                update("allowAdvanceReplacement", e.target.value === "true")
              }
            >
              <option value="true">
                Allow Advance Replacement (Dispatch Before Defective Return)
              </option>
              <option value="false">
                Require Defective Return Receipt Before Replacement
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-adv-days"
            label="Advance Defective Return Due Limit (Days)"
            hint="Days allowed for the customer to return the defective item after receiving an advance replacement."
          >
            <input
              id="wp-adv-days"
              type="number"
              min={1}
              className={warrantyInputClassName}
              disabled={disabled || !formData.allowAdvanceReplacement}
              value={formData.advanceReturnDaysLimit}
              onChange={(e) =>
                update("advanceReturnDaysLimit", Number(e.target.value))
              }
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Financial & GL Integration"
        description="Map warranty claim settlements to Finance Chart of Accounts."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wp-acct-method" label="Accounting Method">
            <select
              id="wp-acct-method"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.accountingMethod}
              onChange={(e) =>
                update(
                  "accountingMethod",
                  e.target.value as WarrantyAccountingMethod,
                )
              }
            >
              <option value="DIRECT_EXPENSE">
                Direct Expense (Dr Warranty Expense / Cr Inventory or AR)
              </option>
              <option value="PROVISION_OFFSET">
                Provision Offset (Dr Warranty Provision Liability / Cr Inventory or AR)
              </option>
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wp-active" label="Policy Status">
            <select
              id="wp-active"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.active ? "true" : "false"}
              onChange={(e) => update("active", e.target.value === "true")}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-gl-expense"
            label="Warranty Claim Expense GL Account"
          >
            <SearchableSelect
              disabled={disabled}
              options={accountOptions(
                formData.warrantyExpenseAccountId,
                "6050 - Warranty Claim Expense",
              )}
              value={
                formData.warrantyExpenseAccountId
                  ? String(formData.warrantyExpenseAccountId)
                  : ""
              }
              onChange={(event) => update("warrantyExpenseAccountId", event.target.value)}
              placeholder="Select Warranty Expense GL..."
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-gl-provision"
            label="Accrued Warranty Provision GL Account"
          >
            <SearchableSelect
              disabled={disabled}
              options={accountOptions(
                formData.warrantyProvisionAccountId,
                "2050 - Accrued Warranty Provision",
              )}
              value={
                formData.warrantyProvisionAccountId
                  ? String(formData.warrantyProvisionAccountId)
                  : ""
              }
              onChange={(event) => update("warrantyProvisionAccountId", event.target.value)}
              placeholder="Select Warranty Provision GL..."
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-gl-inv"
            label="Finished Goods / Spare Parts Inventory GL"
          >
            <SearchableSelect
              disabled={disabled}
              options={accountOptions(
                formData.inventoryAccountId,
                "1040 - Finished Goods Inventory",
              )}
              value={
                formData.inventoryAccountId
                  ? String(formData.inventoryAccountId)
                  : ""
              }
              onChange={(event) => update("inventoryAccountId", event.target.value)}
              placeholder="Select Inventory Asset GL..."
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wp-gl-salvage"
            label="Salvage / Refurbished Recovery GL"
          >
            <SearchableSelect
              disabled={disabled}
              options={accountOptions(
                formData.salvageAccountId,
                "1045 - Salvage & Recovery Inventory",
              )}
              value={
                formData.salvageAccountId
                  ? String(formData.salvageAccountId)
                  : ""
              }
              onChange={(event) => update("salvageAccountId", event.target.value)}
              placeholder="Select Salvage Inventory GL..."
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>
    </WarrantyFormLayout>
  );
}
