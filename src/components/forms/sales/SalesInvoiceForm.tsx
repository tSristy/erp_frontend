"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type {
  SalesInvoiceDetailFormData,
  SalesInvoiceFieldConfig,
  SalesInvoiceFormData,
  SalesInvoiceSelectOption,
} from "@/types/sales/sales-invoice";
import {
  buildSalesInvoicePayload,
  createSalesInvoice,
  createSalesInvoiceDetail,
  emptySalesInvoiceFormData,
  fetchSalesInvoiceDependencyOptions,
  getSalesInvoice,
  updateSalesInvoice,
} from "@/services/sales/sales-invoice-service";
import { getDelivery } from "@/services/sales/delivery-service";

type SalesFormMode = "create" | "edit" | "view";

type SalesInvoiceFormProps = {
  mode?: SalesFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: SalesInvoiceSelectOption[];
  warehouses: SalesInvoiceSelectOption[];
  products: SalesInvoiceSelectOption[];
  deliveryNotes: SalesInvoiceSelectOption[];
  deliveryNoteDetails: SalesInvoiceSelectOption[];
};

const invoiceStatusOptions: SalesInvoiceSelectOption[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

const invoiceTypeOptions: SalesInvoiceSelectOption[] = [
  { value: "INVOICE", label: "Invoice" },
  { value: "CREDIT_MEMO", label: "Credit Memo" },
];

function isMeaningfulInvoiceDeliveryDetail(detail: { product?: string; quantity?: number; unitCost?: number }) {
  return Boolean(detail.product && Number(detail.quantity ?? 0) > 0);
}

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  warehouses: [],
  products: [],
  deliveryNotes: [],
  deliveryNoteDetails: [],
};

export default function SalesInvoiceForm({ mode = "create", id = null }: SalesInvoiceFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<SalesInvoiceFormData>(emptySalesInvoiceFormData);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = isViewMode
    ? "View Sales Invoice"
    : isEditMode
      ? "Edit Sales Invoice"
      : "Create New Sales Invoice";

  const headerFields = useMemo<SalesInvoiceFieldConfig[]>(() => [
    { key: "invoiceNo", label: "Invoice No", type: "text", colSpan: "full" },
    { key: "invoiceDate", label: "Invoice Date", type: "date" },
    { key: "dueDate", label: "Due Date", type: "date" },
    { key: "status", label: "Status", type: "select", options: invoiceStatusOptions },
    { key: "deliveryNote", label: "Delivery Note", type: "select", options: selectOptions.deliveryNotes },
    { key: "customer", label: "Customer", type: "select", options: selectOptions.customers },
    { key: "warehouse", label: "Warehouse", type: "select", options: selectOptions.warehouses },
    { key: "invoiceType", label: "Invoice Type", type: "select", options: invoiceTypeOptions },
    { key: "totalAmount", label: "Total Amount", type: "number" },
    { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
  ], [selectOptions.customers, selectOptions.deliveryNotes, selectOptions.warehouses]);

  const lineFields = useMemo<SalesInvoiceFieldConfig[]>(() => [
    { key: "product", label: "Product", type: "select", options: selectOptions.products },
    { key: "quantity", label: "Quantity", type: "number" },
    { key: "unitPrice", label: "Unit Price", type: "number" },
    { key: "lineTotal", label: "Line Total", type: "number" },
  ], [selectOptions.products]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchSalesInvoiceDependencyOptions();
        if (!cancelled) setSelectOptions(options);
      } catch (error) {
        console.error("Failed to load sales invoice dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales invoice dropdowns.");
        }
      }
    }

    loadDependencies();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadSalesInvoice() {
      if ((!isEditMode && !isViewMode) || !id) {
        setFormData({ ...emptySalesInvoiceFormData, details: [createSalesInvoiceDetail(1)] });
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const invoice = await getSalesInvoice(id);
        if (!cancelled) setFormData(invoice);
      } catch (error) {
        console.error("Failed to load sales invoice:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales invoice.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSalesInvoice();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const applyDeliveryToInvoice = async (deliveryId: string) => {
    const selectedDeliveryId = deliveryId.trim();
    if (!selectedDeliveryId) return;

    try {
      const delivery = await getDelivery(selectedDeliveryId);
      const sourceDetails = delivery.details.filter(isMeaningfulInvoiceDeliveryDetail);
      const deliveryDetails = sourceDetails.map((detail, index) => {
        const deliveredQuantity = Number(detail.quantity ?? 0);
        const invoicedQuantity = Number(detail.invoicedQuantity ?? 0);
        const remainingQuantity = Math.max(deliveredQuantity - invoicedQuantity, 0);
        const invoiceQuantity = remainingQuantity || deliveredQuantity;
        const unitPrice = Number(detail.unitCost ?? 0);

        return {
          id: Date.now() + index,
          deliveryNoteDetail: String(detail.apiId ?? ""),
          product: detail.product,
          productName: detail.productName,
          quantity: invoiceQuantity,
          unitPrice,
          lineTotal: invoiceQuantity * unitPrice,
        };
      });

      if (!deliveryDetails.length) {
        setErrorMessage(
          "Selected delivery note has no line details from backend. Please check GET /api/deliveries/{id} returns details.",
        );
      } else {
        setErrorMessage("");
      }

      const deliveryDetailOptions = sourceDetails.map((detail, index) => ({
        value: String(detail.apiId ?? ""),
        label: `${delivery.deliveryNo || "Delivery"} / ${detail.productName || `Line ${index + 1}`}`,
        meta: `Qty: ${Number(detail.quantity ?? 0)}`,
      })).filter((option) => option.value);

      if (deliveryDetailOptions.length) {
        setSelectOptions((previous) => {
          const existingValues = new Set(previous.deliveryNoteDetails.map((option) => option.value));
          const nextOptions = deliveryDetailOptions.filter((option) => !existingValues.has(option.value));
          return nextOptions.length
            ? { ...previous, deliveryNoteDetails: [...previous.deliveryNoteDetails, ...nextOptions] }
            : previous;
        });
      }

      setFormData((previous) => {
        if (String(previous.deliveryNote || "") !== selectedDeliveryId) return previous;

        const totalAmount = deliveryDetails.reduce(
          (total, detail) => total + Number(detail.lineTotal ?? 0),
          0,
        );

        return {
          ...previous,
          customer: delivery.customer || previous.customer,
          warehouse: delivery.warehouse || previous.warehouse,
          totalAmount,
          details: deliveryDetails.length ? deliveryDetails : [createSalesInvoiceDetail(Date.now())],
        };
      });
    } catch (error) {
      console.error("Failed to load delivery note details:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected delivery note details.");
    }
  };

  const updateForm = <K extends keyof SalesInvoiceFormData>(key: K, value: SalesInvoiceFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));

    if (key === "deliveryNote") {
      void applyDeliveryToInvoice(String(value ?? ""));
    }
  };

  const updateDetail = <K extends keyof SalesInvoiceDetailFormData>(
    detailId: number,
    key: K,
    value: SalesInvoiceDetailFormData[K],
  ) => {
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const updated = { ...detail, [key]: value };
        if (key === "quantity" || key === "unitPrice") {
          const quantity = Number(updated.quantity ?? 0);
          const unitPrice = Number(updated.unitPrice ?? 0);
          return { ...updated, lineTotal: quantity * unitPrice };
        }
        return updated;
      });

      const totalAmount = details.reduce(
        (total, detail) => total + Number(detail.lineTotal ?? 0),
        0,
      );

      return { ...previous, details, totalAmount };
    });
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createSalesInvoiceDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      const safeDetails = details.length > 0 ? details : [createSalesInvoiceDetail(1)];
      const totalAmount = safeDetails.reduce(
        (total, detail) => total + Number(detail.lineTotal ?? 0),
        0,
      );

      return {
        ...previous,
        details: safeDetails,
        totalAmount,
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildSalesInvoicePayload(formData);
      if (isEditMode && id) {
        await updateSalesInvoice(id, payload);
      } else {
        await createSalesInvoice(payload);
      }

      router.push("/sales/salesinvoice");
      router.refresh();
    } catch (error) {
      console.error("Failed to save sales invoice:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save sales invoice.");
    } finally {
      setSaving(false);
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
            Loading sales invoice...
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">Create invoice or credit memo from delivery note details.</p>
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
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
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
          <SalesFormSection
            title="Sales Invoice Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode || saving}
            onChange={updateForm}
          />

          <SalesDetailSection
            title="Invoice Lines"
            description="Add invoiceable delivered products and pricing."
            fields={lineFields}
            details={formData.details}
            disabled={isViewMode || saving}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Document Summary</h3>
            </div>
            <div className="space-y-3 text-xs leading-relaxed text-slate-500">
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Lines</span>
                <span className="font-black text-slate-900">{formData.details.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Total</span>
                <span className="font-black text-slate-900">{formatCurrency(Number(formData.totalAmount ?? 0))}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SalesFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: SalesInvoiceFieldConfig[];
  formData: T;
  disabled: boolean;
  onChange: <K extends keyof T>(key: K, value: T[K]) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
          <Package size={18} />
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {fields.map((field) => (
          <SalesField
            key={field.key}
            field={field}
            value={formData[field.key as keyof T]}
            disabled={disabled}
            onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])}
          />
        ))}
      </div>
    </div>
  );
}

function SalesDetailSection({
  title,
  description,
  fields,
  details,
  disabled,
  onAdd,
  onRemove,
  onChange,
}: {
  title: string;
  description: string;
  fields: SalesInvoiceFieldConfig[];
  details: SalesInvoiceDetailFormData[];
  disabled: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof SalesInvoiceDetailFormData>(
    detailId: number,
    key: K,
    value: SalesInvoiceDetailFormData[K],
  ) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
            <Package size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700"
          >
            <Plus size={14} /> Add Line
          </button>
        )}
      </div>

      <div className="space-y-5">
        {details.map((detail, index) => (
          <div key={detail.id} className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">Line #{index + 1}</span>
              {!disabled && details.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(detail.id)}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map((field) => (
                <SalesField
                  key={field.key}
                  field={field}
                  value={detail[field.key as keyof SalesInvoiceDetailFormData]}
                  disabled={disabled || field.key === "lineTotal"}
                  onChange={(value) =>
                    onChange(
                      detail.id,
                      field.key as keyof SalesInvoiceDetailFormData,
                      value as SalesInvoiceDetailFormData[keyof SalesInvoiceDetailFormData],
                    )
                  }
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SalesField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: SalesInvoiceFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
}) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          <select
            disabled={disabled}
            value={String(value ?? "")}
            onChange={(event) => onChange(event.target.value)}
            className={`${inputClasses} appearance-none pr-10`}
          >
            <option value="">Select {field.label}</option>
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          rows={3}
          className={inputClasses}
        />
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) => onChange(field.type === "number" ? Number(event.target.value) : event.target.value)}
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(value);
}
