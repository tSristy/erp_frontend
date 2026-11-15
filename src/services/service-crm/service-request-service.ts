import { api } from "@/utils/api.service";
import type { ServiceRequestFormData, ServiceRequestRecord } from "@/types/service-crm/service-request";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/service/service-requests";

function normalizeList(data: unknown): ServiceRequestRecord[] {
  const payload = data as { content?: ServiceRequestRecord[]; data?: ServiceRequestRecord[] } | ServiceRequestRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchServiceRequests(
  params: DedicatedSearchParams = {},
): Promise<{ data: ServiceRequestRecord[]; total: number }> {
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
    throw new Error(result.message || "Failed to fetch service requests");
  }

  let data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  if (searchParam) {
    const term = searchParam.toLowerCase();
    data = data.filter((item) => {
      const reqNo = String(item.requestNumber || "").toLowerCase();
      const desc = String(item.issueDescription || "").toLowerCase();
      const notes = String(item.resolutionNotes || "").toLowerCase();
      const cust = String(item.customer?.name || item.customerName || item.customerId || "").toLowerCase();
      const prod = String(item.product?.name || item.productName || item.productId || "").toLowerCase();
      const variant = String(item.variantSku || item.variant?.sku || item.variantId || "").toLowerCase();
      const reg = String(item.registeredProduct?.serialNumber || item.registeredProduct?.productName || item.registeredProductId || "").toLowerCase();
      const status = String(item.status || "").toLowerCase();
      const priority = String(item.priority || "").toLowerCase();

      return (
        reqNo.includes(term) ||
        desc.includes(term) ||
        notes.includes(term) ||
        cust.includes(term) ||
        prod.includes(term) ||
        variant.includes(term) ||
        reg.includes(term) ||
        status.includes(term) ||
        priority.includes(term)
      );
    });
  }

  return {
    data,
    total: searchParam ? data.length : (payload?.totalElements ?? payload?.total ?? data.length),
  };
}

export async function fetchServiceRequests(): Promise<ServiceRequestRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch service requests");
  return normalizeList(result.data);
}

export async function getServiceRequestById(id: string | number): Promise<ServiceRequestRecord> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (result.success && result.data) {
    return result.data as ServiceRequestRecord;
  }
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

// Conventional DELETE /{id} route inferred from existing PUT /{id}.
// Verify method support with the backend before marking Delete as PASS.
export async function deleteServiceRequest(id: string | number): Promise<void> {
  const result = await api.delete(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
  );

  if (!result.success) {
    throw new Error(
      `HTTP ${result.status ?? "unknown"}: ${result.message || "Failed to delete service request"}`,
    );
  }
}

export async function generateServiceRequestBill(
  id: string | number,
): Promise<{ id: number; invoiceNo: string }> {
  const result = await api.post(
    `${BASE_PATH}/${encodeURIComponent(String(id))}/generate-bill`,
    {},
  );
  if (!result.success) {
    throw new Error(result.message || "Failed to generate customer bill for service request");
  }
  return result.data;
}
