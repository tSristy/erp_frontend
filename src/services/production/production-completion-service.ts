import { api } from "@/utils/api.service";
import {
  fetchManufacturingOrders,
  getManufacturingOrderRecordById,
  mapManufacturingOrderRecord,
} from "@/services/production/manufacturing-order-service";
import type {
  ManufacturingOrderRecord,
  ManufacturingOrderStatus,
} from "@/types/production/manufacturing-order";
import type {
  ProductionCompletionListResponse,
  ProductionCompletionResult,
} from "@/types/production/production-completion";

const COMPLETION_BASE_PATH = "/api/v1/production/production-orders";
const DEFAULT_ORDER_LIMIT = 500;

const COMPLETABLE_STATUSES: ManufacturingOrderStatus[] = [
  "PLANNED",
  "IN_PROGRESS",
];

type UnknownRecord = Record<string, unknown>;

type FetchCompletableOrdersParams = {
  page?: number;
  search?: string;
  limit?: number;
};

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

    try {
      return `${fallback}: ${JSON.stringify(result.error)}`;
    } catch {
      return fallback;
    }
  }

  return result.message || fallback;
}

function requireManufacturingOrderId(id: string | number) {
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    throw new Error("Manufacturing Order must reference a valid backend ID.");
  }

  return numericId;
}

function requireProducedQuantity(value: string | number) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw new Error("Produced Quantity must be greater than zero.");
  }

  return numericValue;
}

function findOrderPayload(data: unknown) {
  if (!data || typeof data !== "object") return null;

  const record = data as UnknownRecord;
  const candidate =
    record.manufacturingOrder ||
    record.productionOrder ||
    record.order ||
    record.data ||
    data;

  if (!candidate || typeof candidate !== "object") return null;

  const candidateRecord = candidate as UnknownRecord;
  const id =
    candidateRecord.id ??
    candidateRecord.manufacturingOrderId ??
    candidateRecord.productionOrderId;

  return id === null || id === undefined ? null : candidate;
}

export function isProductionCompletionEligible(
  order: Pick<ManufacturingOrderRecord, "status">,
) {
  return COMPLETABLE_STATUSES.includes(order.status);
}

export function calculateRemainingQuantity(
  order: Pick<ManufacturingOrderRecord, "plannedQuantity" | "producedQuantity">,
) {
  const planned = Number(order.plannedQuantity ?? 0);
  const produced = Number(order.producedQuantity ?? 0);

  if (!Number.isFinite(planned) || !Number.isFinite(produced)) return 0;

  return Math.max(planned - produced, 0);
}

export function getDefaultCompletionQuantity(
  order: Pick<ManufacturingOrderRecord, "plannedQuantity" | "producedQuantity">,
) {
  const remaining = calculateRemainingQuantity(order);
  if (remaining > 0) return remaining;

  const planned = Number(order.plannedQuantity ?? 0);
  return Number.isFinite(planned) && planned > 0 ? planned : 1;
}

export async function fetchCompletableManufacturingOrders(
  params: FetchCompletableOrdersParams = {},
): Promise<ProductionCompletionListResponse> {
  const result = await fetchManufacturingOrders({
    page: params.page ?? 1,
    limit: params.limit ?? DEFAULT_ORDER_LIMIT,
    search: params.search ?? "",
  });

  const data = result.data.filter(isProductionCompletionEligible);

  return {
    data,
    total: result.total,
  };
}

export async function getProductionCompletionOrderById(
  id: string | number,
): Promise<ManufacturingOrderRecord> {
  const orderId = requireManufacturingOrderId(id);
  const order = await getManufacturingOrderRecordById(orderId);

  if (!isProductionCompletionEligible(order)) {
    throw new Error(
      `Manufacturing Order ${order.orderNo || `#${order.id}`} is ${order.status} and cannot be completed.`,
    );
  }

  if (order.finishedGoodId && (!order.isSerialManaged || !order.isBatchManaged)) {
    try {
      const prodRes = await api.get(`/api/v1/inventory/products/${order.finishedGoodId}`);
      if (prodRes.success && prodRes.data && typeof prodRes.data === "object") {
        const prod = prodRes.data as UnknownRecord;
        order.isSerialManaged = Boolean(
          order.isSerialManaged || prod.isSerialManaged || prod.serialManaged,
        );
        order.isBatchManaged = Boolean(
          order.isBatchManaged || prod.isBatchManaged || prod.batchManaged,
        );
      }
    } catch {
      // Ignore product enrichment failure; rely on order flags
    }
  }

  return order;
}

export interface ProductionCompletionOptions {
  rejectedQty?: string | number;
  qcInspectorId?: string | number | null;
  qcNotes?: string;
  serialNumbers?: string[];
  batchNo?: string;
  sourceLocationId?: string | number | null;
  destinationLocationId?: string | number | null;
}

export async function completeProductionOrder(
  manufacturingOrderId: string | number,
  producedQty: string | number,
  options: ProductionCompletionOptions = {},
): Promise<ProductionCompletionResult> {
  const orderId = requireManufacturingOrderId(manufacturingOrderId);
  const quantity = requireProducedQuantity(producedQty);
  const endpoint = `${COMPLETION_BASE_PATH}/${orderId}/complete`;

  const rejectedNumeric = Number(options.rejectedQty ?? 0);
  const rejectedQty =
    Number.isFinite(rejectedNumeric) && rejectedNumeric > 0 ? rejectedNumeric : 0;
  const inspectorId =
    options.qcInspectorId && Number(options.qcInspectorId) > 0
      ? Number(options.qcInspectorId)
      : undefined;
  const qcNotes = (options.qcNotes || "").trim() || undefined;
  const serialNumbers = Array.isArray(options.serialNumbers)
    ? options.serialNumbers.map((s) => String(s).trim()).filter(Boolean)
    : [];
  const batchNo = (options.batchNo || "").trim() || undefined;
  const sourceLocationId =
    options.sourceLocationId && Number(options.sourceLocationId) > 0
      ? Number(options.sourceLocationId)
      : undefined;
  const destinationLocationId =
    options.destinationLocationId && Number(options.destinationLocationId) > 0
      ? Number(options.destinationLocationId)
      : undefined;

  const result = await api.post(
    endpoint,
    {
      ...(serialNumbers.length > 0 ? { serialNumbers } : {}),
      ...(batchNo ? { batchNo } : {}),
      ...(sourceLocationId ? { sourceLocationId } : {}),
      ...(destinationLocationId ? { destinationLocationId } : {}),
    },
    {
      params: {
        producedQty: quantity,
        ...(rejectedQty > 0 ? { rejectedQty } : {}),
        ...(inspectorId ? { qcInspectorId: inspectorId } : {}),
        ...(qcNotes ? { qcNotes } : {}),
        ...(batchNo ? { batchNo } : {}),
        ...(sourceLocationId ? { sourceLocationId } : {}),
        ...(destinationLocationId ? { destinationLocationId } : {}),
      },
    },
  );

  if (!result.success) {
    if (result.status === 404) {
      throw new Error(
        `Production Completion endpoint was not found. Expected POST ${endpoint}?producedQty=${quantity}.`,
      );
    }

    throw new Error(formatApiError(result, "Failed to complete production"));
  }

  const orderPayload = findOrderPayload(result.data);
  let order: ManufacturingOrderRecord | null = null;

  if (orderPayload) {
    try {
      order = mapManufacturingOrderRecord(orderPayload);
    } catch {
      order = null;
    }
  }

  const dataRecord =
    result.data && typeof result.data === "object"
      ? (result.data as UnknownRecord)
      : null;

  return {
    message:
      result.message ||
      (dataRecord?.message ? String(dataRecord.message) : "Production completed successfully."),
    order,
    raw: result.data,
  };
}
