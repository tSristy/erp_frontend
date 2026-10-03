import { api } from '@/utils/api.service';
import type { ProjectData, ProjectPayload } from '@/types/finance/project';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/projects';

export async function fetchProjects(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch projects');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getProjectById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch project');
  }
  return result.data;
}

export async function createProject(data: ProjectPayload) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create project');
  }
  return result.data;
}

export async function updateProject(id: string | number, data: Partial<ProjectPayload>) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update project');
  }
  return result.data;
}

export async function deleteProject(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete project');
  }
  return result.data;
}
