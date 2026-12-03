export type StudentStatus =
  | "ACTIVE"
  | "ON_LEAVE"
  | "SUSPENDED"
  | "GRADUATED"
  | "TRANSFERRED"
  | "WITHDRAWN";

export type EnrollmentStatus =
  | "ACTIVE"
  | "PROMOTED"
  | "COMPLETED"
  | "DROPPED"
  | "WITHDRAWN";

export interface StudentRecord {
  id: number;
  studentCode: string;
  admissionApplicationId?: number | null;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  birthRegNo?: string;
  presentAddress?: string;
  permanentAddress?: string;
  status: StudentStatus;
  duplicateFlagged: boolean;
  duplicateNotes?: string;
}

export interface StudentPayload {
  studentCode?: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  email?: string;
  phone?: string;
  nationalId?: string;
  birthRegNo?: string;
  presentAddress?: string;
  status: StudentStatus;
}

export interface StudentGuardianRecord {
  id: number;
  studentId: number;
  fullName: string;
  relationship: string;
  phone?: string;
  email?: string;
  occupation?: string;
  nationalId?: string;
  primaryContact: boolean;
  feePayer: boolean;
  portalEnabled: boolean;
}

export interface StudentGuardianPayload {
  fullName: string;
  relationship: string;
  phone?: string;
  email?: string;
  occupation?: string;
  nationalId?: string;
  primaryContact: boolean;
  feePayer: boolean;
  portalEnabled: boolean;
}

export interface StudentEnrollmentRecord {
  id: number;
  studentId: number;
  programId: number;
  cycleId: number;
  termId?: number | null;
  cohortId?: number | null;
  rollNo?: string;
  registrationNo?: string;
  enrollmentDate: string;
  status: EnrollmentStatus;
  remarks?: string;
}

export interface StudentEnrollmentPayload {
  studentId: number;
  programId: number;
  cycleId: number;
  termId?: number | null;
  cohortId?: number | null;
  rollNo?: string;
  registrationNo?: string;
  enrollmentDate?: string;
  status?: EnrollmentStatus;
  remarks?: string;
}

export interface FacultyProfileRecord {
  id: number;
  erpEmployeeId: number;
  employeeCode?: string;
  employeeName: string;
  erpDepartmentId?: number | null;
  departmentName?: string;
  academicRank?: string;
  qualification?: string;
  specialization?: string;
  regulatoryRegNo?: string;
  maxWeeklyHours: number;
  clinicalSupervisor: boolean;
  active: boolean;
}

export interface FacultyProfilePayload {
  erpEmployeeId: number;
  employeeCode?: string;
  employeeName: string;
  erpDepartmentId?: number | null;
  departmentName?: string;
  academicRank?: string;
  qualification?: string;
  specialization?: string;
  regulatoryRegNo?: string;
  maxWeeklyHours: number;
  clinicalSupervisor: boolean;
  active: boolean;
}
