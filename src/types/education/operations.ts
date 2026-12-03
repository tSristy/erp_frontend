export interface CourseOfferingRecord {
  id: number;
  code: string;
  subjectId: number;
  programId: number;
  cycleId: number;
  termId?: number | null;
  cohortId?: number | null;
  facultyId?: number | null;
  roomLabel?: string;
  maxSeats: number;
  registrationOpen: boolean;
  active: boolean;
}

export interface CourseRegistrationRecord {
  id: number;
  studentId: number;
  enrollmentId?: number | null;
  offeringId: number;
  subjectId: number;
  creditHours: number;
  status: "REGISTERED" | "DROPPED" | "COMPLETED";
  autoEnrolled: boolean;
}

export type DayOfWeek =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY";

export interface TimetableSlotRecord {
  id: number;
  offeringId: number;
  cohortId?: number | null;
  facultyId?: number | null;
  roomCode: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  sessionType: string;
  active: boolean;
}

export interface AttendanceSessionRecord {
  id: number;
  offeringId?: number | null;
  cohortId?: number | null;
  facultyId?: number | null;
  sessionDate: string;
  sessionType: string;
  topic?: string;
}

export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";

export interface AttendanceRecordItem {
  id?: number;
  sessionId?: number;
  studentId: number;
  status: AttendanceStatus;
  remarks?: string;
}

export interface AttendanceSummaryRow {
  studentId: number;
  studentCode: string;
  studentName: string;
  totalSessions: number;
  attendedSessions: number;
  absentSessions: number;
  attendancePercent: number;
  thresholdPercent: number;
  shortageFlagged: boolean;
}

export interface AssessmentRecord {
  id: number;
  offeringId: number;
  subjectId: number;
  code: string;
  name: string;
  componentType: string;
  maxMarks: number;
  passMarks: number;
  weightPercent: number;
  examDate?: string;
  status: "DRAFT" | "MARKS_LOCKED" | "PUBLISHED";
}

export interface MarkEntryRecord {
  id?: number;
  assessmentId?: number;
  studentId: number;
  marksObtained: number;
  absent: boolean;
  remarks?: string;
  verified?: boolean;
  locked?: boolean;
}

export interface PublishedResultRecord {
  id: number;
  studentId: number;
  offeringId: number;
  subjectId: number;
  versionNo: number;
  latestVersion: boolean;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  gradeLetter: string;
  gradePoint: number;
  passed: boolean;
  publishedAt: string;
  verificationCode: string;
  correctionRemarks?: string;
}

export interface ResultCorrectionRecord {
  id: number;
  requestNo: string;
  publishedResultId: number;
  studentId: number;
  beforeMarks: number;
  afterMarks: number;
  beforeGrade?: string;
  afterGrade?: string;
  reason: string;
  workflowInstanceId?: number | null;
  status: "PENDING_APPROVAL" | "APPROVED" | "REJECTED";
  approvalRemarks?: string;
  createdAt?: string;
}

export interface FeeStructureRecord {
  id: number;
  code: string;
  name: string;
  programId?: number | null;
  termId?: number | null;
  billingCycle: string;
  amount: number;
  erpRevenueAccountId?: number | null;
  erpReceivableAccountId?: number | null;
  erpCashAccountId?: number | null;
  erpBranchId?: number | null;
  erpCostCenterId?: number | null;
  erpProfitCenterId?: number | null;
  active: boolean;
}

export interface ScholarshipWaiverRecord {
  id: number;
  waiverNo: string;
  studentId: number;
  feeStructureId?: number | null;
  waiverType: string;
  percentage: number;
  fixedAmount: number;
  reason?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  workflowInstanceId?: number | null;
}

export interface StudentFeeChargeRecord {
  id: number;
  chargeNo: string;
  studentId: number;
  feeStructureId: number;
  grossAmount: number;
  waiverAmount: number;
  netAmount: number;
  paidAmount: number;
  dueDate: string;
  status: "UNPAID" | "PARTIAL" | "PAID" | "WAIVED" | "CANCELLED";
  erpJournalNo?: string;
  erpSyncStatus: string;
  erpSyncError?: string;
}

export interface FeePaymentRecord {
  id: number;
  receiptNo: string;
  chargeId: number;
  studentId: number;
  amount: number;
  paymentChannel: string;
  gatewayTransactionRef?: string;
  paymentStatus: string;
  paidAt?: string;
  erpJournalNo?: string;
  erpSyncStatus: string;
  erpSyncError?: string;
}

export interface FinanceReconciliationReport {
  totalChargesCount: number;
  totalBilledAmount: number;
  erpSyncedBilledAmount: number;
  billingVariance: number;
  unsyncedChargeCount: number;
  totalPaymentsCount: number;
  totalCollectedAmount: number;
  erpSyncedCollectedAmount: number;
  collectionVariance: number;
  unsyncedPaymentCount: number;
  reconciled: boolean;
}
