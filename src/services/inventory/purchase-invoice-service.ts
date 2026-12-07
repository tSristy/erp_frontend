import { api } from "@/utils/api.service";
import type { InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  CostAccountingTreatment,
  CostCalculationBasis,
  PurchaseCostFormData,
} from "@/utils/purchase-costs";
import type { PurchaseInvoiceFormData, PurchaseInvoicePayload, PurchaseInvoiceRecord } from "@/types/inventory/purchase-invoice";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/purchase-invoices";

type FetchPurchaseInvoiceParams = { page?: number; limit?: number; search?: string };

type UnknownRecord = Record<string, unknown>;

function normalizeListResponse<T>(data: unknown): InventoryListResponse<T> {
  const payload = data as {
    content?: T[];
    records?: T[];
    items?: T[];
    results?: T[];
    data?: T[];
    totalElements?: number;
    totalRecords?: number;
    totalItems?: number;
    total?: number;
    length?: number;
  };

  const records =
    payload?.content ||
    payload?.records ||
    payload?.items ||
    payload?.results ||
    payload?.data ||
    (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total:
      payload?.totalElements ||
      payload?.totalRecords ||
      payload?.totalItems ||
      payload?.total ||
      records.length ||
      0,
  };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message || errorRecord.error || errorRecord.detail || errorRecord.path;

    if (details) {
      return `${fallback}: ${String(details)}`;
    }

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

function toNullableNumber(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

function toNullableString(value: string | number | null | undefined) {
  if (value === null || value === undefined) return undefined;
  const trimmedValue = String(value).trim();
  return trimmedValue ? trimmedValue : undefined;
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
    return toStringValue(record.name ?? record.title ?? record.code ?? record.id, fallback);
  }
  return String(value);
}

function toEntityReference(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") return undefined;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) return undefined;
  return { id: numericValue };
}

function cleanPayload<T extends Record<string, unknown>>(payload: T): T {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

function readInvoiceNumber(item: UnknownRecord) {
  return toStringValue(
    item.invoiceNo ??
      item.invoiceNumber ??
      item.purchaseInvoiceNo ??
      item.documentNo ??
      item.documentNumber ??
      item.billNo ??
      item.number ??
      item.code,
  );
}

function extractGrnEntries(item: UnknownRecord): Array<{ id: string; grnNo: string; purchaseOrderId?: string; poNo?: string }> {
  const seenIds = new Set<string>();
  const entries: Array<{ id: string; grnNo: string; purchaseOrderId?: string; poNo?: string }> = [];

  const pushGrn = (raw: unknown) => {
    if (!raw || typeof raw !== "object") return;
    const rec = raw as UnknownRecord;
    const id = readEntityValue(rec, ["id"]);
    const grnNo = toStringValue(
      rec.grnNo ?? rec.goodsReceiptNo ?? rec.receiptNo ?? rec.documentNo ?? rec.number ?? rec.code,
    );
    const po = rec.purchaseOrder ?? rec.po;
    const poRec = po && typeof po === "object" ? (po as UnknownRecord) : undefined;
    const purchaseOrderId = readEntityValue(po ?? rec.purchaseOrderId, ["id"]);
    const poNo = toStringValue(
      rec.poNo ?? rec.purchaseOrderNo ?? poRec?.poNo ?? poRec?.purchaseOrderNo ?? poRec?.orderNo,
    );
    const key = id || grnNo;
    if (!key || seenIds.has(key)) return;
    seenIds.add(key);
    entries.push({ id, grnNo, purchaseOrderId: purchaseOrderId || undefined, poNo: poNo || undefined });
  };

  if (Array.isArray(item.goodsReceipts)) {
    item.goodsReceipts.forEach(pushGrn);
  }
  if (item.goodsReceipt) {
    pushGrn(item.goodsReceipt);
  }
  if (Array.isArray(item.details)) {
    item.details.forEach((d) => {
      if (d && typeof d === "object") {
        pushGrn((d as UnknownRecord).goodsReceipt);
      }
    });
  }

  return entries;
}

function readGrnNumber(item: UnknownRecord) {
  const entries = extractGrnEntries(item);
  const grnNos = entries.map((e) => e.grnNo).filter(Boolean);
  if (grnNos.length > 0) {
    return Array.from(new Set(grnNos)).join(", ");
  }

  const grn = item.goodsReceipt ?? item.grn;
  const grnRecord = grn && typeof grn === "object" ? (grn as UnknownRecord) : undefined;
  return toStringValue(
    item.grnNo ??
      item.goodsReceiptNo ??
      item.receiptNo ??
      grnRecord?.grnNo ??
      grnRecord?.goodsReceiptNo ??
      grnRecord?.receiptNo ??
      grnRecord?.documentNo ??
      grnRecord?.number ??
      grnRecord?.code ??
      (typeof grn === "string" ? grn : undefined),
  );
}

function readPoNumber(item: UnknownRecord) {
  const entries = extractGrnEntries(item);
  const entryPoNo = entries.map((e) => e.poNo).find(Boolean);
  const grn = item.goodsReceipt ?? item.grn;
  const grnRecord = grn && typeof grn === "object" ? (grn as UnknownRecord) : undefined;
  const po = item.purchaseOrder ?? item.po ?? grnRecord?.purchaseOrder ?? grnRecord?.po;
  const poRecord = po && typeof po === "object" ? (po as UnknownRecord) : undefined;
  return toStringValue(
    item.poNo ??
      item.purchaseOrderNo ??
      item.orderNo ??
      entryPoNo ??
      grnRecord?.poNo ??
      grnRecord?.purchaseOrderNo ??
      grnRecord?.orderNo ??
      poRecord?.poNo ??
      poRecord?.purchaseOrderNo ??
      poRecord?.orderNo ??
      poRecord?.documentNo ??
      poRecord?.number ??
      poRecord?.code ??
      (typeof po === "string" ? po : undefined),
  );
}


export const emptyPurchaseInvoiceFormData: PurchaseInvoiceFormData = {
  invoiceNo: "",
  invoiceDate: new Date().toISOString().split("T")[0],
  vendorId: "",
  purchaseOrderId: "",
  goodsReceiptId: "",
  goodsReceiptIds: [],
  subTotal: "0",
  vatTotal: "0",
  totalAmount: "0",
  taxAmount: "0",
  discountAmount: "0",
  vdsRate: "0",
  vdsAmount: "0",
  tdsRate: "0",
  tdsAmount: "0",
  netPayableAmount: "0",
  mushak63No: "",
  mushak63Date: "",
  vdsCertificateNo: "",
  vdsCertificateDate: "",
  tdsCertificateNo: "",
  status: "DRAFT",
  remarks: "",
  details: [],
  costs: [],
};

export const purchaseInvoiceStatusOptions = [
  { value: "DRAFT", label: "Draft" },
  { value: "POSTED", label: "Posted" },
  { value: "PAID", label: "Paid" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function createPurchaseInvoiceDetail(id: string | number) {
  return {
    id,
    product: "",
    variant: "",
    variantId: "",
    quantity: "",
    unitPrice: "",
    discountAmount: "0",
    lineTotal: "",
    vatRate: "0",
    isVatInclusive: false,
    vatTotal: "0",
  };
}

export function mapPurchaseInvoiceRecord(record: unknown, index = 0): PurchaseInvoiceRecord {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const grnEntries = extractGrnEntries(item);
  const grn = item.goodsReceipt ?? item.grn;
  const grnRecord = grn && typeof grn === "object" ? (grn as UnknownRecord) : undefined;
  const po = item.purchaseOrder ?? item.po ?? grnRecord?.purchaseOrder ?? grnRecord?.po;
  const goodsReceiptIds = grnEntries.map((e) => e.id).filter(Boolean);
  const primaryGrnId = readEntityValue(grn ?? item.goodsReceiptId, ["id"]) || goodsReceiptIds[0] || "";
  const primaryPoId =
    readEntityValue(po ?? item.purchaseOrderId ?? grnRecord?.purchaseOrderId, ["id"]) ||
    grnEntries.map((e) => e.purchaseOrderId).find(Boolean) ||
    "";

  return {
    id: toStringValue(item.id, `purchase-invoice-${index + 1}`),
    invoiceNo: readInvoiceNumber(item),
    invoiceDate: toStringValue(item.invoiceDate ?? item.billDate ?? item.postingDate),
    vendor: readEntityLabel(vendor ?? item.vendorName ?? item.supplierName),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    goodsReceiptId: primaryGrnId,
    goodsReceiptIds: goodsReceiptIds.length > 0 ? goodsReceiptIds : primaryGrnId ? [primaryGrnId] : [],
    purchaseOrderId: primaryPoId,
    grnNo: readGrnNumber(item),
    poNo: readPoNumber(item),
    totalAmount: toNumberValue(item.totalAmount ?? item.netAmount ?? item.amount),
    status: toStringValue(item.status, "DRAFT"),
  };
}

export function mapPurchaseInvoiceToFormData(record: unknown): PurchaseInvoiceFormData {
  const item = (record || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.supplier;
  const grnEntries = extractGrnEntries(item);
  const grn = item.goodsReceipt as any;
  const po = item.purchaseOrder ?? grn?.purchaseOrder;
  const details = Array.isArray(item.details) ? item.details : [];
  const rawCosts = Array.isArray(item.costs) ? item.costs : [];
  const goodsReceiptIds = Array.from(
    new Set(
      [
        ...grnEntries.map((e) => e.id),
        readEntityValue(grn ?? item.goodsReceiptId, ["id"]),
      ].filter(Boolean),
    ),
  );
  const primaryGrnId = goodsReceiptIds[0] || "";
  const primaryPoId =
    readEntityValue(po ?? item.purchaseOrderId ?? grn?.purchaseOrderId, ["id"]) ||
    grnEntries.map((e) => e.purchaseOrderId).find(Boolean) ||
    "";

  const mappedDetails = details.map((d: any) => {
      const detailGrn = d.goodsReceipt ?? d.grn;
      const detailGrnId = readEntityValue(detailGrn ?? d.goodsReceiptId, ["id"]) || primaryGrnId;
      const detailGrnNo =
        (detailGrn && typeof detailGrn === "object"
          ? toStringValue((detailGrn as UnknownRecord).grnNo ?? (detailGrn as UnknownRecord).receiptNo)
          : "") ||
        toStringValue(d.grnNo) ||
        grnEntries.find((e) => e.id === detailGrnId)?.grnNo ||
        "";
      return {
        id: d.id,
        product: readEntityValue(d.product ?? d.productId, ["id"]),
        variant: readEntityValue(d.variant ?? d.variantId, ["id"]),
        variantId: readEntityValue(d.variant ?? d.variantId, ["id"]),
        quantity: toStringValue(d.quantity, "0"),
        unitPrice: toStringValue(d.unitPrice, "0"),
        discountAmount: toStringValue(d.discountAmount, "0"),
        lineTotal: toStringValue(d.lineTotal, "0"),
        vatRate: toStringValue(d.vatRate, "0"),
        isVatInclusive: Boolean(d.isVatInclusive),
        vatTotal: toStringValue(d.vatTotal, "0"),
        goodsReceiptId: detailGrnId || undefined,
        goodsReceiptDetailId: readEntityValue(d.goodsReceiptDetail ?? d.goodsReceiptDetailId, ["id"]) || undefined,
        grnNo: detailGrnNo || undefined,
      };
    });

  const mappedCosts: PurchaseCostFormData[] = rawCosts.map((cost: any, idx: number) => {
    const c = (cost || {}) as UnknownRecord;
    const linkedDetailId = readEntityValue(c.purchaseInvoiceDetail ?? c.purchaseInvoiceDetailId, ["id"]);
    const matchedLineIdx = linkedDetailId
      ? mappedDetails.findIndex((d) => String(d.id) === String(linkedDetailId))
      : -1;
    return {
      id: toNumberValue(c.id, idx + 1),
      costHead: readEntityValue(c.costHead ?? c.costHeadId, ["id"]),
      detailLineIndex: matchedLineIdx >= 0 ? String(matchedLineIdx) : "",
      accountingTreatment: (c.accountingTreatment as CostAccountingTreatment) || "INVENTORY_COST",
      calculationBasis: (c.calculationBasis as CostCalculationBasis) || "FIXED_AMOUNT",
      rate: toStringValue(c.rate, ""),
      amount: toStringValue(c.amount, "0"),
      isVatInclusive: Boolean(c.isVatInclusive),
      includedInInventoryCost:
        c.includedInInventoryCost !== undefined ? Boolean(c.includedInInventoryCost) : true,
      payableToVendor:
        c.payableToVendor !== undefined ? Boolean(c.payableToVendor) : true,
      costVendor: readEntityValue(c.costVendor ?? c.costVendorId, ["id"]),
      remarks: toStringValue(c.remarks),
    };
  });

  return {
    invoiceNo: readInvoiceNumber(item),
    invoiceDate: toStringValue(item.invoiceDate ?? item.billDate ?? item.postingDate, new Date().toISOString().split("T")[0]),
    vendorId: readEntityValue(vendor ?? item.vendorId ?? item.businessPartnerId ?? item.supplierId, ["id"]),
    purchaseOrderId: primaryPoId,
    goodsReceiptId: primaryGrnId,
    goodsReceiptIds,
    grnNo: readGrnNumber(item),
    poNo: readPoNumber(item),
    totalAmount: toStringValue(item.totalAmount ?? item.netAmount ?? item.amount, "0"),
    subTotal: toStringValue(item.subTotal, toStringValue(item.totalAmount, "0")),
    vatTotal: toStringValue(item.vatTotal, "0"),
    taxAmount: toStringValue(item.taxAmount, "0"),
    discountAmount: toStringValue(item.discountAmount, "0"),
    vdsRate: toStringValue(item.vdsRate, "0"),
    vdsAmount: toStringValue(item.vdsAmount, "0"),
    tdsRate: toStringValue(item.tdsRate, "0"),
    tdsAmount: toStringValue(item.tdsAmount, "0"),
    netPayableAmount: toStringValue(item.netPayableAmount, toStringValue(item.totalAmount, "0")),
    mushak63No: toStringValue(item.mushak63No),
    mushak63Date: toStringValue(item.mushak63Date),
    vdsCertificateNo: toStringValue(item.vdsCertificateNo),
    vdsCertificateDate: toStringValue(item.vdsCertificateDate),
    tdsCertificateNo: toStringValue(item.tdsCertificateNo),
    status: toStringValue(item.status, "DRAFT"),
    remarks: toStringValue(item.remarks ?? item.description),
    details: mappedDetails,
    costs: mappedCosts,
  };
}

export function buildPurchaseInvoicePayload(formData: PurchaseInvoiceFormData): PurchaseInvoicePayload {
  const allGrnIds = Array.from(
    new Set(
      [
        ...(formData.goodsReceiptIds || []),
        formData.goodsReceiptId,
        ...formData.details.map((d) => d.goodsReceiptId || ""),
      ]
        .map((v) => String(v || "").trim())
        .filter(Boolean),
    ),
  );
  const primaryGrnId = allGrnIds[0] || formData.goodsReceiptId;
  const goodsReceiptsRefs = allGrnIds
    .map((id) => toEntityReference(id))
    .filter((ref): ref is { id: number } => Boolean(ref));

  return cleanPayload({
    invoiceNo: toNullableString(formData.invoiceNo),
    invoiceDate: toNullableString(formData.invoiceDate),
    vendorId: toNullableNumber(formData.vendorId),
    vendor: toEntityReference(formData.vendorId),
    purchaseOrderId: toNullableNumber(formData.purchaseOrderId),
    purchaseOrder: toEntityReference(formData.purchaseOrderId),
    goodsReceiptId: toNullableNumber(primaryGrnId),
    goodsReceipt: toEntityReference(primaryGrnId),
    goodsReceipts: goodsReceiptsRefs.length > 0 ? goodsReceiptsRefs : undefined,
    subTotal: toNullableNumber(formData.subTotal),
    vatTotal: toNullableNumber(formData.vatTotal),
    totalAmount: toNullableNumber(formData.totalAmount),
    taxAmount: toNullableNumber(formData.taxAmount),
    discountAmount: toNullableNumber(formData.discountAmount),
    vdsRate: toNullableNumber(formData.vdsRate),
    vdsAmount: toNullableNumber(formData.vdsAmount),
    tdsRate: toNullableNumber(formData.tdsRate),
    tdsAmount: toNullableNumber(formData.tdsAmount),
    netPayableAmount: toNullableNumber(formData.netPayableAmount),
    mushak63No: toNullableString(formData.mushak63No),
    mushak63Date: toNullableString(formData.mushak63Date),
    vdsCertificateNo: toNullableString(formData.vdsCertificateNo),
    vdsCertificateDate: toNullableString(formData.vdsCertificateDate),
    tdsCertificateNo: toNullableString(formData.tdsCertificateNo),
    status: toNullableString(formData.status),
    remarks: toNullableString(formData.remarks),
    details: formData.details.map((detail) => cleanPayload({
      product: toEntityReference(detail.product),
      variant: toEntityReference(detail.variantId || detail.variant),
      goodsReceipt: toEntityReference(detail.goodsReceiptId || primaryGrnId),
      goodsReceiptDetail: toEntityReference(detail.goodsReceiptDetailId),
      quantity: toNullableNumber(detail.quantity),
      unitPrice: toNullableNumber(detail.unitPrice),
      discountAmount: toNullableNumber(detail.discountAmount) ?? 0,
      lineTotal: toNullableNumber(detail.lineTotal),
      vatRate: 0,
      isVatInclusive: false,
      vatTotal: 0,
    })),
    costs: (formData.costs || [])
      .filter((c) => Boolean(toEntityReference(c.costHead)))
      .map((cost) => cleanPayload({
        costHead: toEntityReference(cost.costHead),
        detailLineIndex: cost.detailLineIndex !== "" ? toNullableNumber(cost.detailLineIndex) : undefined,
        accountingTreatment: cost.accountingTreatment,
        calculationBasis: cost.calculationBasis,
        rate: toNullableNumber(cost.rate) ?? 0,
        amount: toNullableNumber(cost.amount) ?? 0,
        isVatInclusive: Boolean(cost.isVatInclusive),
        includedInInventoryCost: Boolean(cost.includedInInventoryCost),
        payableToVendor: Boolean(cost.payableToVendor),
        costVendor: cost.payableToVendor ? toEntityReference(cost.costVendor) : undefined,
        isEstimated: false,
        remarks: toNullableString(cost.remarks),
      })),
  });
}

export async function fetchPurchaseInvoices(params: FetchPurchaseInvoiceParams = {}): Promise<InventoryListResponse<PurchaseInvoiceRecord>> {
  const normalPage = Math.max(0, (params.page ?? 1) - 1);
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    normalPage,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch purchase invoices"));
  const response = normalizeListResponse<unknown>(result.data);
  const records = response.data.map(mapPurchaseInvoiceRecord);

  const needsGrnLookup = records.some((r) => (!r.grnNo && r.goodsReceiptId) || (!r.poNo && (r.goodsReceiptId || r.grnNo)));
  const needsPoLookup = needsGrnLookup || records.some((r) => !r.poNo && r.purchaseOrderId);

  if (needsGrnLookup || needsPoLookup) {
    try {
      const [{ fetchGoodsReceipts }, { fetchPurchaseOrders }] = await Promise.all([
        import("@/services/inventory/goods-receipt-service"),
        import("@/services/inventory/purchase-order-service"),
      ]);
      const [grnRes, poRes] = await Promise.allSettled([
        needsGrnLookup ? fetchGoodsReceipts({ page: 1, limit: 500 }) : Promise.resolve({ data: [], total: 0 }),
        needsPoLookup ? fetchPurchaseOrders({ page: 1, limit: 500 }) : Promise.resolve({ data: [], total: 0 }),
      ]);

      const grns = grnRes.status === "fulfilled" ? grnRes.value.data : [];
      const pos = poRes.status === "fulfilled" ? poRes.value.data : [];

      const grnById = new Map(grns.map((g) => [String(g.id), g]));
      const grnByNo = new Map(grns.filter((g) => g.grnNo).map((g) => [String(g.grnNo), g]));
      const poById = new Map(pos.map((p) => [String(p.id), p]));

      for (const record of records) {
        if (!record.grnNo && record.goodsReceiptIds && record.goodsReceiptIds.length > 0) {
          const resolvedNos = record.goodsReceiptIds
            .map((id) => grnById.get(String(id))?.grnNo)
            .filter(Boolean);
          if (resolvedNos.length > 0) {
            record.grnNo = Array.from(new Set(resolvedNos)).join(", ");
          }
        }

        const matchedGrn =
          (record.goodsReceiptId ? grnById.get(String(record.goodsReceiptId)) : undefined) ??
          (record.grnNo ? grnByNo.get(String(record.grnNo)) : undefined);

        if (!record.grnNo && matchedGrn?.grnNo) {
          record.grnNo = String(matchedGrn.grnNo);
        }
        if (!record.purchaseOrderId && matchedGrn?.purchaseOrderId) {
          record.purchaseOrderId = String(matchedGrn.purchaseOrderId);
        }
        if (!record.poNo && record.purchaseOrderId) {
          const matchedPo = poById.get(String(record.purchaseOrderId));
          if (matchedPo?.poNo) {
            record.poNo = String(matchedPo.poNo);
          }
        }
      }
    } catch (error) {
      console.warn("Failed to enrich purchase invoice GRN/PO numbers:", error);
    }
  }

  return { data: records, total: response.total };
}

export async function getPurchaseInvoiceById(id: string | number): Promise<PurchaseInvoiceFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch purchase invoice"));
  return mapPurchaseInvoiceToFormData(result.data);
}

export async function createPurchaseInvoice(data: PurchaseInvoicePayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to create purchase invoice"));
  return result.data;
}

export async function updatePurchaseInvoice(id: string | number, data: PurchaseInvoicePayload) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update purchase invoice"));
  return result.data;
}

export async function deletePurchaseInvoice(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to delete purchase invoice"));
  return result.data;
}

export async function updatePurchaseInvoiceStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${encodeURIComponent(status)}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to update purchase invoice status"));
  return result.data;
}

export async function postPurchaseInvoice(id: string | number) {
  const encodedId = encodeURIComponent(String(id));
  const result = await api.post(`${BASE_PATH}/${encodedId}/post`, {});
  if (result.success) {
    return result.data;
  }
  const fallbackResult = await api.put(`${BASE_PATH}/${encodedId}/status?status=POSTED`, {});
  if (!fallbackResult.success) {
    throw new Error(formatApiError(fallbackResult, "Failed to post purchase invoice"));
  }
  return fallbackResult.data;
}

export async function fetchPurchaseInvoiceOptions(): Promise<InventorySelectOption[]> {
  const result = await fetchPurchaseInvoices({ page: 1, limit: 500 });
  
  return result.data.map((invoice) => ({
    value: String(invoice.id),
    label: invoice.invoiceNo || String(invoice.id),
    meta: [invoice.vendor, invoice.status].filter(Boolean).join(" · "),
  }));
}

export async function getUnpaidPurchaseInvoices(vendorId: string | number) {
  const result = await api.get(`${BASE_PATH}/unpaid?vendorId=${vendorId}`);
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch unpaid purchase invoices"));
  return result.data;
}
