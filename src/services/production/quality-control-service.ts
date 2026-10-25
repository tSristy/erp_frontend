import { api } from "@/utils/api.service";
import { fetchManufacturingOrders } from "@/services/production/manufacturing-order-service";
import type { ManufacturingQcStatus } from "@/types/production/manufacturing-order";
import type {
  QualityInspectionDependencies,
  QualityInspectionFormData,
  QualityInspectionListResponse,
  QualityInspectionPayload,
  QualityInspectionRecord,
} from "@/types/production/quality-control";

const BASE_PATH = "/api/v1/production/quality-inspections";
const LOCAL_STORAGE_KEY = "erp_manufacturing_quality_inspections_v1";

type UnknownRecord = Record<string, unknown>;

const VALID_QC_STATUSES: ManufacturingQcStatus[] = [
  "PENDING",
  "PASSED",
  "PARTIALLY_PASSED",
  "FAILED",
];

function currentLocalDate() {
  const now = new Date();
  const timezoneOffset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - timezoneOffset).toISOString().slice(0, 10);
}

export function createEmptyQualityInspectionFormData(): QualityInspectionFormData {
  return {
    inspectionNo: "",
    inspectionDate: currentLocalDate(),
    manufacturingOrderId: "",
    inspectorId: "",
    inspectedQuantity: "0",
    passedQuantity: "0",
    rejectedQuantity: "0",
    reworkQuantity: "0",
    status: "PENDING",
    defectReason: "",
    remarks: "",
  };
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function toNumberValue(value: unknown, fallback = 0) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
}

function normalizeQcStatus(value: unknown): ManufacturingQcStatus {
  const normalized = toStringValue(value, "PENDING").trim().toUpperCase();
  return VALID_QC_STATUSES.includes(normalized as ManufacturingQcStatus)
    ? (normalized as ManufacturingQcStatus)
    : "PENDING";
}

function readLocalInspections(): QualityInspectionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(mapQualityInspectionRecord) : [];
  } catch {
    return [];
  }
}

function writeLocalInspections(records: QualityInspectionRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues
  }
}

export function mapQualityInspectionRecord(record: unknown): QualityInspectionRecord {
  const item = (record || {}) as UnknownRecord;
  return {
    id: (item.id as string | number) ?? `local-${Date.now()}`,
    inspectionNo: toStringValue(item.inspectionNo, "QC-0001"),
    inspectionDate: toStringValue(item.inspectionDate, currentLocalDate()).slice(0, 10),
    manufacturingOrderId: toStringValue(item.manufacturingOrderId),
    manufacturingOrderNo: toStringValue(item.manufacturingOrderNo),
    finishedGoodId: toStringValue(item.finishedGoodId),
    finishedGoodName: toStringValue(item.finishedGoodName),
    plannedQuantity:
      item.plannedQuantity === null || item.plannedQuantity === undefined
        ? null
        : toNumberValue(item.plannedQuantity, 0),
    inspectorId: toStringValue(item.inspectorId),
    inspectedQuantity: toNumberValue(item.inspectedQuantity, 0),
    passedQuantity: toNumberValue(item.passedQuantity, 0),
    rejectedQuantity: toNumberValue(item.rejectedQuantity, 0),
    reworkQuantity: toNumberValue(item.reworkQuantity, 0),
    status: normalizeQcStatus(item.status),
    defectReason: toStringValue(item.defectReason),
    remarks: toStringValue(item.remarks),
  };
}

export function mapQualityInspectionToFormData(
  record: QualityInspectionRecord,
): QualityInspectionFormData {
  return {
    id: record.id,
    inspectionNo: record.inspectionNo,
    inspectionDate: record.inspectionDate,
    manufacturingOrderId: record.manufacturingOrderId,
    manufacturingOrderNo: record.manufacturingOrderNo,
    finishedGoodId: record.finishedGoodId,
    finishedGoodName: record.finishedGoodName,
    plannedQuantity: toStringValue(record.plannedQuantity, "0"),
    inspectorId: record.inspectorId,
    inspectedQuantity: toStringValue(record.inspectedQuantity, "0"),
    passedQuantity: toStringValue(record.passedQuantity, "0"),
    rejectedQuantity: toStringValue(record.rejectedQuantity, "0"),
    reworkQuantity: toStringValue(record.reworkQuantity, "0"),
    status: record.status,
    defectReason: record.defectReason,
    remarks: record.remarks,
  };
}

export function buildQualityInspectionPayload(
  formData: QualityInspectionFormData,
): QualityInspectionPayload {
  const manufacturingOrderId = Number(formData.manufacturingOrderId);
  if (!Number.isInteger(manufacturingOrderId) || manufacturingOrderId <= 0) {
    throw new Error("Manufacturing Order is required.");
  }

  const inspectedQuantity = toNumberValue(formData.inspectedQuantity, 0);
  const passedQuantity = toNumberValue(formData.passedQuantity, 0);
  const rejectedQuantity = toNumberValue(formData.rejectedQuantity, 0);
  const reworkQuantity = toNumberValue(formData.reworkQuantity, 0);

  if (inspectedQuantity <= 0) {
    throw new Error("Inspected Quantity must be greater than zero.");
  }
  if (passedQuantity < 0 || rejectedQuantity < 0 || reworkQuantity < 0) {
    throw new Error("Passed, Rejected, and Rework quantities cannot be negative.");
  }
  if (passedQuantity + rejectedQuantity + reworkQuantity > inspectedQuantity) {
    throw new Error(
      "Sum of Passed, Rejected, and Rework quantities cannot exceed Inspected Quantity.",
    );
  }

  const inspectorId =
    formData.inspectorId && Number(formData.inspectorId) > 0
      ? Number(formData.inspectorId)
      : null;

  return {
    ...(formData.inspectionNo.trim() ? { inspectionNo: formData.inspectionNo.trim() } : {}),
    inspectionDate: formData.inspectionDate || currentLocalDate(),
    manufacturingOrderId,
    inspectorId,
    inspectedQuantity,
    passedQuantity,
    rejectedQuantity,
    reworkQuantity,
    status: normalizeQcStatus(formData.status),
    defectReason: formData.defectReason.trim(),
    remarks: formData.remarks.trim(),
  };
}

export async function fetchQualityInspections(params?: {
  manufacturingOrderId?: string | number;
}): Promise<QualityInspectionListResponse> {
  const result = await api.get(BASE_PATH, {
    params: params?.manufacturingOrderId
      ? { manufacturingOrderId: params.manufacturingOrderId }
      : undefined,
    silent: true,
  });

  const ordersResult = await fetchManufacturingOrders({ page: 1, limit: 500 }).catch(() => ({
    data: [],
    total: 0,
  }));
  const orderMap = new Map(ordersResult.data.map((o) => [String(o.id), o]));

  let records: QualityInspectionRecord[] = [];
  if (result.success) {
    const rawList = Array.isArray(result.data)
      ? result.data
      : ((result.data as { content?: unknown[] })?.content ?? []);
    records = rawList.map(mapQualityInspectionRecord);
    writeLocalInspections(records);
  } else {
    records = readLocalInspections();
    if (params?.manufacturingOrderId) {
      records = records.filter(
        (r) => String(r.manufacturingOrderId) === String(params.manufacturingOrderId),
      );
    }
  }

  const enriched = records.map((rec) => {
    const order = orderMap.get(String(rec.manufacturingOrderId));
    return {
      ...rec,
      manufacturingOrderNo: rec.manufacturingOrderNo || order?.orderNo || `MO #${rec.manufacturingOrderId}`,
      finishedGoodId: rec.finishedGoodId || order?.finishedGoodId || "",
      finishedGoodName: rec.finishedGoodName || order?.finishedGoodName || "",
      plannedQuantity: rec.plannedQuantity ?? order?.plannedQuantity ?? null,
    };
  });

  return {
    data: enriched,
    total: enriched.length,
  };
}

export async function getQualityInspectionById(
  id: string | number,
): Promise<QualityInspectionFormData> {
  const result = await api.get(`${BASE_PATH}/${id}`, { silent: true });
  if (result.success && result.data) {
    return mapQualityInspectionToFormData(mapQualityInspectionRecord(result.data));
  }

  const local = readLocalInspections().find((item) => String(item.id) === String(id));
  if (!local) {
    throw new Error("Quality Inspection record not found.");
  }
  return mapQualityInspectionToFormData(local);
}

export async function createQualityInspection(payload: QualityInspectionPayload) {
  const result = await api.post(BASE_PATH, payload, { silent: true });
  if (result.success && result.data) {
    return mapQualityInspectionRecord(result.data);
  }

  const current = readLocalInspections();
  const nextNo =
    payload.inspectionNo || `QC-${String(current.length + 1).padStart(4, "0")}`;
  const created = mapQualityInspectionRecord({
    ...payload,
    id: Date.now(),
    inspectionNo: nextNo,
  });
  writeLocalInspections([created, ...current]);
  return created;
}

export async function updateQualityInspection(
  id: string | number,
  payload: QualityInspectionPayload,
) {
  const result = await api.put(`${BASE_PATH}/${id}`, payload, { silent: true });
  if (result.success && result.data) {
    return mapQualityInspectionRecord(result.data);
  }

  const current = readLocalInspections();
  const updated = current.map((item) =>
    String(item.id) === String(id)
      ? mapQualityInspectionRecord({ ...item, ...payload, id })
      : item,
  );
  writeLocalInspections(updated);
  return updated.find((item) => String(item.id) === String(id))!;
}

export async function deleteQualityInspection(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`, { silent: true });
  if (!result.success) {
    const current = readLocalInspections().filter((item) => String(item.id) !== String(id));
    writeLocalInspections(current);
  }
}

export async function fetchQualityInspectionDependencies(): Promise<QualityInspectionDependencies> {
  const [ordersResult, employeesRes] = await Promise.all([
    fetchManufacturingOrders({ page: 1, limit: 500 }),
    api.get("/api/v1/hr/employees", { params: { size: 500 }, silent: true }),
  ]);

  const rawEmp = employeesRes.success
    ? (employeesRes.data as { content?: unknown[] })?.content ||
      (Array.isArray(employeesRes.data) ? employeesRes.data : [])
    : [];

  const inspectors = (rawEmp as UnknownRecord[]).map((emp) => ({
    value: String(emp.id),
    label:
      `${toStringValue(emp.firstName)} ${toStringValue(emp.lastName)}`.trim() ||
      toStringValue(emp.employeeCode) ||
      `Employee #${emp.id}`,
    meta: toStringValue(emp.employeeCode || emp.departmentName),
  }));

  const manufacturingOrders = ordersResult.data.map((order) => ({
    value: String(order.id),
    label: `${order.orderNo || `#${order.id}`} — ${order.finishedGoodName || "Finished Good"}`,
    meta: `Planned: ${order.plannedQuantity ?? 0} · Produced: ${order.producedQuantity ?? 0} · QC: ${order.qcStatus}`,
    orderNo: order.orderNo || `#${order.id}`,
    finishedGoodName: order.finishedGoodName || "",
    plannedQuantity: Number(order.plannedQuantity ?? 0),
    producedQuantity: Number(order.producedQuantity ?? 0),
    qcStatus: order.qcStatus || "PENDING",
  }));

  return {
    manufacturingOrders,
    inspectors,
  };
}
