"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";
import NumericInput from "@/components/ui/NumericInput";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Award, Barcode, CreditCard, Hash, Package, Plus, Save, ShoppingCart, Trash2, Undo2, UserRound, X } from "lucide-react";
import type { RetailDiscountFormData, RetailSalesDependencies, RetailTransactionDetailFormData, RetailTransactionFormData, RetailTransactionPaymentFormData } from "@/types/retail-pos/retail-transaction";
import { WALK_IN_CUSTOMER, calculateRetailLineTotal, calculateRetailSalesTotals, createRetailDetail, createRetailDiscount, createRetailPayment, createRetailSale, emptyRetailSalesFormData, fetchRetailSalesDependencies, getRetailTransactionById, retailPaymentModeOptions, updateRetailSale } from "@/services/retail-pos/retail-transaction-service";
import { getProductById } from "@/services/inventory/product-service";
import { getCurrentStockSerialNo } from "@/services/inventory/inventory-report-service";
import { fetchPaymentReceipts } from "@/services/finance/payment-receipt-service";
import { getLoyaltyProfileByCustomerId } from "@/services/sales-crm/loyalty-service";
import type { LoyaltyProfileRecord } from "@/types/sales-crm/loyalty";
import { api } from "@/utils/api.service";

function formatVariantOptions(variants: any[]) {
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
      sku: v.sku || "",
    };
  });
}

type ManageMode = "create" | "edit" | "view";

type PossalesFormProps = {
  mode: ManageMode;
  id: string | null;
};

const emptyDependencies: RetailSalesDependencies = {
  products: [],
  customers: [],
  warehouses: [],
  locations: [],
};

function cloneEmptyFormData(): RetailTransactionFormData {
  return {
    ...emptyRetailSalesFormData,
    details: [createRetailDetail(1)],
    payments: [createRetailPayment(1)],
  };
}

function synchronizeTotals(formData: RetailTransactionFormData): RetailTransactionFormData {
  const details = formData.details.map((detail) => ({
    ...detail,
    lineTotal: calculateRetailLineTotal(detail),
  }));
  const totals = calculateRetailSalesTotals({ ...formData, details });

  return {
    ...formData,
    details,
    subTotal: totals.subtotal,
    vatTotal: totals.vatTotal,
    totalAmount: totals.total,
    amountPaid: totals.paid,
    amountDue: totals.due,
  };
}

const BANGLADESH_MOBILE_PATTERN = /^01[3-9]\d{8}$/;

function normalizeBangladeshMobileInput(value: string) {
  const digitsOnly = String(value || "").replace(/\D/g, "");
  const localNumber = digitsOnly.startsWith("8801")
    ? `0${digitsOnly.slice(3)}`
    : digitsOnly;

  return localNumber.slice(0, 11);
}

function getBangladeshMobileError(value: string) {
  const normalized = String(value || "").trim();
  if (!normalized) return "";

  return BANGLADESH_MOBILE_PATTERN.test(normalized)
    ? ""
    : "Enter a valid 11-digit Bangladesh mobile number starting with 013-019 (e.g. 01712345678).";
}

function roundCurrency(value: number) {
  return Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

function getLocalToday() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

export default function PossalesForm({ mode, id }: PossalesFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<RetailTransactionFormData>(cloneEmptyFormData());
  const [dependencies, setDependencies] = useState<RetailSalesDependencies>(emptyDependencies);
  const [variantsMap, setVariantsMap] = useState<Record<string, { value: string; label: string; sku?: string }[]>>({});
  const [batchManagedMap, setBatchManagedMap] = useState<Record<string, boolean>>({});
  const [batchesByProductMap, setBatchesByProductMap] = useState<Record<string, { id: string; batchNo: string; expiryDate?: string }[]>>({});
  const [serialManagedMap, setSerialManagedMap] = useState<Record<string, boolean>>({});
  const [stockSerialsMap, setStockSerialsMap] = useState<Record<string, string[]>>({});
  const [serialInputMap, setSerialInputMap] = useState<Record<number, string>>({});
  const [advanceReceipts, setAdvanceReceipts] = useState<any[]>([]);
  const [customerLoyalty, setCustomerLoyalty] = useState<LoyaltyProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [financialPreviewMode, setFinancialPreviewMode] = useState(true);
  const [exchangeAmount, setExchangeAmount] = useState(0);

  const loadStockSerials = async (warehouseId?: string) => {
    if (!warehouseId) {
      setStockSerialsMap({});
      return;
    }
    try {
      const data = await getCurrentStockSerialNo({ warehouseId: Number(warehouseId) });
      const serialsByProduct: Record<string, string[]> = {};
      if (Array.isArray(data)) {
        for (const item of data) {
          const serial = String(item.serialNo ?? item.serialNumber ?? item.serial ?? "").trim();
          if (!serial) continue;
          const pId = String(item.productId ?? item.product?.id ?? item.product_id ?? "");
          if (pId) {
            if (!serialsByProduct[pId]) serialsByProduct[pId] = [];
            if (!serialsByProduct[pId].includes(serial)) serialsByProduct[pId].push(serial);
          }
          const pSku = String(item.sku ?? item.productSku ?? item.product?.sku ?? "").trim().toLowerCase();
          if (pSku) {
            if (!serialsByProduct[pSku]) serialsByProduct[pSku] = [];
            if (!serialsByProduct[pSku].includes(serial)) serialsByProduct[pSku].push(serial);
          }
        }
      }
      setStockSerialsMap(serialsByProduct);
    } catch (err) {
      console.error("Failed to fetch warehouse stock serial numbers", err);
    }
  };

  const loadBatches = async () => {
    try {
      const res = await api.get("/api/v1/inventory/batches", { params: { page: 0, size: 500 } });
      const items = res.data?.content || res.data || [];
      const map: Record<string, { id: string; batchNo: string; expiryDate?: string }[]> = {};
      if (Array.isArray(items)) {
        for (const b of items) {
          if (b.active === false) continue;
          const pid = String(b.product?.id ?? b.productId ?? "");
          const batchNo = String(b.batchNo ?? "").trim();
          if (!pid || !batchNo) continue;
          if (!map[pid]) map[pid] = [];
          map[pid].push({
            id: String(b.id),
            batchNo,
            expiryDate: b.expiryDate ? String(b.expiryDate).slice(0, 10) : undefined,
          });
        }
      }
      setBatchesByProductMap(map);
    } catch {
      // Ignore batch lookup errors
    }
  };

  const loadVariantsForProducts = async (productIds: string[]) => {
    const validIds = Array.from(new Set(productIds.filter(Boolean)));
    if (validIds.length === 0) return;
    try {
      const results = await Promise.all(
        validIds.map(async (productId) => {
          try {
            const prod = await getProductById(productId);
            const opts = prod?.variants && prod.variants.length > 0 ? formatVariantOptions(prod.variants) : [];
            const isSerial = Boolean(prod?.isSerialManaged);
            const isBatch = Boolean(prod?.isBatchManaged);
            return { productId, opts, isSerialManaged: isSerial, isBatchManaged: isBatch };
          } catch {
            return { productId, opts: [], isSerialManaged: false, isBatchManaged: false };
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
      setSerialManagedMap((prev) => {
        const next = { ...prev };
        for (const { productId, isSerialManaged } of results) {
          next[productId] = isSerialManaged;
        }
        return next;
      });
      setBatchManagedMap((prev) => {
        const next = { ...prev };
        for (const { productId, isBatchManaged } of results) {
          next[productId] = isBatchManaged;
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

  const isDetailBatchManaged = (detail: RetailTransactionDetailFormData) => {
    if (detail.isBatchManaged) return true;
    if (detail.product && batchManagedMap[detail.product]) return true;
    const option = dependencies.products.find((p) => p.value === detail.product);
    if (option?.isBatchManaged) return true;
    if (detail.batchId || detail.batchNo) return true;
    if (detail.product && (batchesByProductMap[detail.product]?.length || 0) > 0) return true;
    return false;
  };

  const isDetailSerialManaged = (detail: RetailTransactionDetailFormData) => {
    if (detail.isSerialManaged) return true;
    if (detail.product && serialManagedMap[detail.product]) return true;
    const option = dependencies.products.find((p) => p.value === detail.product);
    if (option?.isSerialManaged) return true;
    if (detail.serialNumbers && detail.serialNumbers.length > 0) return true;
    if (Boolean(detail.serialNo)) return true;
    return false;
  };

  const getAvailableStockSerials = (detail: RetailTransactionDetailFormData) => {
    const byId = stockSerialsMap[detail.product] || [];
    const bySku = detail.productSku ? stockSerialsMap[detail.productSku.toLowerCase()] || [] : [];
    const allStock = Array.from(new Set([...byId, ...bySku]));
    const alreadySelected = new Set((detail.serialNumbers || []).map((s) => s.toLowerCase()));
    return allStock.filter((s) => !alreadySelected.has(s.toLowerCase()));
  };

  const addSerialsToDetail = (detailId: number, serialsToAdd: string[]) => {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const currentSerials = detail.serialNumbers || [];
        const currentSet = new Set(currentSerials.map((s) => s.toLowerCase()));
        const nextSerials = [...currentSerials];
        for (const s of serialsToAdd) {
          const trimmed = s.trim();
          if (trimmed && !currentSet.has(trimmed.toLowerCase())) {
            currentSet.add(trimmed.toLowerCase());
            nextSerials.push(trimmed);
          }
        }
        const updatedQty = nextSerials.length > detail.quantity ? nextSerials.length : detail.quantity;
        return {
          ...detail,
          serialNumbers: nextSerials,
          serialNo: nextSerials[0] || "",
          quantity: updatedQty,
        };
      });
      return synchronizeTotals({ ...previous, details });
    });
  };

  const removeSerialFromDetail = (detailId: number, serialToRemove: string) => {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        const currentSerials = detail.serialNumbers || [];
        const nextSerials = currentSerials.filter(
          (s) => s.toLowerCase() !== serialToRemove.toLowerCase(),
        );
        return {
          ...detail,
          serialNumbers: nextSerials,
          serialNo: nextSerials[0] || "",
        };
      });
      return synchronizeTotals({ ...previous, details });
    });
  };

  const handleAddSerialInput = (detailId: number) => {
    const input = (serialInputMap[detailId] || "").trim();
    if (!input) return;
    const parts = input.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length === 0) return;
    addSerialsToDetail(detailId, parts);
    setSerialInputMap((prev) => ({ ...prev, [detailId]: "" }));
  };

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      try {
        setLoading(true);
        setLoadFailed(false);
        setErrorMessage("");

        const dependenciesPromise = fetchRetailSalesDependencies();
        const recordPromise = mode === "create"
          ? Promise.resolve(cloneEmptyFormData())
          : getRetailTransactionById(id || "");

        const [loadedDependencies, loadedRecord, receiptsResult] = await Promise.all([
          dependenciesPromise,
          recordPromise,
          fetchPaymentReceipts({ limit: 500 }).catch(() => ({ data: [] })),
        ]);
        void loadBatches();

        const pids = Array.from(
          new Set((loadedRecord.details || []).map((d) => String(d.product)).filter(Boolean))
        );
        if (pids.length > 0) {
          await loadVariantsForProducts(pids);
        }

        if (cancelled) return;
        setDependencies(loadedDependencies);
        if (Array.isArray(receiptsResult?.data)) {
          setAdvanceReceipts(receiptsResult.data);
        }
        setFinancialPreviewMode(true);
        const syncedRecord = synchronizeTotals(loadedRecord);
        setFormData(syncedRecord);

        if (loadedRecord.warehouse) {
          void loadStockSerials(loadedRecord.warehouse);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setLoadFailed(true);
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load the POS Sales form.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadForm();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  useEffect(() => {
    let cancelled = false;
    async function loadLoyalty() {
      if (!formData.customer || formData.customer === WALK_IN_CUSTOMER) {
        setCustomerLoyalty(null);
        return;
      }
      const profile = await getLoyaltyProfileByCustomerId(formData.customer);
      if (!cancelled) {
        setCustomerLoyalty(profile);
      }
    }
    void loadLoyalty();
    return () => {
      cancelled = true;
    };
  }, [formData.customer]);

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View POS Sale";
    if (isEditMode) return "Edit POS Sale";
    return "Create POS Sale";
  }, [isEditMode, isViewMode]);

  const totals = calculateRetailSalesTotals(formData);
  const contactNoError = getBangladeshMobileError(formData.walkInCustomerPhone);
  const balance = roundCurrency(totals.total - totals.paid);
  const paymentDifference = roundCurrency(-balance);
  const hasPaymentMismatch = Math.abs(paymentDifference) > 0.009;
  const totalCashTendered = roundCurrency(
    formData.payments
      .filter((payment) => String(payment.paymentMode).toUpperCase() === "CASH")
      .reduce((sum, payment) => sum + Math.max(0, Number(payment.amount) || 0), 0),
  );
  const canReturnCashChange = paymentDifference > 0.009 && totalCashTendered + 0.009 >= paymentDifference;
  const today = getLocalToday();
  const enabledProductCount = dependencies.products.filter((option) => !option.disabled).length;

  useEffect(() => {
    if (paymentDifference > 0.009) {
      setExchangeAmount(paymentDifference);
    } else {
      setExchangeAmount(0);
    }
  }, [paymentDifference]);

  function updateForm<K extends keyof RetailTransactionFormData>(
    key: K,
    value: RetailTransactionFormData[K],
  ) {
    if (key === "discountAmount") {
      setFinancialPreviewMode(true);
      setFormData((previous) => synchronizeTotals({ ...previous, [key]: value }));
      return;
    }

    setFormData((previous) => ({ ...previous, [key]: value }));
  }

  function updateDetail<K extends keyof RetailTransactionDetailFormData>(
    detailId: number,
    key: K,
    value: RetailTransactionDetailFormData[K],
  ) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;

        if (key === "product") {
          const productValue = String(value ?? "");
          if (productValue) {
            void loadVariantsForProduct(productValue);
          }
          const option = dependencies.products.find((product) => product.value === productValue);
          const isSerial = Boolean(option?.isSerialManaged || serialManagedMap[productValue]);
          const isBatch = Boolean(option?.isBatchManaged || batchManagedMap[productValue]);
          const productBatches = batchesByProductMap[productValue] || [];
          const defaultBatch = productBatches[0];
          return {
            ...detail,
            product: productValue,
            productName: option?.label,
            productSku: option?.sku,
            variant: "",
            variantId: "",
            variantSku: "",
            isBatchManaged: isBatch,
            batchId: defaultBatch?.id || "",
            batchNo: defaultBatch?.batchNo || "",
            isSerialManaged: isSerial,
            serialNumbers: [],
            serialNo: "",
            unitPrice: detail.unitPrice > 0 ? detail.unitPrice : option?.price ?? 0,
            vatRate: option?.vatRate ?? 0,
            isVatInclusive: Boolean(option?.isVatInclusive),
          };
        }

        if (key === "variantId" || key === "variant") {
          const variantValue = String(value ?? "");
          const productVariants = variantsMap[detail.product] || [];
          const matchedVariant = productVariants.find((v) => v.value === variantValue);
          return {
            ...detail,
            variant: variantValue,
            variantId: variantValue,
            variantSku: matchedVariant?.sku || detail.variantSku || "",
          };
        }

        return { ...detail, [key]: value };
      });

      return synchronizeTotals({ ...previous, details });
    });
  }

  function addDetail() {
    setFinancialPreviewMode(true);
    setFormData((previous) => ({
      ...previous,
      details: [...previous.details, createRetailDetail(Date.now())],
    }));
  }

  function removeDetail(detailId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const filtered = previous.details.filter((detail) => detail.id !== detailId);
      return synchronizeTotals({
        ...previous,
        details: filtered.length ? filtered : [createRetailDetail(Date.now())],
      });
    });
  }

  function addDiscount(detailId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) =>
        detail.id === detailId
          ? {
            ...detail,
            discounts: [...detail.discounts, createRetailDiscount(Date.now())],
          }
          : detail,
      );
      return synchronizeTotals({ ...previous, details });
    });
  }

  function updateDiscount<K extends keyof RetailDiscountFormData>(
    detailId: number,
    discountId: number,
    key: K,
    value: RetailDiscountFormData[K],
  ) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) => {
        if (detail.id !== detailId) return detail;
        return {
          ...detail,
          discounts: detail.discounts.map((discount) =>
            discount.id === discountId ? { ...discount, [key]: value } : discount,
          ),
        };
      });
      return synchronizeTotals({ ...previous, details });
    });
  }

  function removeDiscount(detailId: number, discountId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const details = previous.details.map((detail) =>
        detail.id === detailId
          ? {
            ...detail,
            discounts: detail.discounts.filter((discount) => discount.id !== discountId),
          }
          : detail,
      );
      return synchronizeTotals({ ...previous, details });
    });
  }

  function addPayment() {
    setFinancialPreviewMode(true);
    setFormData((previous) => ({
      ...previous,
      payments: [...previous.payments, createRetailPayment(Date.now())],
    }));
  }

  function updatePayment<K extends keyof RetailTransactionPaymentFormData>(
    paymentId: number,
    key: K,
    value: RetailTransactionPaymentFormData[K],
  ) {
    if (key === "amount" || key === "paymentMode") setFinancialPreviewMode(true);
    setFormData((previous) => {
      const previewTotal = calculateRetailSalesTotals(previous).total;
      const availablePoints = Number(customerLoyalty?.currentPointsBalance ?? 0);
      const next = {
        ...previous,
        payments: previous.payments.map((payment) => {
          if (payment.id !== paymentId) return payment;
          const updated = { ...payment, [key]: value };
          if (
            key === "paymentMode" &&
            value === "LOYALTY_POINTS" &&
            availablePoints > 0 &&
            (!updated.amount || updated.amount <= 0)
          ) {
            updated.amount = Math.min(availablePoints, previewTotal);
            updated.referenceNumber = updated.referenceNumber || "LOYALTY-REDEEM";
          }
          return updated;
        }),
      };
      return key === "amount" || key === "paymentMode" ? synchronizeTotals(next) : next;
    });
  }

  function removePayment(paymentId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const filtered = previous.payments.filter((payment) => payment.id !== paymentId);
      return synchronizeTotals({
        ...previous,
        payments: filtered.length ? filtered : [createRetailPayment(Date.now())],
      });
    });
  }

  function setFullPayment(paymentId: number) {
    setFinancialPreviewMode(true);
    setFormData((previous) => {
      const previewTotal = calculateRetailSalesTotals(previous).total;
      const otherPayments = previous.payments.reduce(
        (sum, payment) =>
          payment.id === paymentId ? sum : sum + Math.max(0, Number(payment.amount) || 0),
        0,
      );
      const remainingAmount = roundCurrency(Math.max(0, previewTotal - otherPayments));
      return synchronizeTotals({
        ...previous,
        payments: previous.payments.map((payment) =>
          payment.id === paymentId ? { ...payment, amount: remainingAmount } : payment,
        ),
      });
    });
  }

  async function submitSaleWithStatus(targetStatus: "PENDING" | "COMPLETED") {
    if (isViewMode || saving) return;

    try {
      setSaving(true);
      setErrorMessage("");

      const mobileValidationError = getBangladeshMobileError(formData.walkInCustomerPhone);
      if (mobileValidationError) {
        setErrorMessage(`Contact No.: ${mobileValidationError}`);
        return;
      }

      if (formData.transactionDate > getLocalToday()) {
        setErrorMessage("Sales transaction date cannot be in the future. Use today or a backdated date.");
        return;
      }

      const currentTotals = calculateRetailSalesTotals(formData);
      const currentPaymentDifference = roundCurrency(currentTotals.paid - currentTotals.total);

      if (targetStatus === "COMPLETED" && currentPaymentDifference < -0.009) {
        setErrorMessage(
          `Payment is short by ${formatCurrency(Math.abs(currentPaymentDifference))}. Enter the full Net Total to complete the sale, or use "Save Advance Order" for a partial payment.`,
        );
        return;
      }

      if (targetStatus === "COMPLETED" && currentPaymentDifference > 0.009) {
        const cashTendered = formData.payments
          .filter((payment) => String(payment.paymentMode).toUpperCase() === "CASH")
          .reduce((sum, payment) => sum + Math.max(0, Number(payment.amount) || 0), 0);

        if (cashTendered + 0.009 < currentPaymentDifference) {
          setErrorMessage(
            `Excess payment ${formatCurrency(currentPaymentDifference)} can only be returned as cash change. Add enough CASH tender or reduce the non-cash payment.`,
          );
          return;
        }

        if (Math.abs(roundCurrency(exchangeAmount) - currentPaymentDifference) > 0.009) {
          setErrorMessage(
            `Change / Exchange must equal ${formatCurrency(currentPaymentDifference)} before completing the sale.`,
          );
          return;
        }
      }

      if (
        targetStatus === "PENDING" &&
        formData.details.some((detail) => Boolean(detail.product)) &&
        currentPaymentDifference > 0.009
      ) {
        setErrorMessage(
          `Advance payment cannot exceed the Net Total. Reduce the payment by ${formatCurrency(currentPaymentDifference)}.`,
        );
        return;
      }

      const loyaltyPaid = formData.payments
        .filter((p) => p.paymentMode === "LOYALTY_POINTS")
        .reduce((sum, p) => sum + Math.max(0, Number(p.amount || 0)), 0);

      if (loyaltyPaid > 0) {
        if (!formData.customer || formData.customer === WALK_IN_CUSTOMER) {
          setErrorMessage("Select a registered Customer to redeem Loyalty Points.");
          return;
        }
        const availablePoints = Number(customerLoyalty?.currentPointsBalance ?? 0);
        if (loyaltyPaid > availablePoints + 0.009) {
          setErrorMessage(
            `Insufficient Loyalty Points balance. Available: ${availablePoints} pts, Requested: ${loyaltyPaid} pts.`,
          );
          return;
        }
      }

      const selectedWh = dependencies.warehouses.find((w) => String(w.value) === String(formData.warehouse));
      if (selectedWh?.binManaged && !formData.location) {
        setErrorMessage("Bin / Location is required for this bin-managed warehouse.");
        return;
      }

      const dataToSave: RetailTransactionFormData = {
        ...formData,
        status: targetStatus,
      };

      if (isEditMode) {
        await updateRetailSale(id || "", dataToSave);
      } else {
        await createRetailSale(dataToSave);
      }

      router.push("/retail-pos/possales");
      router.refresh();
    } catch (error) {
      console.warn(
        "Failed to save POS sale:",
        error instanceof Error ? error.message : error,
      );
      setErrorMessage(error instanceof Error ? error.message : "Failed to save POS sale.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hasSelectedProduct = formData.details.some((d) => Boolean(d.product));
    const targetStatus =
      !hasSelectedProduct || totals.due > 0.009 ? "PENDING" : "COMPLETED";
    await submitSaleWithStatus(targetStatus);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 px-10 py-10 font-sans">
        <div className="h-1 w-full overflow-hidden bg-slate-200">
          <div className="h-full animate-linear-loading bg-blue-200" />
        </div>
        <div className="py-24 text-center text-sm font-medium text-slate-400">
          Loading POS Sales data from the backend...
        </div>
      </div>
    );
  }

  if (loadFailed && mode !== "create") {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-10 font-sans lg:px-10">
        <div className="mx-auto max-w-4xl rounded-2xl border border-red-100 bg-white p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-slate-900">Unable to load POS Sale</h1>
          <p className="mt-3 text-sm leading-6 text-red-600">{errorMessage}</p>
          <button
            type="button"
            onClick={() => router.push("/retail-pos/possales")}
            className="mt-6 flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white"
          >
            <Undo2 size={16} /> Back to POS Sales
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-slate-50 px-6 pb-28 font-sans lg:px-10">
      <div className="sticky top-0 z-10 mx-auto flex items-center justify-between bg-slate-50 py-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-accent-blue p-3 text-white">
            <ShoppingCart size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
            <p className="text-xs font-medium text-slate-500">
              {isViewMode
                ? "Review a completed retail sales transaction."
                : "Create and complete a retail sale using backend Product, Customer and Warehouse records."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/retail-pos/possales")}
            className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold uppercase text-slate-500 transition-colors hover:bg-white"
          >
            <Undo2 size={16} /> Back
          </button>
          {!isViewMode && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void submitSaleWithStatus("PENDING")}
                className="flex items-center gap-2 rounded-lg border border-emerald-600 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase text-emerald-700 shadow-sm transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CreditCard size={16} /> {saving ? "Saving..." : "Save Advance Order"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void submitSaleWithStatus("COMPLETED")}
                className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} /> {saving ? "Saving..." : isEditMode ? "Complete / Settle Sale" : "Complete Sale"}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-6">
        {errorMessage && (
          <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
            {errorMessage}
          </div>
        )}

        {enabledProductCount === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
            No active saleable inventory Product is available. Update Product master data and enable Saleable before creating a POS sale.
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center gap-3 border-b border-slate-100 pb-5">
            <UserRound size={20} className="text-accent-blue" />
            <div>
              <h2 className="text-sm font-bold uppercase text-slate-800">Transaction Header</h2>
              <p className="text-xs text-slate-500">Transaction number and final status are controlled by the backend.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Field label="Transaction No">
              <input
                value={formData.transactionNo}
                placeholder="Auto Generated"
                disabled
                className="field-input"
              />
            </Field>

            <Field label="Transaction Date" required>
              <input
                type="date"
                value={formData.transactionDate}
                max={today}
                disabled={isViewMode}
                onChange={(event) => updateForm("transactionDate", event.target.value)}
                className="field-input"
              />
            </Field>

            <Field label="Customer" required>
              <SearchableSelect
                value={formData.customer}
                disabled={isViewMode}
                onChange={(event) => {
                  const newCust = event.target.value;
                  updateForm("customer", newCust);
                  if (newCust !== WALK_IN_CUSTOMER) {
                    const selectedCust = dependencies.customers.find((c) => c.value === newCust);
                    if (selectedCust) {
                      updateForm("walkInCustomerName", selectedCust.label);
                    }
                  } else if (!formData.walkInCustomerName || formData.walkInCustomerName.trim() === "") {
                    updateForm("walkInCustomerName", "Walk-in Customer");
                  }
                }}
                className="field-input"
              >
                {dependencies.customers.map((option) => (
                  <option key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}{option.meta ? ` — ${option.meta}` : ""}
                  </option>
                ))}
              </SearchableSelect>
              {formData.customer && formData.customer !== WALK_IN_CUSTOMER && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <Award size={14} className="text-amber-600" />
                    <span>
                      Loyalty Tier: {customerLoyalty?.loyaltyTier || "BRONZE"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-semibold text-slate-700">
                    <span>
                      Available:{" "}
                      <strong className="text-slate-900">
                        {Number(customerLoyalty?.currentPointsBalance ?? 0).toFixed(2)} pts
                      </strong>
                    </span>
                    <span className="text-emerald-700">
                      +
                      {Math.max(
                        0,
                        (totals.total -
                          formData.payments
                            .filter((p) => p.paymentMode === "LOYALTY_POINTS")
                            .reduce((s, p) => s + Math.max(0, Number(p.amount || 0)), 0)) /
                          10,
                      ).toFixed(2)}{" "}
                      pts on completion
                    </span>
                  </div>
                </div>
              )}
            </Field>

            <Field label="Warehouse" required>
              <div className="relative">
                <SearchableSelect
                  value={formData.warehouse}
                  disabled={isViewMode}
                  onChange={(event) => {
                    const newWarehouse = event.target.value;
                    setFormData((prev) => ({
                      ...prev,
                      warehouse: newWarehouse,
                      location: "",
                    }));
                    void loadStockSerials(newWarehouse);
                  }}
                  className="field-input"
                >
                  <option value="">Select backend Warehouse...</option>
                  {dependencies.warehouses.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                      {option.label}{option.meta ? ` — ${option.meta}` : ""}
                    </option>
                  ))}
                </SearchableSelect>
              </div>
            </Field>

            <Field
              label="Bin / Location"
              required={Boolean(
                dependencies.warehouses.find((w) => String(w.value) === String(formData.warehouse))?.binManaged,
              )}
            >
              <div className="relative">
                <SearchableSelect
                  value={formData.location || ""}
                  disabled={isViewMode || !formData.warehouse}
                  onChange={(event) => updateForm("location", event.target.value)}
                  className="field-input"
                >
                  <option value="">Select Bin / Location...</option>
                  {(dependencies.locations || [])
                    .filter(
                      (loc) =>
                        !loc.warehouseId || String(loc.warehouseId) === String(formData.warehouse),
                    )
                    .map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                </SearchableSelect>
              </div>
            </Field>

            <Field label="Customer Name">
              <input
                value={formData.walkInCustomerName}
                disabled={isViewMode}
                onChange={(event) => updateForm("walkInCustomerName", event.target.value)}
                placeholder="Customer name"
                className="field-input"
              />
            </Field>
            <Field label="Contact No.">
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={14}
                pattern="01[3-9][0-9]{8}"
                title="Enter an 11-digit Bangladesh mobile number starting with 013-019."
                value={formData.walkInCustomerPhone}
                disabled={isViewMode}
                aria-invalid={Boolean(contactNoError)}
                onChange={(event) =>
                  updateForm(
                    "walkInCustomerPhone",
                    normalizeBangladeshMobileInput(event.target.value),
                  )
                }
                placeholder="01XXXXXXXXX"
                className={`field-input ${contactNoError ? "field-input-error" : ""}`}
              />
              {contactNoError ? (
                <p className="mt-1.5 text-xs font-medium text-red-600">{contactNoError}</p>
              ) : (
                <p className="mt-1.5 text-xs text-slate-400">
                  Bangladesh mobile format: 11 digits, starting with 013-019. +8801... paste is converted to 01... automatically.
                </p>
              )}
            </Field>

            <Field label="Transaction Type">
              <input value="SALES" disabled className="field-input" />
            </Field>

            <Field label="Status">
              <input
                value={mode === "create" ? "auto generated" : formData.status}
                disabled
                className="field-input"
              />
            </Field>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <Package size={20} className="text-accent-blue" />
              <div>
                <h2 className="text-sm font-bold uppercase text-slate-800">Sales Items</h2>
                <p className="text-xs text-slate-500">Only active, inventory and saleable Products can be selected.</p>
              </div>
            </div>
            {!isViewMode && (
              <button
                type="button"
                onClick={addDetail}
                className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold uppercase text-accent-blue hover:bg-blue-100"
              >
                <Plus size={15} /> Add Line
              </button>
            )}
          </div>

          <div className="space-y-5">
            {formData.details.map((detail, index) => {
              const productVariants = variantsMap[detail.product] || [];
              const currentVariant = String(detail.variantId || detail.variant || "");
              const shouldShowVariant = productVariants.length > 0 || Boolean(currentVariant);

              const variantOptions = [...productVariants];
              if (currentVariant && !variantOptions.some((o) => o.value === currentVariant)) {
                variantOptions.unshift({
                  value: currentVariant,
                  label: detail.variantSku ? `${detail.variantSku} (Variant #${currentVariant})` : `Variant #${currentVariant}`,
                  sku: detail.variantSku || "",
                });
              }

              return (
                <div key={detail.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                  <div className="mb-5 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">Sales Line {index + 1}</span>
                    {!isViewMode && formData.details.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDetail(detail.id)}
                        className="erp-delete-icon-button"
                        aria-label={`Remove sales line ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                    <div className={shouldShowVariant ? "md:col-span-4" : "md:col-span-6"}>
                      <Field label="Product" required>
                        <SearchableSelect
                          value={detail.product}
                          disabled={isViewMode}
                          onChange={(event) => updateDetail(detail.id, "product", event.target.value)}
                          className="field-input"
                        >
                          <option value="">Select backend Product...</option>
                          {dependencies.products.map((option) => (
                            <option key={option.value} value={option.value} disabled={option.disabled}>
                              {option.label}{option.meta ? ` — ${option.meta}` : ""}
                            </option>
                          ))}
                        </SearchableSelect>
                      </Field>
                    </div>

                    {shouldShowVariant && (
                      <div className="md:col-span-4">
                        <Field label="Variant" required>
                          <SearchableSelect
                            value={currentVariant}
                            disabled={isViewMode}
                            onChange={(event) => updateDetail(detail.id, "variantId", event.target.value)}
                            className="field-input"
                            placeholder="Select Variant..."
                          >
                            <option value="">Select Variant...</option>
                            {variantOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </SearchableSelect>
                        </Field>
                      </div>
                    )}

                    <div className={shouldShowVariant ? "md:col-span-2" : "md:col-span-3"}>
                      <Field label="Quantity" required>
                        <NumericInput
                          min={0}
                          value={detail.quantity}
                          disabled={isViewMode}
                          allowDecimal
                          maxDecimals={6}
                          onValueChange={(value) => updateDetail(detail.id, "quantity", value)}
                          className="field-input"
                        />
                      </Field>
                    </div>

                    <div className={shouldShowVariant ? "md:col-span-2" : "md:col-span-3"}>
                      <Field label="Unit Price" required>
                        <NumericInput
                          min={0}
                          value={detail.unitPrice}
                          disabled={isViewMode}
                          allowDecimal
                          maxDecimals={2}
                          onValueChange={(value) => updateDetail(detail.id, "unitPrice", value)}
                          className="field-input"
                        />
                      </Field>
                    </div>
                  </div>

                  {isDetailBatchManaged(detail) && (
                    <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Package size={15} className="text-emerald-600" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Batch Tracking
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            (Batch Managed Product — auto FEFO if left blank)
                          </span>
                        </div>
                        {detail.batchNo && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            Batch: {detail.batchNo}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        {(batchesByProductMap[detail.product]?.length || 0) > 0 && (
                          <div className="md:col-span-6">
                            <SearchableSelect
                              value={detail.batchId || ""}
                              disabled={isViewMode}
                              onChange={(e) => {
                                const selectedId = e.target.value;
                                const matched = (batchesByProductMap[detail.product] || []).find(
                                  (b) => b.id === selectedId,
                                );
                                updateDetail(detail.id, "batchId", selectedId);
                                if (matched) {
                                  updateDetail(detail.id, "batchNo", matched.batchNo);
                                }
                              }}
                              className="field-input text-xs"
                            >
                              <option value="">Auto-select Batch (FEFO) or choose batch...</option>
                              {(batchesByProductMap[detail.product] || []).map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.batchNo}{b.expiryDate ? ` (Exp: ${b.expiryDate})` : ""}
                                </option>
                              ))}
                            </SearchableSelect>
                          </div>
                        )}
                        <div
                          className={
                            (batchesByProductMap[detail.product]?.length || 0) > 0
                              ? "md:col-span-6"
                              : "md:col-span-12"
                          }
                        >
                          <input
                            type="text"
                            value={detail.batchNo || ""}
                            disabled={isViewMode}
                            onChange={(e) => updateDetail(detail.id, "batchNo", e.target.value)}
                            placeholder="Enter or scan Batch No (optional — defaults to FEFO)..."
                            className="field-input text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {isDetailSerialManaged(detail) && (
                    <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Hash size={15} className="text-accent-blue" />
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                            Serial Numbers
                          </span>
                          <span className="text-[11px] font-medium text-slate-500">
                            (Serial Managed Product)
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            (detail.serialNumbers?.length || 0) === Math.floor(detail.quantity) && detail.quantity > 0
                              ? "bg-emerald-100 text-emerald-800"
                              : (detail.serialNumbers?.length || 0) > 0
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {(detail.serialNumbers?.length || 0)} / {Math.floor(detail.quantity) || 1} Selected
                        </span>
                      </div>

                      {detail.serialNumbers && detail.serialNumbers.length > 0 ? (
                        <div className="mb-3 flex flex-wrap gap-2">
                          {detail.serialNumbers.map((sn) => (
                            <span
                              key={sn}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-800 shadow-sm"
                            >
                              <Barcode size={13} className="text-blue-500" />
                              <span>{sn}</span>
                              {!isViewMode && (
                                <button
                                  type="button"
                                  onClick={() => removeSerialFromDetail(detail.id, sn)}
                                  className="ml-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-red-600"
                                  aria-label={`Remove serial ${sn}`}
                                >
                                  <X size={13} />
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mb-3 text-xs italic text-slate-400">
                          No serial number selected yet.
                        </p>
                      )}

                      {!isViewMode && (
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                          {(() => {
                            const availableStockSerials = getAvailableStockSerials(detail);
                            return (
                              <>
                                {availableStockSerials.length > 0 && (
                                  <div className="md:col-span-5">
                                    <SearchableSelect
                                      value=""
                                      onChange={(e) => {
                                        if (e.target.value) {
                                          addSerialsToDetail(detail.id, [e.target.value]);
                                        }
                                      }}
                                      className="field-input text-xs"
                                    >
                                      <option value="">Select from warehouse stock ({availableStockSerials.length} available)...</option>
                                      {availableStockSerials.map((sn) => (
                                        <option key={sn} value={sn}>
                                          {sn} (In Stock)
                                        </option>
                                      ))}
                                    </SearchableSelect>
                                  </div>
                                )}

                                <div className={availableStockSerials.length > 0 ? "md:col-span-7" : "md:col-span-12"}>
                                  <div className="flex gap-2">
                                    <div className="relative flex-1">
                                      <span
                                        className="pointer-events-none absolute inset-y-px left-px z-10 flex w-10 items-center justify-center rounded-l-[0.7rem] border-r border-slate-200 bg-slate-50"
                                        aria-hidden="true"
                                      >
                                        <Barcode size={16} className="text-slate-400" />
                                      </span>
                                      <input
                                        type="text"
                                        value={serialInputMap[detail.id] || ""}
                                        onChange={(e) =>
                                          setSerialInputMap((prev) => ({ ...prev, [detail.id]: e.target.value }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddSerialInput(detail.id);
                                          }
                                        }}
                                        placeholder="Scan or type serial number and press Enter..."
                                        className="field-input text-xs"
                                        style={{ paddingLeft: "3rem" }}
                                      />
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleAddSerialInput(detail.id)}
                                      className="rounded-lg bg-accent-blue px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
                                    >
                                      Add
                                    </button>
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  )}

                <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-slate-500">Line Discounts</span>
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => addDiscount(detail.id)}
                        className="text-[11px] font-bold uppercase text-accent-blue"
                      >
                        + Add Discount
                      </button>
                    )}
                  </div>

                  {detail.discounts.length === 0 ? (
                    <p className="text-xs text-slate-400">No line discount.</p>
                  ) : (
                    <div className="space-y-3">
                      {detail.discounts.map((discount) => (
                        <div key={discount.id} className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px_40px]">
                          <input
                            value={discount.discountName}
                            disabled={isViewMode}
                            onChange={(event) =>
                              updateDiscount(detail.id, discount.id, "discountName", event.target.value)
                            }
                            placeholder="Discount name"
                            className="field-input"
                          />
                          <NumericInput
                            min={0}
                            value={discount.discountAmount}
                            disabled={isViewMode}
                            allowDecimal
                            maxDecimals={2}
                            onValueChange={(value) =>
                              updateDiscount(detail.id, discount.id, "discountAmount", value)
                            }
                            placeholder="Amount"
                            className="field-input"
                          />
                          {!isViewMode && (
                            <button
                              type="button"
                              onClick={() => removeDiscount(detail.id, discount.id)}
                              className="flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                              aria-label="Remove discount"
                            >
                              <X size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-500">
                    {Number(detail.vatRate ?? 0) > 0 ? (
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 text-slate-700">
                        VAT: {detail.vatRate}% {detail.isVatInclusive ? "(Inclusive)" : "(Exclusive)"}
                      </span>
                    ) : (
                      <span className="text-slate-400">VAT: 0%</span>
                    )}
                  </div>
                  <div className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm">
                    Line Total: {formatCurrency(calculateRetailLineTotal(detail))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-2">
            <div className="mb-7 flex items-center justify-between border-b border-slate-100 pb-5">
              <div className="flex items-center gap-3">
                <CreditCard size={20} className="text-accent-blue" />
                <div>
                  <h2 className="text-sm font-bold uppercase text-slate-800">Payments</h2>
                  <p className="text-xs text-slate-500">Match the Net Total, or accept CASH over-tender and return the negative balance as change.</p>
                </div>
              </div>
              {!isViewMode && (
                <button
                  type="button"
                  onClick={addPayment}
                  className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold uppercase text-accent-blue hover:bg-blue-100"
                >
                  <Plus size={15} /> Add Payment
                </button>
              )}
            </div>

            {hasPaymentMismatch && totals.total > 0 && !isViewMode && (
              <div
                className={`mb-4 flex flex-col gap-3 rounded-xl border px-4 py-3 text-sm md:flex-row md:items-center md:justify-between ${
                  paymentDifference > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <div>
                  <p className="font-bold">
                    {paymentDifference > 0
                      ? `Cash change due: ${formatCurrency(paymentDifference)}.`
                      : `Payment is short by ${formatCurrency(Math.abs(paymentDifference))}.`}
                  </p>
                  <p className="mt-0.5 text-xs font-medium opacity-80">
                    {paymentDifference > 0
                      ? canReturnCashChange
                        ? "The negative balance is the amount to return to the customer. Confirm it in Change / Exchange before completing the sale."
                        : "Excess non-cash payment cannot be returned as change. Add enough CASH tender or reduce the payment."
                      : "Complete Sale requires the full Net Total. Use Save Advance Order for a partial payment."}
                  </p>
                </div>
                {formData.payments.length === 1 && (
                  <button
                    type="button"
                    onClick={() => setFullPayment(formData.payments[0].id)}
                    className="whitespace-nowrap rounded-lg border border-current bg-white/80 px-3 py-2 text-[11px] font-bold uppercase transition-colors hover:bg-white"
                  >
                    Set Full Amount
                  </button>
                )}
              </div>
            )}

            <div className="space-y-4">
              {formData.payments.map((payment, index) => (
                <div key={payment.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">Payment {index + 1}</span>
                    {!isViewMode && formData.payments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePayment(payment.id)}
                        className="erp-delete-icon-button"
                        aria-label={`Remove payment ${index + 1}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <Field label="Payment Mode" required>
                      <select
                        value={payment.paymentMode}
                        disabled={isViewMode}
                        onChange={(event) => updatePayment(payment.id, "paymentMode", event.target.value)}
                        className="field-input"
                      >
                        {retailPaymentModeOptions.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Amount" required>
                      <div className="flex gap-2">
                        <NumericInput
                          min={0}
                          value={payment.amount}
                          disabled={isViewMode}
                          allowDecimal
                          maxDecimals={2}
                          onValueChange={(value) => updatePayment(payment.id, "amount", value)}
                          className="field-input"
                        />
                        {!isViewMode && (
                          <button
                            type="button"
                            onClick={() => setFullPayment(payment.id)}
                            className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-bold uppercase text-slate-600 hover:bg-slate-50"
                          >
                            Full Amount
                          </button>
                        )}
                      </div>
                    </Field>

                    <Field
                      label={
                        payment.paymentMode === "ADVANCE_RECEIPT"
                          ? "Advance Receipt No"
                          : "Reference Number"
                      }
                    >
                      {payment.paymentMode === "ADVANCE_RECEIPT" &&
                      advanceReceipts.length > 0 ? (
                        <select
                          value={payment.referenceNumber}
                          disabled={isViewMode}
                          onChange={(event) => {
                            const recNo = event.target.value;
                            updatePayment(payment.id, "referenceNumber", recNo);
                            const found = advanceReceipts.find(
                              (r) => String(r.receiptNo) === recNo,
                            );
                            if (found) {
                              const avail =
                                Number(found.totalAmount || 0) -
                                Number(found.utilizedAmount || 0);
                              const suggested =
                                totals.total > 0 ? Math.min(avail, totals.total) : avail;
                              updatePayment(payment.id, "amount", suggested);
                            }
                          }}
                          className="field-input"
                        >
                          <option value="">Select Advance Receipt...</option>
                          {advanceReceipts
                            .filter((r) => {
                              const rem =
                                Number(r.totalAmount || 0) -
                                Number(r.utilizedAmount || 0);
                              if (rem <= 0) return false;
                              if (
                                formData.customer &&
                                formData.customer !== WALK_IN_CUSTOMER &&
                                r.customer?.id
                              ) {
                                return String(r.customer.id) === String(formData.customer);
                              }
                              return true;
                            })
                            .map((r) => {
                              const avail =
                                Number(r.totalAmount || 0) -
                                Number(r.utilizedAmount || 0);
                              const payer =
                                r.customer?.name ||
                                r.walkInCustomerName ||
                                "Walk-in";
                              return (
                                <option key={r.id || r.receiptNo} value={r.receiptNo}>
                                  {r.receiptNo} — {payer} (Avail: {formatCurrency(avail)})
                                </option>
                              );
                            })}
                        </select>
                      ) : (
                        <input
                          value={payment.referenceNumber}
                          disabled={isViewMode}
                          onChange={(event) =>
                            updatePayment(payment.id, "referenceNumber", event.target.value)
                          }
                          placeholder={
                            payment.paymentMode === "ADVANCE_RECEIPT"
                              ? "Enter Advance Receipt No"
                              : "Card/MFS reference"
                          }
                          className="field-input"
                        />
                      )}
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
            <h2 className="mb-6 text-sm font-bold uppercase text-slate-800">Sales Summary</h2>
            <div className="space-y-4 text-sm">
              <SummaryRow label="Subtotal (Excl. VAT)" value={formatCurrency(totals.subtotal)} />
              <SummaryRow label="Total VAT" value={formatCurrency(totals.vatTotal)} />
              <div>
                <label className="mb-2 block text-xs font-bold uppercase text-slate-500">Global Discount</label>
                <NumericInput
                  min={0}
                  value={formData.discountAmount}
                  disabled={isViewMode}
                  allowDecimal
                  maxDecimals={2}
                  onValueChange={(value) => updateForm("discountAmount", value)}
                  className="field-input text-right"
                />
              </div>
              <div className="border-t border-slate-200 pt-4">
                <SummaryRow label="Net Total" value={formatCurrency(totals.total)} strong />
              </div>
              <SummaryRow label="Paid" value={formatCurrency(totals.paid)} />
              <SummaryRow
                label="Balance"
                value={formatCurrency(balance)}
                danger={balance > 0.009}
              />
              {paymentDifference > 0.009 && (
                <div className={`rounded-xl border p-3 ${canReturnCashChange ? "border-emerald-200 bg-emerald-50/70" : "border-red-200 bg-red-50/70"}`}>
                  <label className="mb-2 block text-xs font-bold uppercase text-slate-600">
                    Change / Exchange
                  </label>
                  <NumericInput
                    min={0}
                    value={exchangeAmount}
                    disabled={isViewMode || !canReturnCashChange}
                    allowDecimal
                    maxDecimals={2}
                    onValueChange={(value) => setExchangeAmount(roundCurrency(value))}
                    className="field-input text-right font-bold"
                  />
                  <p className={`mt-2 text-[11px] font-medium ${canReturnCashChange ? "text-emerald-700" : "text-red-600"}`}>
                    {canReturnCashChange
                      ? `Return exactly ${formatCurrency(paymentDifference)} to the customer.`
                      : "Change can only be returned from CASH tender."}
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <style jsx>{`
        :global(.field-input) {
          width: 100%;
          border-radius: 0.75rem;
          border: 1px solid rgb(226 232 240);
          background: white;
          padding: 0.7rem 0.9rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
          outline: none;
          transition: border-color 150ms ease, box-shadow 150ms ease;
        }
        :global(.field-input:focus) {
          border-color: rgb(37 99 235);
          box-shadow: 0 0 0 3px rgb(219 234 254 / 0.7);
        }
        :global(.field-input-error) {
          border-color: rgb(252 165 165);
        }
        :global(.field-input-error:focus) {
          border-color: rgb(220 38 38);
          box-shadow: 0 0 0 3px rgb(254 226 226 / 0.8);
        }
        :global(.field-input:disabled) {
          cursor: not-allowed;
          background: rgb(248 250 252);
          color: rgb(100 116 139);
        }
      `}</style>
    </form>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-bold uppercase text-slate-500">
        {label}{required ? <span className="text-red-500"> *</span> : null}
      </label>
      {children}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
  danger = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  danger?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${strong ? "bg-slate-900 text-white" : "bg-slate-50"}`}>
      <span className={`font-semibold ${strong ? "text-white" : "text-slate-500"}`}>{label}</span>
      <span className={`${strong ? "text-lg font-black text-white" : "font-bold"} ${danger ? "text-red-600" : "text-slate-900"}`}>
        {value}
      </span>
    </div>
  );
}
