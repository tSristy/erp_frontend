import { api } from "@/utils/api.service";
import type { IamListResponse } from "@/types/identity-access/iam";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

export interface LoginAuditRecord {
  id: number;
  username: string;
  ipAddress: string;
  deviceInfo: string;
  success: boolean;
  loginAt: string;
  failureReason?: string;
}

const BASE_PATH = "/api/v1/security/login-audit";

export async function fetchLoginAudits(params: {
  page?: number;
  limit?: number;
  search?: string;
} = {}): Promise<IamListResponse<LoginAuditRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch Login Audits");
  }

  const payload = result.data as any;
  const data = payload?.items ?? payload?.data ?? payload?.content ?? [];
  const total = payload?.totalElements ?? payload?.total ?? data.length;

  return {
    data,
    total
  };
}
