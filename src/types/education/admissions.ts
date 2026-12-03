export type AdmissionApplicationStatus =
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "SHORTLISTED"
  | "MERIT_LISTED"
  | "OFFERED"
  | "ENROLLED"
  | "REJECTED"
  | "WITHDRAWN";

export interface AdmissionCycleRecord {
  id: number;
  code: string;
  name: string;
  programId: number;
  programName?: string;
  academicCycleId: number;
  openDate: string;
  closeDate: string;
  seatQuota: number;
  applicationFee: number;
  minMeritScore: number;
  publishPublicly: boolean;
  instructions?: string;
  active: boolean;
}

export interface AdmissionCyclePayload {
  code: string;
  name: string;
  programId: number;
  academicCycleId: number;
  openDate: string;
  closeDate: string;
  seatQuota: number;
  applicationFee: number;
  minMeritScore: number;
  publishPublicly: boolean;
  instructions?: string;
  active: boolean;
}

export interface AdmissionApplicationRecord {
  id: number;
  applicationNo: string;
  admissionCycleId: number;
  programId: number;
  applicantFullName: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
  phone: string;
  nationalId?: string;
  birthRegNo?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  previousQualification?: string;
  previousGpa?: number;
  entryTestScore?: number;
  meritScore?: number;
  meritRank?: number;
  status: AdmissionApplicationStatus;
  reviewRemarks?: string;
  offerIssuedAt?: string;
  enrolledStudentId?: number;
  enrolledStudentCode?: string;
  duplicateFlagged: boolean;
  duplicateMatchIds?: string;
  supportingDocumentIds?: string;
  createdAt?: string;
}

export interface PublicApplicationPayload {
  admissionCycleId: number;
  applicantFullName: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
  phone: string;
  nationalId?: string;
  birthRegNo?: string;
  address?: string;
  guardianName?: string;
  guardianPhone?: string;
  guardianRelation?: string;
  previousQualification?: string;
  previousGpa?: number;
  supportingDocumentIds?: string;
}

export interface DuplicateMatchSummary {
  id: number;
  studentCode: string;
  fullName: string;
  phone: string;
  nationalId: string;
}

export interface EnrollResult {
  enrolled: boolean;
  alreadyEnrolled?: boolean;
  duplicateDetected?: boolean;
  message?: string;
  matches?: DuplicateMatchSummary[];
  student?: { id: number; studentCode: string; fullName: string };
}
