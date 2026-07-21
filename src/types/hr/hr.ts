export interface HrListResponse<T> {
  data: T[];
  total: number;
}

export interface HrSelectOption {
  value: string;
  label: string;
  meta?: string;
}

export type HrFormMode = "create" | "edit" | "view";

export interface AttendanceData {
  id: number;
  employee: string;
  attendanceDate: string;
  inTime: string;
  outTime: string;
  shift: string;
  late: boolean;
  earlyOut: boolean;
  absent: boolean;
  workedHours: string | number;
  overtimeHours: string | number;
}

export interface AttendanceFormData {
  employee: string;
  attendanceDate: string;
  inTime: string;
  outTime: string;
  shift: string;
  late: boolean;
  earlyOut: boolean;
  absent: boolean;
  workedHours: string;
  overtimeHours: string;
}

export interface MobileAttendanceData {
  id: number;
  employee: string;
  attendanceTime: string;
  latitude: string | number;
  longitude: string | number;
  attendanceType: string;
}

export interface MobileAttendanceFormData {
  employee: string;
  attendanceTime: string;
  latitude: string;
  longitude: string;
  attendanceType: string;
}

export interface DepartmentData {
  id: number;
  code: string | number;
  name: string | number;
  description: string | number;
}

export interface DepartmentFormData {
  code: string;
  name: string;
  description: string;
}

export interface DesignationData {
  id: number;
  code: string | number;
  name: string | number;
  grade: string | number;
}

export interface DesignationFormData {
  code: string;
  name: string;
  grade: string;
}

export interface BiometricDeviceData {
  id: number;
  deviceCode: string | number;
  deviceName: string | number;
  ipAddress: string | number;
  port: string | number;
}

export interface BiometricDeviceFormData {
  deviceCode: string;
  deviceName: string;
  ipAddress: string;
  port: string;
}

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
  id: number;
  employeeCode: string;
  fullName: string;
  mobile: string;
  email: string;
  department: string;
  designation: string;
  joiningDate: string;
  active: boolean;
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

export interface EmployeeConfirmationData {
  id: number;
  employee: string;
  confirmationDate: string;
  status: string;
  remarks: string;
}

export interface EmployeeConfirmationFormData {
  employee: string;
  confirmationDate: string;
  status: string;
  remarks: string;
}

export interface EmployeeIncrementData {
  id: number;
  employee: string;
  previousSalary: string | number;
  newSalary: string | number;
  incrementDate: string;
  remarks: string;
}

export interface EmployeeIncrementFormData {
  employee: string;
  previousSalary: string;
  newSalary: string;
  incrementDate: string;
  remarks: string;
}

export interface EmployeePromotionData {
  id: number;
  employee: string;
  previousDesignation: string;
  newDesignation: string;
  promotionDate: string;
  remarks: string;
}

export interface EmployeePromotionFormData {
  employee: string;
  previousDesignation: string;
  newDesignation: string;
  promotionDate: string;
  remarks: string;
}

export interface EmployeeRosterData {
  id: number;
  employee: string;
  dutyDate: string;
  shift: string;
  holiday: boolean;
  weeklyOff: boolean;
}

export interface EmployeeRosterFormData {
  employee: string;
  dutyDate: string;
  shift: string;
  holiday: boolean;
  weeklyOff: boolean;
}

export interface EmployeeTransferData {
  id: number;
  employee: string;
  previousBranch: string;
  newBranch: string;
  previousDepartment: string;
  newDepartment: string;
  transferDate: string;
  remarks: string;
}

export interface EmployeeTransferFormData {
  employee: string;
  previousBranch: string;
  newBranch: string;
  previousDepartment: string;
  newDepartment: string;
  transferDate: string;
  remarks: string;
}

export interface LoanInstallmentFormData {
  id: string;
  dueDate: string;
  amount: string;
}

export interface EmployeeLoanData {
  id: number;
  employee: string;
  amount: string | number;
  installment: string | number;
  months: string | number;
  paidMonths: string | number;
}

export interface EmployeeLoanFormData {
  employee: string;
  amount: string;
  installment: string;
  months: string;
  paidMonths: string;
  installments: LoanInstallmentFormData[];
}

export interface HolidayData {
  id: number;
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  type: string;
}

export interface HolidayFormData {
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  type: string;
}

export interface WeekendData {
  id: number;
  code: string;
  name: string;
  weekend1: string;
  weekend2: string;
}

export interface WeekendFormData {
  code: string;
  name: string;
  weekend1: string;
  weekend2: string;
}

export interface LeaveApplicationData {
  id: number;
  employee: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: string | number;
  reason: string;
  status: string;
}

export interface LeaveApplicationFormData {
  employee: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  days: string;
  reason: string;
  status: string;
}

export interface LeaveBalanceData {
  id: number;
  employee: string;
  leaveType: string;
  totalDays: string | number;
  usedDays: string | number;
  remainingDays: string | number;
  balanceDate: string;
}

export interface LeaveBalanceFormData {
  employee: string;
  leaveType: string;
  totalDays: string;
  usedDays: string;
  remainingDays: string;
  balanceDate: string;
}

export interface LeaveTypeData {
  id: number;
  name: string;
  description: string;
  days: string | number;
  type: string;
}

export interface LeaveTypeFormData {
  name: string;
  description: string;
  days: string;
  type: string;
}

export interface SalaryComponentData {
  id: number;
  name: string;
  description: string;
  type: string;
  calculationMethod: string;
  amount: string | number;
}

export interface SalaryComponentFormData {
  name: string;
  description: string;
  type: string;
  calculationMethod: string;
  amount: string;
}

export interface ProvidentFundData {
  id: number;
  employee: string;
  employeeContribution: string | number;
  employerContribution: string | number;
  totalContribution: string | number;
}

export interface ProvidentFundFormData {
  employee: string;
  employeeContribution: string;
  employerContribution: string;
}

export interface PayslipComponentFormData {
  id: string;
  salaryComponent: string;
  type: string;
  amount: string;
}

export interface PayslipData {
  id: number;
  employee: string;
  payrollProcess: string;
  processMonth: string | number;
  processYear: string | number;
  grossSalary: string | number;
  totalEarning: string | number;
  totalDeduction: string | number;
  netPayable: string | number;
  status: string;
}

export interface PayslipFormData {
  employee: string;
  payrollProcess: string;
  processMonth: string;
  processYear: string;
  grossSalary: string;
  totalEarning: string;
  totalDeduction: string;
  netPayable: string;
  status: string;
  components: PayslipComponentFormData[];
}

export interface PayrollProcessData {
  id: number;
  processDate: string;
  processMonth: string | number;
  processYear: string | number;
  status: string;
  totalEarning: string | number;
  totalDeduction: string | number;
  netPayment: string | number;
}

export interface PayrollProcessFormData {
  processDate: string;
  processMonth: string;
  processYear: string;
  status: string;
  totalEarning: string;
  totalDeduction: string;
  netPayment: string;
}

export interface ShiftData {
  id: number;
  code: string;
  name: string;
  inTime: string;
  outTime: string;
  graceMinutes: string | number;
}

export interface ShiftFormData {
  code: string;
  name: string;
  inTime: string;
  outTime: string;
  graceMinutes: string;
}

export interface TaxSlabData {
  id: number;
  fromAmount: string | number;
  toAmount: string | number;
  percentage: string | number;
}

export interface TaxSlabFormData {
  fromAmount: string;
  toAmount: string;
  percentage: string;
}

export type AttendanceListResponse = HrListResponse<AttendanceData>;
export type MobileAttendanceListResponse = HrListResponse<MobileAttendanceData>;
export type DepartmentListResponse = HrListResponse<DepartmentData>;
export type DesignationListResponse = HrListResponse<DesignationData>;
export type BiometricDeviceListResponse = HrListResponse<BiometricDeviceData>;
export type EmployeeListResponse = HrListResponse<EmployeeData>;
export type EmployeeConfirmationListResponse = HrListResponse<EmployeeConfirmationData>;
export type EmployeeIncrementListResponse = HrListResponse<EmployeeIncrementData>;
export type EmployeePromotionListResponse = HrListResponse<EmployeePromotionData>;
export type EmployeeRosterListResponse = HrListResponse<EmployeeRosterData>;
export type EmployeeTransferListResponse = HrListResponse<EmployeeTransferData>;
export type EmployeeLoanListResponse = HrListResponse<EmployeeLoanData>;
export type HolidayListResponse = HrListResponse<HolidayData>;
export type WeekendListResponse = HrListResponse<WeekendData>;
export type LeaveApplicationListResponse = HrListResponse<LeaveApplicationData>;
export type LeaveBalanceListResponse = HrListResponse<LeaveBalanceData>;
export type LeaveTypeListResponse = HrListResponse<LeaveTypeData>;
export type SalaryComponentListResponse = HrListResponse<SalaryComponentData>;
export type ProvidentFundListResponse = HrListResponse<ProvidentFundData>;
export type PayslipListResponse = HrListResponse<PayslipData>;
export type PayrollProcessListResponse = HrListResponse<PayrollProcessData>;
export type ShiftListResponse = HrListResponse<ShiftData>;
export type TaxSlabListResponse = HrListResponse<TaxSlabData>;
