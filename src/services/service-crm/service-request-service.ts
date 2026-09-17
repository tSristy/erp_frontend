import { api } from "@/utils/api.service";
import type { ServiceRequestFormData, ServiceRequestRecord } from "@/types/service-crm/service-request";

const BASE_PATH = "/api/v1/crm/service/service-requests";

function normalizeList(data: unknown): ServiceRequestRecord[] {
  const payload = data as { content?: ServiceRequestRecord[]; data?: ServiceRequestRecord[] } | ServiceRequestRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchServiceRequests(): Promise<ServiceRequestRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch service requests");
  return normalizeList(result.data);
}

export async function getServiceRequestById(id: string | number): Promise<ServiceRequestRecord> {
  const records = await fetchServiceRequests();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Service request not found in the current API response");
  return record;
}

export async function fetchServiceRequestOptions(): Promise<{ value: string; label: string }[]> {
  const requests = await fetchServiceRequests();
  return requests.map((request) => ({
    value: String(request.id),
    label: `${request.requestNumber || `SR-${request.id}`} - Status: ${request.status}`,
  }));
}

export async function createServiceRequest(data: ServiceRequestFormData): Promise<ServiceRequestRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create service request");
  return result.data;
}

export async function updateServiceRequest(id: string | number, data: ServiceRequestFormData): Promise<ServiceRequestRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update service request");
  return result.data;
}
