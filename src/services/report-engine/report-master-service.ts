import { api } from '@/utils/api.service';
import type { ReportMasterFormData, ReportMasterRecord } from '@/types/report-engine/report-master';

const BASE_PATH = '/api/v1/report-engine/report-master';
const SEARCH_PATH = '/api/v1/report-engine/report-master/search';

export async function fetchReportMasters(params: { page?: number; limit?: number; search?: string } = {}): Promise<{ data: ReportMasterRecord[]; total: number }> {
  const page = Math.max(0, (params.page ?? 1) - 1);
  const limit = params.limit ?? 500;
  const search = params.search?.trim() ?? "";
  const endpoint = search ? SEARCH_PATH : BASE_PATH;

  const result = await api.get(endpoint, {
    params: {
      page,
      size: limit,
      limit,
      ...(search ? { q: search } : {}),
    },
  });

  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch report masters');
  }
  return {
    data: Array.isArray(result.data) ? result.data : result.data?.content || [],
    total: Array.isArray(result.data) ? result.data.length : result.data?.totalElements || 0,
  };
}

export async function getReportMasterById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch report master');
  }
  return result.data;
}

export async function createReportMaster(data: ReportMasterFormData) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create report master');
  }
  return result.data;
}

export async function updateReportMaster(id: string | number, data: ReportMasterFormData) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update report master');
  }
  return result.data;
}

export async function deleteReportMaster(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete report master');
  }
  return result.data;
}
