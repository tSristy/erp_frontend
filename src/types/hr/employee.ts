import type { HrListResponse } from "@/types/hr/hr";

export interface EmployeeEducationFormData {
  id: string;
  degreeName: string;
  institute: string;
  passingYear: string;
}

export interface EmployeeExperienceFormData {
  id: string;
  companyName: string;
  designation: string;
  fromDate: string;
  toDate: string;
}

export interface EmployeeSalaryFormData {
  id: string;
  grossSalary: string;
}

export interface EmployeeData {
  id: string | number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: string;
  maritalStatus: string;
  dateOfBirth: string;
  joiningDate: string;
  mobile: string;
  email: string;
  presentAddress: string;
  permanentAddress: string;
  branch: string;
  branchId?: string | number | null;
  department: string;
  departmentId?: string | number | null;
  designation: string;
  designationId?: string | number | null;
  defaultShift: string;
  defaultShiftId?: string | number | null;
  active: boolean;
  education: EmployeeEducationFormData[];
  experience: EmployeeExperienceFormData[];
  salary: EmployeeSalaryFormData[];
}

export interface EmployeeFormData {
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: string;
  maritalStatus: string;
  dateOfBirth: string;
  joiningDate: string;
  mobile: string;
  email: string;
  presentAddress: string;
  permanentAddress: string;
  branch: string;
  department: string;
  designation: string;
  defaultShift: string;
  active: boolean;
  education: EmployeeEducationFormData[];
  experience: EmployeeExperienceFormData[];
  salary: EmployeeSalaryFormData[];
}

export interface EmployeeEducationPayload {
  degreeName?: string;
  institute?: string;
  passingYear?: number;
}

export interface EmployeeExperiencePayload {
  companyName?: string;
  designation?: string;
  fromDate?: string;
  toDate?: string;
}

export interface EmployeeSalaryPayload {
  grossSalary?: number;
}

export interface EmployeePayload {
  employeeCode: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  gender?: string;
  maritalStatus?: string;
  dateOfBirth?: string;
  joiningDate: string;
  mobile?: string;
  email?: string;
  presentAddress?: string;
  permanentAddress?: string;
  branchId: number;
  departmentId: number;
  designationId: number;
  defaultShiftId?: number;
  active: boolean;
  education?: EmployeeEducationPayload[];
  experience?: EmployeeExperiencePayload[];
  salary?: EmployeeSalaryPayload[];
}

export interface FetchEmployeeParams {
  page?: number;
  limit?: number;
  search?: string;
}

export type EmployeeListResponse = HrListResponse<EmployeeData>;
