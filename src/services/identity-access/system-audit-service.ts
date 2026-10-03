import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/security/system-audit";

export interface SystemAuditLogRecord {
  id: number;
  entityName: string;
  entityId: string;
  action: string;
  oldState: string;
  newState: string;
  changedBy: string;
  changedAt: string;
}

export interface FetchSystemAuditsParams {
  page?: number;
  limit?: number;
  search?: string;
}

export interface FetchSystemAuditsResponse {
  data: SystemAuditLogRecord[];
  total: number;
}

export async function fetchSystemAudits(
  params: FetchSystemAuditsParams = {},
): Promise<FetchSystemAuditsResponse> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const res = await api.get(request.endpoint, { params: request.params });

  if (!res.success) {
    throw new Error(res.error || "Failed to fetch system audits");
  }

  const payload = res.data as
    | { content?: SystemAuditLogRecord[]; data?: SystemAuditLogRecord[]; totalElements?: number }
    | SystemAuditLogRecord[];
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

export async function getSystemAuditLogById(id: string): Promise<SystemAuditLogRecord> {
  const res = await api.get(`${BASE_PATH}/${id}`);
  if (!res.success) {
    throw new Error(res.error || "Failed to fetch system audit log");
  }
  return res.data;
}
