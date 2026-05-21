"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2, X } from "lucide-react";
import type {
  DeliveryNoteDetailFormData, DeliveryNoteFormData, SalesFieldConfig, SalesSelectOption } from "@/types/sales/sales";
import { createDeliveryNoteDetail, emptyDeliveryNoteFormData, findDeliveryNoteFormData, salesSelectOptions } from "@/services/sales/sales-service";

type ManageMode = "create" | "edit" | "view";

type DeliveryHeaderFieldKey = Exclude<keyof DeliveryNoteFormData, "details">;

type DeliveryHeaderFieldConfig = Omit<SalesFieldConfig, "key"> & {
  key: DeliveryHeaderFieldKey;
};

type DeliveryDetailFieldKey = Exclude<
  keyof DeliveryNoteDetailFormData,
  "id" | "serialNumbers"
>;

type DeliveryDetailFieldConfig = Omit<SalesFieldConfig, "key"> & {
  key: DeliveryDetailFieldKey;
};

const deliveryStatusOptions: SalesSelectOption[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

const deliveryTypeOptions: SalesSelectOption[] = [
  { value: "OUTBOUND", label: "Outbound" },
  { value: "INBOUND_RETURN", label: "Inbound Return" },
];

const headerFields: DeliveryHeaderFieldConfig[] = [
  { key: "deliveryNo", label: "Delivery No", type: "text", colSpan: "full"},
  { key: "deliveryDate", label: "Delivery Date", type: "date"},
  { key: "status", label: "Status", type: "select", options: deliveryStatusOptions},
  { key: "salesOrder", label: "Sales Order", type: "select", options: salesSelectOptions.salesOrders},
  { key: "customer", label: "Customer", type: "select", options: salesSelectOptions.customers},
  { key: "warehouse", label: "Warehouse", type: "select", options: salesSelectOptions.warehouses},
  { key: "deliveryType", label: "Delivery Type", type: "select", options: deliveryTypeOptions},
];

const detailFields: DeliveryDetailFieldConfig[] = [
  { key: "salesOrderDetail", label: "Sales Order Detail", type: "select", options: salesSelectOptions.salesOrderDetails},
  { key: "product", label: "Product", type: "select", options: salesSelectOptions.products},
  { key: "quantity", label: "Quantity", type: "number"},
  { key: "invoicedQuantity", label: "Invoiced Quantity", type: "number"},
  { key: "unitCost", label: "Unit Cost", type: "number"},
  { key: "batch", label: "Batch", type: "select", options: salesSelectOptions.batches},
];

export default function DeliveryNoteManagePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const mode = (searchParams.get("mode") ?? "create") as ManageMode;
  const id = searchParams.get("id");

  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<DeliveryNoteFormData>(
    emptyDeliveryNoteFormData,
  );

  useEffect(() => {
    if (mode === "create") {
      setFormData(findDeliveryNoteFormData(null));
      return;
    }

    setFormData(findDeliveryNoteFormData(id));
  }, [id, mode]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Delivery Note";
    if (isEditMode) return "Edit Delivery Note";
    return "Create New Delivery Note";
  }, [isEditMode, isViewMode]);

  const updateForm = <K extends keyof DeliveryNoteFormData>(
    key: K,
    value: DeliveryNoteFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const updateDetail = <K extends keyof DeliveryNoteDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryNoteDetailFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      details: previous.details.map((detail) =>
        detail.id === detailId ? { ...detail, [key]: value } : detail,
      ),
    }));
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createDeliveryNoteDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);

      return {
        ...previous,
        details: details.length > 0 ? details : [createDeliveryNoteDetail(1)],
      };
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating delivery note:" : "Creating delivery note:", {
      id,
      ...formData,
    });

    router.push("/sales/deliverynote");
  };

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
            Prepare delivery document from sales order lines.
          </p>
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
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <DeliveryFormSection
            title="Delivery Note Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode}
            onChange={updateForm}
          />

          <DeliveryDetailSection
            title="Delivery Lines"
            description="Delivered products to sales order lines, batches, and serial numbers."
            fields={detailFields}
            details={formData.details}
            disabled={isViewMode}
            onAdd={addDetail}
            onRemove={removeDetail}
            onChange={updateDetail}
          />
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Delivery Summary
              </h3>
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

function DeliveryFormSection({
  title,
  description,
  fields,
  formData,
  disabled,
  onChange,
}: {
  title: string;
  description?: string;
  fields: DeliveryHeaderFieldConfig[];
  formData: DeliveryNoteFormData;
  disabled: boolean;
  onChange: <K extends keyof DeliveryNoteFormData>(
    key: K,
    value: DeliveryNoteFormData[K],
  ) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
          <Package size={18} />
        </div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
            {title}
          </h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {fields.map((field) => (
          <DeliveryField
            key={field.key}
            field={field}
            value={formData[field.key]}
            disabled={disabled}
            onChange={(value) =>
              onChange(
                field.key,
                value as DeliveryNoteFormData[typeof field.key],
              )
            }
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
}: {
  title: string;
  description: string;
  fields: DeliveryDetailFieldConfig[];
  details: DeliveryNoteDetailFormData[];
  disabled: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof DeliveryNoteDetailFormData>(
    detailId: number,
    key: K,
    value: DeliveryNoteDetailFormData[K],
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
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
              {title}
            </h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>

        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700"
          >
            <Plus size={14} />
            Add Line
          </button>
        )}
      </div>

      <div className="space-y-5">
        {details.map((detail, index) => (
          <div
            key={detail.id}
            className="rounded-2xl border border-slate-100 bg-slate-50/40 p-5"
          >
            <div className="mb-5 flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-500">
                Line #{index + 1}
              </span>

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
                  value={detail[field.key]}
                  disabled={disabled}
                  onChange={(value) =>
                    onChange(
                      detail.id,
                      field.key,
                      value as DeliveryNoteDetailFormData[typeof field.key],
                    )
                  }
                />
              ))}

              <SerialNumbersField
                values={detail.serialNumbers}
                disabled={disabled}
                onChange={(serialNumbers) =>
                  onChange(detail.id, "serialNumbers", serialNumbers)
                }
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
  field: DeliveryHeaderFieldConfig | DeliveryDetailFieldConfig;
  value: string | number;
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

          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
        </div>
      ) : (
        <input
          type={field.type}
          disabled={disabled}
          value={String(value ?? "")}
          onChange={(event) =>
            onChange(
              field.type === "number"
                ? Number(event.target.value)
                : event.target.value,
            )
          }
          placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`}
          className={inputClasses}
        />
      )}
    </div>
  );
}

function SerialNumbersField({
  values,
  disabled,
  onChange,
}: {
  values: string[];
  disabled: boolean;
  onChange: (values: string[]) => void;
}) {
  const [serialInput, setSerialInput] = useState("");

  const addSerials = () => {
    if (disabled) return;

    const nextSerials = serialInput
      .split(",")
      .map((serial) => serial.trim())
      .filter(Boolean)
      .filter((serial) => !values.includes(serial));

    if (nextSerials.length === 0) {
      setSerialInput("");
      return;
    }

    onChange([...values, ...nextSerials]);
    setSerialInput("");
  };

  const removeSerial = (serial: string) => {
    if (disabled) return;
    onChange(values.filter((item) => item !== serial));
  };

  return (
    <div className="md:col-span-2">
      <label className="mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
        Serial Numbers
      </label>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        {values.length > 0 ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {values.map((serial) => (
              <span
                key={serial}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-[11px] font-bold text-blue-700"
              >
                {serial}

                {!disabled && (
                  <button
                    type="button"
                    onClick={() => removeSerial(serial)}
                    className="rounded-full text-blue-500 transition-colors hover:text-blue-800"
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        ) : (
          <p className="mb-3 text-[11px] font-bold text-slate-400">
            No serial numbers added.
          </p>
        )}

        {!disabled && (
          <div className="flex gap-2">
            <input
              type="text"
              value={serialInput}
              onChange={(event) => setSerialInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSerials();
                }
              }}
              placeholder="Enter serial no. or comma separated serials"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
            />

            <button
              type="button"
              onClick={addSerials}
              className="shrink-0 rounded-xl bg-accent-blue px-4 py-2.5 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700"
            >
              Add
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-3">
      <span className="text-[10px] font-bold uppercase text-slate-500">
        {label}
      </span>
      <span className="max-w-[180px] truncate text-right text-xs font-bold text-slate-800">
        {value.replaceAll("_", " ")}
      </span>
    </div>
  );
}