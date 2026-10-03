import { ServiceOrderRecord, ServiceOrderFormData } from "@/types/service-crm/service-order";
import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/proxy/api/v1/crm/service/service-orders";
const API_BASE_PATH = "/api/v1/crm/service/service-orders";

export async function searchServiceOrders(
  params: DedicatedSearchParams = {},
): Promise<{ data: ServiceOrderRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    API_BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch service orders");
  }

  const payload = result.data as
    | { content?: ServiceOrderRecord[]; data?: ServiceOrderRecord[]; totalElements?: number }
    | ServiceOrderRecord[];
  const data = Array.isArray(payload)
    ? payload
    : payload?.content || payload?.data || [];

  return {
    data,
    total: Array.isArray(payload)
      ? payload.length
      : payload?.totalElements ?? data.length,
  };
}

export async function fetchServiceOrders(serviceOrderId?: string): Promise<ServiceOrderRecord[]> {
  const url = serviceOrderId ? `${BASE_PATH}?serviceOrderId=${serviceOrderId}` : BASE_PATH;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch service orders");
  }
  return response.json();
}

export async function getServiceOrderById(id: string): Promise<ServiceOrderRecord> {
  const response = await fetch(`${BASE_PATH}/${id}`);
  if (!response.ok) {
    throw new Error("Failed to fetch service order details");
  }
  return response.json();
}

export async function createServiceOrder(data: ServiceOrderFormData): Promise<ServiceOrderRecord> {
  const response = await fetch(BASE_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to create service order");
  }
  return response.json();
}

export async function updateServiceOrder(id: string, data: ServiceOrderFormData): Promise<ServiceOrderRecord> {
  const response = await fetch(`${BASE_PATH}/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to update service order");
  }
  return response.json();
}

export async function deleteServiceOrder(id: string): Promise<void> {
  const response = await fetch(`${BASE_PATH}/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("Failed to delete service order");
  }
}

export async function fetchServiceOrderOptions(): Promise<{ value: string; label: string }[]> {
  const records = await fetchServiceOrders();
  return records.map((record) => ({
    value: String(record.id),
    label: record.orderNumber || `Order #${record.id}`,
  }));
}
