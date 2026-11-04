"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, Pencil } from "lucide-react";
import {
  fetchWarrantyClaims,
  getWarrantyReplacementById,
  saveWarrantyReplacement,
} from "@/services/warranty-management/warranty-management-service";
import type {
  DefectiveDispositionAction,
  DefectiveReturnStatus,
  ReplacementWarrantyRule,
  WarrantyClaimRecord,
  WarrantyReplacementRecord,
} from "@/types/warranty-management/warranty-management";
import WarrantyFormLayout, {
  WarrantyField,
  WarrantyFormSection,
  WarrantyStatusBadge,
  WarrantySummary,
  formatWarrantyCurrency,
  formatWarrantyStatus,
  warrantyFieldGridClassName,
  warrantyInputClassName,
  type WarrantyManageMode,
} from "./WarrantyFormLayout";

type ReplacementFormData = Omit<WarrantyReplacementRecord, "id">;

function emptyReplacement(): ReplacementFormData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    rmaNumber: "",
    transactionDate: today,
    claimId: 0,
    claimNumber: "",
    customerName: "",
    productId: null,
    productName: "",
    originalSerialNumber: "",
    replacementSerialNumber: "",
    isAdvanceReplacement: false,
    dispatchWarehouseId: null,
    dispatchWarehouseName: "Central Finished Goods WH",
    quarantineWarehouseId: null,
    quarantineWarehouseName: "Quarantine / RMA Warehouse",
    defectiveReturnDueDate: "",
    defectiveReceivedDate: "",
    defectiveReturnStatus: "RETURNED_TO_QUARANTINE",
    dispositionAction: "PENDING_IN_QUARANTINE",
    replacementWarrantyRule: "REMAINING_ORIGINAL",
    newStandardExpiryDate: "",
    newFinalClaimDeadline: "",
    replacementUnitCost: 0,
    customerCopayAmount: 0,
    salvageRecoveryValue: 0,
    netGlExpensePosted: 0,
    journalReference: "",
    remarks: "",
  };
}

export default function WarrantyReplacementForm({
  mode = "create",
  id = null,
}: {
  mode?: WarrantyManageMode;
  id?: string | null;
}) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<ReplacementFormData>(() =>
    emptyReplacement(),
  );
  const [claims, setClaims] = useState<WarrantyClaimRecord[]>([]);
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
          throw new Error("No RMA replacement record was selected.");
        }
        const [loadedClaims, record] = await Promise.all([
          fetchWarrantyClaims(),
          mode === "create"
            ? Promise.resolve(null)
            : getWarrantyReplacementById(id!),
        ]);
        if (cancelled) return;
        setClaims(loadedClaims);

        if (mode === "create") {
          setFormData(emptyReplacement());
        } else if (record) {
          setFormData({
            ...emptyReplacement(),
            ...record,
          });
        } else {
          throw new Error("The requested RMA record could not be found.");
        }
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load RMA record.",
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

  const update = <K extends keyof ReplacementFormData>(
    key: K,
    value: ReplacementFormData[K],
  ) => setFormData((prev) => ({ ...prev, [key]: value }));

  const handleSelectClaim = (claimIdStr: string) => {
    const clm = claims.find((c) => String(c.id) === claimIdStr);
    if (!clm) return;
    setFormData((prev) => ({
      ...prev,
      claimId: clm.id,
      claimNumber: clm.claimNumber,
      customerName: clm.customerName,
      productId: clm.productId,
      productName: clm.productName,
      originalSerialNumber: clm.serialNumber,
      replacementSerialNumber: clm.replacementSerialNumber || prev.replacementSerialNumber,
      isAdvanceReplacement: clm.isAdvanceReplacement,
      defectiveReturnDueDate: clm.defectiveReturnDueDate,
      defectiveReturnStatus: clm.defectiveReturnStatus,
      newStandardExpiryDate: clm.standardExpiryDate,
      newFinalClaimDeadline: clm.finalClaimDeadline,
      replacementUnitCost: clm.partsOrUnitCost,
      customerCopayAmount: clm.customerCopayAmount,
      salvageRecoveryValue: clm.salvageRecoveryAmount,
      netGlExpensePosted: clm.netWarrantyExpense,
      journalReference: clm.journalReference,
    }));
  };

  const netExpense = Math.max(
    0,
    Number(formData.replacementUnitCost || 0) -
      Number(formData.customerCopayAmount || 0) -
      Number(formData.salvageRecoveryValue || 0),
  );

  const handleSubmit = async () => {
    if (!ready || saveLock.current) return;
    if (!formData.originalSerialNumber.trim()) {
      setErrorMessage("Original Defective Serial Number is required.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveWarrantyReplacement(
        {
          ...formData,
          netGlExpensePosted: netExpense,
        },
        mode === "edit" && id ? id : undefined,
      );
      router.push("/warranty-management/replacements");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save replacement & RMA record.",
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
          ? "Record Replacement Dispatch & Defective Return (RMA)"
          : mode === "edit"
            ? "Manage Replacement & Defective Return"
            : "Replacement & RMA Details"
      }
      subtitle="Track replacement serial lineage, reconcile Advance Replacement defective returns into Quarantine, and record salvage recovery."
      backHref="/warranty-management/replacements"
      mode={mode}
      icon={ArrowRightLeft}
      loading={loading}
      saving={saving}
      submitDisabled={!ready}
      submitLabel={mode === "edit" ? "Update RMA & Sync Claim" : "Save RMA Record"}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      actions={
        isView && id ? (
          <Link
            href={`/warranty-management/replacements/${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700"
          >
            <Pencil size={14} />
            Edit
          </Link>
        ) : undefined
      }
      aside={
        <WarrantySummary
          title="RMA & Financial Summary"
          rows={[
            {
              label: "RMA Number",
              value: formData.rmaNumber || "Auto-generated",
            },
            {
              label: "Linked Claim",
              value: formData.claimNumber || "—",
            },
            {
              label: "Defective Serial",
              value: formData.originalSerialNumber || "—",
            },
            {
              label: "Replacement Serial",
              value: formData.replacementSerialNumber || "—",
            },
            {
              label: "Defective Return Status",
              value: (
                <WarrantyStatusBadge status={formData.defectiveReturnStatus} />
              ),
            },
            {
              label: "Quarantine Disposition",
              value: formatWarrantyStatus(formData.dispositionAction),
            },
            {
              label: "Replacement Cost",
              value: formatWarrantyCurrency(formData.replacementUnitCost),
            },
            {
              label: "Salvage Recovery",
              value: formatWarrantyCurrency(formData.salvageRecoveryValue),
            },
            {
              label: "Net GL Expense",
              value: (
                <span className="font-black text-rose-600">
                  {formatWarrantyCurrency(netExpense)}
                </span>
              ),
            },
          ]}
        />
      }
    >
      <WarrantyFormSection
        title="Claim Link & Serial Lineage"
        description="Link original defective serial number to the newly dispatched replacement serial number."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wrma-claim" label="Select Warranty Claim">
            <select
              id="wrma-claim"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.claimId ? String(formData.claimId) : ""}
              onChange={(e) => handleSelectClaim(e.target.value)}
            >
              <option value="">Select Warranty Claim...</option>
              {claims.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.claimNumber} — {c.serialNumber} ({c.productName})
                </option>
              ))}
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wrma-date" label="Transaction Date" required>
            <input
              id="wrma-date"
              type="date"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.transactionDate}
              onChange={(e) => update("transactionDate", e.target.value)}
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-orig-sn"
            label="Original Defective Serial Number"
            required
          >
            <input
              id="wrma-orig-sn"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.originalSerialNumber}
              onChange={(e) => update("originalSerialNumber", e.target.value)}
              placeholder="SN-POS-2025-4410"
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-rep-sn"
            label="Dispatched Replacement Serial Number"
            required
          >
            <input
              id="wrma-rep-sn"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.replacementSerialNumber}
              onChange={(e) =>
                update("replacementSerialNumber", e.target.value)
              }
              placeholder="SN-POS-2026-9902"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wrma-prod" label="Product Name" required>
            <input
              id="wrma-prod"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.productName}
              onChange={(e) => update("productName", e.target.value)}
            />
          </WarrantyField>

          <WarrantyField htmlFor="wrma-cust" label="Customer Name">
            <input
              id="wrma-cust"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.customerName}
              onChange={(e) => update("customerName", e.target.value)}
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Advance Replacement Return & Quarantine Disposition"
        description="Reconcile pending Advance Replacement returns into the unvalued Quarantine Warehouse and record scrap or salvage recovery."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wrma-adv" label="Advance Replacement Mode">
            <select
              id="wrma-adv"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.isAdvanceReplacement ? "true" : "false"}
              onChange={(e) =>
                update("isAdvanceReplacement", e.target.value === "true")
              }
            >
              <option value="false">Standard Replacement (Return Received First)</option>
              <option value="true">
                Advance Replacement (Dispatched Prior to Defective Return)
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-ret-status"
            label="Defective Return Status"
          >
            <select
              id="wrma-ret-status"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.defectiveReturnStatus}
              onChange={(e) =>
                update(
                  "defectiveReturnStatus",
                  e.target.value as DefectiveReturnStatus,
                )
              }
            >
              <option value="PENDING_RETURN">
                Pending Defective Return from Customer
              </option>
              <option value="RETURNED_TO_QUARANTINE">
                Received into Quarantine Warehouse (+1 Qty, Unvalued)
              </option>
              <option value="OVERDUE">
                Overdue Return (Convert to Billable)
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-due-date"
            label="Defective Return Due Date"
          >
            <input
              id="wrma-due-date"
              type="date"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.defectiveReturnDueDate}
              onChange={(e) =>
                update("defectiveReturnDueDate", e.target.value)
              }
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-rec-date"
            label="Physical Quarantine Receipt Date"
          >
            <input
              id="wrma-rec-date"
              type="date"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.defectiveReceivedDate}
              onChange={(e) =>
                update("defectiveReceivedDate", e.target.value)
              }
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-disp-action"
            label="Quarantine Disposition Action"
          >
            <select
              id="wrma-disp-action"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.dispositionAction}
              onChange={(e) =>
                update(
                  "dispositionAction",
                  e.target.value as DefectiveDispositionAction,
                )
              }
            >
              <option value="PENDING_IN_QUARANTINE">
                Hold in Quarantine Pending Disposition
              </option>
              <option value="SCRAP_DISPOSAL">
                Scrap Disposal (-1 Quarantine Qty, 0 GL Write-Off)
              </option>
              <option value="SALVAGE_RECOVERY">
                Transfer to Salvage / Refurbished Stock (+GL Recovery)
              </option>
              <option value="VENDOR_RMA_RECOVERY">
                Return to Vendor / OEM for Credit Recovery
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-rule"
            label="Replacement Warranty Continuity Rule"
          >
            <select
              id="wrma-rule"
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
                Inherit Remaining Original Warranty & Buffer
              </option>
              <option value="NEW_FULL_WARRANTY">
                Start New Full Warranty Period
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-cost"
            label="Replacement Unit Inventory Cost (BDT)"
          >
            <input
              id="wrma-cost"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.replacementUnitCost}
              onChange={(e) =>
                update("replacementUnitCost", Number(e.target.value))
              }
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wrma-salvage"
            label="Recovered Salvage / Vendor Credit Value (BDT)"
          >
            <input
              id="wrma-salvage"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.salvageRecoveryValue}
              onChange={(e) =>
                update("salvageRecoveryValue", Number(e.target.value))
              }
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>
    </WarrantyFormLayout>
  );
}
