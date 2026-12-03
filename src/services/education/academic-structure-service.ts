import { api } from "@/utils/api.service";
import type {
  AcademicCyclePayload,
  AcademicCycleRecord,
  AcademicProgramPayload,
  AcademicProgramRecord,
  AcademicTermPayload,
  AcademicTermRecord,
  StudentCohortPayload,
  StudentCohortRecord,
  SubjectPayload,
  SubjectRecord,
} from "@/types/education/academic-structure";

const BASE = "/api/v1/education";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (Array.isArray(record.content)) return record.content as T[];
    if (Array.isArray(record.data)) return record.data as T[];
  }
  return [];
}

// --- Programs ---
export async function fetchPrograms(): Promise<AcademicProgramRecord[]> {
  const res = await api.get(`${BASE}/programs`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load programs");
  return ensureList<AcademicProgramRecord>(res.data);
}

export async function createProgram(payload: AcademicProgramPayload): Promise<AcademicProgramRecord> {
  const res = await api.post(`${BASE}/programs`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create program");
  return res.data as AcademicProgramRecord;
}

export async function deleteProgram(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/programs/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete program");
}

// --- Cycles ---
export async function fetchCycles(): Promise<AcademicCycleRecord[]> {
  const res = await api.get(`${BASE}/cycles`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load academic cycles");
  return ensureList<AcademicCycleRecord>(res.data);
}

export async function createCycle(payload: AcademicCyclePayload): Promise<AcademicCycleRecord> {
  const res = await api.post(`${BASE}/cycles`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create academic cycle");
  return res.data as AcademicCycleRecord;
}

export async function deleteCycle(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/cycles/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete academic cycle");
}

// --- Terms ---
export async function fetchTerms(programId?: number): Promise<AcademicTermRecord[]> {
  const res = await api.get(`${BASE}/terms`, {
    params: programId ? { programId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load terms");
  return ensureList<AcademicTermRecord>(res.data);
}

export async function createTerm(payload: AcademicTermPayload): Promise<AcademicTermRecord> {
  const res = await api.post(`${BASE}/terms`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create term");
  return res.data as AcademicTermRecord;
}

export async function deleteTerm(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/terms/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete term");
}

// --- Cohorts ---
export async function fetchCohorts(programId?: number): Promise<StudentCohortRecord[]> {
  const res = await api.get(`${BASE}/cohorts`, {
    params: programId ? { programId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load cohorts");
  return ensureList<StudentCohortRecord>(res.data);
}

export async function createCohort(payload: StudentCohortPayload): Promise<StudentCohortRecord> {
  const res = await api.post(`${BASE}/cohorts`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create cohort");
  return res.data as StudentCohortRecord;
}

export async function deleteCohort(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/cohorts/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete cohort");
}

// --- Subjects ---
export async function fetchSubjects(programId?: number): Promise<SubjectRecord[]> {
  const res = await api.get(`${BASE}/subjects`, {
    params: programId ? { programId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load subjects");
  return ensureList<SubjectRecord>(res.data);
}

export async function createSubject(payload: SubjectPayload): Promise<SubjectRecord> {
  const res = await api.post(`${BASE}/subjects`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create subject");
  return res.data as SubjectRecord;
}

export async function deleteSubject(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/subjects/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete subject");
}
