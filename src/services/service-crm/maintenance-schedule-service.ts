import { api } from "@/utils/api.service";
import type {
  MaintenanceScheduleFormData,
  MaintenanceScheduleRecord,
} from "@/types/service-crm/maintenance-schedule";

const BASE_PATH = "/api/v1/crm/service/maintenance-schedules";

function normalizeList(data: unknown): MaintenanceScheduleRecord[] {
  const payload = data as
    | { content?: MaintenanceScheduleRecord[]; data?: MaintenanceScheduleRecord[] }
    | MaintenanceScheduleRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchMaintenanceSchedules(): Promise<MaintenanceScheduleRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch maintenance schedules");
  return normalizeList(result.data);
}

export async function getMaintenanceScheduleById(id: string | number): Promise<MaintenanceScheduleRecord> {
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
