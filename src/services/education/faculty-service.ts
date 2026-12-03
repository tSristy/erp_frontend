import { api } from "@/utils/api.service";
import type {
  FacultyProfilePayload,
  FacultyProfileRecord,
} from "@/types/education/students";

const BASE = "/api/v1/education/faculty";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.content)) return rec.content as T[];
    if (Array.isArray(rec.data)) return rec.data as T[];
  }
  return [];
}

export async function fetchFacultyProfiles(): Promise<FacultyProfileRecord[]> {
  const res = await api.get(BASE, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load faculty profiles");
  return ensureList<FacultyProfileRecord>(res.data);
}

export async function saveFacultyProfile(
  payload: FacultyProfilePayload,
  id?: number
): Promise<FacultyProfileRecord> {
  const res = id
    ? await api.put(`${BASE}/${id}`, payload)
    : await api.post(BASE, payload);
  if (!res.success) throw new Error(res.message || "Failed to save faculty profile");
  return res.data as FacultyProfileRecord;
}

export async function deleteFacultyProfile(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete faculty profile");
}
