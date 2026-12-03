export type SubjectType = "THEORY" | "PRACTICAL" | "CLINICAL" | "LAB" | "ELECTIVE";

export interface AcademicProgramRecord {
  id: number;
  code: string;
  name: string;
  shortName?: string;
  levelCategory?: string;
  durationYears: number;
  totalCredits: number;
  erpBranchId?: number | null;
  erpDepartmentId?: number | null;
  erpCostCenterId?: number | null;
  minAttendancePercent: number;
  description?: string;
  active: boolean;
}

export interface AcademicProgramPayload {
  code: string;
  name: string;
  shortName?: string;
  levelCategory?: string;
  durationYears: number;
  totalCredits: number;
  erpBranchId?: number | null;
  erpDepartmentId?: number | null;
  erpCostCenterId?: number | null;
  minAttendancePercent: number;
  description?: string;
  active: boolean;
}

export interface AcademicCycleRecord {
  id: number;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  currentCycle: boolean;
  active: boolean;
}

export interface AcademicCyclePayload {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  currentCycle: boolean;
  active: boolean;
}

export interface AcademicTermRecord {
  id: number;
  programId: number;
  code: string;
  name: string;
  sequenceNo: number;
  minAttendancePercent?: number | null;
  active: boolean;
}

export interface AcademicTermPayload {
  programId: number;
  code: string;
  name: string;
  sequenceNo: number;
  minAttendancePercent?: number | null;
  active: boolean;
}

export interface StudentCohortRecord {
  id: number;
  programId: number;
  cycleId: number;
  termId?: number | null;
  code: string;
  name: string;
  maxCapacity: number;
  erpLocationId?: number | null;
  homeroomEmployeeId?: number | null;
  active: boolean;
}

export interface StudentCohortPayload {
  programId: number;
  cycleId: number;
  termId?: number | null;
  code: string;
  name: string;
  maxCapacity: number;
  erpLocationId?: number | null;
  homeroomEmployeeId?: number | null;
  active: boolean;
}

export interface SubjectRecord {
  id: number;
  code: string;
  name: string;
  programId?: number | null;
  termId?: number | null;
  subjectType: SubjectType;
  creditHours: number;
  contactHours: number;
  maxMarks: number;
  passMarks: number;
  mandatory: boolean;
  prerequisiteCodes?: string;
  erpDepartmentId?: number | null;
  active: boolean;
}

export interface SubjectPayload {
  code: string;
  name: string;
  programId?: number | null;
  termId?: number | null;
  subjectType: SubjectType;
  creditHours: number;
  contactHours: number;
  maxMarks: number;
  passMarks: number;
  mandatory: boolean;
  prerequisiteCodes?: string;
  erpDepartmentId?: number | null;
  active: boolean;
}
