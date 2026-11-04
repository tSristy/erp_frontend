"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck2, Pencil } from "lucide-react";
import SearchableSelect, {
  type SearchableSelectOption,
} from "@/components/ui/SearchableSelect";
import { fetchProducts } from "@/services/inventory/product-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import {
  calculateWarrantyDeadlines,
  fetchWarrantyPolicies,
  getWarrantyRegistrationById,
  saveWarrantyRegistration,
} from "@/services/warranty-management/warranty-management-service";
import type { ProductRecord } from "@/types/inventory/product";
import type { BusinessPartnerRecord } from "@/types/inventory/business-partner";
import type {
  WarrantyPolicyRecord,
  WarrantyRegistrationRecord,
  WarrantyRegistrationStatus,
} from "@/types/warranty-management/warranty-management";
import WarrantyFormLayout, {
  WarrantyField,
  WarrantyFormSection,
  WarrantyStatusBadge,
  WarrantySummary,
  warrantyFieldGridClassName,
  warrantyInputClassName,
  type WarrantyManageMode,
} from "./WarrantyFormLayout";

type RegistrationFormData = Omit<WarrantyRegistrationRecord, "id">;

function emptyRegistration(): RegistrationFormData {
  const today = new Date().toISOString().slice(0, 10);
  const calc = calculateWarrantyDeadlines({
    startDate: today,
    durationMonths: 12,
    bufferDays: 15,
  });
  return {
    registrationNumber: "",
    serialNumber: "",
    batchNumber: "",
    productId: null,
    productCode: "",
    productName: "",
    customerId: null,
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    salesInvoiceNo: "",
    policyId: null,
    policyCode: "",
    policyName: "",
    startDate: today,
    durationMonths: 12,
    bufferDays: 15,
    standardExpiryDate: calc.standardExpiryDate,
    finalClaimDeadline: calc.finalClaimDeadline,
    replacesSerialNumber: "",
    replacedBySerialNumber: "",
    status: "ACTIVE",
    notes: "",
  };
}

export default function WarrantyRegistrationForm({
  mode = "create",
  id = null,
}: {
  mode?: WarrantyManageMode;
  id?: string | null;
}) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<RegistrationFormData>(() =>
    emptyRegistration(),
  );
  const [policies, setPolicies] = useState<WarrantyPolicyRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [customers, setCustomers] = useState<BusinessPartnerRecord[]>([]);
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
          throw new Error("No warranty registration was selected.");
        }
        const [loadedPolicies, prodRes, custRes, record] = await Promise.all([
          fetchWarrantyPolicies(),
          fetchProducts().catch(() => ({ data: [] })),
          fetchBusinessPartners().catch(() => ({ data: [] })),
          mode === "create"
            ? Promise.resolve(null)
            : getWarrantyRegistrationById(id!),
        ]);
        if (cancelled) return;
        setPolicies(loadedPolicies);
        setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
        setCustomers(Array.isArray(custRes.data) ? custRes.data : []);

        if (mode === "create") {
          const defaultPolicy = loadedPolicies[0];
          const today = new Date().toISOString().slice(0, 10);
          const months = defaultPolicy?.durationMonths ?? 12;
          const buffer = defaultPolicy?.bufferDays ?? 15;
          const calc = calculateWarrantyDeadlines({
            startDate: today,
            durationMonths: months,
            bufferDays: buffer,
          });
          setFormData({
            ...emptyRegistration(),
            policyId: defaultPolicy?.id ?? null,
            policyCode: defaultPolicy?.code || "",
            policyName: defaultPolicy?.name || "",
            durationMonths: months,
            bufferDays: buffer,
            standardExpiryDate: calc.standardExpiryDate,
            finalClaimDeadline: calc.finalClaimDeadline,
          });
        } else if (record) {
          setFormData({
            registrationNumber: record.registrationNumber || "",
            serialNumber: record.serialNumber || "",
            batchNumber: record.batchNumber || "",
            productId: record.productId ?? null,
            productCode: record.productCode || "",
            productName: record.productName || "",
            customerId: record.customerId ?? null,
            customerName: record.customerName || "",
            customerPhone: record.customerPhone || "",
            customerEmail: record.customerEmail || "",
            salesInvoiceNo: record.salesInvoiceNo || "",
            policyId: record.policyId ?? null,
            policyCode: record.policyCode || "",
            policyName: record.policyName || "",
            startDate: record.startDate || new Date().toISOString().slice(0, 10),
            durationMonths: Number(record.durationMonths ?? 12),
            bufferDays: Number(record.bufferDays ?? 15),
            standardExpiryDate: record.standardExpiryDate || "",
            finalClaimDeadline: record.finalClaimDeadline || "",
            replacesSerialNumber: record.replacesSerialNumber || "",
            replacedBySerialNumber: record.replacedBySerialNumber || "",
            status: record.status || "ACTIVE",
            notes: record.notes || "",
          });
        } else {
          throw new Error("The requested warranty registration could not be found.");
        }
        setReady(true);
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Unable to load warranty registration.",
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
      }),
    [formData.startDate, formData.durationMonths, formData.bufferDays],
  );

  const update = <K extends keyof RegistrationFormData>(
    key: K,
    value: RegistrationFormData[K],
  ) => setFormData((prev) => ({ ...prev, [key]: value }));

  const handleSelectPolicy = (policyIdStr: string) => {
    const selected = policies.find((p) => String(p.id) === policyIdStr);
    if (!selected) {
      update("policyId", null);
      return;
    }
    const calc = calculateWarrantyDeadlines({
      startDate: formData.startDate,
      durationMonths: selected.durationMonths,
      bufferDays: selected.bufferDays,
    });
    setFormData((prev) => ({
      ...prev,
      policyId: selected.id,
      policyCode: selected.code,
      policyName: selected.name,
      durationMonths: selected.durationMonths,
      bufferDays: selected.bufferDays,
      standardExpiryDate: calc.standardExpiryDate,
      finalClaimDeadline: calc.finalClaimDeadline,
    }));
  };

  const handleSelectProduct = (prodIdStr: string) => {
    const selected = products.find((p) => String(p.id) === prodIdStr);
    if (!selected) {
      update("productId", null);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      productId: Number(selected.id),
      productCode: selected.sku || selected.code || "",
      productName: selected.name || "",
    }));
  };

  const handleSelectCustomer = (custIdStr: string) => {
    const selected = customers.find((c) => String(c.id) === custIdStr);
    if (!selected) {
      update("customerId", null);
      return;
    }
    setFormData((prev) => ({
      ...prev,
      customerId: Number(selected.id),
      customerName: selected.name || "",
      customerPhone: selected.phone || prev.customerPhone,
      customerEmail: selected.email || prev.customerEmail,
    }));
  };

  const productOptions: SearchableSelectOption[] = [
    { value: "", label: "Manual Product Entry / Select Product..." },
    ...products.map((p) => ({
      value: String(p.id),
      label: `${p.sku || p.code || p.id} - ${p.name}`,
    })),
  ];

  const customerOptions: SearchableSelectOption[] = [
    { value: "", label: "Manual Customer Entry / Select Customer..." },
    ...customers.map((c) => ({
      value: String(c.id),
      label: `${c.code ? `${c.code} - ` : ""}${c.name}`,
    })),
  ];

  const handleSubmit = async () => {
    if (!ready || saveLock.current) return;
    if (!formData.serialNumber.trim()) {
      setErrorMessage("Serial Number is required.");
      return;
    }
    if (!formData.productName.trim()) {
      setErrorMessage("Product Name is required.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveWarrantyRegistration(
        {
          ...formData,
          standardExpiryDate: liveDates.standardExpiryDate,
          finalClaimDeadline: liveDates.finalClaimDeadline,
        },
        mode === "edit" && id ? id : undefined,
      );
      router.push("/warranty-management/registrations");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save warranty registration.",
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
          ? "Register Product Warranty"
          : mode === "edit"
            ? "Edit Warranty Registration"
            : "Warranty Registration Details"
      }
      subtitle="Activate serialized product warranty and compute Standard Expiry + Buffer Warranty Days."
      backHref="/warranty-management/registrations"
      mode={mode}
      icon={CalendarCheck2}
      loading={loading}
      saving={saving}
      submitDisabled={!ready}
      submitLabel={mode === "edit" ? "Update Registration" : "Activate Warranty"}
      errorMessage={errorMessage}
      onSubmit={handleSubmit}
      actions={
        isView && id ? (
          <Link
            href={`/warranty-management/registrations/${encodeURIComponent(id)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700"
          >
            <Pencil size={14} />
            Edit
          </Link>
        ) : undefined
      }
      aside={
        <WarrantySummary
          title="Entitlement & Buffer Calculation"
          rows={[
            {
              label: "Registration No",
              value: formData.registrationNumber || "Auto-generated",
            },
            {
              label: "Serial Number",
              value: formData.serialNumber || "—",
            },
            {
              label: "Warranty Start Date",
              value: formData.startDate || "—",
            },
            {
              label: "Duration + Buffer",
              value: `${formData.durationMonths} Months + ${formData.bufferDays} Buffer Days`,
            },
            {
              label: "Standard Expiry Date",
              value: (
                <span className="font-mono font-bold text-accent-blue">
                  {liveDates.standardExpiryDate}
                </span>
              ),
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
              label: "Current Eligibility",
              value: (
                <WarrantyStatusBadge status={liveDates.eligibilityStatus} />
              ),
            },
            {
              label: "Registration Status",
              value: <WarrantyStatusBadge status={formData.status} />,
            },
          ]}
        />
      }
    >
      <WarrantyFormSection
        title="Product & Serial Identification"
        description="Link a serialized or batch-tracked item to a warranty policy."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField
            htmlFor="wreg-serial"
            label="Serial / IMEI Number"
            required
          >
            <input
              id="wreg-serial"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.serialNumber}
              onChange={(e) => update("serialNumber", e.target.value)}
              placeholder="e.g., SN-INV-2026-8801"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-batch" label="Batch / Lot Number">
            <input
              id="wreg-batch"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.batchNumber}
              onChange={(e) => update("batchNumber", e.target.value)}
              placeholder="e.g., BATCH-26A"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-prod-select" label="Inventory Product Lookup">
            <SearchableSelect
              disabled={disabled}
              options={productOptions}
              value={formData.productId ? String(formData.productId) : ""}
              onChange={(event) => handleSelectProduct(event.target.value)}
              placeholder="Search Inventory Product..."
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-prod-name" label="Product Name" required>
            <input
              id="wreg-prod-name"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.productName}
              onChange={(e) => update("productName", e.target.value)}
              placeholder="Smart Hybrid Power Inverter 5kW"
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Customer & Sales Invoice Reference"
        description="Record the customer and sales invoice that triggered the warranty."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wreg-cust-select" label="Business Partner Lookup">
            <SearchableSelect
              disabled={disabled}
              options={customerOptions}
              value={formData.customerId ? String(formData.customerId) : ""}
              onChange={(event) => handleSelectCustomer(event.target.value)}
              placeholder="Search Customer / Partner..."
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-cust-name" label="Customer Name" required>
            <input
              id="wreg-cust-name"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.customerName}
              onChange={(e) => update("customerName", e.target.value)}
              placeholder="Customer or company name"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-phone" label="Customer Phone">
            <input
              id="wreg-phone"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.customerPhone}
              onChange={(e) => update("customerPhone", e.target.value)}
              placeholder="017XXXXXXXX"
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-invoice" label="Sales Invoice / POS Receipt No">
            <input
              id="wreg-invoice"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.salesInvoiceNo}
              onChange={(e) => update("salesInvoiceNo", e.target.value)}
              placeholder="SINV-2026-0142"
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>

      <WarrantyFormSection
        title="Warranty Policy & Buffer Deadline Calculation"
        description="Select a policy or customize duration months and buffer days. Dates update automatically."
      >
        <div className={warrantyFieldGridClassName}>
          <WarrantyField htmlFor="wreg-policy" label="Warranty Policy">
            <select
              id="wreg-policy"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.policyId ? String(formData.policyId) : ""}
              onChange={(e) => handleSelectPolicy(e.target.value)}
            >
              <option value="">Custom Duration / Select Policy...</option>
              {policies.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.code} — {p.name} ({p.durationMonths}M + {p.bufferDays}D Buffer)
                </option>
              ))}
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wreg-start"
            label="Warranty Start Date (Sale / Delivery Date)"
            required
          >
            <input
              id="wreg-start"
              type="date"
              required
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.startDate}
              onChange={(e) => update("startDate", e.target.value)}
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-months" label="Warranty Duration (Months)">
            <input
              id="wreg-months"
              type="number"
              min={0}
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.durationMonths}
              onChange={(e) => update("durationMonths", Number(e.target.value))}
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wreg-buffer"
            label="Buffer Warranty Days"
            hint="Added to Standard Expiry Date to calculate Final Claim Deadline."
          >
            <input
              id="wreg-buffer"
              type="number"
              min={0}
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.bufferDays}
              onChange={(e) => update("bufferDays", Number(e.target.value))}
            />
          </WarrantyField>

          <WarrantyField htmlFor="wreg-status" label="Registration Status">
            <select
              id="wreg-status"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.status}
              onChange={(e) =>
                update("status", e.target.value as WarrantyRegistrationStatus)
              }
            >
              <option value="ACTIVE">Active</option>
              <option value="IN_CLAIM">In Active Claim</option>
              <option value="REPLACED">Replaced by New Unit</option>
              <option value="EXPIRED">Expired</option>
              <option value="VOIDED">Voided</option>
            </select>
          </WarrantyField>

          <WarrantyField
            htmlFor="wreg-replaced-by"
            label="Replaced By Serial (Lineage)"
          >
            <input
              id="wreg-replaced-by"
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.replacedBySerialNumber}
              onChange={(e) => update("replacedBySerialNumber", e.target.value)}
              placeholder="Populated automatically on replacement"
            />
          </WarrantyField>

          <WarrantyField
            htmlFor="wreg-notes"
            label="Notes / Amendment Remarks"
            className="md:col-span-2"
          >
            <textarea
              id="wreg-notes"
              rows={2}
              className={warrantyInputClassName}
              disabled={disabled}
              value={formData.notes}
              onChange={(e) => update("notes", e.target.value)}
              placeholder="Optional installation reference or sale date amendment justification..."
            />
          </WarrantyField>
        </div>
      </WarrantyFormSection>
    </WarrantyFormLayout>
  );
}
