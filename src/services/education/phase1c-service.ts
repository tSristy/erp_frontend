import { api } from "@/utils/api.service";
import type {
  AcademicNoticeRecord,
  AcademicReportOverview,
  ClinicalRotationRecord,
  CompetencyLogRecord,
  CompetencyStatus,
  LibraryBookRecord,
  LibraryLoanRecord,
  NotificationLogRecord,
  PracticumSiteRecord,
  RotationStatus,
} from "@/types/education/phase1c";

const BASE = "/api/v1/education";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.content)) return rec.content as T[];
    if (Array.isArray(rec.data)) return rec.data as T[];
  }
  return [];
}

// --- Clinical Training ---
export async function fetchPracticumSites(): Promise<PracticumSiteRecord[]> {
  const res = await api.get(`${BASE}/clinical-training/sites`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load practicum sites");
  return ensureList<PracticumSiteRecord>(res.data);
}

export async function createPracticumSite(payload: Partial<PracticumSiteRecord>): Promise<PracticumSiteRecord> {
  const res = await api.post(`${BASE}/clinical-training/sites`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create practicum site");
  return res.data as PracticumSiteRecord;
}

export async function deletePracticumSite(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/clinical-training/sites/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete site");
}

export async function fetchClinicalRotations(studentId?: number): Promise<ClinicalRotationRecord[]> {
  const res = await api.get(`${BASE}/clinical-training/rotations`, {
    params: studentId ? { studentId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load rotations");
  return ensureList<ClinicalRotationRecord>(res.data);
}

export async function createClinicalRotation(payload: Partial<ClinicalRotationRecord>): Promise<ClinicalRotationRecord> {
  const res = await api.post(`${BASE}/clinical-training/rotations`, payload);
  if (!res.success) throw new Error(res.message || "Failed to schedule rotation");
  return res.data as ClinicalRotationRecord;
}

export async function updateRotationProgress(
  id: number,
  payload: { attendedDays?: number; status?: RotationStatus; remarks?: string }
): Promise<ClinicalRotationRecord> {
  const res = await api.put(`${BASE}/clinical-training/rotations/${id}/progress`, payload);
  if (!res.success) throw new Error(res.message || "Failed to update rotation");
  return res.data as ClinicalRotationRecord;
}

export async function fetchCompetencies(rotationId?: number): Promise<CompetencyLogRecord[]> {
  const res = await api.get(`${BASE}/clinical-training/competencies`, {
    params: rotationId ? { rotationId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load competencies");
  return ensureList<CompetencyLogRecord>(res.data);
}

export async function addCompetency(payload: Partial<CompetencyLogRecord>): Promise<CompetencyLogRecord> {
  const res = await api.post(`${BASE}/clinical-training/competencies`, payload);
  if (!res.success) throw new Error(res.message || "Failed to add competency");
  return res.data as CompetencyLogRecord;
}

export async function signOffCompetency(
  id: number,
  payload: { completedCount?: number; assessmentStatus: CompetencyStatus; supervisorRemarks?: string }
): Promise<CompetencyLogRecord> {
  const res = await api.post(`${BASE}/clinical-training/competencies/${id}/sign-off`, payload);
  if (!res.success) throw new Error(res.message || "Failed to sign off competency");
  return res.data as CompetencyLogRecord;
}

// --- Notices & Notification Logs ---
export async function fetchNotices(): Promise<AcademicNoticeRecord[]> {
  const res = await api.get(`${BASE}/notices`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load notices");
  return ensureList<AcademicNoticeRecord>(res.data);
}

export async function publishNotice(payload: Partial<AcademicNoticeRecord>): Promise<AcademicNoticeRecord> {
  const res = await api.post(`${BASE}/notices`, payload);
  if (!res.success) throw new Error(res.message || "Failed to publish notice");
  return res.data as AcademicNoticeRecord;
}

export async function archiveNotice(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/notices/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to archive notice");
}

export async function fetchNotificationLogs(moduleCode = "EDUCATION"): Promise<NotificationLogRecord[]> {
  const res = await api.get("/api/v1/notifications", {
    params: { moduleCode },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load notification logs");
  return ensureList<NotificationLogRecord>(res.data);
}

// --- Library ---
export async function fetchLibraryBooks(): Promise<LibraryBookRecord[]> {
  const res = await api.get(`${BASE}/library/books`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load books");
  return ensureList<LibraryBookRecord>(res.data);
}

export async function createLibraryBook(payload: Partial<LibraryBookRecord>): Promise<LibraryBookRecord> {
  const res = await api.post(`${BASE}/library/books`, payload);
  if (!res.success) throw new Error(res.message || "Failed to add book");
  return res.data as LibraryBookRecord;
}

export async function deleteLibraryBook(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/library/books/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete book");
}

export async function fetchLibraryLoans(): Promise<LibraryLoanRecord[]> {
  const res = await api.get(`${BASE}/library/loans`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load loans");
  return ensureList<LibraryLoanRecord>(res.data);
}

export async function issueLibraryBook(payload: Partial<LibraryLoanRecord>): Promise<LibraryLoanRecord> {
  const res = await api.post(`${BASE}/library/loans/issue`, payload);
  if (!res.success) throw new Error(res.message || "Failed to issue book");
  return res.data as LibraryLoanRecord;
}

export async function returnLibraryBook(
  loanId: number,
  payload?: { returnDate?: string; fineOverride?: number }
): Promise<LibraryLoanRecord> {
  const res = await api.post(`${BASE}/library/loans/${loanId}/return`, payload || {});
  if (!res.success) throw new Error(res.message || "Failed to return book");
  return res.data as LibraryLoanRecord;
}

// --- Reports & Portals ---
export async function fetchAcademicReportOverview(): Promise<AcademicReportOverview> {
  const res = await api.get(`${BASE}/reports/overview`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load academic reports");
  return res.data as AcademicReportOverview;
}

export async function fetchStudentPortalData(studentId: number): Promise<Record<string, unknown>> {
  const res = await api.get(`${BASE}/portal/student/${studentId}`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load student portal");
  return res.data as Record<string, unknown>;
}

export async function fetchGuardianPortalData(studentId: number): Promise<Record<string, unknown>> {
  const res = await api.get(`${BASE}/portal/guardian/${studentId}`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load guardian portal");
  return res.data as Record<string, unknown>;
}

export async function fetchFacultyPortalData(facultyId: number): Promise<Record<string, unknown>> {
  const res = await api.get(`${BASE}/portal/faculty/${facultyId}`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load faculty portal");
  return res.data as Record<string, unknown>;
}
