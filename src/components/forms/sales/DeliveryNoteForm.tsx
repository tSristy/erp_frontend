"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2, X } from "lucide-react";
import type {
  DeliveryDetailFormData,
  DeliveryFieldConfig,
  DeliveryFormData,
  DeliverySelectOption,
} from "@/types/sales/delivery";
import {
  buildDeliveryPayload,
  createDelivery,
  createDeliveryDetail,
  emptyDeliveryFormData,
  fetchDeliveryDependencyOptions,
  getDelivery,
  updateDelivery,
} from "@/services/sales/delivery-service";
import { getSalesOrder } from "@/services/sales/sales-order-service";

type DeliveryNoteFormMode = "create" | "edit" | "view";

type DeliveryNoteFormProps = {
  mode?: DeliveryNoteFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: DeliverySelectOption[];
  warehouses: DeliverySelectOption[];
  products: DeliverySelectOption[];
  salesOrders: DeliverySelectOption[];
  salesOrderDetails: DeliverySelectOption[];
  batches: DeliverySelectOption[];
};

const deliveryStatusOptions: DeliverySelectOption[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const deliveryTypeOptions: DeliverySelectOption[] = [
  { value: "OUTBOUND", label: "Outbound" },
  { value: "INBOUND_RETURN", label: "Inbound Return" },
];

function isMeaningfulDeliveryOrderDetail(detail: { product?: string; quantity?: number }) {
  return Boolean(detail.product && Number(detail.quantity ?? 0) > 0);
}

function getProductOption(productId: string | number | undefined, products: DeliverySelectOption[]) {
  return products.find((product) => String(product.value) === String(productId ?? ""));
}

function isLineSerialTracked(detail: DeliveryDetailFormData, products: DeliverySelectOption[]) {
  return Boolean(detail.productSerialTracked || getProductOption(detail.product, products)?.serialTracked);
}

function getProductDisplayName(detail: DeliveryDetailFormData, products: DeliverySelectOption[]) {
  return detail.productName || getProductOption(detail.product, products)?.label || detail.product || "Selected product";
}

function validateDeliverySerialNumbers(formData: DeliveryFormData, products: DeliverySelectOption[]) {
  for (const [index, detail] of formData.details.entries()) {
    if (!detail.product) continue;

    const quantity = Number(detail.quantity ?? 0);
    const serialNumbers = getUniqueSerialNumbers(detail.serialNumbers);
    const serialTracked = isLineSerialTracked(detail, products);

    if (!serialTracked) continue;

    const productName = getProductDisplayName(detail, products);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return `Line #${index + 1} (${productName}) is serial tracked. Quantity must be a positive whole number.`;
    }

    if (serialNumbers.length !== quantity) {
      return `Line #${index + 1} (${productName}) is serial tracked. Quantity is ${quantity}, so exactly ${quantity} unique serial number${quantity === 1 ? "" : "s"} required. Current serial count: ${serialNumbers.length}.`;
    }
  }

  return "";
}

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  warehouses: [],
  products: [],
  salesOrders: [],
  salesOrderDetails: [],
  batches: [],
};

export default function DeliveryNoteForm({ mode = "create", id = null }: DeliveryNoteFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<DeliveryFormData>(emptyDeliveryFormData);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Delivery Note";
    if (isEditMode) return "Edit Delivery Note";
    return "Create New Delivery Note";
  }, [isEditMode, isViewMode]);

  const headerFields = useMemo<DeliveryFieldConfig[]>(() => [
    { key: "deliveryNo", label: "Delivery No", type: "text", colSpan: "full" },
    { key: "deliveryDate", label: "Delivery Date", type: "date" },
    { key: "status", label: "Status", type: "select", options: deliveryStatusOptions },
    { key: "salesOrder", label: "Sales Order", type: "select", options: selectOptions.salesOrders },
    { key: "customer", label: "Customer", type: "select", options: selectOptions.customers },
    { key: "warehouse", label: "Warehouse", type: "select", options: selectOptions.warehouses },
    { key: "deliveryType", label: "Delivery Type", type: "select", options: deliveryTypeOptions },
    { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
  ], [selectOptions.customers, selectOptions.salesOrders, selectOptions.warehouses]);

  const detailFields = useMemo<DeliveryFieldConfig[]>(() => [
    { key: "product", label: "Product", type: "select", options: selectOptions.products },
    { key: "quantity", label: "Quantity", type: "number" },
    { key: "invoicedQuantity", label: "Invoiced Quantity", type: "number" },
    { key: "unitCost", label: "Unit Cost", type: "number" },
    { key: "batch", label: "Batch", type: "select", options: selectOptions.batches },
  ], [selectOptions.batches, selectOptions.products]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchDeliveryDependencyOptions();
        if (!cancelled) setSelectOptions(options);
      } catch (error) {
        console.error("Failed to load delivery dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load delivery dropdowns.");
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

    async function loadDelivery() {
      if ((!isEditMode && !isViewMode) || !id) {
        setFormData({ ...emptyDeliveryFormData, details: [createDeliveryDetail(1)] });
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const delivery = await getDelivery(id);
        if (!cancelled) setFormData(delivery);
      } catch (error) {
        console.error("Failed to load delivery:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load delivery.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadDelivery();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const applySalesOrderToDelivery = async (salesOrderId: string) => {
    const selectedSalesOrderId = salesOrderId.trim();
    if (!selectedSalesOrderId) return;

    try {
      const salesOrder = await getSalesOrder(selectedSalesOrderId);
      const sourceDetails = salesOrder.details.filter(isMeaningfulDeliveryOrderDetail);
      const orderDetails = sourceDetails.map((detail, index) => {
        const orderedQuantity = Number(detail.quantity ?? 0);
        const shippedQuantity = Number(detail.shippedQuantity ?? 0);
        const remainingQuantity = Math.max(orderedQuantity - shippedQuantity, 0);
        const deliveryQuantity = remainingQuantity || orderedQuantity;
        const unitCost = Number(detail.unitPrice ?? 0);
        const productOption = getProductOption(detail.product, selectOptions.products);

        return {
          id: Date.now() + index,
          salesOrderDetail: String(detail.apiId ?? ""),
          product: detail.product,
          productName: detail.productName || productOption?.label,
          productSerialTracked: Boolean(detail.productSerialTracked || productOption?.serialTracked),
          quantity: deliveryQuantity,
          invoicedQuantity: 0,
          unitCost,
          batch: "",
          serialNumbers: [],
        };
      });

      if (!orderDetails.length) {
        setErrorMessage(
          "Selected sales order has no line details from backend. Please check GET /api/sales-orders/{id} returns details.",
        );
      } else {
        setErrorMessage("");
      }

      const orderDetailOptions = sourceDetails.map((detail, index) => ({
        value: String(detail.apiId ?? ""),
        label: `${salesOrder.orderNo || "Sales Order"} / ${detail.productName || `Line ${index + 1}`}`,
        meta: `Qty: ${Number(detail.quantity ?? 0)}`,
      })).filter((option) => option.value);

      if (orderDetailOptions.length) {
        setSelectOptions((previous) => {
          const existingValues = new Set(previous.salesOrderDetails.map((option) => option.value));
          const nextOptions = orderDetailOptions.filter((option) => !existingValues.has(option.value));
          return nextOptions.length
            ? { ...previous, salesOrderDetails: [...previous.salesOrderDetails, ...nextOptions] }
            : previous;
        });
      }

      setFormData((previous) => {
        if (String(previous.salesOrder || "") !== selectedSalesOrderId) return previous;

        return {
          ...previous,
          customer: salesOrder.customer || previous.customer,
          warehouse: salesOrder.warehouse || previous.warehouse,
          details: orderDetails.length ? orderDetails : [createDeliveryDetail(Date.now())],
        };
      });
    } catch (error) {
      console.error("Failed to load sales order details:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load selected sales order details.");
    }
  };

  const updateForm = <K extends keyof DeliveryFormData>(key: K, value: DeliveryFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));

    if (key === "salesOrder") {
      void applySalesOrderToDelivery(String(value ?? ""));
    }
  };

  const updateDetail = <K extends keyof DeliveryDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryDetailFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      details: previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;

        if (key === "product") {
          const productOption = getProductOption(String(value ?? ""), selectOptions.products);
          return {
            ...detail,
            [key]: value,
            productName: productOption?.label || detail.productName,
            productSerialTracked: Boolean(productOption?.serialTracked),
            serialNumbers: getUniqueSerialNumbers(detail.serialNumbers),
          };
        }

        if (key === "serialNumbers") {
          return { ...detail, [key]: getUniqueSerialNumbers(value as string[]) };
        }

        return { ...detail, [key]: value };
      }),
    }));
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createDeliveryDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      return {
        ...previous,
        details: details.length > 0 ? details : [createDeliveryDetail(1)],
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

      const normalizedFormData: DeliveryFormData = {
        ...formData,
        details: formData.details.map((detail) => ({
          ...detail,
          productSerialTracked: isLineSerialTracked(detail, selectOptions.products),
          serialNumbers: getUniqueSerialNumbers(detail.serialNumbers),
        })),
      };

      const serialValidationError = validateDeliverySerialNumbers(normalizedFormData, selectOptions.products);
      if (serialValidationError) {
        setErrorMessage(serialValidationError);
        return;
      }

      const payload = buildDeliveryPayload(normalizedFormData);
      if (isEditMode && id) {
        await updateDelivery(id, payload);
      } else {
        await createDelivery(payload);
      }

      router.push("/sales/deliverynote");
      router.refresh();
    } catch (error) {
      console.error("Failed to save delivery:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save delivery.");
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
            Loading delivery note...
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
          <p className="text-xs font-medium text-slate-500">Prepare delivery document from sales order lines.</p>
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
          <DeliveryFormSection
            title="Delivery Note Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode || saving}
            onChange={updateForm}
          />

          <DeliveryDetailSection
            title="Delivery Lines"
            description="Delivered products to sales order lines, batches, and serial numbers."
            fields={detailFields}
            details={formData.details}
            productOptions={selectOptions.products}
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
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Delivery Summary</h3>
            </div>

            <div className="space-y-3">
              <SummaryRow label="Status" value={formData.status} />
              <SummaryRow label="Delivery Type" value={formData.deliveryType} />
              <SummaryRow label="Sales Order" value={formData.salesOrder || "—"} />
              <SummaryRow label="Lines" value={String(formData.details.length)} />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function DeliveryFormSection<T extends object>({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: DeliveryFieldConfig[];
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

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {fields.map((field) => (
          <DeliveryField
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

function DeliveryDetailSection({
  title,
  description,
  fields,
  details,
  disabled,
  onAdd,
  onRemove,
  onChange,
  productOptions,
}: {
  title: string;
  description: string;
  fields: DeliveryFieldConfig[];
  details: DeliveryDetailFormData[];
  productOptions: DeliverySelectOption[];
  disabled: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof DeliveryDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryDetailFormData[K],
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
                <DeliveryField
                  key={field.key}
                  field={field}
                  value={detail[field.key as keyof DeliveryDetailFormData]}
                  disabled={disabled}
                  onChange={(value) =>
                    onChange(
                      detail.id,
                      field.key as keyof DeliveryDetailFormData,
                      value as DeliveryDetailFormData[keyof DeliveryDetailFormData],
                    )
                  }
                />
              ))}

              <SerialNumbersField
                values={detail.serialNumbers}
                disabled={disabled}
                quantity={Number(detail.quantity ?? 0)}
                productName={getProductDisplayName(detail, productOptions)}
                serialRequired={isLineSerialTracked(detail, productOptions)}
                onChange={(serialNumbers) => onChange(detail.id, "serialNumbers", serialNumbers)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DeliveryField({
  field,
  value,
  disabled,
  onChange,
}: {
  field: DeliveryFieldConfig;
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

function normalizeSerialKey(serial: string) {
  return serial.trim().toLowerCase();
}

function getUniqueSerialNumbers(serials: string[] = []) {
  const seen = new Set<string>();
  const uniqueSerials: string[] = [];

  serials.forEach((serial) => {
    const trimmedSerial = String(serial).trim();
    const serialKey = normalizeSerialKey(trimmedSerial);
    if (!trimmedSerial || seen.has(serialKey)) return;
    seen.add(serialKey);
    uniqueSerials.push(trimmedSerial);
  });

  return uniqueSerials;
}

function SerialNumbersField({
  values,
  disabled,
  quantity,
  productName,
  serialRequired,
  onChange,
}: {
  values: string[];
  disabled: boolean;
  quantity: number;
  productName: string;
  serialRequired: boolean;
  onChange: (values: string[]) => void;
}) {
  const [serialInput, setSerialInput] = useState("");
  const uniqueSerials = getUniqueSerialNumbers(values);
  const requiredCount = Number.isInteger(quantity) && quantity > 0 ? quantity : 0;
  const serialCountText = serialRequired ? `${uniqueSerials.length}/${requiredCount || 0}` : String(uniqueSerials.length);
  const hasSerialCountError = serialRequired && uniqueSerials.length !== requiredCount;

  const addSerials = () => {
    if (disabled) return;

    const currentSerials = getUniqueSerialNumbers(values);
    const existingSerialKeys = new Set(currentSerials.map(normalizeSerialKey));
    const nextSerials: string[] = [];

    serialInput
      .split(/[\s,]+/)
      .map((serial) => serial.trim())
      .filter(Boolean)
      .forEach((serial) => {
        const serialKey = normalizeSerialKey(serial);
        if (existingSerialKeys.has(serialKey)) return;
        existingSerialKeys.add(serialKey);
        nextSerials.push(serial);
      });

    if (nextSerials.length === 0) {
      if (currentSerials.length !== values.length) onChange(currentSerials);
      setSerialInput("");
      return;
    }

    onChange([...currentSerials, ...nextSerials]);
    setSerialInput("");
  };

  const removeSerial = (serial: string) => {
    if (disabled) return;
    const serialKey = normalizeSerialKey(serial);
    onChange(values.filter((item) => normalizeSerialKey(item) !== serialKey));
  };

  return (
    <div className="md:col-span-2">
      <div className="mb-1.5 ml-1 flex items-center justify-between gap-3">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Serial Numbers
        </label>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${hasSerialCountError ? "bg-red-50 text-red-600" : "bg-slate-100 text-slate-500"}`}>
          {serialRequired ? `Required ${serialCountText}` : `Optional ${serialCountText}`}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        {uniqueSerials.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {uniqueSerials.map((serial) => (
              <span key={normalizeSerialKey(serial)} className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700">
                {serial}
                {!disabled && (
                  <button type="button" onClick={() => removeSerial(serial)} className="rounded-full text-blue-500 transition-colors hover:text-blue-800">
                    <X size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-[11px] font-bold text-slate-400">No serial numbers added.</p>
        )}

        {!disabled && (
          <div className="space-y-2">
            <textarea
              value={serialInput}
              onChange={(event) => setSerialInput(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                  event.preventDefault();
                  addSerials();
                }
              }}
              placeholder="Paste serials here. Enter, space, or comma will create separate serials."
              rows={4}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />

            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium text-slate-400">
                {serialRequired
                  ? `${productName} is serial tracked. Quantity ${requiredCount || quantity} requires exactly ${requiredCount || quantity} unique serial number${Number(quantity) === 1 ? "" : "s"}.`
                  : "Example: SN-001 SN-002 or paste one serial per line. Duplicate serials are ignored."}
              </p>
              <button type="button" onClick={addSerials} className="shrink-0 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700">
                Add Serials
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3">
      <span className="text-[10px] font-bold uppercase text-slate-500">{label}</span>
      <span className="max-w-[180px] truncate text-right text-xs font-bold text-slate-800">
        {String(value ?? "—").replaceAll("_", " ")}
      </span>
    </div>
  );
}
