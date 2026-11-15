import { ServiceOrderRecord, ServiceOrderFormData } from "@/types/service-crm/service-order";
import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/service/service-orders";

function normalizeList(data: unknown): ServiceOrderRecord[] {
  const payload = data as
    | { content?: ServiceOrderRecord[]; data?: ServiceOrderRecord[] }
    | ServiceOrderRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchServiceOrders(
  params: DedicatedSearchParams = {},
): Promise<{ data: ServiceOrderRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const searchParam = String(params.search ?? params.query ?? "").trim();
  const queryParams = {
    ...request.params,
    ...(searchParam ? { q: searchParam, query: searchParam, search: searchParam } : {}),
  };
  const result = await api.get(request.endpoint, { params: queryParams });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch service orders");
  }

  let data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  if (searchParam) {
    const term = searchParam.toLowerCase();
    data = data.filter((item) => {
      const orderNo = String(item.orderNumber || "").toLowerCase();
      const id = String(item.id || "").toLowerCase();
      const reqId = String(item.serviceRequestId || item.serviceOrderId || "").toLowerCase();
      const reqNo = String(item.serviceRequestNumber || "").toLowerCase();
      const status = String(item.status || "").toLowerCase();
      const qcStatus = String(item.qcStatus || "").toLowerCase();
      const techNotes = String(item.technicianNotes || "").toLowerCase();
      const qcNotes = String(item.qcNotes || "").toLowerCase();
      const techId = String(item.assignedTechnicianId || "").toLowerCase();
      const qcId = String(item.qcInspectorId || "").toLowerCase();

      return (
        orderNo.includes(term) ||
        id.includes(term) ||
        reqId.includes(term) ||
        reqNo.includes(term) ||
        status.includes(term) ||
        qcStatus.includes(term) ||
        techNotes.includes(term) ||
        qcNotes.includes(term) ||
        techId.includes(term) ||
        qcId.includes(term)
      );
    });
  }

  return {
    data,
    total: payload?.totalElements ?? payload?.total ?? data.length,
  };
}

export async function fetchServiceOrders(serviceRequestId?: string | number): Promise<ServiceOrderRecord[]> {
  const endpoint = serviceRequestId ? `${BASE_PATH}?serviceRequestId=${serviceRequestId}` : BASE_PATH;
  const result = await api.get(endpoint);
  if (!result.success) {
    throw new Error(result.message || "Failed to fetch service orders");
  }
  return normalizeList(result.data);
}

export async function getServiceOrderById(id: string | number): Promise<ServiceOrderRecord> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (result.success && result.data) {
    return result.data as ServiceOrderRecord;
  }
  const records = await fetchServiceOrders();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Service order not found in the current API response");
  return record;
}

export async function createServiceOrder(data: ServiceOrderFormData): Promise<ServiceOrderRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || "Failed to create service order");
  }
  return result.data;
}

export async function updateServiceOrder(id: string | number, data: ServiceOrderFormData): Promise<ServiceOrderRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) {
    throw new Error(result.message || "Failed to update service order");
  }
  return result.data;
}

export async function deleteServiceOrder(id: string | number): Promise<void> {
  const result = await api.delete(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (!result.success) {
    throw new Error(result.message || "Failed to delete service order");
  }
}

export async function fetchServiceOrderOptions(): Promise<{ value: string; label: string }[]> {
  const records = await fetchServiceOrders();
  return records.map((record) => ({
    value: String(record.id),
    label: record.orderNumber || `Order #${record.id}`,
  }));
}

export async function generateServiceOrderBill(
  id: string | number,
): Promise<{ id: number; invoiceNo: string }> {
  const result = await api.post(
    `${BASE_PATH}/${encodeURIComponent(String(id))}/generate-bill`,
    {},
  );
  if (!result.success) {
    throw new Error(result.message || "Failed to generate customer bill for service order");
  }
  return result.data;
}
