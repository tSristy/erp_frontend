import { api } from "@/utils/api.service";
import { calculateLineVat } from "@/utils/vat-calculator";
import { fetchProducts } from "@/services/inventory/product-service";
import { fetchBusinessPartners } from "@/services/inventory/business-partner-service";
import { fetchWarehouses } from "@/services/inventory/warehouse-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";
import type {
  RetailCustomerOption,
  RetailDiscountFormData,
  RetailProductOption,
  RetailReferenceSaleOption,
  RetailReturnDependencies,
  RetailSalesDependencies,
  RetailTransactionDetailFormData,
  RetailTransactionFormData,
  RetailTransactionListResponse,
  RetailTransactionPayload,
  RetailTransactionPaymentFormData,
  RetailTransactionRecord,
  RetailTransactionType,
  RetailWarehouseOption,
} from "@/types/retail-pos/retail-transaction";

const BASE_PATH = "/api/v1/pos/retail/transactions";
const WALK_IN_CUSTOMER = "WALK_IN";

type FetchRetailTransactionParams = {
  page?: number;
  limit?: number;
  search?: string;
  transactionType?: RetailTransactionType;
};

type UnknownRecord = Record<string, unknown>;

export function createRetailDiscount(id: number): RetailDiscountFormData {
  return {
    id,
    discountName: "",
    discountAmount: 0,
  };
}

export function createRetailDetail(id: number): RetailTransactionDetailFormData {
  return {
    id,
    product: "",
    variant: "",
    variantId: "",
    variantSku: "",
    isBatchManaged: false,
    batchId: "",
    batchNo: "",
    isSerialManaged: false,
    serialNumbers: [],
    serialNo: "",
    quantity: 1,
    unitPrice: 0,
    vatRate: 0,
    isVatInclusive: false,
    vatTotal: 0,
    discounts: [],
    lineTotal: 0,
  };
}

export function createRetailPayment(id: number): RetailTransactionPaymentFormData {
  return {
    id,
    paymentMode: "CASH",
    amount: 0,
    referenceNumber: "",
  };
}

function getLocalDateInputValue(date = new Date()) {
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

export const emptyRetailSalesFormData: RetailTransactionFormData = {
  transactionNo: "",
  transactionDate: getLocalDateInputValue(),
  customer: WALK_IN_CUSTOMER,
  customerName: "Walk-in Customer",
  walkInCustomerName: "Walk-in Customer",
  walkInCustomerPhone: "",
  warehouse: "",
  location: "",
  status: "COMPLETED",
  transactionType: "SALES",
  subTotal: 0,
  vatTotal: 0,
  totalAmount: 0,
  discountAmount: 0,
  amountPaid: 0,
  amountDue: 0,
  details: [createRetailDetail(1)],
  payments: [createRetailPayment(1)],
};

export const emptyRetailReturnFormData: RetailTransactionFormData = {
  transactionNo: "",
  transactionDate: getLocalDateInputValue(),
  referenceTransactionId: "",
  referenceTransactionNo: "",
  customer: WALK_IN_CUSTOMER,
  walkInCustomerName: "",
  walkInCustomerPhone: "",
  warehouse: "",
  location: "",
  status: "COMPLETED",
  transactionType: "RETURN",
  subTotal: 0,
  vatTotal: 0,
  totalAmount: 0,
  discountAmount: 0,
  amountPaid: 0,
  amountDue: 0,
  details: [],
  payments: [createRetailPayment(1)],
};

function toApiPage(page: number | undefined) {
  return Math.max(0, (page ?? 1) - 1);
}

function normalizeListResponse<T>(data: unknown): RetailTransactionListResponse<T> {
  const payload = (data || {}) as {
    content?: T[];
    records?: T[];
    items?: T[];
    results?: T[];
    data?: T[];
    totalElements?: number;
    totalRecords?: number;
    totalItems?: number;
    total?: number;
  };

  const records =
    payload.content ||
    payload.records ||
    payload.items ||
    payload.results ||
    payload.data ||
    (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total:
      payload.totalElements ??
      payload.totalRecords ??
      payload.totalItems ??
      payload.total ??
      records.length,
  };
}

function formatApiError(
  result: { status?: number; message?: string; error?: unknown },
  fallback: string,
) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details =
      errorRecord.message ||
      errorRecord.error ||
      errorRecord.detail ||
      errorRecord.path;

    if (details) return `${fallback}: ${String(details)}`;
    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toNumberValue(value: unknown, fallback = 0) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
}

function readOptionalNumber(...values: unknown[]) {
  for (const value of values) {
    if (value === null || value === undefined || value === "") continue;
    const numericValue = Number(value);
    if (Number.isFinite(numericValue)) return numericValue;
  }

  return undefined;
}

function toOptionalNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue > 0 ? numericValue : undefined;
}

function toOptionalString(value: unknown) {
  const normalized = toStringValue(value).trim();
  return normalized || undefined;
}

function readEntityValue(value: unknown, keys: string[] = ["id", "code", "name"]) {
  if (value === null || value === undefined) return "";

  if (typeof value === "object") {
    const record = value as UnknownRecord;
    for (const key of keys) {
      if (record[key] !== null && record[key] !== undefined) {
        return String(record[key]);
      }
    }
    return "";
  }

  return String(value);
}

function readEntityLabel(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;

  if (typeof value === "object") {
    const record = value as UnknownRecord;
    return toStringValue(
      record.name ??
        record.title ??
        record.transactionNo ??
        record.code ??
        record.sku ??
        record.id,
      fallback,
    );
  }

  return String(value);
}

function readCreatedBy(item: UnknownRecord) {
  const creator =
    item.createdBy ??
    item.createdUser ??
    item.createdByUser ??
    item.creator ??
    item.createdByName ??
    item.createdByUsername;

  if (creator && typeof creator === "object") {
    const creatorRecord = creator as UnknownRecord;
    return toStringValue(
      creatorRecord.name ??
        creatorRecord.fullName ??
        creatorRecord.username ??
        creatorRecord.email ??
        creatorRecord.code ??
        creatorRecord.id,
    );
  }

  return toOptionalString(creator);
}

function readCollection(record: UnknownRecord, keys: string[]) {
  for (const key of keys) {
    if (Array.isArray(record[key]) && (record[key] as unknown[]).length > 0) {
      return record[key] as unknown[];
    }
  }

  for (const key of keys) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }

  return [];
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function calculateDiscountTotal(discounts: RetailDiscountFormData[]) {
  return discounts.reduce(
    (sum, discount) => sum + Math.max(0, toNumberValue(discount.discountAmount)),
    0,
  );
}

export function calculateRetailLineVat(
  detail: Pick<RetailTransactionDetailFormData, "quantity" | "unitPrice" | "discounts"> & {
    vatRate?: number;
    isVatInclusive?: boolean;
  },
) {
  const qty = Math.max(0, toNumberValue(detail.quantity));
  const price = Math.max(0, toNumberValue(detail.unitPrice));
  const discounts = calculateDiscountTotal(detail.discounts || []);
  const vatRate = Math.max(0, toNumberValue(detail.vatRate));
  const isVatInclusive = Boolean(detail.isVatInclusive);

  return calculateLineVat(qty, price, discounts, vatRate, isVatInclusive);
}

export function calculateRetailLineTotal(
  detail: Pick<RetailTransactionDetailFormData, "quantity" | "unitPrice" | "discounts"> & {
    vatRate?: number;
    isVatInclusive?: boolean;
  },
) {
  return calculateRetailLineVat(detail).lineTotal;
}

export function calculateRetailSalesTotals(formData: RetailTransactionFormData) {
  let subtotal = 0;
  let vatTotal = 0;

  for (const detail of formData.details) {
    const vatRes = calculateRetailLineVat(detail);
    subtotal += vatRes.baseAmount;
    vatTotal += vatRes.vatTotal;
  }

  const globalDiscount = Math.max(0, toNumberValue(formData.discountAmount));
  const total = Math.max(0, Number((subtotal + vatTotal - globalDiscount).toFixed(2)));
  const paid = formData.payments.reduce(
    (sum, payment) => sum + Math.max(0, toNumberValue(payment.amount)),
    0,
  );

  return {
    subtotal: Number(subtotal.toFixed(2)),
    vatTotal: Number(vatTotal.toFixed(2)),
    globalDiscount,
    total,
    paid,
    due: Math.max(0, Number((total - paid).toFixed(2))),
  };
}

function createMappedDiscount(
  amount: number,
  index: number,
  name = "Line Discount",
  apiId?: number,
): RetailDiscountFormData {
  return {
    id: apiId ?? index + 1,
    apiId,
    discountName: name,
    discountAmount: Math.max(0, amount),
  };
}

function mapDiscount(record: unknown, index = 0): RetailDiscountFormData {
  if (typeof record === "number" || typeof record === "string") {
    return createMappedDiscount(toNumberValue(record), index);
  }

  const item = (record || {}) as UnknownRecord;
  const apiId = toOptionalNumber(item.id);

  return createMappedDiscount(
    toNumberValue(
      item.discountAmount ??
        item.amount ??
        item.value ??
        item.discount ??
        item.lineDiscount,
    ),
    index,
    toStringValue(
      item.discountName ?? item.name ?? item.description,
      "Line Discount",
    ),
    apiId,
  );
}

function mapDetail(record: unknown, index = 0): RetailTransactionDetailFormData {
  const item = (record || {}) as UnknownRecord;
  const product = item.product ?? item.item;
  const apiId = toOptionalNumber(item.id);
  const quantity = toNumberValue(item.quantity ?? item.qty, 1);
  const unitPrice = toNumberValue(item.unitPrice ?? item.price);
  const grossAmount = Math.max(0, quantity * unitPrice);
  const explicitLineTotal = readOptionalNumber(
    item.lineTotal,
    item.totalPrice,
    item.amount,
  );

  let discounts = readCollection(item, ["discounts", "lineDiscounts"]).map(
    mapDiscount,
  );

  if (!discounts.length && item.discount !== null && item.discount !== undefined) {
    if (Array.isArray(item.discount)) {
      discounts = item.discount.map(mapDiscount);
    } else if (
      typeof item.discount === "object" ||
      toNumberValue(item.discount) > 0
    ) {
      discounts = [mapDiscount(item.discount, 0)];
    }
  }

  if (!discounts.length) {
    const explicitDiscountAmount = readOptionalNumber(
      item.discountAmount,
      item.lineDiscount,
      item.discountTotal,
    );

    if (explicitDiscountAmount !== undefined && explicitDiscountAmount > 0) {
      discounts = [createMappedDiscount(explicitDiscountAmount, 0)];
    }
  }

  const referenceDetail =
    item.referenceTransactionDetail ??
    item.originalTransactionDetail ??
    item.sourceDetail ??
    item.baseLine;
  const variant = item.variant ?? item.productVariant ?? item.variantId;
  const variantId = readEntityValue(variant, ["id"]) || (item.variantId ? String(item.variantId) : "");
  const variantSku = toStringValue(
    item.variantSku ?? (variant && typeof variant === "object" ? (variant as UnknownRecord).sku : ""),
  );
  const soldQuantity = toNumberValue(
    item.soldQuantity ?? item.originalQuantity ?? item.referenceQuantity,
    0,
  );
  const alreadyReturnedQuantity = toNumberValue(
    item.alreadyReturnedQuantity ?? item.returnedQuantity,
    0,
  );
  const availableQuantity = toNumberValue(
    item.availableQuantity ?? item.remainingQuantity,
    Math.max(0, soldQuantity - alreadyReturnedQuantity),
  );

  const rawSerialNumbers = readCollection(item, ["serialNumbers", "serials", "serialNos"]);
  const serialNo = toStringValue(item.serialNo ?? item.serialNumber ?? item.serial);
  const serialNumbers = rawSerialNumbers.length
    ? rawSerialNumbers.map((s) => String(s).trim()).filter(Boolean)
    : (serialNo ? [serialNo] : []);
  const batch = item.batch ?? item.batchId;
  const batchId = readEntityValue(batch, ["id"]) || (item.batchId ? String(item.batchId) : "");
  const batchNo = toStringValue(
    item.batchNo ?? (batch && typeof batch === "object" ? (batch as UnknownRecord).batchNo : ""),
  );
  const isBatchManaged = Boolean(
    item.isBatchManaged ??
      item.batchManaged ??
      (product && typeof product === "object"
        ? (product as UnknownRecord).isBatchManaged ??
          (product as UnknownRecord).batchManaged
        : false) ??
      Boolean(batchId || batchNo),
  );
  const isSerialManaged = Boolean(
    item.isSerialManaged ??
      item.serialManaged ??
      item.serialTracked ??
      (product && typeof product === "object"
        ? (product as UnknownRecord).isSerialManaged ??
          (product as UnknownRecord).serialManaged ??
          (product as UnknownRecord).serialTracked
        : false) ??
      (serialNumbers.length > 0),
  );
  const calculatedLineTotal = Math.max(0, grossAmount - calculateDiscountTotal(discounts));

  return {
    id: apiId ?? index + 1,
    apiId,
    sourceDetailId: toOptionalNumber(
      readEntityValue(
        referenceDetail ??
          item.referenceTransactionDetailId ??
          item.originalTransactionDetailId ??
          item.sourceDetailId ??
          item.baseLineId,
        ["id"],
      ),
    ),
    product: readEntityValue(product ?? item.productId, ["id"]),
    productName: readEntityLabel(product),
    productSku: readEntityValue(product, ["sku", "code"]),
    variant: variantId,
    variantId,
    variantSku,
    isBatchManaged,
    batchId,
    batchNo,
    isSerialManaged,
    serialNumbers,
    serialNo: serialNo || serialNumbers[0] || "",
    quantity,
    soldQuantity: soldQuantity || undefined,
    alreadyReturnedQuantity: alreadyReturnedQuantity || undefined,
    availableQuantity:
      soldQuantity > 0 || alreadyReturnedQuantity > 0
        ? availableQuantity
        : undefined,
    unitPrice,
    vatRate: toNumberValue(
      item.vatRate ??
        (product && typeof product === "object"
          ? (product as UnknownRecord).vatRate
          : 0),
    ),
    isVatInclusive: Boolean(
      item.isVatInclusive ??
        (product && typeof product === "object"
          ? (product as UnknownRecord).isVatInclusive
          : false),
    ),
    vatTotal: toNumberValue(item.vatTotal),
    discounts,
    lineTotal: explicitLineTotal !== undefined ? explicitLineTotal : calculatedLineTotal,
  };
}

function mapPayment(record: unknown, index = 0): RetailTransactionPaymentFormData {
  const item = (record || {}) as UnknownRecord;
  const apiId = toOptionalNumber(item.id);

  return {
    id: apiId ?? index + 1,
    apiId,
    paymentMode: toStringValue(item.paymentMode ?? item.mode ?? item.paymentType, "CASH"),
    amount: toNumberValue(item.amount ?? item.paidAmount),
    referenceNumber: toStringValue(
      item.referenceNumber ??
        item.referenceNo ??
        item.transactionReference ??
        item.reference,
    ),
  };
}

function mapTransactionType(record: UnknownRecord): RetailTransactionType {
  return toStringValue(record.transactionType ?? record.type, "SALES").toUpperCase() === "RETURN"
    ? "RETURN"
    : "SALES";
}

type RetailFinancialSummary = {
  subtotal: number;
  vatTotal: number;
  discountTotal: number;
  grandTotal: number;
  amountPaid: number;
  amountDue: number;
};

function getExplicitRetailFinancials(item: UnknownRecord): RetailFinancialSummary {
  return {
    subtotal:
      readOptionalNumber(
        item.subTotal,
        item.subtotal,
        item.sub_total,
        item.grossTotal,
        item.grossAmount,
      ) ?? 0,
    vatTotal:
      readOptionalNumber(
        item.vatTotal,
        item.taxTotal,
        item.totalTax,
        item.vatAmount,
      ) ?? 0,
    discountTotal:
      readOptionalNumber(
        item.discountTotal,
        item.discountAmount,
        item.totalDiscount,
        item.globalDiscount,
        item.discount,
      ) ?? 0,
    grandTotal:
      readOptionalNumber(
        item.grandTotal,
        item.totalAmount,
        item.total,
        item.netAmount,
        item.netTotal,
      ) ?? 0,
    amountPaid:
      readOptionalNumber(
        item.amountPaid,
        item.paidAmount,
        item.paid,
        item.receivedAmount,
      ) ?? 0,
    amountDue:
      readOptionalNumber(
        item.amountDue,
        item.dueAmount,
        item.due,
        item.balance,
      ) ?? 0,
  };
}

export function mapRetailTransactionRecord(record: unknown, index = 0): RetailTransactionRecord {
  const item = (record || {}) as UnknownRecord;
  const customer = item.customer ?? item.businessPartner ?? item.client;
  const warehouse = item.warehouse ?? item.store;
  const rawDetails = readCollection(item, ["details", "transactionDetails", "lines", "items"]);
  const details = rawDetails.map(mapDetail);
  const financials = getExplicitRetailFinancials(item);
  const transactionType = mapTransactionType(item);
  const walkInName = toStringValue(
    item.walkInCustomerName ?? item.customerName ?? item.clientName,
  );
  const customerLabel = readEntityLabel(customer, walkInName || "Walk-in Customer");
  const referenceTransaction =
    item.referenceTransaction ??
    item.originalTransaction ??
    item.referenceSale ??
    item.salesTransaction ??
    item.baseTransaction;

  const detailSubtotal = details.reduce(
    (sum, d) => sum + (d.lineTotal || calculateRetailLineTotal(d)),
    0,
  );
  const grandTotal =
    financials.grandTotal > 0
      ? financials.grandTotal
      : Math.max(0, (financials.subtotal || detailSubtotal) - financials.discountTotal);
  const statusStr = toStringValue(item.status, "COMPLETED").toUpperCase();
  const paidAmount =
    financials.amountPaid > 0
      ? financials.amountPaid
      : statusStr === "PENDING"
        ? 0
        : grandTotal;
  const dueAmount =
    financials.amountDue > 0
      ? financials.amountDue
      : Math.max(0, grandTotal - paidAmount);

  return {
    id: toNumberValue(item.id, index + 1),
    transactionNo: toStringValue(item.transactionNo ?? item.receiptNo ?? item.documentNo ?? item.code),
    transactionDate: toStringValue(item.transactionDate ?? item.date ?? item.createdAt),
    referenceTransactionId: readEntityValue(
      referenceTransaction ??
        item.referenceTransactionId ??
        item.originalTransactionId ??
        item.referenceSaleId,
      ["id"],
    ) || undefined,
    referenceTransactionNo:
      readEntityValue(referenceTransaction, ["transactionNo", "receiptNo", "documentNo", "code"]) ||
      toOptionalString(
        item.referenceTransactionNo ?? item.originalTransactionNo ?? item.referenceSaleNo,
      ),
    referenceTransactionDate:
      readEntityValue(referenceTransaction, ["transactionDate", "date", "createdAt"]) ||
      toOptionalString(item.referenceTransactionDate ?? item.originalTransactionDate),
    customerId: readEntityValue(customer ?? item.customerId, ["id"]),
    customerName: customerLabel || "Walk-in Customer",
    warehouseId: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    warehouseName: readEntityLabel(warehouse),
    status: toStringValue(item.status, "COMPLETED"),
    transactionType,
    totalAmount: grandTotal,
    discountAmount: financials.discountTotal,
    paidAmount,
    dueAmount,
    itemCount: details.length,
    returnQty:
      transactionType === "RETURN"
        ? details.reduce((sum, detail) => sum + Math.max(0, toNumberValue(detail.quantity)), 0)
        : undefined,
    createdBy: readCreatedBy(item),
    createdAt: toOptionalString(item.createdAt ?? item.createdDate ?? item.creationDate),
  };
}

export function mapRetailTransactionToFormData(record: unknown): RetailTransactionFormData {
  const item = (record || {}) as UnknownRecord;
  const customer = item.customer ?? item.businessPartner ?? item.client;
  const warehouse = item.warehouse ?? item.store;
  const rawDetails = readCollection(item, ["details", "transactionDetails", "lines", "items"]);
  const rawPayments = readCollection(item, ["payments", "transactionPayments", "paymentDetails"]);
  const details = rawDetails.length ? rawDetails.map(mapDetail) : [createRetailDetail(1)];
  const financials = getExplicitRetailFinancials(item);

  let payments = rawPayments.length ? rawPayments.map(mapPayment) : [];
  if (payments.length === 0 || payments.every((p) => p.amount === 0)) {
    const fallbackPaid = financials.amountPaid || financials.grandTotal;
    if (fallbackPaid > 0) {
      payments = [
        {
          id: 1,
          paymentMode: toStringValue(item.paymentMode ?? item.paymentType, "CASH"),
          amount: fallbackPaid,
          referenceNumber: toStringValue(item.referenceNumber ?? item.referenceNo),
        },
      ];
    } else if (payments.length === 0) {
      payments = [createRetailPayment(1)];
    }
  }

  const transactionType = mapTransactionType(item);

  // Extract customer name and phone from all possible backend property paths
  const rawCustomerName = toStringValue(
    item.walkInCustomerName ??
      item.customerName ??
      item.clientName ??
      (customer && typeof customer === "object" ? (customer as UnknownRecord).name : ""),
  );
  const rawCustomerPhone = toStringValue(
    item.contactNo ??
      item.customerPhone ??
      item.walkInCustomerPhone ??
      item.phone ??
      item.mobile ??
      item.contactNumber ??
      (customer && typeof customer === "object" ? (customer as UnknownRecord).phone : ""),
  );

  const rawCustomerId = readEntityValue(customer ?? item.customerId, ["id"]);
  const customerLabel = readEntityLabel(customer);
  const isWalkIn =
    !rawCustomerId ||
    rawCustomerId === "0" ||
    rawCustomerId === WALK_IN_CUSTOMER ||
    customerLabel.toLowerCase().includes("walk-in") ||
    Boolean(item.walkInCustomerName) ||
    Boolean(item.walkInCustomerPhone);

  const customerId = isWalkIn ? WALK_IN_CUSTOMER : rawCustomerId;

  const referenceTransaction =
    item.referenceTransaction ??
    item.originalTransaction ??
    item.referenceSale ??
    item.salesTransaction ??
    item.baseTransaction;

  // Calculate fallbacks so totals are never 0 when line items exist
  const totals = calculateRetailSalesTotals({ ...item, details, payments } as any);
  const detailSubtotal = totals.subtotal;
  const finalSubtotal = financials.subtotal > 0 ? financials.subtotal : detailSubtotal;
  const finalVat = financials.vatTotal > 0 ? financials.vatTotal : totals.vatTotal;
  const finalDiscount = financials.discountTotal > 0 ? financials.discountTotal : 0;
  const finalTotal =
    financials.grandTotal > 0
      ? financials.grandTotal
      : totals.total;
  const paymentPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const finalPaid = financials.amountPaid > 0 ? financials.amountPaid : paymentPaid;
  const finalDue =
    financials.amountDue > 0
      ? financials.amountDue
      : Math.max(0, finalTotal - finalPaid);

  return {
    id: toOptionalNumber(item.id),
    transactionNo: toStringValue(item.transactionNo ?? item.receiptNo ?? item.documentNo ?? item.code),
    transactionDate: toStringValue(item.transactionDate ?? item.date ?? item.createdAt).slice(0, 10),
    referenceTransactionId: readEntityValue(
      referenceTransaction ??
        item.referenceTransactionId ??
        item.originalTransactionId ??
        item.referenceSaleId,
      ["id"],
    ),
    referenceTransactionNo:
      readEntityValue(referenceTransaction, ["transactionNo", "receiptNo", "documentNo", "code"]) ||
      toStringValue(
        item.referenceTransactionNo ?? item.originalTransactionNo ?? item.referenceSaleNo,
      ),
    referenceTransactionDate:
      readEntityValue(referenceTransaction, ["transactionDate", "date", "createdAt"]) ||
      toStringValue(item.referenceTransactionDate ?? item.originalTransactionDate),
    customer: customerId,
    customerName: customerLabel || rawCustomerName || "Walk-in Customer",
    customerCode: readEntityValue(customer, ["code"]),
    walkInCustomerName: rawCustomerName,
    walkInCustomerPhone: rawCustomerPhone,
    warehouse: readEntityValue(warehouse ?? item.warehouseId, ["id"]),
    warehouseName: readEntityLabel(warehouse),
    warehouseCode: readEntityValue(warehouse, ["code"]),
    location: readEntityValue(item.location ?? item.locationId, ["id"]),
    locationName: readEntityLabel(item.location, toStringValue(item.locationName)),
    locationCode: readEntityValue(item.location, ["code"]) || toStringValue(item.locationCode),
    status: toStringValue(item.status, "COMPLETED"),
    transactionType,
    subTotal: finalSubtotal,
    vatTotal: finalVat,
    totalAmount: finalTotal,
    discountAmount: finalDiscount,
    amountPaid: finalPaid,
    amountDue: finalDue,
    details,
    payments,
  };
}

export function buildRetailSalesPayload(formData: RetailTransactionFormData): RetailTransactionPayload {
  if (!formData.transactionDate) {
    throw new Error("Transaction date is required.");
  }

  const today = getLocalDateInputValue();
  if (formData.transactionDate > today) {
    throw new Error("Sales transaction date cannot be in the future. Use today or a backdated date.");
  }

  const warehouseId = toOptionalNumber(formData.warehouse);
  if (!warehouseId) {
    throw new Error("Select a valid backend Warehouse.");
  }

  const customerId = formData.customer === WALK_IN_CUSTOMER
    ? undefined
    : toOptionalNumber(formData.customer);

  if (formData.customer !== WALK_IN_CUSTOMER && !customerId) {
    throw new Error("Select a valid backend Customer.");
  }

  const targetStatus = String(formData.status || "COMPLETED").toUpperCase();
  const isAdvanceOrder = targetStatus === "PENDING";

  const activeDetails = isAdvanceOrder
    ? formData.details.filter((d) => Boolean(toOptionalNumber(d.product)))
    : formData.details;

  const details = activeDetails.map((detail, index) => {
    const productId = toOptionalNumber(detail.product);
    const variantId = toOptionalNumber(detail.variantId || detail.variant);
    const variantReference = variantId ? { id: variantId } : undefined;
    const quantity = toNumberValue(detail.quantity);
    const unitPrice = toNumberValue(detail.unitPrice);

    if (!productId) throw new Error(`Select a valid backend Product for line ${index + 1}.`);
    if (!(quantity > 0)) throw new Error(`Quantity must be greater than zero for line ${index + 1}.`);
    if (unitPrice < 0) throw new Error(`Unit price cannot be negative for line ${index + 1}.`);

    const gross = quantity * unitPrice;
    const discountAmount = calculateDiscountTotal(detail.discounts);
    if (discountAmount > gross) {
      throw new Error(`Discount cannot exceed the gross amount for line ${index + 1}.`);
    }

    const discounts = detail.discounts
      .filter((discount) => discount.discountName.trim() || discount.discountAmount > 0)
      .map((discount) => cleanPayload({
        id: discount.apiId,
        discountName: toOptionalString(discount.discountName),
        name: toOptionalString(discount.discountName),
        discountAmount: Math.max(0, toNumberValue(discount.discountAmount)),
        amount: Math.max(0, toNumberValue(discount.discountAmount)),
      }));

    const serialNumbers = Array.isArray(detail.serialNumbers)
      ? detail.serialNumbers.map((s) => String(s).trim()).filter(Boolean)
      : (detail.serialNo ? [String(detail.serialNo).trim()] : []);
    const serialNo = serialNumbers[0] || toOptionalString(detail.serialNo);
    const batchId = toOptionalNumber(detail.batchId);
    const batchNo = toOptionalString(detail.batchNo);

    const vatRate = toNumberValue(detail.vatRate);
    const isVatInclusive = Boolean(detail.isVatInclusive);
    const vatRes = calculateLineVat(quantity, unitPrice, discountAmount, vatRate, isVatInclusive);

    return cleanPayload({
      id: detail.apiId,
      product: { id: productId },
      productId,
      variant: variantReference,
      variantId,
      variantSku: toOptionalString(detail.variantSku),
      batch: batchId ? { id: batchId } : undefined,
      batchId,
      batchNo,
      serialNumbers: serialNumbers.length ? serialNumbers : undefined,
      serialNo,
      serialNumber: serialNo,
      quantity,
      qty: quantity,
      unitPrice,
      vatRate,
      isVatInclusive,
      vatTotal: vatRes.vatTotal,
      discount: discountAmount,
      discountAmount,
      lineTotal: vatRes.lineTotal,
      discounts: discounts.length ? discounts : undefined,
    });
  });

  if (!isAdvanceOrder && !details.length) {
    throw new Error("Add at least one Product line.");
  }

  const totals = calculateRetailSalesTotals({ ...formData, details: activeDetails });
  if (formData.discountAmount < 0) throw new Error("Global discount cannot be negative.");
  if (formData.discountAmount > totals.subtotal) {
    throw new Error("Global discount cannot exceed the subtotal.");
  }

  let payments = formData.payments.map((payment, index) => {
    const amount = toNumberValue(payment.amount);
    if (!payment.paymentMode) throw new Error(`Select a Payment Mode for payment ${index + 1}.`);
    if (amount < 0) throw new Error(`Payment amount cannot be negative for payment ${index + 1}.`);

    return cleanPayload({
      id: payment.apiId,
      paymentMode: payment.paymentMode,
      amount,
      reference: toOptionalString(payment.referenceNumber),
      referenceNumber: toOptionalString(payment.referenceNumber),
    });
  });

  if (!payments.length) throw new Error("Add at least one Payment.");

  const tenderedAmount = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const tenderedCents = Math.round((tenderedAmount + Number.EPSILON) * 100);
  const totalCents = Math.round((totals.total + Number.EPSILON) * 100);
  const paymentDifferenceCents = tenderedCents - totalCents;

  if (isAdvanceOrder && !details.length && tenderedCents <= 0) {
    throw new Error("Enter an advance payment amount greater than zero when saving without products.");
  }

  if (!isAdvanceOrder && paymentDifferenceCents < 0) {
    throw new Error(
      `Payment is short by ${(Math.abs(paymentDifferenceCents) / 100).toFixed(2)}. ` +
        `Payment total (${tenderedAmount.toFixed(2)}) must cover the transaction total (${totals.total.toFixed(2)}) to complete the sale.`,
    );
  }

  // Cash over-tender is valid at a POS counter when the excess is handed back as change.
  // The backend contract does not expose a change/exchange field, so only the net applied
  // payment is sent while the UI keeps the tendered and change amounts visible to the cashier.
  if (!isAdvanceOrder && paymentDifferenceCents > 0) {
    let remainingChangeCents = paymentDifferenceCents;
    const adjustedPayments = payments.map((payment) => ({ ...payment }));

    for (let index = adjustedPayments.length - 1; index >= 0 && remainingChangeCents > 0; index -= 1) {
      const payment = adjustedPayments[index];
      if (String(payment.paymentMode || "").toUpperCase() !== "CASH") continue;

      const paymentCents = Math.round((toNumberValue(payment.amount) + Number.EPSILON) * 100);
      const returnedChangeCents = Math.min(paymentCents, remainingChangeCents);
      payment.amount = (paymentCents - returnedChangeCents) / 100;
      remainingChangeCents -= returnedChangeCents;
    }

    if (remainingChangeCents > 0) {
      throw new Error(
        `Excess payment ${(paymentDifferenceCents / 100).toFixed(2)} can only be returned as change from CASH payment.`,
      );
    }

    payments = adjustedPayments;
  }

  const paidAmount = payments.reduce((sum, payment) => sum + toNumberValue(payment.amount), 0);
  const paidCents = Math.round((paidAmount + Number.EPSILON) * 100);

  if (!isAdvanceOrder && paidCents !== totalCents) {
    throw new Error("The applied payment total must equal the completed sale total after cash change is returned.");
  }

  if (isAdvanceOrder && details.length > 0 && tenderedCents > totalCents) {
    throw new Error(
      `Advance payment (${tenderedAmount.toFixed(2)}) cannot exceed the transaction total (${totals.total.toFixed(2)}).`,
    );
  }

  const walkInName = toOptionalString(formData.walkInCustomerName) || "Walk-in Customer";
  const resolvedCustomerName =
    formData.customer === WALK_IN_CUSTOMER
      ? walkInName
      : toOptionalString(formData.customerName || formData.walkInCustomerName) || walkInName;
  const resolvedCustomerPhone = toOptionalString(formData.walkInCustomerPhone);

  const locationId = toOptionalNumber(formData.location);

  return cleanPayload({
    id: toOptionalNumber(formData.id),
    type: "SALES",
    transactionType: "SALES",
    status: isAdvanceOrder ? "PENDING" : "COMPLETED",
    transactionNo: toOptionalString(formData.transactionNo),
    transactionDate: formData.transactionDate,
    customer: customerId ? { id: customerId } : undefined,
    customerId,
    customerName: resolvedCustomerName,
    customerPhone: resolvedCustomerPhone,
    contactNo: resolvedCustomerPhone,
    walkInCustomerName: formData.customer === WALK_IN_CUSTOMER ? walkInName : toOptionalString(formData.walkInCustomerName),
    walkInCustomerPhone: resolvedCustomerPhone,
    warehouse: { id: warehouseId },
    warehouseId,
    location: locationId ? { id: locationId } : undefined,
    locationId,
    subTotal: totals.subtotal,
    vatTotal: totals.vatTotal,
    discountTotal: totals.globalDiscount,
    grandTotal: totals.total,
    amountPaid: paidAmount,
    amountDue: Math.max(0, totals.total - paidAmount),
    totalAmount: totals.total,
    discountAmount: totals.globalDiscount,
    details,
    payments,
  }) as RetailTransactionPayload;
}


export function createRetailReturnFromSale(
  sale: RetailTransactionFormData,
): RetailTransactionFormData {
  const saleId = toOptionalNumber(sale.id);
  if (!saleId) {
    throw new Error("The selected POS Sale does not have a valid backend ID.");
  }

  if (sale.transactionType !== "SALES") {
    throw new Error("Only a POS Sales transaction can be used as a return reference.");
  }

  if (["PENDING", "DRAFT", "VOIDED", "CANCELLED", "FAILED"].includes(String(sale.status).toUpperCase())) {
    throw new Error(`POS Sale ${sale.transactionNo || saleId} is not eligible for return.`);
  }

  const details = sale.details.map((detail, index) => {
    const sourceDetailId = toOptionalNumber(detail.apiId);
    if (!sourceDetailId) {
      throw new Error(
        `Original POS Sale line ${index + 1} is missing its backend detail ID. ` +
          "The backend must return real transaction detail IDs before a return can be created.",
      );
    }

    const soldQuantity = Math.max(0, toNumberValue(detail.quantity));
    const originalLineTotal = Math.max(
      0,
      toNumberValue(detail.lineTotal, calculateRetailLineTotal(detail)),
    );
    const refundableUnitValue = soldQuantity > 0
      ? originalLineTotal / soldQuantity
      : Math.max(0, toNumberValue(detail.unitPrice));

    return {
      id: Date.now() + index,
      sourceDetailId,
      product: detail.product,
      productName: detail.productName,
      productSku: detail.productSku,
      variant: detail.variant,
      variantId: detail.variantId,
      variantSku: detail.variantSku,
      isBatchManaged: detail.isBatchManaged,
      batchId: detail.batchId,
      batchNo: detail.batchNo,
      isSerialManaged: detail.isSerialManaged,
      serialNumbers: detail.serialNumbers ? [...detail.serialNumbers] : [],
      serialNo: detail.serialNo || "",
      quantity: 0,
      soldQuantity,
      alreadyReturnedQuantity: Math.max(0, toNumberValue(detail.alreadyReturnedQuantity)),
      availableQuantity: Math.max(
        0,
        toNumberValue(
          detail.availableQuantity,
          soldQuantity - Math.max(0, toNumberValue(detail.alreadyReturnedQuantity)),
        ),
      ),
      unitPrice: refundableUnitValue,
      vatRate: detail.vatRate ?? 0,
      isVatInclusive: detail.isVatInclusive ?? false,
      vatTotal: 0,
      discounts: [],
      lineTotal: 0,
    } satisfies RetailTransactionDetailFormData;
  });

  return {
    ...emptyRetailReturnFormData,
    transactionDate: getLocalDateInputValue(),
    referenceTransactionId: String(saleId),
    referenceTransactionNo: sale.transactionNo,
    referenceTransactionDate: sale.transactionDate,
    customer: sale.customer,
    customerName: sale.customerName,
    customerCode: sale.customerCode,
    walkInCustomerName: sale.walkInCustomerName,
    walkInCustomerPhone: sale.walkInCustomerPhone,
    warehouse: sale.warehouse,
    warehouseName: sale.warehouseName,
    warehouseCode: sale.warehouseCode,
    location: sale.location || "",
    locationName: sale.locationName,
    locationCode: sale.locationCode,
    details,
    payments: [
      {
        ...createRetailPayment(Date.now()),
        paymentMode: sale.payments[0]?.paymentMode || "CASH",
      },
    ],
  };
}

export function hydrateRetailReturnFromReference(
  returnData: RetailTransactionFormData,
  saleData: RetailTransactionFormData,
): RetailTransactionFormData {
  const saleLineById = new Map(
    saleData.details
      .filter((detail) => toOptionalNumber(detail.apiId))
      .map((detail) => [String(detail.apiId), detail]),
  );
  const saleLineByProduct = new Map(
    saleData.details.map((detail) => [String(detail.product), detail]),
  );

  const details = returnData.details.map((detail) => {
    const original =
      (detail.sourceDetailId ? saleLineById.get(String(detail.sourceDetailId)) : undefined) ||
      saleLineByProduct.get(String(detail.product));

    if (!original) return detail;

    const soldQuantity = Math.max(0, toNumberValue(original.quantity));
    const alreadyReturnedQuantity = Math.max(
      0,
      toNumberValue(original.alreadyReturnedQuantity, detail.alreadyReturnedQuantity ?? 0),
    );
    const availableQuantity = Math.max(
      0,
      toNumberValue(
        original.availableQuantity,
        soldQuantity - alreadyReturnedQuantity,
      ),
    );
    return {
      ...detail,
      sourceDetailId: detail.sourceDetailId ?? original.apiId,
      productName: detail.productName || original.productName,
      productSku: detail.productSku || original.productSku,
      variant: detail.variant || original.variant,
      variantId: detail.variantId || original.variantId,
      variantSku: detail.variantSku || original.variantSku,
      isSerialManaged: detail.isSerialManaged ?? original.isSerialManaged,
      serialNumbers: detail.serialNumbers?.length ? detail.serialNumbers : original.serialNumbers,
      serialNo: detail.serialNo || original.serialNo,
      soldQuantity,
      alreadyReturnedQuantity,
      availableQuantity,
    };
  });

  return {
    ...returnData,
    referenceTransactionId:
      returnData.referenceTransactionId || String(saleData.id ?? ""),
    referenceTransactionNo:
      returnData.referenceTransactionNo || saleData.transactionNo,
    referenceTransactionDate:
      returnData.referenceTransactionDate || saleData.transactionDate,
    customerName: returnData.customerName || saleData.customerName,
    customerCode: returnData.customerCode || saleData.customerCode,
    warehouseName: returnData.warehouseName || saleData.warehouseName,
    warehouseCode: returnData.warehouseCode || saleData.warehouseCode,
    location: returnData.location || saleData.location || "",
    locationName: returnData.locationName || saleData.locationName,
    locationCode: returnData.locationCode || saleData.locationCode,
    details,
  };
}

function roundReturnMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function buildRetailReturnPayload(
  formData: RetailTransactionFormData,
): RetailTransactionPayload {
  if (!formData.transactionDate) {
    throw new Error("Return date is required.");
  }

  if (
    formData.referenceTransactionDate &&
    formData.transactionDate < formData.referenceTransactionDate
  ) {
    throw new Error(
      `Return date cannot be earlier than the original sale date (${formData.referenceTransactionDate}).`,
    );
  }

  const referenceTransactionId = toOptionalNumber(formData.referenceTransactionId);
  if (!referenceTransactionId) {
    throw new Error("Select a valid completed POS Sales transaction.");
  }

  const warehouseId = toOptionalNumber(formData.warehouse);
  if (!warehouseId) {
    throw new Error("The reference POS Sale does not contain a valid Warehouse ID.");
  }

  const customerId = formData.customer === WALK_IN_CUSTOMER
    ? undefined
    : toOptionalNumber(formData.customer);

  const selectedDetails = formData.details.filter(
    (detail) => toNumberValue(detail.quantity) > 0,
  );

  if (!selectedDetails.length) {
    throw new Error("Enter a return quantity for at least one original sale item.");
  }

  const details = selectedDetails.map((detail, index) => {
    const productId = toOptionalNumber(detail.product);
    const variantId = toOptionalNumber(detail.variantId || detail.variant);
    const variantReference = variantId ? { id: variantId } : undefined;
    const sourceDetailId = toOptionalNumber(detail.sourceDetailId);
    const quantity = toNumberValue(detail.quantity);
    const soldQuantity = Math.max(0, toNumberValue(detail.soldQuantity));
    const availableQuantity = Math.max(
      0,
      toNumberValue(detail.availableQuantity, soldQuantity),
    );
    const unitPrice = Math.max(0, toNumberValue(detail.unitPrice));
    const vatRate = toNumberValue(detail.vatRate);
    const isVatInclusive = Boolean(detail.isVatInclusive);
    const vatRes = calculateLineVat(quantity, unitPrice, 0, vatRate, isVatInclusive);
    const lineTotal = vatRes.lineTotal;

    if (!productId) {
      throw new Error(`Original sale Product ID is missing for return line ${index + 1}.`);
    }
    if (!sourceDetailId) {
      throw new Error(
        `Original sale detail ID is missing for return line ${index + 1}. ` +
          "A return must reference a real backend sale detail.",
      );
    }
    if (!(quantity > 0)) {
      throw new Error(`Return quantity must be greater than zero for line ${index + 1}.`);
    }
    const hasAvailabilityLimit =
      detail.availableQuantity !== undefined || detail.soldQuantity !== undefined;
    if (hasAvailabilityLimit && quantity > availableQuantity + 0.000001) {
      throw new Error(
        `Return quantity for ${detail.productName || `line ${index + 1}`} ` +
          `cannot exceed the available quantity ${availableQuantity}.`,
      );
    }

    const serialNumbers = Array.isArray(detail.serialNumbers)
      ? detail.serialNumbers.map((s) => String(s).trim()).filter(Boolean).slice(0, Math.max(1, Math.floor(quantity)))
      : (detail.serialNo ? [String(detail.serialNo).trim()] : []);
    const serialNo = serialNumbers[0] || toOptionalString(detail.serialNo);
    const batchId = toOptionalNumber(detail.batchId);
    const batchNo = toOptionalString(detail.batchNo);

    return cleanPayload({
      id: detail.apiId,
      sourceDetailId,
      referenceTransactionDetail: { id: sourceDetailId },
      referenceTransactionDetailId: sourceDetailId,
      originalTransactionDetail: { id: sourceDetailId },
      originalTransactionDetailId: sourceDetailId,
      product: { id: productId },
      productId,
      variant: variantReference,
      variantId,
      batch: batchId ? { id: batchId } : undefined,
      batchId,
      batchNo,
      serialNumbers: serialNumbers.length ? serialNumbers : undefined,
      serialNo,
      serialNumber: serialNo,
      quantity,
      qty: quantity,
      unitPrice,
      vatRate,
      isVatInclusive,
      vatTotal: vatRes.vatTotal,
      discount: 0,
      discountAmount: 0,
      lineTotal,
    });
  });

  const totalAmount = roundReturnMoney(details.reduce(
    (sum, detail) => sum + toNumberValue(detail.lineTotal),
    0,
  ));

  if (!(totalAmount > 0)) {
    throw new Error("Refund total must be greater than zero.");
  }

  const payments = formData.payments.map((payment, index) => {
    const amount = roundReturnMoney(toNumberValue(payment.amount));
    if (!payment.paymentMode) {
      throw new Error(`Select a Refund Mode for payment ${index + 1}.`);
    }
    if (amount < 0) {
      throw new Error(`Refund amount cannot be negative for payment ${index + 1}.`);
    }

    return cleanPayload({
      id: payment.apiId,
      paymentMode: payment.paymentMode,
      amount,
      reference: toOptionalString(payment.referenceNumber),
      referenceNumber: toOptionalString(payment.referenceNumber),
    });
  });

  if (!payments.length) {
    throw new Error("Add at least one refund payment.");
  }

  const refundedAmount = roundReturnMoney(payments.reduce(
    (sum, payment) => sum + toNumberValue(payment.amount),
    0,
  ));
  if (Math.round(refundedAmount * 100) !== Math.round(totalAmount * 100)) {
    throw new Error(
      `Refund payment total (${refundedAmount.toFixed(2)}) must match ` +
        `the return total (${totalAmount.toFixed(2)}).`,
    );
  }

  return cleanPayload({
    type: "RETURN",
    transactionType: "RETURN",
    transactionNo: toOptionalString(formData.transactionNo),
    transactionDate: formData.transactionDate,
    referenceTransaction: { id: referenceTransactionId },
    referenceTransactionId,
    originalTransaction: { id: referenceTransactionId },
    originalTransactionId: referenceTransactionId,
    customer: customerId ? { id: customerId } : undefined,
    customerId,
    walkInCustomerName:
      formData.customer === WALK_IN_CUSTOMER
        ? toOptionalString(formData.walkInCustomerName)
        : undefined,
    walkInCustomerPhone:
      formData.customer === WALK_IN_CUSTOMER
        ? toOptionalString(formData.walkInCustomerPhone)
        : undefined,
    warehouse: { id: warehouseId },
    warehouseId,
    location: toOptionalNumber(formData.location) ? { id: toOptionalNumber(formData.location)! } : undefined,
    locationId: toOptionalNumber(formData.location),
    subTotal: totalAmount,
    discountTotal: 0,
    grandTotal: totalAmount,
    amountPaid: refundedAmount,
    amountDue: 0,
    totalAmount,
    discountAmount: 0,
    details,
    payments,
  }) as RetailTransactionPayload;
}

function mapRetailCustomers(customers: Awaited<ReturnType<typeof fetchBusinessPartners>>["data"]): RetailCustomerOption[] {
  return [
    {
      value: WALK_IN_CUSTOMER,
      label: "Walk-in Customer",
      meta: "No registered customer relation",
    },
    ...customers.map((customer) => {
      const role = toStringValue(customer.role).toUpperCase();
      const disabled = !customer.active || Boolean(role && !["CUSTOMER", "BOTH"].includes(role));
      return {
        value: String(customer.id),
        label: customer.name || customer.code || String(customer.id),
        code: customer.code,
        meta: [customer.code, role || customer.partnerType, disabled ? "Not a customer" : ""]
          .filter(Boolean)
          .join(" · "),
        disabled,
      };
    }),
  ];
}

function mapRetailWarehouses(warehouses: Awaited<ReturnType<typeof fetchWarehouses>>["data"]): RetailWarehouseOption[] {
  return warehouses.map((warehouse) => ({
    value: String(warehouse.id),
    label: warehouse.name || warehouse.code || String(warehouse.id),
    code: warehouse.code,
    binManaged: warehouse.binManaged,
    meta: [warehouse.code, warehouse.location].filter(Boolean).join(" · "),
    disabled: !warehouse.active,
  }));
}

async function fetchRetailTransactionLookups() {
  const [customersResult, warehousesResult] = await Promise.all([
    fetchBusinessPartners({ page: 1, limit: 500 }),
    fetchWarehouses({ page: 1, limit: 500 }),
  ]);

  return {
    customers: mapRetailCustomers(customersResult.data),
    warehouses: mapRetailWarehouses(warehousesResult.data),
  };
}

export async function fetchRetailSalesDependencies(): Promise<RetailSalesDependencies> {
  const [productsResult, lookups, locations] = await Promise.all([
    fetchProducts({ page: 1, limit: 500 }),
    fetchRetailTransactionLookups(),
    fetchLocationOptions().catch(() => []),
  ]);

  const products: RetailProductOption[] = productsResult.data.map((product) => {
    const disabled = !product.active || !product.inventoryItem || !product.saleable;
    const rawProd = product as unknown as Record<string, unknown>;
    const retailPriceObj = Array.isArray(rawProd.prices)
      ? rawProd.prices.find((p: any) => String(p?.priceType).toUpperCase() === "RETAIL") || rawProd.prices[0]
      : null;
    const vatRate = rawProd.vatRate != null ? toNumberValue(rawProd.vatRate) : 0;
    const isVatInclusive = retailPriceObj?.isVatInclusive != null
      ? Boolean(retailPriceObj.isVatInclusive)
      : Boolean(rawProd.isVatInclusive);

    return {
      value: String(product.id),
      label: product.name || product.sku || String(product.id),
      meta: [product.sku, product.productType, disabled ? "Not saleable" : ""]
        .filter(Boolean)
        .join(" · "),
      price: toNumberValue(product.price),
      vatRate,
      isVatInclusive,
      sku: product.sku,
      productType: product.productType,
      isBatchManaged: Boolean(
        (product as unknown as Record<string, unknown>).isBatchManaged ??
          (product as unknown as Record<string, unknown>).batchManaged,
      ),
      isSerialManaged: Boolean(product.isSerialManaged),
      disabled,
    };
  });

  return { products, ...lookups, locations };
}

export async function fetchRetailReturnDependencies(): Promise<RetailReturnDependencies> {
  const salesResult = await fetchRetailSales({ page: 1, limit: 500 });

  const referenceSales: RetailReferenceSaleOption[] = salesResult.data.map((sale) => {
    const status = String(sale.status || "COMPLETED").toUpperCase();
    const disabled = ["PENDING", "DRAFT", "VOIDED", "CANCELLED", "FAILED"].includes(status);
    return {
      value: String(sale.id),
      label: sale.transactionNo || `POS Sale ${sale.id}`,
      meta: [
        sale.customerName,
        sale.warehouseName,
        `${sale.itemCount} item${sale.itemCount === 1 ? "" : "s"}`,
        disabled ? status : "",
      ]
        .filter(Boolean)
        .join(" · "),
      transactionId: sale.id,
      transactionNo: sale.transactionNo,
      customerName: sale.customerName,
      warehouseName: sale.warehouseName,
      totalAmount: sale.totalAmount,
      status,
      transactionDate: sale.transactionDate,
      disabled,
    };
  });

  return { referenceSales };
}

function enrichTransactionRecords(
  records: RetailTransactionRecord[],
  dependencies: Pick<RetailSalesDependencies, "customers" | "warehouses">,
) {
  const customerMap = new Map(dependencies.customers.map((option) => [option.value, option.label]));
  const warehouseMap = new Map(dependencies.warehouses.map((option) => [option.value, option.label]));

  return records.map((record) => ({
    ...record,
    customerName:
      record.customerName ||
      (record.customerId ? customerMap.get(record.customerId) : "") ||
      "Walk-in Customer",
    warehouseName:
      record.warehouseName ||
      (record.warehouseId ? warehouseMap.get(record.warehouseId) : "") ||
      "Warehouse name unavailable",
  }));
}

function enrichRetailTransactionFormData(
  formData: RetailTransactionFormData,
  dependencies: RetailSalesDependencies,
): RetailTransactionFormData {
  const customerOption = dependencies.customers.find(
    (option) => option.value === formData.customer,
  );
  const warehouseOption = dependencies.warehouses.find(
    (option) => option.value === formData.warehouse,
  );
  const productMap = new Map(
    dependencies.products.map((option) => [option.value, option]),
  );
  const isWalkInCustomer = formData.customer === WALK_IN_CUSTOMER;

  return {
    ...formData,
    customerName:
      formData.customerName ||
      (isWalkInCustomer
        ? formData.walkInCustomerName || "Walk-in Customer"
        : customerOption?.label || `Customer ID ${formData.customer}`),
    customerCode:
      formData.customerCode || (isWalkInCustomer ? undefined : customerOption?.code),
    warehouseName:
      formData.warehouseName ||
      warehouseOption?.label ||
      (formData.warehouse ? `Warehouse ID ${formData.warehouse}` : ""),
    warehouseCode: formData.warehouseCode || warehouseOption?.code,
    details: formData.details.map((detail) => {
      const productOption = productMap.get(detail.product);
      return {
        ...detail,
        productName:
          detail.productName ||
          productOption?.label ||
          (detail.product ? `Product ID ${detail.product}` : ""),
        productSku: detail.productSku || productOption?.sku,
      };
    }),
  };
}

export async function fetchRetailTransactions(
  params: FetchRetailTransactionParams = {},
): Promise<RetailTransactionListResponse<RetailTransactionRecord>> {
  const page = toApiPage(params.page);
  const limit = params.limit ?? 10;
  const search = params.search ?? "";

  const dependenciesPromise = fetchRetailTransactionLookups();
  let result;

  if (search) {
    result = await api.get(`${BASE_PATH}/search`, {
      params: {
        page,
        size: limit,
        limit,
        transactionType: params.transactionType,
        q: search,
        query: search,
        search: search,
      },
    });

    if (!result.success) {
      // Gracefully fall back to base list if /search endpoint returns error
      result = await api.get(BASE_PATH, {
        params: {
          page: 0,
          size: 500,
          limit: 500,
          transactionType: params.transactionType,
        },
      });
    }
  } else {
    result = await api.get(BASE_PATH, {
      params: {
        page,
        size: limit,
        limit,
        transactionType: params.transactionType,
      },
    });
  }

  const dependencies = await dependenciesPromise;

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch retail transactions"));
  }

  const response = normalizeListResponse<unknown>(result.data);
  let mapped = response.data.map(mapRetailTransactionRecord);

  if (params.transactionType) {
    mapped = mapped.filter(
      (record) =>
        !record.transactionType || record.transactionType === params.transactionType,
    );
  }

  if (search) {
    const term = search.toLowerCase();
    mapped = mapped.filter((item) => {
      const anyItem = item as unknown as Record<string, unknown>;
      const txNo = String(item.transactionNo || "").toLowerCase();
      const cust = String(
        item.customerName || anyItem.walkInCustomerName || anyItem.customer || "",
      ).toLowerCase();
      const phone = String(anyItem.walkInCustomerPhone || anyItem.customerPhone || "").toLowerCase();
      const type = String(item.transactionType || "").toLowerCase();
      const status = String(item.status || "").toLowerCase();
      const ref = String(item.referenceTransactionNo || "").toLowerCase();
      const wh = String(item.warehouseName || anyItem.warehouse || "").toLowerCase();

      return (
        txNo.includes(term) ||
        cust.includes(term) ||
        phone.includes(term) ||
        type.includes(term) ||
        status.includes(term) ||
        ref.includes(term) ||
        wh.includes(term)
      );
    });
  }

  return {
    data: enrichTransactionRecords(mapped, dependencies),
    total: search ? mapped.length : (response.total ?? mapped.length),
  };
}

export async function fetchRetailSales(
  params: Omit<FetchRetailTransactionParams, "transactionType"> = {},
) {
  return fetchRetailTransactions({ ...params, transactionType: "SALES" });
}

export async function fetchRetailReturns(
  params: Omit<FetchRetailTransactionParams, "transactionType"> = {},
) {
  const [returnsResult, salesResult] = await Promise.all([
    fetchRetailTransactions({ ...params, transactionType: "RETURN" }),
    fetchRetailSales({ page: 1, limit: 500 }),
  ]);
  const saleNumberById = new Map(
    salesResult.data.map((sale) => [String(sale.id), sale.transactionNo]),
  );

  return {
    ...returnsResult,
    data: returnsResult.data.map((record) => ({
      ...record,
      referenceTransactionNo:
        record.referenceTransactionNo ||
        (record.referenceTransactionId
          ? saleNumberById.get(String(record.referenceTransactionId))
          : undefined),
    })),
  };
}

async function getRetailTransactionFormById(
  id: string | number,
  expectedType?: RetailTransactionType,
) {
  const numericId = toOptionalNumber(id);
  if (!numericId) throw new Error("Retail transaction ID is invalid.");

  const [result, dependencies] = await Promise.all([
    api.get(`${BASE_PATH}/${numericId}`),
    fetchRetailSalesDependencies(),
  ]);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch retail transaction"));
  }


  const formData = enrichRetailTransactionFormData(
    mapRetailTransactionToFormData(result.data),
    dependencies,
  );
  if (expectedType && formData.transactionType !== expectedType) {
    throw new Error(
      `The selected transaction is not a POS ${expectedType === "SALES" ? "Sales" : "Return"} transaction.`,
    );
  }

  return formData;
}

export async function getRetailTransactionById(id: string | number) {
  return getRetailTransactionFormById(id, "SALES");
}

async function fetchReturnFormsForSale(
  saleId: number,
  excludeReturnId?: number,
  referenceSale?: RetailTransactionFormData,
): Promise<RetailTransactionFormData[]> {
  const pageSize = 500;
  const rawReturns: unknown[] = [];
  let page = 0;
  let total = 0;

  do {
    const result = await api.get(BASE_PATH, {
      params: {
        page,
        size: pageSize,
        limit: pageSize,
        transactionType: "RETURN",
      },
    });

    if (!result.success) {
      throw new Error(
        formatApiError(
          result,
          "Unable to verify previous POS Returns before calculating the refundable quantity",
        ),
      );
    }

    const response = normalizeListResponse<unknown>(result.data);
    rawReturns.push(...response.data);
    total = response.total ?? rawReturns.length;
    page += 1;

    if (response.data.length === 0) break;
  } while (rawReturns.length < total && page < 20);

  if (rawReturns.length < total) {
    throw new Error(
      "Unable to verify all previous POS Returns. Reduce the return history page size requirement or use a backend return-availability endpoint before creating another return.",
    );
  }

  const candidates = rawReturns
    .map((raw, index) => ({
      record: mapRetailTransactionRecord(raw, index),
      form: mapRetailTransactionToFormData(raw),
    }))
    .filter(({ record }) => {
      if (record.transactionType !== "RETURN") return false;
      if (String(record.referenceTransactionId || "") !== String(saleId)) return false;
      if (excludeReturnId && Number(record.id) === Number(excludeReturnId)) return false;
      const status = String(record.status || "COMPLETED").toUpperCase();
      return !["PENDING", "DRAFT", "VOIDED", "CANCELLED", "FAILED"].includes(status);
    });

  return Promise.all(
    candidates.map(async ({ record, form }) => {
      const hydratedInitial = referenceSale
        ? hydrateRetailReturnFromReference(form, referenceSale)
        : form;
      const hasSourceLinks = hydratedInitial.details.every(
        (detail) => Math.max(0, toNumberValue(detail.quantity)) <= 0 || Boolean(detail.sourceDetailId),
      );
      if (hasSourceLinks && hydratedInitial.details.length > 0) return hydratedInitial;

      const detailResult = await api.get(`${BASE_PATH}/${record.id}`);
      if (!detailResult.success) {
        throw new Error(
          formatApiError(
            detailResult,
            `Unable to verify returned quantities for POS Return ${record.transactionNo || record.id}`,
          ),
        );
      }
      const rawDetailedForm = mapRetailTransactionToFormData(detailResult.data);
      const detailedForm = referenceSale
        ? hydrateRetailReturnFromReference(rawDetailedForm, referenceSale)
        : rawDetailedForm;
      const missingSourceLink = detailedForm.details.some(
        (detail) => Math.max(0, toNumberValue(detail.quantity)) > 0 && !detail.sourceDetailId,
      );
      if (missingSourceLink) {
        throw new Error(
          `POS Return ${record.transactionNo || record.id} does not expose the original sale-detail reference. ` +
            "Returned quantity cannot be verified safely until the backend returns that relationship.",
        );
      }
      return detailedForm;
    }),
  );
}

async function applyPreviousReturnQuantities(
  sale: RetailTransactionFormData,
  excludeReturnId?: number,
): Promise<RetailTransactionFormData> {
  const saleId = toOptionalNumber(sale.id);
  if (!saleId) return sale;

  const returns = await fetchReturnFormsForSale(saleId, excludeReturnId, sale);
  const returnedBySourceDetailId = new Map<number, number>();

  returns.forEach((returnTx) => {
    returnTx.details.forEach((detail) => {
      const sourceDetailId = toOptionalNumber(detail.sourceDetailId);
      if (!sourceDetailId) return;
      const quantity = Math.max(0, toNumberValue(detail.quantity));
      returnedBySourceDetailId.set(
        sourceDetailId,
        (returnedBySourceDetailId.get(sourceDetailId) || 0) + quantity,
      );
    });
  });

  return {
    ...sale,
    details: sale.details.map((detail) => {
      const sourceDetailId = toOptionalNumber(detail.apiId);
      const soldQuantity = Math.max(0, toNumberValue(detail.quantity));
      const backendReturned = Math.max(0, toNumberValue(detail.alreadyReturnedQuantity));
      const historyReturned = sourceDetailId
        ? Math.max(0, returnedBySourceDetailId.get(sourceDetailId) || 0)
        : 0;
      const alreadyReturnedQuantity = Math.max(backendReturned, historyReturned);

      return {
        ...detail,
        soldQuantity,
        alreadyReturnedQuantity,
        availableQuantity: Math.max(0, soldQuantity - alreadyReturnedQuantity),
      };
    }),
  };
}

export async function getRetailSaleReferenceById(
  id: string | number,
  excludeReturnId?: string | number,
) {
  const sale = await getRetailTransactionFormById(id, "SALES");
  return applyPreviousReturnQuantities(sale, toOptionalNumber(excludeReturnId));
}

export async function getRetailReturnById(id: string | number) {
  return getRetailTransactionFormById(id, "RETURN");
}

export async function createRetailSale(formData: RetailTransactionFormData) {
  const payload = buildRetailSalesPayload(formData);
  const result = await api.post(BASE_PATH, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create POS sale"));
  }

  return result.data;
}

export async function updateRetailSale(
  id: string | number,
  formData: RetailTransactionFormData,
) {
  const numericId = toOptionalNumber(id);
  if (!numericId) throw new Error("Retail transaction ID is invalid.");

  const payload = buildRetailSalesPayload(formData);
  const result = await api.put(`${BASE_PATH}/${numericId}`, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update POS sale"));
  }

  return result.data;
}

export async function createRetailReturn(formData: RetailTransactionFormData) {
  const payload = buildRetailReturnPayload(formData);
  const result = await api.post(BASE_PATH, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create POS return"));
  }

  return result.data;
}

export async function updateRetailReturn(
  id: string | number,
  formData: RetailTransactionFormData,
) {
  const numericId = toOptionalNumber(id);
  if (!numericId) throw new Error("Retail transaction ID is invalid.");

  const payload = buildRetailReturnPayload(formData);
  const result = await api.put(`${BASE_PATH}/${numericId}`, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update POS return"));
  }

  return result.data;
}

export async function deleteRetailReturn(id: string | number) {
  const numericId = toOptionalNumber(id);
  if (!numericId) throw new Error("Retail transaction ID is invalid.");

  const result = await api.delete(`${BASE_PATH}/${numericId}`);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete POS return"));
  }

  return result.data;
}

export async function deleteRetailTransaction(id: string | number) {
  const numericId = toOptionalNumber(id);
  if (!numericId) throw new Error("Retail transaction ID is invalid.");

  const result = await api.delete(`${BASE_PATH}/${numericId}`);
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete retail transaction"));
  }

  return result.data;
}

export const retailPaymentModeOptions = [
  { value: "CASH", label: "Cash" },
  { value: "CARD", label: "Card" },
  { value: "MFS", label: "MFS (bKash/Nagad)" },
  { value: "ADVANCE_RECEIPT", label: "Advance Receipt / Deposit" },
  { value: "DUE", label: "Due / Credit" },
  { value: "LOYALTY_POINTS", label: "Loyalty Points" },
];

export { WALK_IN_CUSTOMER };
