import { api } from "@/utils/api.service";
import {
  fetchWarehouseOptions,
  fetchWarehouses,
} from "@/services/inventory/warehouse-service";
import {
  fetchBillOfMaterials,
  fetchFinishedGoodOptions,
} from "@/services/production/bill-of-material-service";
import type {
  ManufacturingBomOption,
  ManufacturingOrderDependencies,
  ManufacturingOrderFormData,
  ManufacturingOrderListResponse,
  ManufacturingOrderPayload,
  ManufacturingOrderRecord,
  ManufacturingOrderStatus,
  ManufacturingQcStatus,
} from "@/types/production/manufacturing-order";
import { fetchRoutingOptions } from "@/services/production/routing-service";
import { fetchLocationOptions } from "@/services/organizations/location-service";

const BASE_PATH = "/api/v1/production/manufacturing-orders";
const MASTER_DATA_LIMIT = 500;

type FetchManufacturingOrderParams = {
  page?: number;
  limit?: number;
  search?: string;
};

type UnknownRecord = Record<string, unknown>;

const VALID_STATUSES: ManufacturingOrderStatus[] = [
  "PLANNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const VALID_QC_STATUSES: ManufacturingQcStatus[] = [
  "PENDING",
  "PASSED",
  "PARTIALLY_PASSED",
  "FAILED",
];

export function generateManufacturingOrderNo(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  return `MO-${datePart}-${timePart}`;
}

export function createEmptyManufacturingOrderFormData(): ManufacturingOrderFormData {
  return {
    orderNo: generateManufacturingOrderNo(),
    orderDate: currentLocalDate(),
    finishedGoodId: "",
    bomId: "",
    productionWarehouseId: "",
    sourceLocationId: "",
    destinationLocationId: "",
    plannedQuantity: "1",
    producedQuantity: "0",
    status: "PLANNED",
    batchId: "",
    routingId: "",
    serialNumbers: [],
    qcStatus: "PENDING",
    qcInspectorId: "",
    qcPassedQuantity: "0",
    qcRejectedQuantity: "0",
    qcNotes: "",
  };
}

function normalizeListResponse<T>(data: unknown): { data: T[]; total: number } {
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

    try {
      return `${fallback}: ${JSON.stringify(result.error)}`;
    } catch {
      return fallback;
    }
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

function toDateInputValue(value: unknown) {
  const stringValue = toStringValue(value);
  if (!stringValue) return "";
  return stringValue.length >= 10 ? stringValue.slice(0, 10) : stringValue;
}

function currentLocalDate() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 10);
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
        record.productName ??
        record.title ??
        record.orderNo ??
        record.code ??
        record.sku ??
        record.id,
      fallback,
    );
  }

  return String(value);
}

function readEntityCode(value: unknown) {
  if (!value || typeof value !== "object") return "";
  const record = value as UnknownRecord;
  return toStringValue(record.code ?? record.sku ?? record.productCode);
}

function normalizeStatus(value: unknown): ManufacturingOrderStatus {
  const normalized = toStringValue(value, "PLANNED").trim().toUpperCase();
  return VALID_STATUSES.includes(normalized as ManufacturingOrderStatus)
    ? (normalized as ManufacturingOrderStatus)
    : "PLANNED";
}

function normalizeQcStatus(value: unknown): ManufacturingQcStatus {
  const normalized = toStringValue(value, "PENDING").trim().toUpperCase();
  return VALID_QC_STATUSES.includes(normalized as ManufacturingQcStatus)
    ? (normalized as ManufacturingQcStatus)
    : "PENDING";
}

function requireText(value: string, fieldName: string) {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${fieldName} is required.`);
  return normalized;
}

function requireNumericId(value: string | number | null | undefined, fieldName: string) {
  const numericValue = Number(value);

  if (!Number.isInteger(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must reference a valid backend ID.`);
  }

  return numericValue;
}

function requirePositiveNumber(value: string | number, fieldName: string) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue <= 0) {
    throw new Error(`${fieldName} must be greater than zero.`);
  }

  return numericValue;
}

function requireNonNegativeNumber(value: string | number, fieldName: string) {
  const numericValue = Number(value);

  if (!Number.isFinite(numericValue) || numericValue < 0) {
    throw new Error(`${fieldName} cannot be negative.`);
  }

  return numericValue;
}

export function mapManufacturingOrderRecord(record: unknown): ManufacturingOrderRecord {
  const item = (record || {}) as UnknownRecord;
  const id = item.id ?? item.manufacturingOrderId ?? item.productionOrderId;

  if (id === null || id === undefined || String(id).trim() === "") {
    throw new Error("Manufacturing Order API returned a record without an ID.");
  }

  const finishedGood = item.finishedGood ?? item.finishedProduct ?? item.product;
  const bom = item.bom ?? item.billOfMaterial ?? item.billOfMaterials;
  const warehouse = item.productionWarehouse ?? item.warehouse;
  const plannedQuantity = item.plannedQuantity ?? item.plannedQty ?? item.quantity;
  const producedQuantity =
    item.producedQuantity ?? item.producedQty ?? item.actualQuantity ?? item.completedQuantity;

  const bomId = readEntityValue(bom ?? item.bomId ?? item.billOfMaterialId, ["id"]);
  const bomRecord = bom && typeof bom === "object" ? (bom as UnknownRecord) : null;
  const bomName = toStringValue(
    item.bomLabel ??
      item.bomName ??
      item.billOfMaterialName ??
      bomRecord?.name ??
      bomRecord?.bomName,
  );
  const bomCode = toStringValue(
    item.bomCode ??
      item.billOfMaterialCode ??
      bomRecord?.code ??
      bomRecord?.bomCode ??
      bomRecord?.bomNo,
  );

  return {
    id: id as string | number,
    orderNo: toStringValue(item.orderNo ?? item.orderNumber ?? item.number ?? item.code),
    orderDate: toDateInputValue(
      item.orderDate ?? item.productionDate ?? item.plannedDate ?? item.date,
    ),
    finishedGoodId: readEntityValue(
      finishedGood ?? item.finishedGoodId ?? item.finishedProductId ?? item.productId,
      ["id"],
    ),
    finishedGoodName: readEntityLabel(
      finishedGood,
      toStringValue(item.finishedGoodName ?? item.productName),
    ),
    finishedGoodSku:
      readEntityCode(finishedGood) ||
      toStringValue(item.finishedGoodSku ?? item.productSku ?? item.sku),
    bomId,
    bomLabel: bomName,
    bomCode,
    productionWarehouseId: readEntityValue(
      warehouse ?? item.productionWarehouseId ?? item.warehouseId,
      ["id"],
    ),
    productionWarehouseName: readEntityLabel(
      warehouse,
      toStringValue(item.productionWarehouseName ?? item.warehouseName),
    ),
    productionWarehouseCode:
      readEntityCode(warehouse) ||
      toStringValue(item.productionWarehouseCode ?? item.warehouseCode),
    sourceLocationId: readEntityValue(item.sourceLocation ?? item.sourceLocationId, ["id"]),
    sourceLocationCode:
      readEntityCode(item.sourceLocation) || toStringValue(item.sourceLocationCode),
    sourceLocationName:
      readEntityLabel(item.sourceLocation, toStringValue(item.sourceLocationName)),
    destinationLocationId: readEntityValue(item.destinationLocation ?? item.destinationLocationId, ["id"]),
    destinationLocationCode:
      readEntityCode(item.destinationLocation) || toStringValue(item.destinationLocationCode),
    destinationLocationName:
      readEntityLabel(item.destinationLocation, toStringValue(item.destinationLocationName)),
    plannedQuantity:
      plannedQuantity === null || plannedQuantity === undefined
        ? null
        : toNumberValue(plannedQuantity, 0),
    producedQuantity:
      producedQuantity === null || producedQuantity === undefined
        ? null
        : toNumberValue(producedQuantity, 0),
    status: normalizeStatus(item.status ?? item.orderStatus),
    batchId: toStringValue(item.batchId),
    batchNo: toStringValue(
      item.batchNo ??
        (item.batch && typeof item.batch === "object"
          ? (item.batch as UnknownRecord).batchNo
          : ""),
    ),
    routingId: toStringValue(item.routingId),
    isSerialManaged: Boolean(
      item.isSerialManaged ??
        item.serialManaged ??
        (finishedGood && typeof finishedGood === "object"
          ? (finishedGood as UnknownRecord).isSerialManaged ??
            (finishedGood as UnknownRecord).serialManaged
          : false),
    ),
    isBatchManaged: Boolean(
      item.isBatchManaged ??
        item.batchManaged ??
        (finishedGood && typeof finishedGood === "object"
          ? (finishedGood as UnknownRecord).isBatchManaged ??
            (finishedGood as UnknownRecord).batchManaged
          : false),
    ),
    serialNumbers: Array.isArray(item.serialNumbers)
      ? item.serialNumbers.map((s) => String(s))
      : [],
    qcStatus: normalizeQcStatus(item.qcStatus),
    qcInspectorId: toStringValue(item.qcInspectorId),
    qcPassedQuantity:
      item.qcPassedQuantity === null || item.qcPassedQuantity === undefined
        ? 0
        : toNumberValue(item.qcPassedQuantity, 0),
    qcRejectedQuantity:
      item.qcRejectedQuantity === null || item.qcRejectedQuantity === undefined
        ? 0
        : toNumberValue(item.qcRejectedQuantity, 0),
    qcNotes: toStringValue(item.qcNotes),
  };
}

export function mapManufacturingOrderToFormData(record: unknown): ManufacturingOrderFormData {
  const mapped = mapManufacturingOrderRecord(record);

  return {
    id: mapped.id,
    orderNo: mapped.orderNo,
    orderDate: mapped.orderDate,
    finishedGoodId: mapped.finishedGoodId,
    finishedGoodName: mapped.finishedGoodName,
    finishedGoodSku: mapped.finishedGoodSku,
    bomId: mapped.bomId,
    bomLabel: mapped.bomLabel,
    bomCode: mapped.bomCode,
    productionWarehouseId: mapped.productionWarehouseId,
    productionWarehouseName: mapped.productionWarehouseName,
    productionWarehouseCode: mapped.productionWarehouseCode,
    sourceLocationId: mapped.sourceLocationId || "",
    sourceLocationCode: mapped.sourceLocationCode || "",
    sourceLocationName: mapped.sourceLocationName || "",
    destinationLocationId: mapped.destinationLocationId || "",
    destinationLocationCode: mapped.destinationLocationCode || "",
    destinationLocationName: mapped.destinationLocationName || "",
    plannedQuantity: toStringValue(mapped.plannedQuantity, "1"),
    producedQuantity: toStringValue(mapped.producedQuantity, "0"),
    status: mapped.status,
    batchId: mapped.batchId || "",
    routingId: mapped.routingId || "",
    serialNumbers: mapped.serialNumbers || [],
    qcStatus: mapped.qcStatus || "PENDING",
    qcInspectorId: mapped.qcInspectorId || "",
    qcPassedQuantity: toStringValue(mapped.qcPassedQuantity, "0"),
    qcRejectedQuantity: toStringValue(mapped.qcRejectedQuantity, "0"),
    qcNotes: mapped.qcNotes || "",
  };
}

export function buildManufacturingOrderPayload(
  formData: ManufacturingOrderFormData,
): ManufacturingOrderPayload {
  const orderNo = (formData.orderNo || "").trim() || generateManufacturingOrderNo();
  const orderDate = requireText(formData.orderDate, "Order Date");
  const finishedGoodId = requireNumericId(formData.finishedGoodId, "Finished Good");
  const bomId = requireNumericId(formData.bomId, "Bill of Materials");
  const productionWarehouseId = requireNumericId(
    formData.productionWarehouseId,
    "Production Warehouse",
  );
  const plannedQuantity = requirePositiveNumber(formData.plannedQuantity, "Planned Quantity");
  const producedQuantity = requireNonNegativeNumber(
    formData.producedQuantity,
    "Produced Quantity",
  );
  const routingId = formData.routingId ? Number(formData.routingId) : undefined;
  const qcInspectorId = formData.qcInspectorId ? Number(formData.qcInspectorId) : null;
  const sourceLocationId =
    formData.sourceLocationId && Number(formData.sourceLocationId) > 0
      ? Number(formData.sourceLocationId)
      : null;
  const destinationLocationId =
    formData.destinationLocationId && Number(formData.destinationLocationId) > 0
      ? Number(formData.destinationLocationId)
      : null;

  return {
    orderNo,
    orderDate,
    finishedGoodId,
    bomId,
    productionWarehouseId,
    sourceLocationId,
    destinationLocationId,
    plannedQuantity,
    producedQuantity,
    status: normalizeStatus(formData.status),
    ...(routingId && !isNaN(routingId) ? { routingId } : {}),
    qcStatus: normalizeQcStatus(formData.qcStatus),
    qcInspectorId: qcInspectorId && !isNaN(qcInspectorId) ? qcInspectorId : null,
    qcPassedQuantity: toNumberValue(formData.qcPassedQuantity, 0),
    qcRejectedQuantity: toNumberValue(formData.qcRejectedQuantity, 0),
    qcNotes: (formData.qcNotes || "").trim(),
  };
}

function isMissingEntityName(name: string, id: string, entityPrefix: string) {
  const normalizedName = name.trim().toLowerCase();
  const normalizedId = id.trim().toLowerCase();

  return (
    !normalizedName ||
    normalizedName === normalizedId ||
    normalizedName === `${entityPrefix.toLowerCase()} #${normalizedId}`
  );
}

function isGenericBomLabel(label: string, id: string) {
  const normalizedLabel = label.trim().toLowerCase();
  const normalizedId = id.trim().toLowerCase();

  return (
    !normalizedLabel ||
    normalizedLabel === normalizedId ||
    normalizedLabel === `bom #${normalizedId}` ||
    normalizedLabel === `bom ${normalizedId}` ||
    normalizedLabel === `bom id ${normalizedId}`
  );
}

function enrichManufacturingOrderRecord(
  record: ManufacturingOrderRecord,
  boms: Awaited<ReturnType<typeof fetchBillOfMaterials>>["data"],
  warehouses: Awaited<ReturnType<typeof fetchWarehouses>>["data"],
): ManufacturingOrderRecord {
  const bom = boms.find((item) => String(item.id) === String(record.bomId));
  const warehouse = warehouses.find(
    (item) => String(item.id) === String(record.productionWarehouseId),
  );

  return {
    ...record,
    finishedGoodName:
      bom && isMissingEntityName(record.finishedGoodName, record.finishedGoodId, "Product")
        ? bom.finishedGoodName || bom.finishedGoodSku || ""
        : record.finishedGoodName,
    finishedGoodSku:
      record.finishedGoodSku || bom?.finishedGoodSku || "",
    bomLabel:
      bom && isGenericBomLabel(record.bomLabel, record.bomId)
        ? bom.displayName
        : record.bomLabel,
    bomCode:
      record.bomCode || bom?.bomCode || (bom ? `BOM ID ${bom.id}` : ""),
    productionWarehouseName:
      warehouse &&
      isMissingEntityName(
        record.productionWarehouseName,
        record.productionWarehouseId,
        "Warehouse",
      )
        ? warehouse.name || warehouse.code || ""
        : record.productionWarehouseName,
    productionWarehouseCode:
      record.productionWarehouseCode || warehouse?.code || "",
  };
}

async function fetchManufacturingOrderDisplayMasterData() {
  try {
    const [bomResult, warehouseResult] = await Promise.all([
      fetchBillOfMaterials({ page: 1, limit: MASTER_DATA_LIMIT }),
      fetchWarehouses({ page: 1, limit: MASTER_DATA_LIMIT }),
    ]);

    return {
      boms: bomResult.data,
      warehouses: warehouseResult.data,
    };
  } catch (error) {
    throw new Error(
      error instanceof Error
        ? `Failed to resolve BOM, Product, or Warehouse names: ${error.message}`
        : "Failed to resolve BOM, Product, or Warehouse names.",
    );
  }
}

export async function fetchManufacturingOrders(
  params: FetchManufacturingOrderParams = {},
): Promise<ManufacturingOrderListResponse> {
  const [result, masterData] = await Promise.all([
    api.get((params.search ?? "").trim() ? `${BASE_PATH}/search` : BASE_PATH, {
      params: {
        page: Math.max(0, (params.page ?? 1) - 1),
        size: params.limit ?? 10,
        limit: params.limit ?? 10,
        ...((params.search ?? "").trim() ? { q: (params.search ?? "").trim() } : {}),
      },
    }),
    fetchManufacturingOrderDisplayMasterData(),
  ]);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch Manufacturing Orders"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data
      .map(mapManufacturingOrderRecord)
      .map((record) =>
        enrichManufacturingOrderRecord(
          record,
          masterData.boms,
          masterData.warehouses,
        ),
      ),
    total: response.total,
  };
}

export async function getManufacturingOrderRecordById(
  id: string | number,
): Promise<ManufacturingOrderRecord> {
  const [result, masterData] = await Promise.all([
    api.get(`${BASE_PATH}/${id}`),
    fetchManufacturingOrderDisplayMasterData(),
  ]);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch Manufacturing Order"));
  }

  return enrichManufacturingOrderRecord(
    mapManufacturingOrderRecord(result.data),
    masterData.boms,
    masterData.warehouses,
  );
}

export async function getManufacturingOrderById(
  id: string | number,
): Promise<ManufacturingOrderFormData> {
  const record = await getManufacturingOrderRecordById(id);
  return mapManufacturingOrderToFormData(record);
}

export async function createManufacturingOrder(payload: ManufacturingOrderPayload) {
  const result = await api.post(BASE_PATH, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create Manufacturing Order"));
  }

  return result.data;
}

export async function updateManufacturingOrder(
  id: string | number,
  payload: ManufacturingOrderPayload,
) {
  const result = await api.put(`${BASE_PATH}/${id}`, payload);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update Manufacturing Order"));
  }

  return result.data;
}

export async function deleteManufacturingOrder(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete Manufacturing Order"));
  }

  return result.data;
}

export async function fetchManufacturingOrderDependencies(): Promise<ManufacturingOrderDependencies> {
  const [finishedGoods, bomResult, warehouses, locations, routings] = await Promise.all([
    fetchFinishedGoodOptions(),
    fetchBillOfMaterials({ page: 1, limit: MASTER_DATA_LIMIT }),
    fetchWarehouseOptions(),
    fetchLocationOptions().catch(() => []),
    fetchRoutingOptions(),
  ]);

  const boms: ManufacturingBomOption[] = bomResult.data.map((bom) => ({
    value: String(bom.id),
    label: bom.displayName,
    meta: [
      bom.bomCode || `BOM ID ${bom.id}`,
      bom.finishedGoodSku,
      bom.active ? "Active" : "Inactive",
    ]
      .filter(Boolean)
      .join(" · "),
    bomCode: bom.bomCode || `BOM ID ${bom.id}`,
    finishedGoodId: bom.finishedGoodId,
    finishedGoodName: bom.finishedGoodName,
    finishedGoodSku: bom.finishedGoodSku,
  }));

  return { finishedGoods, boms, warehouses, locations, routings };
}
