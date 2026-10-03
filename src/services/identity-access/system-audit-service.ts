import { api } from "@/utils/api.service";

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

export async function fetchSystemAudits(params: FetchSystemAuditsParams = {}): Promise<FetchSystemAuditsResponse> {
  // Simple fetch, returning all and letting frontend handle basic pagination for now
  // since the backend controller currently returns all records without pagination
  const res = await api.get("/api/v1/security/system-audit");
  
  if (!res.success) {
    throw new Error(res.error || "Failed to fetch system audits");
  }

  let data: SystemAuditLogRecord[] = res.data || [];

  if (params.search) {
    const term = params.search.toLowerCase();
    data = data.filter(d => 
      (d.entityName && d.entityName.toLowerCase().includes(term)) ||
      (d.entityId && d.entityId.toLowerCase().includes(term)) ||
      (d.changedBy && d.changedBy.toLowerCase().includes(term)) ||
      (d.action && d.action.toLowerCase().includes(term))
    );
  }

  const total = data.length;

  // Manual pagination
  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit;
    const end = start + params.limit;
    data = data.slice(start, end);
  }

  return {
    data,
    total,
  };
}

export async function getSystemAuditLogById(id: string): Promise<SystemAuditLogRecord> {
  const res = await api.get(`/api/v1/security/system-audit/${id}`);
  if (!res.success) {
    throw new Error(res.error || "Failed to fetch system audit log");
  }
  return res.data;
}
