import { api } from "@/utils/api.service";
import type {
  MaintenanceScheduleFormData,
  MaintenanceScheduleRecord,
} from "@/types/service-crm/maintenance-schedule";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/service/maintenance-schedules";

function normalizeList(data: unknown): MaintenanceScheduleRecord[] {
  const payload = data as
    | { content?: MaintenanceScheduleRecord[]; data?: MaintenanceScheduleRecord[] }
    | MaintenanceScheduleRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchMaintenanceSchedules(
  params: DedicatedSearchParams = {},
): Promise<{ data: MaintenanceScheduleRecord[]; total: number }> {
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
  let result = await api.get(request.endpoint, { params: queryParams });

  if (!result.success && request.endpoint !== BASE_PATH) {
    result = await api.get(BASE_PATH);
  }

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch maintenance schedules");
  }

  let data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  if (searchParam) {
    const term = searchParam.toLowerCase();
    data = data.filter((item) => {
      const sn = String(item.registeredProduct?.serialNumber || "").toLowerCase();
      const pName = String(
        item.registeredProduct?.productName ||
        item.registeredProduct?.product?.name ||
        item.registeredProductId ||
        "",
      ).toLowerCase();
      const cName = String(
        item.registeredProduct?.customerName ||
        "",
      ).toLowerCase();
      const mType = String(item.maintenanceType || "").toLowerCase();
      const status = String(item.status || "").toLowerCase();
      const notes = String(item.notes || "").toLowerCase();
      const date = String(item.scheduledDate || "").toLowerCase();
      const id = String(item.id || "").toLowerCase();

      return (
        sn.includes(term) ||
        pName.includes(term) ||
        cName.includes(term) ||
        mType.includes(term) ||
        status.includes(term) ||
        notes.includes(term) ||
        date.includes(term) ||
        id.includes(term)
      );
    });
  }

  return {
    data,
    total: searchParam ? data.length : (payload?.totalElements ?? payload?.total ?? data.length),
  };
}

export async function fetchMaintenanceSchedules(): Promise<MaintenanceScheduleRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch maintenance schedules");
  return normalizeList(result.data);
}

export async function getMaintenanceScheduleById(id: string | number): Promise<MaintenanceScheduleRecord> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (result.success && result.data) {
    return result.data as MaintenanceScheduleRecord;
  }
  const records = await fetchMaintenanceSchedules();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Maintenance schedule not found in the current API response");
  return record;
}

export async function createMaintenanceSchedule(data: MaintenanceScheduleFormData): Promise<MaintenanceScheduleRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create maintenance schedule");
  return result.data;
}

export async function updateMaintenanceSchedule(
  id: string | number,
  data: MaintenanceScheduleFormData,
): Promise<MaintenanceScheduleRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update maintenance schedule");
  return result.data;
}

// Conventional DELETE /{id} route inferred from existing PUT /{id}.
// Verify method support with the backend before marking Delete as PASS.
export async function deleteMaintenanceSchedule(id: string | number): Promise<void> {
  const result = await api.delete(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
  );

  if (!result.success) {
    throw new Error(
      `HTTP ${result.status ?? "unknown"}: ${result.message || "Failed to delete maintenance schedule"}`,
    );
  }
}
