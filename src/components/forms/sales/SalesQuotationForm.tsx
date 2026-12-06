"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Package, Plus, Save, Trash2, Undo2 } from "lucide-react";
import type { SalesQuotationDetailFormData, SalesQuotationFieldConfig, SalesQuotationFormData, SalesQuotationSelectOption } from "@/types/sales/sales-quotation";
import { buildSalesQuotationPayload, createSalesQuotation, createSalesQuotationDetail, emptySalesQuotationFormData, fetchNextQuotationNo, fetchSalesQuotationDependencyOptions, getSalesQuotation, updateSalesQuotation } from "@/services/sales/sales-quotation-service";
import { getProductById } from "@/services/inventory/product-service";
import { calculateLineVat, calculateDocumentTotals } from "@/utils/vat-calculator";
import { getPriceListDisplayLabel, resolveProductPriceForCustomer } from "@/utils/product-pricing";

import DiscountsManager from "./DiscountsManager";

function formatVariantOptions(variants: any[]): SalesQuotationSelectOption[] {
  return (variants || []).map((v: any) => {
    let attrLabel = "";
    try {
      if (v.attributesJson && v.attributesJson !== "null") {
        const parsed = typeof v.attributesJson === "string" ? JSON.parse(v.attributesJson) : v.attributesJson;
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          attrLabel = Object.entries(parsed)
            .filter(([, val]) => val !== null && val !== undefined && val !== "")
            .map(([k, val]) => `${k}: ${val}`)
            .join(", ");
        } else if (parsed && typeof parsed !== "object" && String(parsed) !== "null") {
          attrLabel = String(parsed);
        }
      }
    } catch {
      if (v.attributesJson && v.attributesJson !== "null") {
        attrLabel = String(v.attributesJson);
      }
    }
    const label = attrLabel ? `${v.sku || v.id} (${attrLabel})` : v.sku || String(v.id);
    return {
      value: String(v.id),
      label,
    };
  });
}

type SalesFormMode = "create" | "edit" | "view";

type SalesQuotationFormProps = {
  mode?: SalesFormMode;
  id?: string | null;
};

type SelectOptionsState = {
  customers: SalesQuotationSelectOption[];
  opportunities: SalesQuotationSelectOption[];
  warehouses: SalesQuotationSelectOption[];
  products: SalesQuotationSelectOption[];
};

const quotationStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "SENT", label: "Sent" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "EXPIRED", label: "Expired" },
];

const salesChannelOptions = [
  { value: "B2B", label: "B2B" },
  { value: "B2C", label: "B2C" },
  { value: "RETAIL", label: "Retail" },
  { value: "ECOMMERCE", label: "E-Commerce" },
];

const emptySelectOptions: SelectOptionsState = {
  customers: [],
  opportunities: [],
  warehouses: [],
  products: [],
};

export default function SalesQuotationForm({
  mode = "create",
  id = null,
}: SalesQuotationFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<SalesQuotationFormData>(emptySalesQuotationFormData);
  const [selectOptions, setSelectOptions] = useState<SelectOptionsState>(emptySelectOptions);
  const [variantsMap, setVariantsMap] = useState<Record<string, SalesQuotationSelectOption[]>>({});
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = isViewMode
    ? "View Sales Quotation"
    : isEditMode
      ? "Edit Sales Quotation"
      : "Create New Sales Quotation";

  const loadVariantsForProducts = async (productIds: string[]) => {
    const validIds = Array.from(new Set(productIds.filter(Boolean)));
    if (validIds.length === 0) return;
    try {
      const results = await Promise.all(
        validIds.map(async (productId) => {
          try {
            const prod = await getProductById(productId);
            const opts = prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [];
            return { productId, opts };
          } catch {
            return { productId, opts: [] };
          }
        })
      );
      setVariantsMap((prev) => {
        const next = { ...prev };
        for (const { productId, opts } of results) {
          next[productId] = opts;
        }
        return next;
      });
    } catch (err) {
      console.error("Failed to load variants for products", productIds, err);
    }
  };

  const loadVariantsForProduct = (productId: string) => {
    if (!productId) return;
    void loadVariantsForProducts([productId]);
  };

  const headerFields = useMemo<SalesQuotationFieldConfig[]>(() => [
    {
      key: "quotationNo",
      label: "Quotation No",
      type: "text",
      colSpan: "full",
      placeholder: "Leave empty to auto-generate (e.g. SQ-00001)",
    },
    { key: "quotationDate", label: "Quotation Date", type: "date" },
    { key: "validUntil", label: "Valid Until", type: "date" },
    { key: "status", label: "Status", type: "select", options: quotationStatusOptions },
    { key: "salesChannel", label: "Sales Channel", type: "select", options: salesChannelOptions },
    {
      key: "opportunity",
      label: "CRM Opportunity (Optional)",
      type: "select",
      searchable: true,
      options: [{ value: "", label: "— None —" }, ...selectOptions.opportunities],
    },
    { key: "customer", label: "Customer", type: "select", searchable: true, options: selectOptions.customers },
    { key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
    { key: "subTotal", label: "Sub Total (Excl. VAT)", type: "number", readOnly: true },
    { key: "vatTotal", label: "Total VAT", type: "number", readOnly: true },
    { key: "totalAmount", label: "Grand Total", type: "number", readOnly: true },
    { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
  ], [selectOptions.customers, selectOptions.opportunities, selectOptions.warehouses]);

  const lineFields = useMemo<SalesQuotationFieldConfig[]>(() => [
    { key: "product", label: "Product", type: "select", searchable: true, options: selectOptions.products },
    { key: "quantity", label: "Quoted Quantity", type: "number" },
    { key: "orderedQuantity", label: "Ordered Quantity", type: "number", readOnly: true },
    { key: "availableQuantity", label: "Available Quantity", type: "number", readOnly: true },
    { key: "unitPrice", label: "Unit Price", type: "number" },
    { key: "vatRate", label: "VAT Rate (%)", type: "number", placeholder: "e.g. 15" },
    {
      key: "isVatInclusive",
      label: "VAT Inclusive",
      type: "select",
      options: [
        { value: "false", label: "No (Exclusive - Added on Top)" },
        { value: "true", label: "Yes (Inclusive - Inside Price)" },
      ],
    },
    { key: "vatTotal", label: "VAT Amount", type: "number", readOnly: true },
    { key: "lineTotal", label: "Line Total", type: "number", readOnly: true },
  ], [selectOptions.products]);

  useEffect(() => {
    let cancelled = false;

    async function loadDependencies() {
      try {
        const options = await fetchSalesQuotationDependencyOptions();
        if (!cancelled) setSelectOptions(options);
      } catch (error) {
        console.error("Failed to load sales quotation dropdowns:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales quotation dropdowns.");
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

    async function loadSalesQuotation() {
      if ((!isEditMode && !isViewMode) || !id) {
        let nextNo = "";
        try {
          nextNo = await fetchNextQuotationNo();
        } catch (e) {
          console.error("Failed to fetch next quotation number:", e);
        }
        if (!cancelled) {
          const urlOppId = searchParams.get("opportunityId") || "";
          const urlCustId = searchParams.get("customerId") || "";
          setFormData({
            ...emptySalesQuotationFormData,
            quotationNo: nextNo,
            quotationDate: new Date().toISOString().split("T")[0],
            opportunity: urlOppId,
            customer: urlCustId,
            details: [createSalesQuotationDetail(1)],
          });
          setLoading(false);
        }
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const quotation = await getSalesQuotation(id);
        if (!cancelled) {
          if (!quotation.quotationNo) {
            quotation.quotationNo = `SQ-${String(id).padStart(5, "0")}`;
          }
          const pids = Array.from(new Set((quotation.details || []).map((d) => String(d.product)).filter(Boolean)));
          await loadVariantsForProducts(pids);
          if (!cancelled) {
            setFormData(quotation);
          }
        }
      } catch (error) {
        console.error("Failed to load sales quotation:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load sales quotation.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSalesQuotation();

    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const getCustomerPriceList = (customerId?: string) => {
    if (!customerId) return undefined;
    return selectOptions.customers.find((c) => String(c.value) === String(customerId))?.priceList;
  };

  const selectedCustomerPriceList = useMemo(
    () => getCustomerPriceList(formData.customer),
    [formData.customer, selectOptions.customers],
  );

  const repriceLinesForCustomer = async (customerId: string, docDate: string) => {
    const productIds = Array.from(
      new Set(formData.details.map((d) => String(d.product || "")).filter(Boolean)),
    );
    if (productIds.length === 0) return;

    const priceList = getCustomerPriceList(customerId);
    const productEntries = await Promise.all(
      productIds.map(async (pid) => {
        try {
          const prod = await getProductById(pid);
          return [pid, prod] as const;
        } catch {
          return [pid, null] as const;
        }
      }),
    );
    const productMap = new Map(productEntries);

    setFormData((prev) => {
      if (String(prev.customer || "") !== String(customerId || "")) return prev;
      const details = prev.details.map((detail) => {
        const prod = productMap.get(String(detail.product || ""));
        if (!prod) return detail;
        const resolved = resolveProductPriceForCustomer(prod, priceList, docDate);
        const updated = {
          ...detail,
          unitPrice: resolved.unitPrice > 0 ? resolved.unitPrice : detail.unitPrice,
          vatRate: resolved.vatRate >= 0 ? resolved.vatRate : detail.vatRate,
          isVatInclusive: resolved.isVatInclusive,
        };
        const quantity = Number(updated.quantity ?? 0);
        const unitPrice = Number(updated.unitPrice ?? 0);
        const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
        const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, Number(updated.vatRate ?? 0), Boolean(updated.isVatInclusive));
        return {
          ...updated,
          vatTotal: vatResult.vatTotal,
          lineTotal: vatResult.lineTotal,
        };
      });
      const totals = calculateDocumentTotals(details, prev.discounts);
      return {
        ...prev,
        details,
        subTotal: totals.subTotal,
        vatTotal: totals.vatTotal,
        totalAmount: totals.totalAmount,
      };
    });
  };

  const updateForm = <K extends keyof SalesQuotationFormData>(
    key: K,
    value: SalesQuotationFormData[K],
  ) => {
    let nextCustomerId = formData.customer;
    let nextDate = formData.quotationDate;

    setFormData((previous) => {
      const updated = { ...previous, [key]: value };
      if (key === "opportunity" && value) {
        const matchedOpp = selectOptions.opportunities.find(
          (o) => String(o.value) === String(value),
        );
        if (matchedOpp?.customerId && !updated.customer) {
          updated.customer = String(matchedOpp.customerId);
        }
      }
      nextCustomerId = updated.customer;
      nextDate = updated.quotationDate;
      if (key === "discounts") {
        const discounts = Array.isArray(value) ? value : [];
        const docTotals = calculateDocumentTotals(updated.details, discounts as any);
        updated.subTotal = docTotals.subTotal;
        updated.vatTotal = docTotals.vatTotal;
        updated.totalAmount = docTotals.totalAmount;
      }
      return updated;
    });

    if (key === "customer" || key === "quotationDate") {
      const resolvedCust = key === "customer" ? String(value ?? "") : nextCustomerId;
      const resolvedDate = key === "quotationDate" ? String(value ?? "") : nextDate;
      void repriceLinesForCustomer(resolvedCust, resolvedDate);
    }
  };

  const updateDetail = <K extends keyof SalesQuotationDetailFormData>(
    detailId: number,
    key: K,
    value: SalesQuotationDetailFormData[K],
  ) => {
    if (key === "product") {
      const productId = String(value);
      if (productId) {
        const activePriceList = selectedCustomerPriceList;
        const activeDate = formData.quotationDate;
        void loadVariantsForProduct(productId);
        void getProductById(productId)
          .then((prod: any) => {
            if (!prod) return;
            const resolved = resolveProductPriceForCustomer(prod, activePriceList, activeDate);
            const price = resolved.unitPrice;
            const rate = resolved.vatRate;
            const isVatInc = resolved.isVatInclusive;

            setFormData((prev) => {
              const details = prev.details.map((detail) => {
                if (detail.id !== detailId) return detail;
                const updated = {
                  ...detail,
                  unitPrice: price > 0 ? price : detail.unitPrice,
                  vatRate: !isNaN(rate) && rate >= 0 ? rate : detail.vatRate,
                  isVatInclusive: isVatInc,
                };
                const quantity = Number(updated.quantity ?? 0);
                const unitPrice = Number(updated.unitPrice ?? 0);
                const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
                const vatRate = Number(updated.vatRate ?? 0);
                const isVatInclusive = Boolean(updated.isVatInclusive);
                const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, vatRate, isVatInclusive);
                return {
                  ...updated,
                  vatTotal: vatResult.vatTotal,
                  lineTotal: vatResult.lineTotal,
                };
              });
              const totals = calculateDocumentTotals(details, prev.discounts);
              return {
                ...prev,
                details,
                subTotal: totals.subTotal,
                vatTotal: totals.vatTotal,
                totalAmount: totals.totalAmount,
              };
            });
          })
          .catch(() => {});
      }
    }

    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        let updated = { ...detail, [key]: value };

        if (key === "quantity") {
          updated = {
            ...updated,
            availableQuantity: Math.max(
              Number(value ?? 0) - Number(detail.orderedQuantity ?? 0),
              0,
            ),
          };
        }

        if (key === "product") {
          updated = { ...updated, variant: "", variantId: "" };
        }

        if (key === "variantId" || key === "variant") {
          updated.variant = String(value);
          updated.variantId = String(value);
        }

        if (
          key === "quantity" ||
          key === "unitPrice" ||
          key === "discounts" ||
          key === "vatRate" ||
          key === "isVatInclusive"
        ) {
          const quantity = Number(updated.quantity ?? 0);
          const unitPrice = Number(updated.unitPrice ?? 0);
          const lineDiscount = (updated.discounts || []).reduce((sum, d) => sum + Number(d.discountAmount || 0), 0);
          const vatRate = Number(updated.vatRate ?? 0);
          const isVatInclusive = String(updated.isVatInclusive) === "true" || updated.isVatInclusive === true;

          const vatResult = calculateLineVat(quantity, unitPrice, lineDiscount, vatRate, isVatInclusive);
          return {
            ...updated,
            vatRate,
            isVatInclusive,
            vatTotal: vatResult.vatTotal,
            lineTotal: vatResult.lineTotal,
          };
        }
        return updated;
      });

      const docTotals = calculateDocumentTotals(details, previous.discounts);
      return {
        ...previous,
        details,
        subTotal: docTotals.subTotal,
        vatTotal: docTotals.vatTotal,
        totalAmount: docTotals.totalAmount,
      };
    });
  };

  const addDetail = () => {
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createSalesQuotationDetail(Date.now())],
    }));
  };

  const removeDetail = (detailId: number) => {
    setFormData((previous) => {
      const details = previous.details.filter((detail) => detail.id !== detailId);
      const safeDetails = details.length > 0 ? details : [createSalesQuotationDetail(1)];
      const docTotals = calculateDocumentTotals(safeDetails, previous.discounts);

      return {
        ...previous,
        details: safeDetails,
        subTotal: docTotals.subTotal,
        vatTotal: docTotals.vatTotal,
        totalAmount: docTotals.totalAmount,
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    for (const [index, detail] of formData.details.entries()) {
      const quoted = Number(detail.quantity ?? 0);
      const ordered = Number(detail.orderedQuantity ?? 0);
      if (quoted + 1e-9 < ordered) {
        setErrorMessage(
          `Line #${index + 1} quoted quantity (${quoted}) cannot be lower than already ordered quantity (${ordered}).`,
        );
        return;
      }
    }

    try {
      setSaving(true);
      setErrorMessage("");

      const payload = buildSalesQuotationPayload(formData);
      if (isEditMode && id) {
        await updateSalesQuotation(id, payload);
      } else {
        await createSalesQuotation(payload);
      }

      router.push("/sales/salesquotation");
      router.refresh();
    } catch (error) {
      console.error("Failed to save sales quotation:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to save sales quotation.");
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
            Loading sales quotation...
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
          <p className="text-xs font-medium text-slate-500">Prepare customer quotation with product lines.</p>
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

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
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
          <SalesFormSection
            title="Sales Quotation Header"
            description="Main document information and customer/warehouse references."
            fields={headerFields}
            formData={formData}
            disabled={isViewMode || saving}
            onChange={updateForm}
          />

          <SalesDetailSection
            title="Quotation Lines"
            description="Add products, quoted quantities, pricing, discounts, and VAT."
            fields={lineFields}
            details={formData.details}
            variantsMap={variantsMap}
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
              <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                <span className="font-bold uppercase text-slate-500">Price List</span>
                <span className="font-bold text-accent-blue">{getPriceListDisplayLabel(selectedCustomerPriceList)}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Lines</span>
                <span className="font-black text-slate-900">{formData.details.length}</span>
              </div>
              <div className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <span className="font-bold uppercase text-slate-500">Global Discounts</span>
                <DiscountsManager
                  discounts={formData.discounts}
                  disabled={isViewMode || saving}
                  onChange={(discounts) => updateForm("discounts", discounts)}
                />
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
  fields: SalesQuotationFieldConfig[];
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
            disabled={disabled || Boolean(field.readOnly)}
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
  variantsMap,
  disabled,
  onAdd,
  onRemove,
  onChange,
}: {
  title: string;
  description: string;
  fields: SalesQuotationFieldConfig[];
  details: SalesQuotationDetailFormData[];
  variantsMap: Record<string, SalesQuotationSelectOption[]>;
  disabled: boolean;
  onAdd: () => void;
  onRemove: (detailId: number) => void;
  onChange: <K extends keyof SalesQuotationDetailFormData>(
    detailId: number,
    key: K,
    value: SalesQuotationDetailFormData[K],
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
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-blue-700 hover:cursor-pointer"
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
                  className="erp-delete-icon-button"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {fields.map((field) => (
                <React.Fragment key={field.key}>
                  <SalesField
                    field={field}
                    value={detail[field.key as keyof SalesQuotationDetailFormData]}
                    disabled={disabled || Boolean(field.readOnly)}
                    onChange={(value) =>
                      onChange(
                        detail.id,
                        field.key as keyof SalesQuotationDetailFormData,
                        value as SalesQuotationDetailFormData[keyof SalesQuotationDetailFormData],
                      )
                    }
                  />
                  {field.key === "product" && (() => {
                    const productVariants = variantsMap[detail.product] || [];
                    const currentVariant = String(detail.variantId || detail.variant || "");
                    const shouldShow = productVariants.length > 0 || Boolean(currentVariant);
                    if (!shouldShow) return null;

                    const options = [...productVariants];
                    if (currentVariant && !options.some((o) => o.value === currentVariant)) {
                      options.unshift({
                        value: currentVariant,
                        label: detail.variantSku ? `${detail.variantSku} (Variant #${currentVariant})` : `Variant #${currentVariant}`,
                      });
                    }

                    return (
                      <SalesField
                        field={{
                          key: "variantId",
                          label: "Variant",
                          type: "select",
                          searchable: true,
                          options,
                        }}
                        value={currentVariant}
                        disabled={disabled}
                        onChange={(value) => {
                          onChange(detail.id, "variantId", String(value));
                        }}
                      />
                    );
                  })()}
                </React.Fragment>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
              <span className="mb-2 block text-xs font-bold uppercase text-slate-500">Line Discounts</span>
              <DiscountsManager
                discounts={detail.discounts || []}
                disabled={disabled}
                onChange={(discounts) => onChange(detail.id, "discounts", discounts)}
              />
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
  field: SalesQuotationFieldConfig;
  value: unknown;
  disabled: boolean;
  onChange: (value: string | number) => void;
}) {
  const inputClasses =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
        {field.label}
      </label>

      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect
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
            </SearchableSelect>
          ) : (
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
          )}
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
          onChange={(event) =>
            onChange(field.type === "number" ? Number(event.target.value) : event.target.value)
          }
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
