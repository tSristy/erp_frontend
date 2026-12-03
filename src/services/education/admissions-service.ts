import { api } from "@/utils/api.service";
import type {
  AdmissionApplicationRecord,
  AdmissionApplicationStatus,
  AdmissionCyclePayload,
  AdmissionCycleRecord,
  EnrollResult,
  PublicApplicationPayload,
} from "@/types/education/admissions";

const BASE = "/api/v1/education/admissions";
const PUBLIC_BASE = "/api/v1/education/public";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.content)) return rec.content as T[];
    if (Array.isArray(rec.data)) return rec.data as T[];
  }
  return [];
}

// --- Public ---
export async function fetchPublicAdmissionCycles(): Promise<AdmissionCycleRecord[]> {
  const res = await api.get(`${PUBLIC_BASE}/cycles`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load open admission cycles");
  return ensureList<AdmissionCycleRecord>(res.data);
}

export async function submitPublicApplication(
  payload: PublicApplicationPayload
): Promise<AdmissionApplicationRecord> {
  const res = await api.post(`${PUBLIC_BASE}/applications`, payload);
  if (!res.success) throw new Error(res.message || "Failed to submit application");
  return res.data as AdmissionApplicationRecord;
}

export async function trackPublicApplication(applicationNo: string, phone: string) {
  const res = await api.get(`${PUBLIC_BASE}/applications/track`, {
    params: { applicationNo, phone },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Application not found");
  return res.data as {
    applicationNo: string;
    applicantFullName: string;
    status: AdmissionApplicationStatus;
    meritScore?: number;
    meritRank?: number;
    offerIssuedAt?: string;
    enrolledStudentCode?: string;
    submittedAt?: string;
  };
}

// --- Internal Officer ---
export async function fetchAdmissionCycles(): Promise<AdmissionCycleRecord[]> {
  const res = await api.get(`${BASE}/cycles`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load admission cycles");
  return ensureList<AdmissionCycleRecord>(res.data);
}

export async function createAdmissionCycle(payload: AdmissionCyclePayload): Promise<AdmissionCycleRecord> {
  const res = await api.post(`${BASE}/cycles`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create admission cycle");
  return res.data as AdmissionCycleRecord;
}

export async function deleteAdmissionCycle(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/cycles/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete admission cycle");
}

export async function rankCycleMeritList(cycleId: number): Promise<AdmissionApplicationRecord[]> {
  const res = await api.post(`${BASE}/cycles/${cycleId}/rank-merit`, {});
  if (!res.success) throw new Error(res.message || "Failed to generate merit list");
  return ensureList<AdmissionApplicationRecord>(res.data);
}

export async function fetchAdmissionApplications(params?: {
  cycleId?: number;
  status?: AdmissionApplicationStatus;
}): Promise<AdmissionApplicationRecord[]> {
  const res = await api.get(`${BASE}/applications`, {
    params: {
      ...(params?.cycleId ? { cycleId: params.cycleId } : {}),
      ...(params?.status ? { status: params.status } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load applications");
  return ensureList<AdmissionApplicationRecord>(res.data);
}

export async function createOfficerApplication(
  payload: PublicApplicationPayload
): Promise<AdmissionApplicationRecord> {
  const res = await api.post(`${BASE}/applications`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create application");
  return res.data as AdmissionApplicationRecord;
}

export async function reviewApplication(
  id: number,
  payload: {
    status?: AdmissionApplicationStatus;
    entryTestScore?: number;
    meritScore?: number;
    remarks?: string;
  }
): Promise<AdmissionApplicationRecord> {
  const res = await api.put(`${BASE}/applications/${id}/review`, payload);
  if (!res.success) throw new Error(res.message || "Failed to update application review");
  return res.data as AdmissionApplicationRecord;
}

export async function enrollApplication(
  id: number,
  payload: {
    termId?: number | null;
    cohortId?: number | null;
    rollNo?: string;
    confirmNotDuplicate?: boolean;
  }
): Promise<EnrollResult> {
  const res = await api.post(`${BASE}/applications/${id}/enroll`, payload, {
    idempotencyKey: `EDU-ENROLL-APP-${id}`,
    silent: true,
  });
  if (res.status === 409 && res.error && typeof res.error === "object") {
    return res.error as EnrollResult;
  }
  if (!res.success) {
    throw new Error(res.message || "Failed to enroll applicant");
  }
  return res.data as EnrollResult;
}
