import {
  buildStockTransferPayload,
  completeStockTransfer,
  createStockTransfer,
} from "@/services/inventory/stock-transfer-service";
import { fetchServicePartsRequisitions } from "@/services/service-crm/service-parts-requisition-service";
import { fetchServiceOrders } from "@/services/service-crm/service-order-service";
import type {
  TechnicianStockBalanceItem,
  TechnicianStockMovementFormData,
  TechnicianStockMovementRecord,
} from "@/types/service-crm/technician-stock";

const STORAGE_KEY = "erp_service_technician_stock_movements_v1";
const FIELD_WH_STORAGE_KEY = "erp_default_field_tech_warehouse_id";
const BACKEND_PATH = "/api/v1/crm/service/technician-stock-movements";

function readLocalMovements(): TechnicianStockMovementRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn("Failed to read technician stock movements from localStorage:", err);
    return [];
  }
}

function writeLocalMovements(records: TechnicianStockMovementRecord[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (err) {
    console.warn("Failed to write technician stock movements to localStorage:", err);
  }
}

export function getSavedFieldWarehouseId(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(FIELD_WH_STORAGE_KEY) || "";
}

export function setSavedFieldWarehouseId(warehouseId: string) {
  if (typeof window === "undefined") return;
  if (warehouseId) {
    window.localStorage.setItem(FIELD_WH_STORAGE_KEY, warehouseId);
  }
}

export function detectFieldTechnicianWarehouseId(
  warehouses: { value: string; label: string; meta?: string }[],
): string {
  const saved = getSavedFieldWarehouseId();
  if (saved && warehouses.some((w) => String(w.value) === String(saved))) {
    return saved;
  }

  const match = warehouses.find((w) =>
    /tech|field|service|transit|van|kit/i.test(`${w.label} ${w.meta || ""}`),
  );
  return match ? String(match.value) : "";
}

export async function fetchTechnicianStockMovements(): Promise<TechnicianStockMovementRecord[]> {
  const localRecords = readLocalMovements();

  if (typeof window !== "undefined") {
    try {
      const res = await fetch(`/api/proxy${BACKEND_PATH}`, {
        method: "GET",
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const json = await res.json();
        const payload = (json?.data ?? json) as
          | { content?: TechnicianStockMovementRecord[]; data?: TechnicianStockMovementRecord[] }
          | TechnicianStockMovementRecord[];
        const remoteRecords = Array.isArray(payload)
          ? payload
          : payload?.content || payload?.data || [];
        if (remoteRecords.length > 0) {
          const mergedMap = new Map<string, TechnicianStockMovementRecord>();
          for (const r of [...localRecords, ...remoteRecords]) {
            const dedupKey = String(r.movementNo || r.id);
            mergedMap.set(dedupKey, {
              ...r,
              id: String(r.id),
            });
          }
          return Array.from(mergedMap.values()).sort((a, b) =>
            String(b.movementDate || "").localeCompare(String(a.movementDate || "")),
          );
        }
      }
    } catch {
      // Backend endpoint not yet active or offline; fall back to local records
    }
  }

  return localRecords.sort((a, b) =>
    String(b.movementDate || "").localeCompare(String(a.movementDate || "")),
  );
}

export async function createTechnicianStockMovement(
  formData: TechnicianStockMovementFormData,
  lookupLabels?: {
    technicianName?: string;
    mainWarehouseName?: string;
    fieldWarehouseName?: string;
    productLabels?: Record<string, string>;
    variantLabels?: Record<string, string>;
  },
): Promise<TechnicianStockMovementRecord> {
  if (!formData.technicianId) {
    throw new Error("Technician (Employee) is required.");
  }
  if (!formData.mainWarehouseId) {
    throw new Error("Main Store Warehouse is required.");
  }
  if (!formData.fieldWarehouseId) {
    throw new Error("Field / Technician Warehouse is required.");
  }
  if (formData.mainWarehouseId === formData.fieldWarehouseId) {
    throw new Error("Main Store Warehouse and Field Technician Warehouse must be different.");
  }

  const validLines = formData.lines.filter(
    (line) => line.productId && Number(line.quantity) > 0,
  );
  if (validLines.length === 0) {
    throw new Error("Please add at least one spare part with a valid quantity.");
  }

  setSavedFieldWarehouseId(formData.fieldWarehouseId);

  const isIssue = formData.movementType === "KIT_ISSUE";
  const sourceWarehouse = isIssue ? formData.mainWarehouseId : formData.fieldWarehouseId;
  const destinationWarehouse = isIssue ? formData.fieldWarehouseId : formData.mainWarehouseId;
  const sourceLocation = isIssue ? (formData.mainLocationId || "") : (formData.fieldLocationId || "");
  const destinationLocation = isIssue ? (formData.fieldLocationId || "") : (formData.mainLocationId || "");
  const prefix = isIssue ? "TK-ISS" : "TK-RET";
  const movementNo = `${prefix}-${Date.now().toString().slice(-6)}`;

  // 1. Create & Complete real Inventory Stock Transfer (Approach 2B: Main Store <-> Field Technician Warehouse)
  const transferPayload = buildStockTransferPayload({
    transferNo: movementNo,
    transferDate: formData.movementDate,
    sourceWarehouse,
    destinationWarehouse,
    status: "COMPLETED",
    details: validLines.map((line, index) => {
      const qty = Number(line.quantity) || 0;
      const cost = Number(line.unitCost) || 0;
      return {
        id: index + 1,
        product: String(line.productId),
        sourceLocation,
        destinationLocation,
        quantity: String(qty),
        unitCost: String(cost),
        lineTotal: (qty * cost).toFixed(2),
      };
    }),
  });

  const createdTransfer = (await createStockTransfer(transferPayload)) as {
    id?: string | number;
    transferNo?: string;
    status?: string;
  } | null;

  const transferId = createdTransfer?.id;
  if (transferId && String(createdTransfer?.status || "").toUpperCase() !== "COMPLETED") {
    try {
      await completeStockTransfer(transferId);
    } catch (err) {
      console.warn("Stock transfer created; auto-complete returned:", err);
    }
  }

  const record: TechnicianStockMovementRecord = {
    id: `tech-mov-${Date.now()}`,
    movementNo: createdTransfer?.transferNo || movementNo,
    movementDate: formData.movementDate,
    movementType: formData.movementType,
    technicianId: formData.technicianId,
    technicianName: lookupLabels?.technicianName,
    mainWarehouseId: formData.mainWarehouseId,
    mainWarehouseName: lookupLabels?.mainWarehouseName,
    fieldWarehouseId: formData.fieldWarehouseId,
    fieldWarehouseName: lookupLabels?.fieldWarehouseName,
    stockTransferId: transferId ?? null,
    stockTransferNo: createdTransfer?.transferNo || movementNo,
    status: "COMPLETED",
    remarks: formData.remarks,
    lines: validLines.map((line, idx) => ({
      id: idx + 1,
      productId: line.productId,
      productName: lookupLabels?.productLabels?.[line.productId],
      variantId: line.variantId || null,
      variantLabel: line.variantId ? lookupLabels?.variantLabels?.[line.variantId] : undefined,
      quantity: Number(line.quantity) || 0,
      unitCost: Number(line.unitCost) || 0,
    })),
  };

  // Sync to backend endpoint (/api/v1/crm/service/technician-stock-movements)
  if (typeof window !== "undefined") {
    try {
      const backendPayload = {
        movementNo: record.movementNo,
        movementDate: record.movementDate,
        movementType: record.movementType,
        technicianId: Number(record.technicianId),
        technicianName: record.technicianName,
        mainWarehouseId: Number(record.mainWarehouseId),
        mainWarehouseName: record.mainWarehouseName,
        fieldWarehouseId: Number(record.fieldWarehouseId),
        fieldWarehouseName: record.fieldWarehouseName,
        stockTransferId:
          record.stockTransferId != null ? Number(record.stockTransferId) : null,
        stockTransferNo: record.stockTransferNo,
        status: record.status,
        remarks: record.remarks,
        lines: record.lines.map((line) => ({
          productId: Number(line.productId),
          productName: line.productName,
          variantId: line.variantId != null ? Number(line.variantId) : null,
          variantLabel: line.variantLabel,
          quantity: line.quantity,
          unitCost: line.unitCost ?? 0,
        })),
      };
      const res = await fetch(`/api/proxy${BACKEND_PATH}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(backendPayload),
      });
      if (res.ok) {
        const savedJson = await res.json();
        const savedData = savedJson?.data ?? savedJson;
        if (savedData?.id != null) {
          record.id = String(savedData.id);
        }
      }
    } catch {
      // Stock transfer is already persisted in Inventory; keep technician sub-ledger locally
    }
  }

  const existing = readLocalMovements().filter(
    (r) => r.movementNo !== record.movementNo,
  );
  writeLocalMovements([record, ...existing]);

  return record;
}

export async function calculateTechnicianStockBalances(options?: {
  employeeMap?: Record<string, string>;
  warehouseMap?: Record<string, string>;
  productMap?: Record<string, string>;
}): Promise<{
  balances: TechnicianStockBalanceItem[];
  movements: TechnicianStockMovementRecord[];
}> {
  const [movements, requisitionsResult, serviceOrdersResult] = await Promise.allSettled([
    fetchTechnicianStockMovements(),
    fetchServicePartsRequisitions(),
    fetchServiceOrders(),
  ]);

  const movementList = movements.status === "fulfilled" ? movements.value : [];
  const requisitions = requisitionsResult.status === "fulfilled" ? requisitionsResult.value : [];
  const serviceOrders = serviceOrdersResult.status === "fulfilled" ? serviceOrdersResult.value : [];

  const orderTechMap = new Map<string, string>();
  for (const order of serviceOrders) {
    if (order.id != null && order.assignedTechnicianId != null) {
      orderTechMap.set(String(order.id), String(order.assignedTechnicianId));
    }
  }

  const empMap = options?.employeeMap || {};
  const whMap = options?.warehouseMap || {};
  const prodMap = options?.productMap || {};

  const balanceMap = new Map<string, TechnicianStockBalanceItem>();

  const getOrCreateEntry = (params: {
    technicianId: string;
    technicianName?: string;
    fieldWarehouseId?: string;
    fieldWarehouseName?: string;
    productId: string;
    productName?: string;
    variantId?: string;
    variantLabel?: string;
  }) => {
    const techId = String(params.technicianId);
    const prodId = String(params.productId);
    const varId = String(params.variantId || "");
    const key = `${techId}::${prodId}::${varId}`;

    let entry = balanceMap.get(key);
    if (!entry) {
      const fWhId = String(params.fieldWarehouseId || getSavedFieldWarehouseId() || "");
      entry = {
        id: key,
        key,
        technicianId: techId,
        technicianName:
          params.technicianName || empMap[techId] || `Technician #${techId}`,
        fieldWarehouseId: fWhId,
        fieldWarehouseName:
          params.fieldWarehouseName || (fWhId ? whMap[fWhId] || `Warehouse #${fWhId}` : "Field Tech Warehouse"),
        productId: prodId,
        productName:
          params.productName || prodMap[prodId] || `Part #${prodId}`,
        variantId: varId,
        variantLabel: params.variantLabel || (varId ? `Variant #${varId}` : "Standard"),
        quantityIssuedToTech: 0,
        quantityReturnedToStore: 0,
        quantityConsumedOnJobs: 0,
        inHandQuantity: 0,
      };
      balanceMap.set(key, entry);
    } else {
      if (params.technicianName && entry.technicianName.startsWith("Technician #")) {
        entry.technicianName = params.technicianName;
      }
      if (params.productName && entry.productName.startsWith("Part #")) {
        entry.productName = params.productName;
      }
      if (params.variantLabel && entry.variantLabel.startsWith("Variant #")) {
        entry.variantLabel = params.variantLabel;
      }
      if (params.fieldWarehouseId && !entry.fieldWarehouseId) {
        entry.fieldWarehouseId = String(params.fieldWarehouseId);
        entry.fieldWarehouseName =
          params.fieldWarehouseName || whMap[entry.fieldWarehouseId] || entry.fieldWarehouseName;
      }
    }

    return entry;
  };

  // 1. Apply Kit Issues and Kit Returns
  for (const mov of movementList) {
    if (mov.status !== "COMPLETED") continue;
    for (const line of mov.lines || []) {
      const entry = getOrCreateEntry({
        technicianId: String(mov.technicianId),
        technicianName: mov.technicianName,
        fieldWarehouseId: String(mov.fieldWarehouseId),
        fieldWarehouseName: mov.fieldWarehouseName,
        productId: String(line.productId),
        productName: line.productName,
        variantId: line.variantId ? String(line.variantId) : "",
        variantLabel: line.variantLabel,
      });

      const qty = Number(line.quantity) || 0;
      if (mov.movementType === "KIT_ISSUE") {
        entry.quantityIssuedToTech += qty;
      } else if (mov.movementType === "KIT_RETURN") {
        entry.quantityReturnedToStore += qty;
      }
    }
  }

  // 2. Apply Service Parts Requisitions (Consumed on Service Orders)
  for (const req of requisitions) {
    const status = String(req.status || "").toUpperCase();
    if (status === "CANCELLED") continue;

    const orderId = String(req.serviceOrderId ?? req.serviceOrder?.id ?? "");
    const techId = String(
      req.requestedById ?? (orderId ? orderTechMap.get(orderId) : "") ?? "",
    );
    if (!techId) continue;

    const reqWhId = String(req.warehouseId ?? req.warehouse?.id ?? "");

    for (const detail of req.details || []) {
      const issuedQty = Number(detail.quantityIssued || 0);
      if (issuedQty <= 0) continue;
      if (!detail.productId) continue;

      const entry = getOrCreateEntry({
        technicianId: techId,
        fieldWarehouseId: reqWhId,
        fieldWarehouseName: req.warehouse?.name,
        productId: String(detail.productId),
        variantId: detail.variantId ? String(detail.variantId) : "",
        variantLabel: detail.variantSku || undefined,
      });

      entry.quantityConsumedOnJobs += issuedQty;
    }
  }

  // 3. Calculate net In-Hand Quantity
  const balances = Array.from(balanceMap.values()).map((item) => ({
    ...item,
    inHandQuantity:
      item.quantityIssuedToTech -
      item.quantityReturnedToStore -
      item.quantityConsumedOnJobs,
  }));

  return {
    balances,
    movements: movementList,
  };
}
