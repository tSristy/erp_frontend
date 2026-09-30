import { ServiceOrderRecord, ServiceOrderFormData } from "@/types/service-crm/service-order";

const BASE_PATH = "/api/proxy/api/v1/crm/service/service-orders";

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
