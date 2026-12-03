export interface PracticumSiteRecord {
  id: number;
  code: string;
  name: string;
  siteType: string;
  departmentName?: string;
  hmsDepartmentRef?: string;
  address?: string;
  contactPerson?: string;
  maxTrainees: number;
  active: boolean;
}

export type RotationStatus = "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "INCOMPLETE" | "CANCELLED";

export interface ClinicalRotationRecord {
  id: number;
  rotationCode: string;
  studentId: number;
  programId?: number | null;
  termId?: number | null;
  siteId: number;
  departmentName: string;
  supervisorFacultyId?: number | null;
  startDate: string;
  endDate: string;
  requiredDays: number;
  attendedDays: number;
  status: RotationStatus;
  remarks?: string;
  grantsClinicalEmrAccess: boolean;
}

export type CompetencyStatus = "PENDING" | "COMPETENT" | "NEEDS_PRACTICE";

export interface CompetencyLogRecord {
  id: number;
  rotationId: number;
  studentId: number;
  competencyCode: string;
  competencyTitle: string;
  requiredCount: number;
  completedCount: number;
  assessmentStatus: CompetencyStatus;
  supervisorFacultyId?: number | null;
  signedOffByUserId?: number | null;
  signedOffAt?: string;
  supervisorRemarks?: string;
}

export interface AcademicNoticeRecord {
  id: number;
  noticeNo: string;
  title: string;
  content: string;
  targetAudience: string;
  targetProgramId?: number | null;
  targetCohortId?: number | null;
  priority: "NORMAL" | "IMPORTANT" | "URGENT";
  channels: string;
  publishedAt: string;
  expiresAt?: string;
  active: boolean;
}

export interface NotificationLogRecord {
  id: number;
  moduleCode: string;
  channel: string;
  recipientType?: string;
  recipientId?: string;
  recipientAddress?: string;
  subject: string;
  body: string;
  status: "QUEUED" | "SENT" | "FAILED";
  retryCount: number;
  lastError?: string;
  sentAt?: string;
}

export interface LibraryBookRecord {
  id: number;
  code: string;
  isbn?: string;
  title: string;
  author?: string;
  category?: string;
  publisher?: string;
  shelfLocation?: string;
  totalCopies: number;
  availableCopies: number;
  dailyFineAmount: number;
  active: boolean;
}

export interface LibraryLoanRecord {
  id: number;
  loanNo: string;
  bookId: number;
  borrowerType: string;
  borrowerId: number;
  borrowerName?: string;
  issueDate: string;
  dueDate: string;
  returnDate?: string;
  status: "ISSUED" | "RETURNED" | "OVERDUE" | "LOST";
  fineAmount: number;
  erpJournalNo?: string;
  erpSyncStatus?: string;
  remarks?: string;
}

export interface AcademicReportOverview {
  totalApplications: number;
  admissionFunnel: Record<string, number>;
  totalStudents: number;
  duplicateFlaggedStudents: number;
  activeEnrollments: number;
  attendanceTrackedStudents: number;
  attendanceShortageCount: number;
  attendanceShortageList: Array<{
    studentId: number;
    studentCode: string;
    studentName: string;
    attendancePercent: number;
    thresholdPercent: number;
  }>;
  publishedResultsCount: number;
  resultsPassedCount: number;
  resultsFailedCount: number;
  clinicalRotationsTotal: number;
  clinicalRotationsCompleted: number;
  libraryBooksCount: number;
  libraryActiveLoans: number;
  libraryOverdueLoans: number;
  financeReconciliation?: {
    totalBilledAmount: number;
    totalCollectedAmount: number;
    billingVariance: number;
    collectionVariance: number;
    reconciled: boolean;
  };
  generatedAt: string;
}
