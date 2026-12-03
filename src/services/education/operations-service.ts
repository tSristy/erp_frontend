import { api } from "@/utils/api.service";
import type {
  AssessmentRecord,
  AttendanceRecordItem,
  AttendanceSessionRecord,
  AttendanceSummaryRow,
  CourseOfferingRecord,
  CourseRegistrationRecord,
  DayOfWeek,
  FeePaymentRecord,
  FeeStructureRecord,
  FinanceReconciliationReport,
  MarkEntryRecord,
  PublishedResultRecord,
  ResultCorrectionRecord,
  ScholarshipWaiverRecord,
  StudentFeeChargeRecord,
  TimetableSlotRecord,
} from "@/types/education/operations";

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

// --- Offerings & Registrations ---
export async function fetchOfferings(cohortId?: number): Promise<CourseOfferingRecord[]> {
  const res = await api.get(`${BASE}/offerings`, {
    params: cohortId ? { cohortId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load offerings");
  return ensureList<CourseOfferingRecord>(res.data);
}

export async function createOffering(payload: Partial<CourseOfferingRecord>): Promise<CourseOfferingRecord> {
  const res = await api.post(`${BASE}/offerings`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create offering");
  return res.data as CourseOfferingRecord;
}

export async function fetchRegistrations(params?: {
  studentId?: number;
  offeringId?: number;
}): Promise<CourseRegistrationRecord[]> {
  const res = await api.get(`${BASE}/registrations`, {
    params: {
      ...(params?.studentId ? { studentId: params.studentId } : {}),
      ...(params?.offeringId ? { offeringId: params.offeringId } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load registrations");
  return ensureList<CourseRegistrationRecord>(res.data);
}

export async function registerStudentForOffering(payload: {
  studentId: number;
  offeringId: number;
}): Promise<CourseRegistrationRecord> {
  const res = await api.post(`${BASE}/registrations`, payload);
  if (!res.success) throw new Error(res.message || "Registration failed");
  return res.data as CourseRegistrationRecord;
}

export async function autoEnrollCohort(cohortId: number): Promise<Record<string, number>> {
  const res = await api.post(`${BASE}/registrations/auto-enroll-cohort/${cohortId}`, {});
  if (!res.success) throw new Error(res.message || "Auto-enroll failed");
  return res.data as Record<string, number>;
}

export async function dropRegistration(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/registrations/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to drop registration");
}

// --- Timetable ---
export async function fetchTimetable(): Promise<TimetableSlotRecord[]> {
  const res = await api.get(`${BASE}/timetable`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load timetable");
  return ensureList<TimetableSlotRecord>(res.data);
}

export async function createTimetableSlot(payload: {
  offeringId: number;
  roomCode: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  sessionType: string;
}): Promise<{ created: boolean; clashDetected: boolean; clashes?: string[]; slot?: TimetableSlotRecord }> {
  const res = await api.post(`${BASE}/timetable`, payload, { silent: true });
  if (res.status === 409 && res.error && typeof res.error === "object") {
    return res.error as { created: boolean; clashDetected: boolean; clashes?: string[] };
  }
  if (!res.success) throw new Error(res.message || "Failed to create timetable slot");
  return res.data as { created: boolean; clashDetected: boolean; slot?: TimetableSlotRecord };
}

export async function deleteTimetableSlot(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/timetable/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete slot");
}

// --- Attendance ---
export async function fetchAttendanceSessions(offeringId?: number): Promise<AttendanceSessionRecord[]> {
  const res = await api.get(`${BASE}/attendance/sessions`, {
    params: offeringId ? { offeringId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load attendance sessions");
  return ensureList<AttendanceSessionRecord>(res.data);
}

export async function createAttendanceSession(payload: {
  offeringId?: number | null;
  cohortId?: number | null;
  sessionDate: string;
  sessionType: string;
  topic?: string;
}): Promise<AttendanceSessionRecord> {
  const res = await api.post(`${BASE}/attendance/sessions`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create session");
  return res.data as AttendanceSessionRecord;
}

export async function fetchAttendanceRecords(sessionId: number): Promise<AttendanceRecordItem[]> {
  const res = await api.get(`${BASE}/attendance/sessions/${sessionId}/records`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load attendance records");
  return ensureList<AttendanceRecordItem>(res.data);
}

export async function saveAttendanceRecords(
  sessionId: number,
  records: AttendanceRecordItem[]
): Promise<AttendanceRecordItem[]> {
  const res = await api.post(`${BASE}/attendance/sessions/${sessionId}/records`, records);
  if (!res.success) throw new Error(res.message || "Failed to save attendance");
  return ensureList<AttendanceRecordItem>(res.data);
}

export async function fetchAttendanceSummary(offeringId?: number): Promise<AttendanceSummaryRow[]> {
  const res = await api.get(`${BASE}/attendance/summary`, {
    params: offeringId ? { offeringId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load attendance summary");
  return ensureList<AttendanceSummaryRow>(res.data);
}

// --- Examinations & Immutable Results ---
export async function fetchAssessments(offeringId?: number): Promise<AssessmentRecord[]> {
  const res = await api.get(`${BASE}/assessments`, {
    params: offeringId ? { offeringId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load assessments");
  return ensureList<AssessmentRecord>(res.data);
}

export async function createAssessment(payload: Partial<AssessmentRecord>): Promise<AssessmentRecord> {
  const res = await api.post(`${BASE}/assessments`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create assessment");
  return res.data as AssessmentRecord;
}

export async function fetchMarks(assessmentId: number): Promise<MarkEntryRecord[]> {
  const res = await api.get(`${BASE}/assessments/${assessmentId}/marks`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load marks");
  return ensureList<MarkEntryRecord>(res.data);
}

export async function saveMarks(assessmentId: number, marks: MarkEntryRecord[]): Promise<MarkEntryRecord[]> {
  const res = await api.post(`${BASE}/assessments/${assessmentId}/marks`, marks);
  if (!res.success) throw new Error(res.message || "Failed to save marks");
  return ensureList<MarkEntryRecord>(res.data);
}

export async function publishOfferingResults(offeringId: number): Promise<PublishedResultRecord[]> {
  const res = await api.post(`${BASE}/results/publish/${offeringId}`, {});
  if (!res.success) throw new Error(res.message || "Failed to publish results");
  return ensureList<PublishedResultRecord>(res.data);
}

export async function fetchPublishedResults(params?: {
  studentId?: number;
  offeringId?: number;
}): Promise<PublishedResultRecord[]> {
  const res = await api.get(`${BASE}/results`, {
    params: {
      ...(params?.studentId ? { studentId: params.studentId } : {}),
      ...(params?.offeringId ? { offeringId: params.offeringId } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load published results");
  return ensureList<PublishedResultRecord>(res.data);
}

export async function fetchResultCorrections(): Promise<ResultCorrectionRecord[]> {
  const res = await api.get(`${BASE}/result-corrections`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load result corrections");
  return ensureList<ResultCorrectionRecord>(res.data);
}

export async function submitResultCorrection(payload: {
  publishedResultId: number;
  afterMarks: number;
  reason: string;
}): Promise<ResultCorrectionRecord> {
  const res = await api.post(`${BASE}/result-corrections`, payload);
  if (!res.success) throw new Error(res.message || "Failed to submit correction");
  return res.data as ResultCorrectionRecord;
}

export async function decideResultCorrection(
  id: number,
  approve: boolean,
  remarks: string
): Promise<ResultCorrectionRecord> {
  const res = await api.post(`${BASE}/result-corrections/${id}/decide`, { approve, remarks });
  if (!res.success) throw new Error(res.message || "Failed to process correction");
  return res.data as ResultCorrectionRecord;
}

export async function fetchStudentTranscript(studentId: number): Promise<Record<string, unknown>> {
  const res = await api.get(`${BASE}/credentials/transcript/${studentId}`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load transcript");
  return res.data as Record<string, unknown>;
}

// --- Fees, Waivers & ERP Finance Sync ---
export async function fetchFeeStructures(): Promise<FeeStructureRecord[]> {
  const res = await api.get(`${BASE}/fees/structures`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load fee structures");
  return ensureList<FeeStructureRecord>(res.data);
}

export async function createFeeStructure(payload: Partial<FeeStructureRecord>): Promise<FeeStructureRecord> {
  const res = await api.post(`${BASE}/fees/structures`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create fee structure");
  return res.data as FeeStructureRecord;
}

export async function fetchWaivers(): Promise<ScholarshipWaiverRecord[]> {
  const res = await api.get(`${BASE}/fees/waivers`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load waivers");
  return ensureList<ScholarshipWaiverRecord>(res.data);
}

export async function createWaiver(payload: Partial<ScholarshipWaiverRecord>): Promise<ScholarshipWaiverRecord> {
  const res = await api.post(`${BASE}/fees/waivers`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create waiver");
  return res.data as ScholarshipWaiverRecord;
}

export async function decideWaiver(id: number, approve: boolean): Promise<ScholarshipWaiverRecord> {
  const res = await api.post(`${BASE}/fees/waivers/${id}/decide?approve=${approve}`, {});
  if (!res.success) throw new Error(res.message || "Failed to update waiver");
  return res.data as ScholarshipWaiverRecord;
}

export async function fetchFeeCharges(studentId?: number): Promise<StudentFeeChargeRecord[]> {
  const res = await api.get(`${BASE}/fees/charges`, {
    params: studentId ? { studentId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load charges");
  return ensureList<StudentFeeChargeRecord>(res.data);
}

export async function createFeeCharge(payload: {
  studentId: number;
  feeStructureId: number;
  dueDate?: string;
}): Promise<StudentFeeChargeRecord> {
  const res = await api.post(`${BASE}/fees/charges`, payload, {
    idempotencyKey: `EDU-CHG-${payload.studentId}-${payload.feeStructureId}-${Date.now()}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to create fee charge");
  return res.data as StudentFeeChargeRecord;
}

export async function fetchFeePayments(studentId?: number): Promise<FeePaymentRecord[]> {
  const res = await api.get(`${BASE}/fees/payments`, {
    params: studentId ? { studentId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load payments");
  return ensureList<FeePaymentRecord>(res.data);
}

export async function recordCounterPayment(payload: {
  chargeId: number;
  amount: number;
  paymentChannel: string;
  remarks?: string;
}): Promise<FeePaymentRecord> {
  const res = await api.post(`${BASE}/fees/payments/counter`, payload, {
    idempotencyKey: `EDU-PAY-${payload.chargeId}-${Date.now()}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to record payment");
  return res.data as FeePaymentRecord;
}

export async function initiateGatewayPayment(payload: {
  chargeId: number;
  amount: number;
  gatewayProvider: string;
}): Promise<{ gatewayTransactionRef: string; receiptNo: string; provider: string; amount: number }> {
  const res = await api.post(`${BASE}/fees/payments/gateway/initiate`, payload, {
    idempotencyKey: `EDU-GW-${payload.chargeId}-${Date.now()}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to initiate gateway payment");
  return res.data as { gatewayTransactionRef: string; receiptNo: string; provider: string; amount: number };
}

export async function confirmGatewayPayment(gatewayTransactionRef: string, success = true): Promise<FeePaymentRecord> {
  const res = await api.post(`${BASE}/fees/payments/gateway/confirm`, { gatewayTransactionRef, success });
  if (!res.success) throw new Error(res.message || "Failed to confirm gateway payment");
  return res.data as FeePaymentRecord;
}

export async function fetchFinanceReconciliation(): Promise<FinanceReconciliationReport> {
  const res = await api.get(`${BASE}/fees/reconciliation`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load reconciliation");
  return res.data as FinanceReconciliationReport;
}
