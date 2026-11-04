"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Pencil, Search } from "lucide-react";
import { fetchWarehouses } from "@/services/inventory/warehouse-service";
import {
  addDaysToDate,
  calculateClaimFinancialImpact,
  calculateWarrantyDeadlines,
  fetchWarrantyRegistrations,
  getWarrantyClaimById,
  lookupSerialEntitlement,
  saveWarrantyClaim,
} from "@/services/warranty-management/warranty-management-service";
import type { WarehouseRecord } from "@/types/inventory/warehouse";
import type {
  DefectiveReturnStatus,
  WarrantyAccountingMethod,
  WarrantyClaimRecord,
  WarrantyClaimStatus,
  WarrantyFailureCause,
  WarrantyIssueCategory,
  WarrantyRegistrationRecord,
  WarrantyResolutionType,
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

type ClaimFormData = Omit<WarrantyClaimRecord, "id">;

const LIFECYCLE_STAGES: WarrantyClaimStatus[] = [
  "SUBMITTED",
  "UNDER_INSPECTION",
  "APPROVED",
  "ADVANCE_REPLACED",
  "IN_REPAIR",
  "SETTLED",
  "CLOSED",
];

function emptyClaim(): ClaimFormData {
  const today = new Date().toISOString().slice(0, 10);
  const calc = calculateWarrantyDeadlines({
    startDate: today,
    durationMonths: 12,
    bufferDays: 15,
    referenceDate: today,
  });
  return {
    claimNumber: "",
    claimDate: today,
    registrationId: null,
    registrationNumber: "",
    serialNumber: "",
    batchNumber: "",
    productId: null,
    productCode: "",
    productName: "",
    customerId: null,
    customerName: "",
    customerPhone: "",
    salesInvoiceNo: "",
    policyId: null,
    policyName: "Standard 12M + 15D Buffer Replacement Policy",
    startDate: today,
    durationMonths: 12,
    bufferDays: 15,
    standardExpiryDate: calc.standardExpiryDate,
    finalClaimDeadline: calc.finalClaimDeadline,
    daysToFinalDeadline: calc.daysToFinalDeadline,
    eligibilityStatus: calc.eligibilityStatus,
    isCommercialException: false,
    issueCategory: "HARDWARE_FAILURE",
    issueDescription: "",
    diagnosticMeasurements: "",
    inspectionNotes: "",
    failureCause: "MANUFACTURING_DEFECT",
    status: "SUBMITTED",
    rejectionReason: "",
    resolutionType: "FREE_REPLACEMENT",
    isAdvanceReplacement: false,
    defectiveReturnDueDate: "",
    defectiveReturnStatus: "NOT_REQUIRED",
    replacementSerialNumber: "",
    returnWarehouseId: null,
    returnWarehouseName: "Quarantine / RMA Warehouse",
    dispatchWarehouseId: null,
    dispatchWarehouseName: "Central Finished Goods WH",
    partsOrUnitCost: 0,
    laborCost: 0,
    customerCopayAmount: 0,
    salvageRecoveryAmount: 0,
    netWarrantyExpense: 0,
    accountingMethod: "DIRECT_EXPENSE",
    debitAccountLabel: "6050 - Warranty Claim Expense",
    creditAccountLabel: "1040 - Finished Goods Inventory",
    glPosted: false,
    journalReference: "",
    approvedBy: "",
    remarks: "",
  };
}

export default function WarrantyClaimForm({
  mode = "create",
  id = null,
}: {
  mode?: WarrantyManageMode;
  id?: string | null;
}) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<ClaimFormData>(() => emptyClaim());
  const [registrations, setRegistrations] = useState<
    WarrantyRegistrationRecord[]
  >([]);
  const [warehouses, setWarehouses] = useState<WarehouseRecord[]>([]);
  const [lookupBanner, setLookupBanner] = useState<string>("");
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
          throw new Error("No warranty claim was selected.");
        }
        const [regs, whRes, record] = await Promise.all([
          fetchWarrantyRegistrations(),
          fetchWarehouses().catch(() => ({ data: [] })),
          mode === "create"
            ? Promise.resolve(null)
            : getWarrantyClaimById(id!),
        ]);
        if (cancelled) return;
        setRegistrations(regs);
        setWarehouses(Array.isArray(whRes.data) ? whRes.data : []);

        if (mode === "create") {
          setFormData(emptyClaim());
        } else if (record) {
          setFormData({
            ...emptyClaim(),
            ...record,
          });
        } else {
          throw new Error("The requested warranty claim could not be found.");
        }
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load warranty claim.",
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

  const liveDates = useMemo(
    () =>
      calculateWarrantyDeadlines({
        startDate: formData.startDate,
        durationMonths: formData.durationMonths,
        bufferDays: formData.bufferDays,
        referenceDate: formData.claimDate,
      }),
    [
      formData.startDate,
      formData.durationMonths,
      formData.bufferDays,
      formData.claimDate,
    ],
  );

  const liveFinancials = useMemo(
    () =>
      calculateClaimFinancialImpact({
        partsOrUnitCost: formData.partsOrUnitCost,
        laborCost: formData.laborCost,
        customerCopayAmount: formData.customerCopayAmount,
        salvageRecoveryAmount: formData.salvageRecoveryAmount,
        resolutionType: formData.resolutionType,
        accountingMethod: formData.accountingMethod,
      }),
    [
      formData.partsOrUnitCost,
      formData.laborCost,
      formData.customerCopayAmount,
      formData.salvageRecoveryAmount,
      formData.resolutionType,
      formData.accountingMethod,
    ],
  );

  const update = <K extends keyof ClaimFormData>(
    key: K,
    value: ClaimFormData[K],
  ) => setFormData((prev) => ({ ...prev, [key]: value }));

  const handleSelectRegistration = (regIdStr: string) => {
    const reg = registrations.find((r) => String(r.id) === regIdStr);
    if (!reg) return;
    const calc = calculateWarrantyDeadlines({
      startDate: reg.startDate,
      durationMonths: reg.durationMonths,
      bufferDays: reg.bufferDays,
      referenceDate: formData.claimDate,
    });
    setFormData((prev) => ({
      ...prev,
      registrationId: reg.id,
      registrationNumber: reg.registrationNumber,
      serialNumber: reg.serialNumber,
      batchNumber: reg.batchNumber,
      productId: reg.productId ?? null,
      productCode: reg.productCode,
      productName: reg.productName,
      customerId: reg.customerId ?? null,
      customerName: reg.customerName,
      customerPhone: reg.customerPhone,
      salesInvoiceNo: reg.salesInvoiceNo,
      policyId: reg.policyId ?? null,
      policyName: reg.policyName,
      startDate: reg.startDate,
      durationMonths: reg.durationMonths,
      bufferDays: reg.bufferDays,
      standardExpiryDate: calc.standardExpiryDate,
      finalClaimDeadline: calc.finalClaimDeadline,
      daysToFinalDeadline: calc.daysToFinalDeadline,
      eligibilityStatus: calc.eligibilityStatus,
    }));
    setLookupBanner(
      `Loaded registration ${reg.registrationNumber} — Standard Expiry: ${calc.standardExpiryDate}, Final Claim Deadline (+${reg.bufferDays}d Buffer): ${calc.finalClaimDeadline}.`,
    );
  };

  const handleVerifySerial = async () => {
    if (!formData.serialNumber.trim()) return;
    setErrorMessage("");
    setLookupBanner("");
    const res = await lookupSerialEntitlement(
      formData.serialNumber.trim(),
      formData.claimDate,
    );
    if (!res.found || !res.registration || !res.dates) {
      setErrorMessage(
        `Serial "${formData.serialNumber}" was not found in Warranty Registrations. You may still log the claim manually or mark Commercial Exception.`,
      );
      return;
    }
    const reg = res.registration;
    const dates = res.dates;
    setFormData((prev) => ({
      ...prev,
      registrationId: reg.id,
      registrationNumber: reg.registrationNumber,
      serialNumber: reg.serialNumber,
      batchNumber: reg.batchNumber,
      productId: reg.productId ?? null,
      productCode: reg.productCode,
      productName: reg.productName,
      customerId: reg.customerId ?? null,
      customerName: reg.customerName,
      customerPhone: reg.customerPhone,
      salesInvoiceNo: reg.salesInvoiceNo,
      policyId: reg.policyId ?? null,
      policyName: reg.policyName,
      startDate: reg.startDate,
      durationMonths: reg.durationMonths,
      bufferDays: reg.bufferDays,
      standardExpiryDate: dates.standardExpiryDate,
      finalClaimDeadline: dates.finalClaimDeadline,
      daysToFinalDeadline: dates.daysToFinalDeadline,
      eligibilityStatus: dates.eligibilityStatus,
      accountingMethod:
        res.policy?.accountingMethod || prev.accountingMethod,
    }));
    setLookupBanner(
      `Verified Serial ${reg.serialNumber} (${reg.productName}) — Eligibility: ${dates.eligibilityStatus.replaceAll("_", " ")} (${dates.daysToFinalDeadline} days to final deadline).`,
    );
  };

  const handleResolutionChange = (nextRes: WarrantyResolutionType) => {
    const isAdv = nextRes === "ADVANCE_REPLACEMENT";
    setFormData((prev) => ({
      ...prev,
      resolutionType: nextRes,
      isAdvanceReplacement: isAdv,
      defectiveReturnDueDate: isAdv
        ? prev.defectiveReturnDueDate || addDaysToDate(prev.claimDate, 14)
        : prev.defectiveReturnDueDate,
      defectiveReturnStatus: isAdv ? "PENDING_RETURN" : "NOT_REQUIRED",
    }));
  };

  const handleSubmit = async () => {
    if (!ready || saveLock.current) return;
    if (!formData.serialNumber.trim()) {
      setErrorMessage("Serial Number is required.");
      return;
    }
    if (!formData.issueDescription.trim()) {
      setErrorMessage("Issue / Defect Description is required.");
      return;
    }
    if (formData.status === "REJECTED" && !formData.rejectionReason.trim()) {
      setErrorMessage(
        "Rejection Reason is mandatory when rejecting a warranty claim.",
      );
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveWarrantyClaim(
        {
          ...formData,
          standardExpiryDate: liveDates.standardExpiryDate,
          finalClaimDeadline: liveDates.finalClaimDeadline,
          daysToFinalDeadline: liveDates.daysToFinalDeadline,
          eligibilityStatus: liveDates.eligibilityStatus,
          netWarrantyExpense: liveFinancials.netWarrantyExpense,
          debitAccountLabel: liveFinancials.debitAccountLabel,
          creditAccountLabel: liveFinancials.creditAccountLabel,
        },
        mode === "edit" && id ? id : undefined,
      );
      router.push("/warranty-management/claims");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save warranty claim.",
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
          ? "Log Warranty Claim & Lifecycle Assessment"
          : mode === "edit"
            ? "Manage Warranty Claim Lifecycle"
            : "Warranty Claim Details"
      }
      subtitle="Verify Buffer Warranty Days entitlement, manage generic claim lifecycle stages, authorize Advance Replacement, and preview GL financial impact."
      backHref="/warranty-management/claims"
      mode={mode}
      icon={ClipboardCheck}
      loading={loading}
      saving={saving}
      submitDisabled={!ready}
      submitLabel={mode === "edit" ? "Update Claim & Financials" : "Submit Warranty Claim"}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      actions={
        isView && id ? (
          <Link
            href={`/warranty-management/claims/${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700"
          >
            <Pencil size={14} />
            Edit
          </Link>
        ) : undefined
      }
      aside={
        <>
          <WarrantySummary
            title="Entitlement & Buffer Summary"
            rows={[
              {
                label: "Claim Number",
                value: formData.claimNumber || "Auto-generated",
              },
              {
                label: "Serial Number",
                value: formData.serialNumber || "—",
              },
              {
                label: "Warranty Start",
                value: formData.startDate || "—",
              },
              {
                label: "Policy Terms",
                value: `${formData.durationMonths}M + ${formData.bufferDays}D Buffer`,
              },
              {
                label: "Standard Expiry",
                value: liveDates.standardExpiryDate,
              },
              {
                label: "Final Claim Deadline",
                value: (
                  <span className="font-mono font-bold text-emerald-700">
                    {liveDates.finalClaimDeadline}
                  </span>
                ),
              },
              {
                label: "Days to Final Deadline",
                value: `${liveDates.daysToFinalDeadline} days`,
              },
              {
                label: "Entitlement Status",
                value: (
                  <WarrantyStatusBadge status={liveDates.eligibilityStatus} />
                ),
              },
              {
                label: "Lifecycle Stage",
                value: <WarrantyStatusBadge status={formData.status} />,
              },
            ]}
          />

          <WarrantySummary
            title="Financial & GL Impact Preview"
            rows={[
              {
                label: "Resolution Mode",
                value: formatWarrantyStatus(formData.resolutionType),
              },
              {
                label: "Gross Unit / Parts + Labor",
                value: formatWarrantyCurrency(liveFinancials.grossCost),
              },
              {
                label: "Less: Customer Co-Pay",
                value: formatWarrantyCurrency(formData.customerCopayAmount),
              },
              {
                label: "Less: Salvage Recovery",
                value: formatWarrantyCurrency(formData.salvageRecoveryAmount),
              },
              {
                label: "Net Warranty Expense",
                value: (
                  <span className="text-sm font-black text-rose-600">
                    {formatWarrantyCurrency(liveFinancials.netWarrantyExpense)}
                  </span>
                ),
              },
              {
                label: "Debit (Dr) Account",
                value: liveFinancials.debitAccountLabel,
              },
              {
                label: "Credit (Cr) Account",
                value: liveFinancials.creditAccountLabel,
              },
              {
                label: "Advance Return Status",
                value: (
                  <WarrantyStatusBadge
                    status={formData.defectiveReturnStatus}
                  />
                ),
              },
            ]}
          />
        </>
      }
    >
      {/* Visual Claim Lifecycle Bar */}
      <WarrantyFormSection
        title="Generic Claim Lifecycle Stage"
        description="Progress the claim from initial submission through inspection, approval, advance replacement/repair, settlement, and financial closure."
      >
        <div className="mb-4 flex flex-wrap gap-2">
          {LIFECYCLE_STAGES.map((stage, idx) => {
            const isCurrent = formData.status === stage;
            return (
              <button
                key={stage}
                type="button"
                disabled={disabled}
                onClick={() => update("status", stage)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold uppercase transition-all ${
                  isCurrent
                    ? "bg-accent-blue text-white shadow-sm"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-[10px]">
                  {idx + 1}
                </span>
                {formatWarrantyStatus(stage)}
              </button>
            );
          })}
          <button
            type="button"
            disabled={disabled}
            onClick={() => update("status", "REJECTED")}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold uppercase transition-all ${
              formData.status === "REJECTED"
                ? "bg-rose-600 text-white shadow-sm"
                : "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            Rejected
          </button>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Serial Lookup & Buffer Warranty Entitlement"
        description="Select a registered product or scan a serial number to verify Standard Warranty Expiry and Buffer Warranty Days."
      >
        {lookupBanner && (
          <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            {lookupBanner}
          </div>
        )}
        <div className={warrantyFieldGridClassName}>
          <WarrantyField
            htmlFor="wclm-reg-select"
            label="Select Registered Product Warranty"
          >
            <select
              id="wclm-reg-select"
              className={warrantyInputClassName}
              disabled={disabled}
              value={
                formData.registrationId ? String(formData.registrationId) : ""
              }
              onChange={(e) => handleSelectRegistration(e.target.value)}
            >
              <option value="">Select Registered Serial / Product...</option>
              {registrations.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.serialNumber} — {r.productName} ({r.customerName})
                </option>
              ))}
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-serial"
            label="Serial / Batch Number"
            required
          >
            <div className="flex gap-2">
              <input
                id="wclm-serial"
                required
                className={warrantyInputClassName}
                disabled={disabled}
                value={formData.serialNumber}
                onChange={(e) => update("serialNumber", e.target.value)}
                placeholder="Scan or enter serial number..."
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => void handleVerifySerial()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-slate-800"
              >
                <Search size={14} />
                Verify
              </button>
            </div>
          </WarrantyField>

          <WarrantyField htmlFor="wclm-claim-date" label="Claim Date" required>
            <input
              id="wclm-claim-date"
              type="date"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.claimDate}
              onChange={(e) => update("claimDate", e.target.value)}
            />
          </WarrantyField>

          <WarrantyField htmlFor="wclm-product" label="Product Name" required>
            <input
              id="wclm-product"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.productName}
              onChange={(e) => update("productName", e.target.value)}
              placeholder="Product name"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wclm-customer" label="Customer Name" required>
            <input
              id="wclm-customer"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.customerName}
              onChange={(e) => update("customerName", e.target.value)}
              placeholder="Customer name"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wclm-invoice" label="Sales Invoice No">
            <input
              id="wclm-invoice"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.salesInvoiceNo}
              onChange={(e) => update("salesInvoiceNo", e.target.value)}
              placeholder="SINV-2026-0142"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wclm-start" label="Warranty Start Date">
            <input
              id="wclm-start"
              type="date"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.startDate}
              onChange={(e) => update("startDate", e.target.value)}
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-buffer"
            label="Duration (Months) / Buffer Days"
          >
            <div className="grid grid-cols-2 gap-3">
              <input
                id="wclm-buffer"
                type="number"
                min={0}
                className={warrantyInputClassName}
                disabled={disabled}
                value={formData.durationMonths}
                onChange={(e) =>
                  update("durationMonths", Number(e.target.value))
                }
                placeholder="Months"
              />
              <input
                type="number"
                min={0}
                className={warrantyInputClassName}
                disabled={disabled}
                value={formData.bufferDays}
                onChange={(e) => update("bufferDays", Number(e.target.value))}
                placeholder="Buffer Days"
              />
            </div>
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Generic Technical Diagnosis & Inspection"
        description="Record generic issue category, diagnostic measurements, root cause analysis, and inspection notes."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wclm-issue-cat" label="Issue Category">
            <select
              id="wclm-issue-cat"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.issueCategory}
              onChange={(e) =>
                update("issueCategory", e.target.value as WarrantyIssueCategory)
              }
            >
              <option value="HARDWARE_FAILURE">Hardware / Component Failure</option>
              <option value="PERFORMANCE_DEGRADATION">
                Performance / Capacity Degradation
              </option>
              <option value="MANUFACTURING_DEFECT">Manufacturing / Assembly Defect</option>
              <option value="DOA_DEAD_ON_ARRIVAL">Dead on Arrival (DOA)</option>
              <option value="POWER_OR_ELECTRICAL">Power / Electrical Fault</option>
              <option value="PHYSICAL_DAMAGE">Physical / External Damage</option>
              <option value="OTHER">Other Defect</option>
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wclm-cause" label="Inspected Failure Cause">
            <select
              id="wclm-cause"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.failureCause}
              onChange={(e) =>
                update("failureCause", e.target.value as WarrantyFailureCause)
              }
            >
              <option value="MANUFACTURING_DEFECT">
                Verified Manufacturing / Material Defect
              </option>
              <option value="COMPONENT_WEAR">Covered Component Wear</option>
              <option value="EXTERNAL_OR_MISUSE">
                Customer Misuse / External Surge (Non-Warranty)
              </option>
              <option value="NO_FAULT_FOUND">No Fault Found (NFF)</option>
              <option value="PENDING_DIAGNOSIS">Pending Technical Diagnosis</option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-diag"
            label="Diagnostic Measurements / Error Codes"
          >
            <input
              id="wclm-diag"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.diagnosticMeasurements}
              onChange={(e) => update("diagnosticMeasurements", e.target.value)}
              placeholder="e.g., Error Code E-404, bench test output, thermal reading..."
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-exception"
            label="Commercial Exception Override"
          >
            <select
              id="wclm-exception"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.isCommercialException ? "true" : "false"}
              onChange={(e) =>
                update("isCommercialException", e.target.value === "true")
              }
            >
              <option value="false">Standard Policy Entitlement</option>
              <option value="true">
                Authorized Commercial Goodwill Override
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-issue-desc"
            label="Reported Issue & Defect Description"
            required
            className="md:col-span-2"
          >
            <textarea
              id="wclm-issue-desc"
              rows={2}
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.issueDescription}
              onChange={(e) => update("issueDescription", e.target.value)}
              placeholder="Describe the customer complaint and failure symptoms..."
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-insp-notes"
            label="Technical Inspection & Approval Notes"
            className="md:col-span-2"
          >
            <textarea
              id="wclm-insp-notes"
              rows={2}
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.inspectionNotes}
              onChange={(e) => update("inspectionNotes", e.target.value)}
              placeholder="Lab technician findings, test evidence, and approval remarks..."
            />
          </WarrantyField>

          {formData.status === "REJECTED" && (
            <WarrantyField
              htmlFor="wclm-reject-reason"
              label="Mandatory Rejection Reason"
              required
              className="md:col-span-2"
            >
              <input
                id="wclm-reject-reason"
                required
                className={warrantyInputClassName}
                disabled={disabled}
                value={formData.rejectionReason}
                onChange={(e) => update("rejectionReason", e.target.value)}
                placeholder="Specify policy or technical reason for rejecting this claim..."
              />
            </WarrantyField>
          )}
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Resolution, Advance Replacement & Financial GL Impact"
        description="Configure settlement method, Advance Replacement defective-return tracking, and Finance GL cost impact."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wclm-res-type" label="Claim Resolution Type">
            <select
              id="wclm-res-type"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.resolutionType}
              onChange={(e) =>
                handleResolutionChange(
                  e.target.value as WarrantyResolutionType,
                )
              }
            >
              <option value="FREE_REPLACEMENT">
                Free Replacement (Zero Customer Charge)
              </option>
              <option value="ADVANCE_REPLACEMENT">
                Advance Replacement (Dispatch Before Defective Return)
              </option>
              <option value="REPAIR">
                In-House Repair (Parts & Labor Covered)
              </option>
              <option value="PRORATED_REPLACEMENT">
                Pro-Rated Replacement (With Customer Co-Pay)
              </option>
              <option value="CREDIT_NOTE_REFUND">
                Financial Credit Note / Refund
              </option>
            </select>
          </WarrantyField>

          <WarrantyField htmlFor="wclm-acct-method" label="GL Accounting Method">
            <select
              id="wclm-acct-method"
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
                Direct Warranty Expense (Dr Expense GL / Cr Inventory or AR)
              </option>
              <option value="PROVISION_OFFSET">
                Warranty Provision Offset (Dr Provision GL / Cr Inventory or AR)
              </option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-rep-serial"
            label="Replacement Serial Number (If Replaced)"
          >
            <input
              id="wclm-rep-serial"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.replacementSerialNumber}
              onChange={(e) =>
                update("replacementSerialNumber", e.target.value)
              }
              placeholder="e.g., SN-POS-2026-9902"
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-def-status"
            label="Defective Unit Return Status"
          >
            <select
              id="wclm-def-status"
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
              <option value="NOT_REQUIRED">
                Standard Return / Not Advance
              </option>
              <option value="PENDING_RETURN">
                Advance Dispatched — Pending Defective Return
              </option>
              <option value="RETURNED_TO_QUARANTINE">
                Defective Unit Received into Quarantine (Unvalued)
              </option>
              <option value="OVERDUE">
                Overdue Return (Flagged for Billing)
              </option>
            </select>
          </WarrantyField>

          {formData.isAdvanceReplacement && (
            <WarrantyField
              htmlFor="wclm-return-due"
              label="Advance Replacement Defective Return Due Date"
              hint="Deadline for customer/partner to return the defective item into Quarantine."
            >
              <input
                id="wclm-return-due"
                type="date"
                className={warrantyInputClassName}
                disabled={disabled}
                value={formData.defectiveReturnDueDate}
                onChange={(e) =>
                  update("defectiveReturnDueDate", e.target.value)
                }
              />
            </WarrantyField>
          )}

          <WarrantyField
            htmlFor="wclm-wh"
            label="Return / Quarantine Warehouse"
          >
            <select
              id="wclm-wh"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.returnWarehouseName}
              onChange={(e) => update("returnWarehouseName", e.target.value)}
            >
              <option value="Quarantine / RMA Warehouse">
                Quarantine / RMA Warehouse (Unvalued Subledger)
              </option>
              <option value="Service Repair Center">Service Repair Center</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.code ? `${w.code} - ${w.name}` : w.name}
                </option>
              ))}
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-unit-cost"
            label="Replacement Unit / Spare Parts Cost (BDT)"
          >
            <input
              id="wclm-unit-cost"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.partsOrUnitCost}
              onChange={(e) =>
                update("partsOrUnitCost", Number(e.target.value))
              }
            />
          </WarrantyField>

          <WarrantyField htmlFor="wclm-labor-cost" label="Service / Labor Cost (BDT)">
            <input
              id="wclm-labor-cost"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.laborCost}
              onChange={(e) => update("laborCost", Number(e.target.value))}
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-copay"
            label="Customer Co-Pay / Prorated Charge (BDT)"
          >
            <input
              id="wclm-copay"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.customerCopayAmount}
              onChange={(e) =>
                update("customerCopayAmount", Number(e.target.value))
              }
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wclm-salvage"
            label="Salvage / Vendor Recovery Offset (BDT)"
          >
            <input
              id="wclm-salvage"
              type="number"
              min={0}
              step="0.01"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.salvageRecoveryAmount}
              onChange={(e) =>
                update("salvageRecoveryAmount", Number(e.target.value))
              }
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>
    </WarrantyFormLayout>
  );
}
