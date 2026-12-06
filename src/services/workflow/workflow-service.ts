import { api } from "@/utils/api.service";

export interface WorkflowRuleFormData {
  id?: number | string;
  stepId?: number | string;
  fieldName: string;
  operator: string;
  value1: string;
  value2?: string;
  priority: number;
}

export interface WorkflowStepFormData {
  id?: number | string;
  stepNo: number;
  name: string;
  approvalType: string;
  roleId?: number | string | null;
  roleName?: string | null;
  userId?: number | string | null;
  userName?: string | null;
  mandatory: boolean;
  parallelApproval: boolean;
  escalationHours?: number;
  finalStep: boolean;
}

export interface WorkflowDefinitionFormData {
  id?: number | string;
  code: string;
  name: string;
  module: string;
  entityName: string;
  active: boolean;
  version: number;
  parallelAllowed: boolean;
  autoApprove: boolean;
  allowReject: boolean;
  allowSendBack: boolean;
  steps: WorkflowStepFormData[];
  rules: WorkflowRuleFormData[];
}

export interface WorkflowHistoryItem {
  stepNo: number;
  userId?: number;
  username?: string;
  action: string;
  remarks?: string;
  actionTime?: string;
}

export interface WorkflowTaskData {
  id: number;
  instanceId: number;
  entityId?: number;
  documentNo: string;
  entityName: string;
  workflowCode?: string;
  workflowName?: string;
  startedAt: string;
  stepName: string;
  stepNo: number;
  status: string;
  remarks: string;
  actionAt: string;
  allowReject?: boolean;
  allowSendBack?: boolean;
  history?: WorkflowHistoryItem[];
}

export interface WorkflowDocumentLineItem {
  id: string | number;
  productLabel: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  vatTotal?: number;
  discountTotal?: number;
  lineTotal: number;
}

export interface WorkflowDocumentPreview {
  entityName: string;
  entityId: number;
  documentNo: string;
  documentDate?: string;
  expectedDate?: string;
  status?: string;
  partnerLabel: string;
  partnerName: string;
  warehouseName?: string;
  currency?: string;
  subTotal?: number;
  discountAmount?: number;
  taxAmount?: number;
  totalAmount: number;
  remarks?: string;
  lines: WorkflowDocumentLineItem[];
}

const CONFIG_BASE_PATH = "/api/v1/workflow/definitions";
const EXEC_BASE_PATH = "/api/v1/workflow/actions";

// Config APIs
export const fetchWorkflowDefinitions = async (): Promise<WorkflowDefinitionFormData[]> => {
  const result = await api.get(CONFIG_BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch workflow definitions");
  return result.data || [];
};

export const fetchWorkflowDefinition = async (id: string | number): Promise<WorkflowDefinitionFormData> => {
  const result = await api.get(`${CONFIG_BASE_PATH}/${id}`);
  if (!result.success) throw new Error(result.message || "Failed to fetch workflow definition");
  return result.data;
};

export const createWorkflowDefinition = async (data: WorkflowDefinitionFormData): Promise<WorkflowDefinitionFormData> => {
  const result = await api.post(CONFIG_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create workflow definition");
  return result.data;
};

export const updateWorkflowDefinition = async (id: string | number, data: WorkflowDefinitionFormData): Promise<WorkflowDefinitionFormData> => {
  const result = await api.put(`${CONFIG_BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update workflow definition");
  return result.data;
};

export const deleteWorkflowDefinition = async (id: string | number): Promise<void> => {
  const result = await api.delete(`${CONFIG_BASE_PATH}/${id}`);
  if (!result.success) throw new Error(result.message || "Failed to delete workflow definition");
};

// Execution APIs
export const fetchMyTasks = async (): Promise<WorkflowTaskData[]> => {
  const result = await api.get(`${EXEC_BASE_PATH}/my-tasks`);
  if (!result.success) throw new Error(result.message || "Failed to fetch tasks");
  return result.data || [];
};

export const approveTask = async (taskId: number | string, remarks: string): Promise<void> => {
  const result = await api.post(`${EXEC_BASE_PATH}/approve`, { taskId, remarks });
  if (!result.success) throw new Error(result.message || "Failed to approve task");
};

export const rejectTask = async (taskId: number | string, remarks: string): Promise<void> => {
  const result = await api.post(`${EXEC_BASE_PATH}/reject`, { taskId, remarks });
  if (!result.success) throw new Error(result.message || "Failed to reject task");
};

export const sendBackTask = async (taskId: number | string, remarks: string): Promise<void> => {
  const result = await api.post(`${EXEC_BASE_PATH}/send-back`, { taskId, remarks });
  if (!result.success) throw new Error(result.message || "Failed to send back task");
};

export function getWorkflowDocumentViewUrl(entityName?: string, entityId?: number | string | null): string | null {
  if (!entityName || !entityId) return null;
  const normalized = entityName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const encodedId = encodeURIComponent(String(entityId));

  switch (normalized) {
    case "purchaseorder":
      return `/inventory/purchaseorder/${encodedId}?mode=view`;
    case "salesorder":
      return `/sales/salesorder/${encodedId}?mode=view`;
    case "salesquotation":
      return `/sales/salesquotation/${encodedId}?mode=view`;
    case "salesinvoice":
      return `/sales/salesinvoice/${encodedId}?mode=view`;
    case "purchaseinvoice":
      return `/inventory/purchase-invoice/${encodedId}?mode=view`;
    default:
      return null;
  }
}

function readNamedEntity(value: unknown, fallback = "—"): string {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return String(obj.name ?? obj.code ?? obj.title ?? obj.id ?? fallback);
  }
  return String(value);
}

export async function fetchWorkflowDocumentPreview(
  entityName: string,
  entityId?: number | null,
  documentNo?: string | null,
): Promise<WorkflowDocumentPreview | null> {
  const normalized = entityName.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

  if (normalized === "purchaseorder") {
    let raw: Record<string, any> | null = null;
    if (entityId) {
      const result = await api.get(`/api/v1/inventory/purchase-orders/${encodeURIComponent(String(entityId))}`);
      if (result.success && result.data) {
        raw = result.data as Record<string, any>;
      }
    }
    if (!raw && documentNo) {
      const searchRes = await api.get("/api/v1/inventory/purchase-orders/search", {
        params: { q: documentNo, page: 0, size: 20 },
      });
      if (searchRes.success && searchRes.data) {
        const list = Array.isArray(searchRes.data)
          ? searchRes.data
          : Array.isArray(searchRes.data.content)
            ? searchRes.data.content
            : [];
        const match = list.find(
          (item: any) => String(item?.poNo || "").trim().toLowerCase() === documentNo.trim().toLowerCase(),
        );
        if (match?.id) {
          const detailRes = await api.get(`/api/v1/inventory/purchase-orders/${encodeURIComponent(String(match.id))}`);
          raw = (detailRes.success && detailRes.data ? detailRes.data : match) as Record<string, any>;
        } else if (match) {
          raw = match as Record<string, any>;
        }
      }
    }
    if (!raw) {
      throw new Error("Unable to load Purchase Order details.");
    }
    const resolvedId = Number(raw.id ?? entityId ?? 0);
    const rawDetails = Array.isArray(raw.details) ? raw.details : [];
    const lines: WorkflowDocumentLineItem[] = rawDetails.map((d: any, idx: number) => {
      const qty = Number(d.orderedQty ?? d.quantity ?? 0);
      const unitPrice = Number(d.unitPrice ?? 0);
      const lineTotal = Number(d.totalPrice ?? d.lineTotal ?? qty * unitPrice);
      const prodObj = typeof d.product === "object" && d.product ? d.product : null;
      return {
        id: d.id ?? idx,
        productLabel: prodObj?.name || d.productName || (d.product ? `Product #${d.product}` : "—"),
        sku: prodObj?.sku || d.productSku || undefined,
        quantity: qty,
        unitPrice,
        lineTotal,
      };
    });
    const computedSubTotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    return {
      entityName,
      entityId: resolvedId,
      documentNo: String(raw.poNo || documentNo || `PO #${resolvedId}`),
      documentDate: raw.poDate ? String(raw.poDate) : undefined,
      expectedDate: raw.expectedDeliveryDate ? String(raw.expectedDeliveryDate) : undefined,
      status: raw.status ? String(raw.status) : undefined,
      partnerLabel: "Vendor",
      partnerName: readNamedEntity(raw.vendor ?? raw.vendorName),
      warehouseName: raw.warehouse ? readNamedEntity(raw.warehouse) : undefined,
      currency: raw.currency ? String(raw.currency) : "BDT",
      subTotal: computedSubTotal,
      discountAmount: Number(raw.discountAmount ?? 0),
      taxAmount: Number(raw.taxAmount ?? 0),
      totalAmount: Number(raw.totalAmount ?? computedSubTotal),
      remarks: raw.remarks ? String(raw.remarks) : undefined,
      lines,
    };
  }

  if (normalized === "salesorder") {
    let raw: Record<string, any> | null = null;
    if (entityId) {
      const result = await api.get(`/api/v1/sales/orders/${encodeURIComponent(String(entityId))}`);
      if (result.success && result.data) {
        raw = result.data as Record<string, any>;
      }
    }
    if (!raw && documentNo) {
      const searchRes = await api.get("/api/v1/sales/orders", {
        params: { search: documentNo, page: 1, limit: 20 },
      });
      if (searchRes.success && searchRes.data) {
        const list = Array.isArray(searchRes.data)
          ? searchRes.data
          : Array.isArray(searchRes.data.content)
            ? searchRes.data.content
            : Array.isArray(searchRes.data.data)
              ? searchRes.data.data
              : [];
        const match = list.find(
          (item: any) => String(item?.orderNo || "").trim().toLowerCase() === documentNo.trim().toLowerCase(),
        );
        if (match?.id) {
          const detailRes = await api.get(`/api/v1/sales/orders/${encodeURIComponent(String(match.id))}`);
          raw = (detailRes.success && detailRes.data ? detailRes.data : match) as Record<string, any>;
        } else if (match) {
          raw = match as Record<string, any>;
        }
      }
    }
    if (!raw) {
      throw new Error("Unable to load Sales Order details.");
    }
    const resolvedId = Number(raw.id ?? entityId ?? 0);
    const rawDetails = Array.isArray(raw.details) ? raw.details : [];
    const lines: WorkflowDocumentLineItem[] = rawDetails.map((d: any, idx: number) => {
      const qty = Number(d.quantity ?? 0);
      const unitPrice = Number(d.unitPrice ?? 0);
      const lineTotal = Number(d.lineTotal ?? qty * unitPrice);
      const prodObj = typeof d.product === "object" && d.product ? d.product : null;
      return {
        id: d.id ?? idx,
        productLabel: prodObj?.name || d.productName || d.description || (d.productId ? `Product #${d.productId}` : "—"),
        sku: prodObj?.sku || d.productSku || undefined,
        quantity: qty,
        unitPrice,
        vatRate: d.vatRate !== undefined ? Number(d.vatRate) : undefined,
        vatTotal: d.vatTotal !== undefined ? Number(d.vatTotal) : undefined,
        discountTotal: d.discountTotal !== undefined ? Number(d.discountTotal) : undefined,
        lineTotal,
      };
    });
    return {
      entityName,
      entityId: resolvedId,
      documentNo: String(raw.orderNo || documentNo || `SO #${resolvedId}`),
      documentDate: raw.orderDate ? String(raw.orderDate) : undefined,
      status: raw.status ? String(raw.status) : undefined,
      partnerLabel: "Customer",
      partnerName: readNamedEntity(raw.customer ?? raw.customerName),
      warehouseName: raw.warehouse || raw.warehouseName ? readNamedEntity(raw.warehouse ?? raw.warehouseName) : undefined,
      currency: "BDT",
      subTotal: Number(raw.subTotal ?? lines.reduce((sum, l) => sum + l.lineTotal, 0)),
      discountAmount: Number(raw.discountTotal ?? 0),
      taxAmount: Number(raw.vatTotal ?? 0),
      totalAmount: Number(raw.totalAmount ?? 0),
      remarks: raw.remarks ? String(raw.remarks) : undefined,
      lines,
    };
  }

  return null;
}
