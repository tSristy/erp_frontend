import type {
  AttendanceData,
  AttendanceFormData,
  BiometricDeviceData,
  BiometricDeviceFormData,
  DepartmentData,
  DepartmentFormData,
  DesignationData,
  DesignationFormData,
  EmployeeConfirmationData,
  EmployeeConfirmationFormData,
  EmployeeData,
  EmployeeEducationFormData,
  EmployeeExperienceFormData,
  EmployeeFormData,
  EmployeeIncrementData,
  EmployeeIncrementFormData,
  EmployeeLoanData,
  EmployeeLoanFormData,
  EmployeePromotionData,
  EmployeePromotionFormData,
  EmployeeRosterData,
  EmployeeRosterFormData,
  EmployeeSalaryFormData,
  EmployeeTransferData,
  EmployeeTransferFormData,
  HolidayData,
  HolidayFormData,
  HrListResponse,
  LeaveApplicationData,
  LeaveApplicationFormData,
  LeaveBalanceData,
  LeaveBalanceFormData,
  LeaveTypeData,
  LeaveTypeFormData,
  HrSelectOption,
  LoanInstallmentFormData,
  MobileAttendanceData,
  MobileAttendanceFormData,
  PayrollProcessData,
  PayrollProcessFormData,
  PayslipComponentFormData,
  PayslipData,
  PayslipFormData,
  ProvidentFundData,
  ProvidentFundFormData,
  SalaryComponentData,
  SalaryComponentFormData,
  ShiftData,
  ShiftFormData,
  TaxSlabData,
  TaxSlabFormData,
  WeekendData,
  WeekendFormData,
} from "@/types/hr/hr";

type FetchHrParams = {
  page: number;
  limit: number;
  search?: string;
};

export const hrSelectOptions: Record<string, HrSelectOption[]> = {
  employees: [
    { value: "EMP-001", label: "Ayesha Rahman", meta: "HR Executive" },
    { value: "EMP-002", label: "Tanvir Hasan", meta: "Sales Officer" },
    { value: "EMP-003", label: "Nusrat Jahan", meta: "Inventory Supervisor" },
    { value: "EMP-004", label: "Rezaul Karim", meta: "Payroll Officer" },
  ],
  branches: [
    { value: "HEAD-OFFICE", label: "Head Office", meta: "Dhaka" },
    { value: "WAREHOUSE", label: "Warehouse Branch", meta: "Savar" },
    { value: "CHITTAGONG", label: "Chittagong Branch", meta: "Chattogram" },
  ],
  departments: [
    { value: "HR", label: "Human Resources" },
    { value: "OPS", label: "Operations" },
    { value: "SALES", label: "Sales" },
    { value: "INV", label: "Inventory" },
  ],
  designations: [
    { value: "HR-EXEC", label: "HR Executive", meta: "G2" },
    { value: "SALES-OFF", label: "Sales Officer", meta: "G3" },
    { value: "INV-SUP", label: "Inventory Supervisor", meta: "G2" },
    { value: "PAY-OFF", label: "Payroll Officer", meta: "G2" },
  ],
  shifts: [
    { value: "GENERAL", label: "General Shift", meta: "09:00 AM - 06:00 PM" },
    { value: "MORNING", label: "Morning Shift", meta: "07:00 AM - 03:00 PM" },
    { value: "NIGHT", label: "Night Shift", meta: "10:00 PM - 06:00 AM" },
  ],
  attendanceTypes: [
    { value: "IN", label: "Check In" },
    { value: "OUT", label: "Check Out" },
    { value: "BREAK_IN", label: "Break In" },
    { value: "BREAK_OUT", label: "Break Out" },
  ],
  designationGrades: [
    { value: "G1", label: "Grade 1" },
    { value: "G2", label: "Grade 2" },
    { value: "G3", label: "Grade 3" },
    { value: "G4", label: "Grade 4" },
  ],
  genders: [
    { value: "Male", label: "Male" },
    { value: "Female", label: "Female" },
    { value: "Other", label: "Other" },
  ],
  maritalStatuses: [
    { value: "Single", label: "Single" },
    { value: "Married", label: "Married" },
    { value: "Divorced", label: "Divorced" },
    { value: "Widowed", label: "Widowed" },
  ],
  confirmationStatuses: [
    { value: "Pending", label: "Pending" },
    { value: "Confirmed", label: "Confirmed" },
    { value: "Rejected", label: "Rejected" },
  ],

  holidayTypes: [
    { value: "National", label: "National" },
    { value: "Company", label: "Company" },
    { value: "Religious", label: "Religious" },
    { value: "Other", label: "Other" },
  ],
  weekDays: [
    { value: "Sunday", label: "Sunday" },
    { value: "Monday", label: "Monday" },
    { value: "Tuesday", label: "Tuesday" },
    { value: "Wednesday", label: "Wednesday" },
    { value: "Thursday", label: "Thursday" },
    { value: "Friday", label: "Friday" },
    { value: "Saturday", label: "Saturday" },
  ],
  leaveTypes: [
    { value: "CL", label: "Casual Leave", meta: "10 days" },
    { value: "SL", label: "Sick Leave", meta: "14 days" },
    { value: "EL", label: "Earned Leave", meta: "18 days" },
  ],
  leaveTypeCategories: [
    { value: "Casual", label: "Casual" },
    { value: "Sick", label: "Sick" },
    { value: "Earned", label: "Earned" },
    { value: "Maternity", label: "Maternity" },
    { value: "Unpaid", label: "Unpaid" },
  ],
  leaveApplicationStatuses: [
    { value: "Pending", label: "Pending" },
    { value: "Approved", label: "Approved" },
    { value: "Rejected", label: "Rejected" },
  ],
  salaryComponentTypes: [
    { value: "Earning", label: "Earning" },
    { value: "Deduction", label: "Deduction" },
  ],
  calculationMethods: [
    { value: "Fixed", label: "Fixed" },
    { value: "Percentage", label: "Percentage" },
  ],
  salaryComponents: [
    { value: "BASIC", label: "Basic Salary", meta: "Earning" },
    { value: "HOUSE_RENT", label: "House Rent", meta: "Earning" },
    { value: "MEDICAL", label: "Medical Allowance", meta: "Earning" },
    { value: "PF_DEDUCTION", label: "Provident Fund", meta: "Deduction" },
    { value: "TAX_DEDUCTION", label: "Tax Deduction", meta: "Deduction" },
  ],
  payrollProcesses: [
    { value: "PAY-2026-07", label: "July 2026 Payroll", meta: "Draft" },
    { value: "PAY-2026-06", label: "June 2026 Payroll", meta: "Approved" },
  ],
  payrollStatuses: [
    { value: "Draft", label: "Draft" },
    { value: "Approved", label: "Approved" },
    { value: "Paid", label: "Paid" },
  ],
  payslipStatuses: [
    { value: "Draft", label: "Draft" },
    { value: "Generated", label: "Generated" },
    { value: "Paid", label: "Paid" },
  ],
  months: [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ],
};

// Start - Temporary HR list static data for frontend testing.
// Replace with ERP backend API calls when backend HR APIs are ready.

const attendanceListSeed: AttendanceData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    attendanceDate: "2026-07-01",
    inTime: "2026-07-01T09:05",
    outTime: "2026-07-01T18:10",
    shift: "General Shift",
    late: true,
    earlyOut: false,
    absent: false,
    workedHours: "8.50",
    overtimeHours: "0.25",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    attendanceDate: "2026-07-01",
    inTime: "2026-07-01T08:55",
    outTime: "2026-07-01T18:00",
    shift: "General Shift",
    late: false,
    earlyOut: false,
    absent: false,
    workedHours: "8.75",
    overtimeHours: "0.00",
  },
];

const mobileAttendanceListSeed: MobileAttendanceData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    attendanceTime: "2026-07-01T09:04",
    latitude: "23.780887",
    longitude: "90.279237",
    attendanceType: "IN",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    attendanceTime: "2026-07-01T18:03",
    latitude: "23.810331",
    longitude: "90.412521",
    attendanceType: "OUT",
  },
];

const departmentListSeed: DepartmentData[] = [
  {
    id: 1,
    code: "HR",
    name: "Human Resources",
    description: "Employee lifecycle, attendance, leave, and payroll coordination.",
  },
  {
    id: 2,
    code: "OPS",
    name: "Operations",
    description: "Daily business operations and workforce coordination.",
  },
];

const designationListSeed: DesignationData[] = [
  { id: 1, code: "HR-EXEC", name: "HR Executive", grade: "G2" },
  { id: 2, code: "SALES-OFF", name: "Sales Officer", grade: "G3" },
];

const biometricDeviceListSeed: BiometricDeviceData[] = [
  {
    id: 1,
    deviceCode: "BIO-DHK-01",
    deviceName: "Head Office Entry Device",
    ipAddress: "192.168.10.25",
    port: "4370",
  },
  {
    id: 2,
    deviceCode: "BIO-WH-01",
    deviceName: "Warehouse Gate Device",
    ipAddress: "192.168.20.40",
    port: "4370",
  },
];

const employeeListSeed: EmployeeData[] = [
  {
    id: 1,
    employeeCode: "EMP-001",
    fullName: "Ayesha Rahman",
    mobile: "+8801711111111",
    email: "ayesha.rahman@example.com",
    department: "Human Resources",
    designation: "HR Executive",
    joiningDate: "2025-01-10",
    active: true,
  },
  {
    id: 2,
    employeeCode: "EMP-002",
    fullName: "Tanvir Hasan",
    mobile: "+8801722222222",
    email: "tanvir.hasan@example.com",
    department: "Sales",
    designation: "Sales Officer",
    joiningDate: "2025-03-15",
    active: true,
  },
  {
    id: 3,
    employeeCode: "EMP-003",
    fullName: "Nusrat Jahan",
    mobile: "+8801733333333",
    email: "nusrat.jahan@example.com",
    department: "Inventory",
    designation: "Inventory Supervisor",
    joiningDate: "2024-11-05",
    active: false,
  },
];

const employeeConfirmationListSeed: EmployeeConfirmationData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    confirmationDate: "2025-07-10",
    status: "Confirmed",
    remarks: "Completed probation period successfully.",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    confirmationDate: "2025-09-15",
    status: "Pending",
    remarks: "Waiting for department review.",
  },
];

const employeeIncrementListSeed: EmployeeIncrementData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    previousSalary: "45000",
    newSalary: "52000",
    incrementDate: "2026-01-01",
    remarks: "Annual performance increment.",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    previousSalary: "38000",
    newSalary: "42000",
    incrementDate: "2026-01-01",
    remarks: "Sales target achievement increment.",
  },
];

const employeePromotionListSeed: EmployeePromotionData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    previousDesignation: "HR Executive",
    newDesignation: "Payroll Officer",
    promotionDate: "2026-03-01",
    remarks: "Promoted to payroll responsibility.",
  },
  {
    id: 2,
    employee: "Nusrat Jahan",
    previousDesignation: "Sales Officer",
    newDesignation: "Inventory Supervisor",
    promotionDate: "2026-04-01",
    remarks: "Moved to inventory supervision role.",
  },
];

const employeeRosterListSeed: EmployeeRosterData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    dutyDate: "2026-07-10",
    shift: "General Shift",
    holiday: false,
    weeklyOff: false,
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    dutyDate: "2026-07-11",
    shift: "Morning Shift",
    holiday: false,
    weeklyOff: true,
  },
];

const employeeTransferListSeed: EmployeeTransferData[] = [
  {
    id: 1,
    employee: "Tanvir Hasan",
    previousBranch: "Head Office",
    newBranch: "Chittagong Branch",
    previousDepartment: "Sales",
    newDepartment: "Operations",
    transferDate: "2026-05-01",
    remarks: "Transferred for regional sales coordination.",
  },
  {
    id: 2,
    employee: "Nusrat Jahan",
    previousBranch: "Warehouse Branch",
    newBranch: "Head Office",
    previousDepartment: "Inventory",
    newDepartment: "Operations",
    transferDate: "2026-05-15",
    remarks: "Moved to central operation team.",
  },
];

const employeeLoanListSeed: EmployeeLoanData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    amount: "120000",
    installment: "10000",
    months: "12",
    paidMonths: "3",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    amount: "60000",
    installment: "5000",
    months: "12",
    paidMonths: "1",
  },
];


const holidayListSeed: HolidayData[] = [
  {
    id: 1,
    code: "HOL-EID-26",
    name: "Eid Holiday",
    fromDate: "2026-03-20",
    toDate: "2026-03-24",
    type: "Religious",
  },
  {
    id: 2,
    code: "HOL-VIC-26",
    name: "Victory Day",
    fromDate: "2026-12-16",
    toDate: "2026-12-16",
    type: "National",
  },
];

const weekendListSeed: WeekendData[] = [
  {
    id: 1,
    code: "WEEK-BD-01",
    name: "Bangladesh Standard Weekend",
    weekend1: "Friday",
    weekend2: "Saturday",
  },
  {
    id: 2,
    code: "WEEK-OPS-01",
    name: "Operations Weekend",
    weekend1: "Friday",
    weekend2: "",
  },
];

const leaveApplicationListSeed: LeaveApplicationData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    leaveType: "Casual Leave",
    fromDate: "2026-07-15",
    toDate: "2026-07-16",
    days: "2",
    reason: "Family work",
    status: "Pending",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    leaveType: "Sick Leave",
    fromDate: "2026-07-05",
    toDate: "2026-07-05",
    days: "1",
    reason: "Medical rest",
    status: "Approved",
  },
];

const leaveBalanceListSeed: LeaveBalanceData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    leaveType: "Casual Leave",
    totalDays: "10",
    usedDays: "3",
    remainingDays: "7",
    balanceDate: "2026-07-01",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    leaveType: "Sick Leave",
    totalDays: "14",
    usedDays: "2",
    remainingDays: "12",
    balanceDate: "2026-07-01",
  },
];

const leaveTypeListSeed: LeaveTypeData[] = [
  {
    id: 1,
    name: "Casual Leave",
    description: "Short personal leave allocation for regular employees.",
    days: "10",
    type: "Casual",
  },
  {
    id: 2,
    name: "Sick Leave",
    description: "Medical leave allocation for employee sickness.",
    days: "14",
    type: "Sick",
  },
];


const salaryComponentListSeed: SalaryComponentData[] = [
  {
    id: 1,
    name: "Basic Salary",
    description: "Fixed basic salary component for payroll calculation.",
    type: "Earning",
    calculationMethod: "Fixed",
    amount: "30000",
  },
  {
    id: 2,
    name: "Provident Fund",
    description: "Monthly provident fund deduction component.",
    type: "Deduction",
    calculationMethod: "Percentage",
    amount: "10",
  },
];

const providentFundListSeed: ProvidentFundData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    employeeContribution: "5200",
    employerContribution: "5200",
    totalContribution: "10400",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    employeeContribution: "4200",
    employerContribution: "4200",
    totalContribution: "8400",
  },
];

const payslipListSeed: PayslipData[] = [
  {
    id: 1,
    employee: "Ayesha Rahman",
    payrollProcess: "July 2026 Payroll",
    processMonth: "7",
    processYear: "2026",
    grossSalary: "52000",
    totalEarning: "58000",
    totalDeduction: "6200",
    netPayable: "51800",
    status: "Generated",
  },
  {
    id: 2,
    employee: "Tanvir Hasan",
    payrollProcess: "July 2026 Payroll",
    processMonth: "7",
    processYear: "2026",
    grossSalary: "42000",
    totalEarning: "47000",
    totalDeduction: "5100",
    netPayable: "41900",
    status: "Draft",
  },
];

const payrollProcessListSeed: PayrollProcessData[] = [
  {
    id: 1,
    processDate: "2026-07-31",
    processMonth: "7",
    processYear: "2026",
    status: "Draft",
    totalEarning: "105000",
    totalDeduction: "11300",
    netPayment: "93700",
  },
  {
    id: 2,
    processDate: "2026-06-30",
    processMonth: "6",
    processYear: "2026",
    status: "Approved",
    totalEarning: "99000",
    totalDeduction: "10800",
    netPayment: "88200",
  },
];

const shiftListSeed: ShiftData[] = [
  {
    id: 1,
    code: "GENERAL",
    name: "General Shift",
    inTime: "09:00",
    outTime: "18:00",
    graceMinutes: "10",
  },
  {
    id: 2,
    code: "MORNING",
    name: "Morning Shift",
    inTime: "07:00",
    outTime: "15:00",
    graceMinutes: "5",
  },
];

const taxSlabListSeed: TaxSlabData[] = [
  {
    id: 1,
    fromAmount: "0",
    toAmount: "300000",
    percentage: "0",
  },
  {
    id: 2,
    fromAmount: "300001",
    toAmount: "700000",
    percentage: "10",
  },
];

// End - Temporary HR list static data for frontend testing.

// Start - Temporary HR form static data for frontend testing.
// Replace with ERP backend API calls when backend HR APIs are ready.

export const emptyAttendanceFormData: AttendanceFormData = {
  employee: "",
  attendanceDate: "",
  inTime: "",
  outTime: "",
  shift: "",
  late: false,
  earlyOut: false,
  absent: false,
  workedHours: "0",
  overtimeHours: "0",
};

export const emptyMobileAttendanceFormData: MobileAttendanceFormData = {
  employee: "",
  attendanceTime: "",
  latitude: "",
  longitude: "",
  attendanceType: "",
};

export const emptyDepartmentFormData: DepartmentFormData = {
  code: "",
  name: "",
  description: "",
};

export const emptyDesignationFormData: DesignationFormData = {
  code: "",
  name: "",
  grade: "",
};

export const emptyBiometricDeviceFormData: BiometricDeviceFormData = {
  deviceCode: "",
  deviceName: "",
  ipAddress: "",
  port: "4370",
};

export const emptyEmployeeFormData: EmployeeFormData = {
  employeeCode: "",
  firstName: "",
  lastName: "",
  fullName: "",
  gender: "",
  maritalStatus: "",
  dateOfBirth: "",
  joiningDate: "",
  mobile: "",
  email: "",
  presentAddress: "",
  permanentAddress: "",
  branch: "",
  department: "",
  designation: "",
  defaultShift: "",
  active: true,
  education: [],
  experience: [],
  salary: [],
};

export const emptyEmployeeConfirmationFormData: EmployeeConfirmationFormData = {
  employee: "",
  confirmationDate: "",
  status: "Pending",
  remarks: "",
};

export const emptyEmployeeIncrementFormData: EmployeeIncrementFormData = {
  employee: "",
  previousSalary: "0",
  newSalary: "0",
  incrementDate: "",
  remarks: "",
};

export const emptyEmployeePromotionFormData: EmployeePromotionFormData = {
  employee: "",
  previousDesignation: "",
  newDesignation: "",
  promotionDate: "",
  remarks: "",
};

export const emptyEmployeeRosterFormData: EmployeeRosterFormData = {
  employee: "",
  dutyDate: "",
  shift: "",
  holiday: false,
  weeklyOff: false,
};

export const emptyEmployeeTransferFormData: EmployeeTransferFormData = {
  employee: "",
  previousBranch: "",
  newBranch: "",
  previousDepartment: "",
  newDepartment: "",
  transferDate: "",
  remarks: "",
};

export const emptyEmployeeLoanFormData: EmployeeLoanFormData = {
  employee: "",
  amount: "0",
  installment: "0",
  months: "0",
  paidMonths: "0",
  installments: [],
};


export const emptyHolidayFormData: HolidayFormData = {
  code: "",
  name: "",
  fromDate: "",
  toDate: "",
  type: "",
};

export const emptyWeekendFormData: WeekendFormData = {
  code: "",
  name: "",
  weekend1: "Friday",
  weekend2: "Saturday",
};

export const emptyLeaveApplicationFormData: LeaveApplicationFormData = {
  employee: "",
  leaveType: "",
  fromDate: "",
  toDate: "",
  days: "0",
  reason: "",
  status: "Pending",
};

export const emptyLeaveBalanceFormData: LeaveBalanceFormData = {
  employee: "",
  leaveType: "",
  totalDays: "0",
  usedDays: "0",
  remainingDays: "0",
  balanceDate: "",
};

export const emptyLeaveTypeFormData: LeaveTypeFormData = {
  name: "",
  description: "",
  days: "0",
  type: "",
};


export const emptySalaryComponentFormData: SalaryComponentFormData = {
  name: "",
  description: "",
  type: "Earning",
  calculationMethod: "Fixed",
  amount: "0",
};

export const emptyProvidentFundFormData: ProvidentFundFormData = {
  employee: "",
  employeeContribution: "0",
  employerContribution: "0",
};

export const emptyPayslipFormData: PayslipFormData = {
  employee: "",
  payrollProcess: "",
  processMonth: "",
  processYear: "",
  grossSalary: "0",
  totalEarning: "0",
  totalDeduction: "0",
  netPayable: "0",
  status: "Draft",
  components: [],
};

export const emptyPayrollProcessFormData: PayrollProcessFormData = {
  processDate: "",
  processMonth: "",
  processYear: "",
  status: "Draft",
  totalEarning: "0",
  totalDeduction: "0",
  netPayment: "0",
};

export const emptyShiftFormData: ShiftFormData = {
  code: "",
  name: "",
  inTime: "",
  outTime: "",
  graceMinutes: "0",
};

export const emptyTaxSlabFormData: TaxSlabFormData = {
  fromAmount: "0",
  toAmount: "0",
  percentage: "0",
};

const attendanceFormSeed: Record<string, AttendanceFormData> = {
  "1": {
    employee: "EMP-001",
    attendanceDate: "2026-07-01",
    inTime: "2026-07-01T09:05",
    outTime: "2026-07-01T18:10",
    shift: "GENERAL",
    late: true,
    earlyOut: false,
    absent: false,
    workedHours: "8.50",
    overtimeHours: "0.25",
  },
  "2": {
    employee: "EMP-002",
    attendanceDate: "2026-07-01",
    inTime: "2026-07-01T08:55",
    outTime: "2026-07-01T18:00",
    shift: "GENERAL",
    late: false,
    earlyOut: false,
    absent: false,
    workedHours: "8.75",
    overtimeHours: "0.00",
  },
};

const mobileAttendanceFormSeed: Record<string, MobileAttendanceFormData> = {
  "1": {
    employee: "EMP-001",
    attendanceTime: "2026-07-01T09:04",
    latitude: "23.780887",
    longitude: "90.279237",
    attendanceType: "IN",
  },
  "2": {
    employee: "EMP-002",
    attendanceTime: "2026-07-01T18:03",
    latitude: "23.810331",
    longitude: "90.412521",
    attendanceType: "OUT",
  },
};

const departmentFormSeed: Record<string, DepartmentFormData> = {
  "1": {
    code: "HR",
    name: "Human Resources",
    description: "Employee lifecycle, attendance, leave, and payroll coordination.",
  },
  "2": {
    code: "OPS",
    name: "Operations",
    description: "Daily business operations and workforce coordination.",
  },
};

const designationFormSeed: Record<string, DesignationFormData> = {
  "1": { code: "HR-EXEC", name: "HR Executive", grade: "G2" },
  "2": { code: "SALES-OFF", name: "Sales Officer", grade: "G3" },
};

const biometricDeviceFormSeed: Record<string, BiometricDeviceFormData> = {
  "1": {
    deviceCode: "BIO-DHK-01",
    deviceName: "Head Office Entry Device",
    ipAddress: "192.168.10.25",
    port: "4370",
  },
  "2": {
    deviceCode: "BIO-WH-01",
    deviceName: "Warehouse Gate Device",
    ipAddress: "192.168.20.40",
    port: "4370",
  },
};

const employeeFormSeed: Record<string, EmployeeFormData> = {
  "1": {
    employeeCode: "EMP-001",
    firstName: "Ayesha",
    lastName: "Rahman",
    fullName: "Ayesha Rahman",
    gender: "Female",
    maritalStatus: "Married",
    dateOfBirth: "1994-02-14",
    joiningDate: "2025-01-10",
    mobile: "+8801711111111",
    email: "ayesha.rahman@example.com",
    presentAddress: "Mirpur, Dhaka",
    permanentAddress: "Bogura, Bangladesh",
    branch: "HEAD-OFFICE",
    department: "HR",
    designation: "HR-EXEC",
    defaultShift: "GENERAL",
    active: true,
    education: [
      { id: "edu-1", degreeName: "BBA", institute: "University of Dhaka", passingYear: "2016" },
      { id: "edu-2", degreeName: "MBA", institute: "North South University", passingYear: "2018" },
    ],
    experience: [
      { id: "exp-1", companyName: "ABC Group", designation: "HR Officer", fromDate: "2019-01-01", toDate: "2024-12-31" },
    ],
    salary: [{ id: "sal-1", grossSalary: "52000" }],
  },
  "2": {
    employeeCode: "EMP-002",
    firstName: "Tanvir",
    lastName: "Hasan",
    fullName: "Tanvir Hasan",
    gender: "Male",
    maritalStatus: "Single",
    dateOfBirth: "1996-06-20",
    joiningDate: "2025-03-15",
    mobile: "+8801722222222",
    email: "tanvir.hasan@example.com",
    presentAddress: "Uttara, Dhaka",
    permanentAddress: "Cumilla, Bangladesh",
    branch: "HEAD-OFFICE",
    department: "SALES",
    designation: "SALES-OFF",
    defaultShift: "GENERAL",
    active: true,
    education: [{ id: "edu-1", degreeName: "BCom", institute: "National University", passingYear: "2018" }],
    experience: [{ id: "exp-1", companyName: "Retail Hub", designation: "Sales Executive", fromDate: "2020-02-01", toDate: "2025-02-28" }],
    salary: [{ id: "sal-1", grossSalary: "42000" }],
  },
};

const employeeConfirmationFormSeed: Record<string, EmployeeConfirmationFormData> = {
  "1": {
    employee: "EMP-001",
    confirmationDate: "2025-07-10",
    status: "Confirmed",
    remarks: "Completed probation period successfully.",
  },
  "2": {
    employee: "EMP-002",
    confirmationDate: "2025-09-15",
    status: "Pending",
    remarks: "Waiting for department review.",
  },
};

const employeeIncrementFormSeed: Record<string, EmployeeIncrementFormData> = {
  "1": {
    employee: "EMP-001",
    previousSalary: "45000",
    newSalary: "52000",
    incrementDate: "2026-01-01",
    remarks: "Annual performance increment.",
  },
  "2": {
    employee: "EMP-002",
    previousSalary: "38000",
    newSalary: "42000",
    incrementDate: "2026-01-01",
    remarks: "Sales target achievement increment.",
  },
};

const employeePromotionFormSeed: Record<string, EmployeePromotionFormData> = {
  "1": {
    employee: "EMP-001",
    previousDesignation: "HR-EXEC",
    newDesignation: "PAY-OFF",
    promotionDate: "2026-03-01",
    remarks: "Promoted to payroll responsibility.",
  },
  "2": {
    employee: "EMP-003",
    previousDesignation: "SALES-OFF",
    newDesignation: "INV-SUP",
    promotionDate: "2026-04-01",
    remarks: "Moved to inventory supervision role.",
  },
};

const employeeRosterFormSeed: Record<string, EmployeeRosterFormData> = {
  "1": {
    employee: "EMP-001",
    dutyDate: "2026-07-10",
    shift: "GENERAL",
    holiday: false,
    weeklyOff: false,
  },
  "2": {
    employee: "EMP-002",
    dutyDate: "2026-07-11",
    shift: "MORNING",
    holiday: false,
    weeklyOff: true,
  },
};

const employeeTransferFormSeed: Record<string, EmployeeTransferFormData> = {
  "1": {
    employee: "EMP-002",
    previousBranch: "HEAD-OFFICE",
    newBranch: "CHITTAGONG",
    previousDepartment: "SALES",
    newDepartment: "OPS",
    transferDate: "2026-05-01",
    remarks: "Transferred for regional sales coordination.",
  },
  "2": {
    employee: "EMP-003",
    previousBranch: "WAREHOUSE",
    newBranch: "HEAD-OFFICE",
    previousDepartment: "INV",
    newDepartment: "OPS",
    transferDate: "2026-05-15",
    remarks: "Moved to central operation team.",
  },
};

const employeeLoanFormSeed: Record<string, EmployeeLoanFormData> = {
  "1": {
    employee: "EMP-001",
    amount: "120000",
    installment: "10000",
    months: "12",
    paidMonths: "3",
    installments: [
      { id: "ins-1", dueDate: "2026-01-31", amount: "10000" },
      { id: "ins-2", dueDate: "2026-02-28", amount: "10000" },
      { id: "ins-3", dueDate: "2026-03-31", amount: "10000" },
    ],
  },
  "2": {
    employee: "EMP-002",
    amount: "60000",
    installment: "5000",
    months: "12",
    paidMonths: "1",
    installments: [
      { id: "ins-1", dueDate: "2026-02-28", amount: "5000" },
      { id: "ins-2", dueDate: "2026-03-31", amount: "5000" },
    ],
  },
};


const holidayFormSeed: Record<string, HolidayFormData> = {
  "1": {
    code: "HOL-EID-26",
    name: "Eid Holiday",
    fromDate: "2026-03-20",
    toDate: "2026-03-24",
    type: "Religious",
  },
  "2": {
    code: "HOL-VIC-26",
    name: "Victory Day",
    fromDate: "2026-12-16",
    toDate: "2026-12-16",
    type: "National",
  },
};

const weekendFormSeed: Record<string, WeekendFormData> = {
  "1": {
    code: "WEEK-BD-01",
    name: "Bangladesh Standard Weekend",
    weekend1: "Friday",
    weekend2: "Saturday",
  },
  "2": {
    code: "WEEK-OPS-01",
    name: "Operations Weekend",
    weekend1: "Friday",
    weekend2: "",
  },
};

const leaveApplicationFormSeed: Record<string, LeaveApplicationFormData> = {
  "1": {
    employee: "EMP-001",
    leaveType: "CL",
    fromDate: "2026-07-15",
    toDate: "2026-07-16",
    days: "2",
    reason: "Family work",
    status: "Pending",
  },
  "2": {
    employee: "EMP-002",
    leaveType: "SL",
    fromDate: "2026-07-05",
    toDate: "2026-07-05",
    days: "1",
    reason: "Medical rest",
    status: "Approved",
  },
};

const leaveBalanceFormSeed: Record<string, LeaveBalanceFormData> = {
  "1": {
    employee: "EMP-001",
    leaveType: "CL",
    totalDays: "10",
    usedDays: "3",
    remainingDays: "7",
    balanceDate: "2026-07-01",
  },
  "2": {
    employee: "EMP-002",
    leaveType: "SL",
    totalDays: "14",
    usedDays: "2",
    remainingDays: "12",
    balanceDate: "2026-07-01",
  },
};

const leaveTypeFormSeed: Record<string, LeaveTypeFormData> = {
  "1": {
    name: "Casual Leave",
    description: "Short personal leave allocation for regular employees.",
    days: "10",
    type: "Casual",
  },
  "2": {
    name: "Sick Leave",
    description: "Medical leave allocation for employee sickness.",
    days: "14",
    type: "Sick",
  },
};


const salaryComponentFormSeed: Record<string, SalaryComponentFormData> = {
  "1": {
    name: "Basic Salary",
    description: "Fixed basic salary component for payroll calculation.",
    type: "Earning",
    calculationMethod: "Fixed",
    amount: "30000",
  },
  "2": {
    name: "Provident Fund",
    description: "Monthly provident fund deduction component.",
    type: "Deduction",
    calculationMethod: "Percentage",
    amount: "10",
  },
};

const providentFundFormSeed: Record<string, ProvidentFundFormData> = {
  "1": {
    employee: "EMP-001",
    employeeContribution: "5200",
    employerContribution: "5200",
  },
  "2": {
    employee: "EMP-002",
    employeeContribution: "4200",
    employerContribution: "4200",
  },
};

const payslipFormSeed: Record<string, PayslipFormData> = {
  "1": {
    employee: "EMP-001",
    payrollProcess: "PAY-2026-07",
    processMonth: "7",
    processYear: "2026",
    grossSalary: "52000",
    totalEarning: "58000",
    totalDeduction: "6200",
    netPayable: "51800",
    status: "Generated",
    components: [
      { id: "psc-1", salaryComponent: "BASIC", type: "Earning", amount: "52000" },
      { id: "psc-2", salaryComponent: "HOUSE_RENT", type: "Earning", amount: "6000" },
      { id: "psc-3", salaryComponent: "PF_DEDUCTION", type: "Deduction", amount: "5200" },
      { id: "psc-4", salaryComponent: "TAX_DEDUCTION", type: "Deduction", amount: "1000" },
    ],
  },
  "2": {
    employee: "EMP-002",
    payrollProcess: "PAY-2026-07",
    processMonth: "7",
    processYear: "2026",
    grossSalary: "42000",
    totalEarning: "47000",
    totalDeduction: "5100",
    netPayable: "41900",
    status: "Draft",
    components: [
      { id: "psc-1", salaryComponent: "BASIC", type: "Earning", amount: "42000" },
      { id: "psc-2", salaryComponent: "MEDICAL", type: "Earning", amount: "5000" },
      { id: "psc-3", salaryComponent: "PF_DEDUCTION", type: "Deduction", amount: "4200" },
      { id: "psc-4", salaryComponent: "TAX_DEDUCTION", type: "Deduction", amount: "900" },
    ],
  },
};

const payrollProcessFormSeed: Record<string, PayrollProcessFormData> = {
  "1": {
    processDate: "2026-07-31",
    processMonth: "7",
    processYear: "2026",
    status: "Draft",
    totalEarning: "105000",
    totalDeduction: "11300",
    netPayment: "93700",
  },
  "2": {
    processDate: "2026-06-30",
    processMonth: "6",
    processYear: "2026",
    status: "Approved",
    totalEarning: "99000",
    totalDeduction: "10800",
    netPayment: "88200",
  },
};

const shiftFormSeed: Record<string, ShiftFormData> = {
  "1": {
    code: "GENERAL",
    name: "General Shift",
    inTime: "09:00",
    outTime: "18:00",
    graceMinutes: "10",
  },
  "2": {
    code: "MORNING",
    name: "Morning Shift",
    inTime: "07:00",
    outTime: "15:00",
    graceMinutes: "5",
  },
};

const taxSlabFormSeed: Record<string, TaxSlabFormData> = {
  "1": {
    fromAmount: "0",
    toAmount: "300000",
    percentage: "0",
  },
  "2": {
    fromAmount: "300001",
    toAmount: "700000",
    percentage: "10",
  },
};

// End - Temporary HR form static data for frontend testing.

export async function fetchAttendances(
  params: FetchHrParams,
): Promise<HrListResponse<AttendanceData>> {
  return filterAndPaginate(attendanceListSeed, params, [
    "employee",
    "attendanceDate",
    "shift",
  ]);
}

export async function fetchMobileAttendances(
  params: FetchHrParams,
): Promise<HrListResponse<MobileAttendanceData>> {
  return filterAndPaginate(mobileAttendanceListSeed, params, [
    "employee",
    "attendanceTime",
    "attendanceType",
  ]);
}

export async function fetchDepartments(
  params: FetchHrParams,
): Promise<HrListResponse<DepartmentData>> {
  return filterAndPaginate(departmentListSeed, params, ["code", "name", "description"]);
}

export async function fetchDesignations(
  params: FetchHrParams,
): Promise<HrListResponse<DesignationData>> {
  return filterAndPaginate(designationListSeed, params, ["code", "name", "grade"]);
}

export async function fetchBiometricDevices(
  params: FetchHrParams,
): Promise<HrListResponse<BiometricDeviceData>> {
  return filterAndPaginate(biometricDeviceListSeed, params, [
    "deviceCode",
    "deviceName",
    "ipAddress",
    "port",
  ]);
}

export async function fetchEmployees(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeData>> {
  return filterAndPaginate(employeeListSeed, params, [
    "employeeCode",
    "fullName",
    "mobile",
    "email",
    "department",
    "designation",
  ]);
}

export async function fetchEmployeeConfirmations(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeConfirmationData>> {
  return filterAndPaginate(employeeConfirmationListSeed, params, ["employee", "confirmationDate", "status", "remarks"]);
}

export async function fetchEmployeeIncrements(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeIncrementData>> {
  return filterAndPaginate(employeeIncrementListSeed, params, ["employee", "incrementDate", "remarks"]);
}

export async function fetchEmployeePromotions(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeePromotionData>> {
  return filterAndPaginate(employeePromotionListSeed, params, ["employee", "previousDesignation", "newDesignation", "promotionDate", "remarks"]);
}

export async function fetchEmployeeRosters(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeRosterData>> {
  return filterAndPaginate(employeeRosterListSeed, params, ["employee", "dutyDate", "shift"]);
}

export async function fetchEmployeeTransfers(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeTransferData>> {
  return filterAndPaginate(employeeTransferListSeed, params, ["employee", "previousBranch", "newBranch", "previousDepartment", "newDepartment", "transferDate", "remarks"]);
}

export async function fetchEmployeeLoans(
  params: FetchHrParams,
): Promise<HrListResponse<EmployeeLoanData>> {
  return filterAndPaginate(employeeLoanListSeed, params, ["employee"]);
}


export async function fetchHolidays(
  params: FetchHrParams,
): Promise<HrListResponse<HolidayData>> {
  return filterAndPaginate(holidayListSeed, params, ["code", "name", "fromDate", "toDate", "type"]);
}

export async function fetchWeekends(
  params: FetchHrParams,
): Promise<HrListResponse<WeekendData>> {
  return filterAndPaginate(weekendListSeed, params, ["code", "name", "weekend1", "weekend2"]);
}

export async function fetchLeaveApplications(
  params: FetchHrParams,
): Promise<HrListResponse<LeaveApplicationData>> {
  return filterAndPaginate(leaveApplicationListSeed, params, ["employee", "leaveType", "fromDate", "toDate", "reason", "status"]);
}

export async function fetchLeaveBalances(
  params: FetchHrParams,
): Promise<HrListResponse<LeaveBalanceData>> {
  return filterAndPaginate(leaveBalanceListSeed, params, ["employee", "leaveType", "balanceDate"]);
}

export async function fetchLeaveTypes(
  params: FetchHrParams,
): Promise<HrListResponse<LeaveTypeData>> {
  return filterAndPaginate(leaveTypeListSeed, params, ["name", "description", "type"]);
}



export async function fetchSalaryComponents(
  params: FetchHrParams,
): Promise<HrListResponse<SalaryComponentData>> {
  return filterAndPaginate(salaryComponentListSeed, params, ["name", "description", "type", "calculationMethod"]);
}

export async function fetchProvidentFunds(
  params: FetchHrParams,
): Promise<HrListResponse<ProvidentFundData>> {
  return filterAndPaginate(providentFundListSeed, params, ["employee"]);
}

export async function fetchPayslips(
  params: FetchHrParams,
): Promise<HrListResponse<PayslipData>> {
  return filterAndPaginate(payslipListSeed, params, ["employee", "payrollProcess", "status"]);
}

export async function fetchPayrollProcesses(
  params: FetchHrParams,
): Promise<HrListResponse<PayrollProcessData>> {
  return filterAndPaginate(payrollProcessListSeed, params, ["processDate", "status"]);
}

export async function fetchShifts(
  params: FetchHrParams,
): Promise<HrListResponse<ShiftData>> {
  return filterAndPaginate(shiftListSeed, params, ["code", "name", "inTime", "outTime"]);
}

export async function fetchTaxSlabs(
  params: FetchHrParams,
): Promise<HrListResponse<TaxSlabData>> {
  return filterAndPaginate(taxSlabListSeed, params, ["fromAmount", "toAmount", "percentage"]);
}

export function findHolidayFormData(id: string | null): HolidayFormData {
  return cloneFormData(holidayFormSeed[id ?? ""] ?? emptyHolidayFormData);
}

export function findWeekendFormData(id: string | null): WeekendFormData {
  return cloneFormData(weekendFormSeed[id ?? ""] ?? emptyWeekendFormData);
}

export function findLeaveApplicationFormData(id: string | null): LeaveApplicationFormData {
  return cloneFormData(leaveApplicationFormSeed[id ?? ""] ?? emptyLeaveApplicationFormData);
}

export function findLeaveBalanceFormData(id: string | null): LeaveBalanceFormData {
  return cloneFormData(leaveBalanceFormSeed[id ?? ""] ?? emptyLeaveBalanceFormData);
}

export function findLeaveTypeFormData(id: string | null): LeaveTypeFormData {
  return cloneFormData(leaveTypeFormSeed[id ?? ""] ?? emptyLeaveTypeFormData);
}

export function findAttendanceFormData(id: string | null): AttendanceFormData {
  return cloneFormData(attendanceFormSeed[id ?? ""] ?? emptyAttendanceFormData);
}

export function findMobileAttendanceFormData(id: string | null): MobileAttendanceFormData {
  return cloneFormData(mobileAttendanceFormSeed[id ?? ""] ?? emptyMobileAttendanceFormData);
}

export function findDepartmentFormData(id: string | null): DepartmentFormData {
  return cloneFormData(departmentFormSeed[id ?? ""] ?? emptyDepartmentFormData);
}

export function findDesignationFormData(id: string | null): DesignationFormData {
  return cloneFormData(designationFormSeed[id ?? ""] ?? emptyDesignationFormData);
}

export function findBiometricDeviceFormData(id: string | null): BiometricDeviceFormData {
  return cloneFormData(biometricDeviceFormSeed[id ?? ""] ?? emptyBiometricDeviceFormData);
}

export function findEmployeeFormData(id: string | null): EmployeeFormData {
  return cloneFormData(employeeFormSeed[id ?? ""] ?? emptyEmployeeFormData);
}

export function findEmployeeConfirmationFormData(id: string | null): EmployeeConfirmationFormData {
  return cloneFormData(employeeConfirmationFormSeed[id ?? ""] ?? emptyEmployeeConfirmationFormData);
}

export function findEmployeeIncrementFormData(id: string | null): EmployeeIncrementFormData {
  return cloneFormData(employeeIncrementFormSeed[id ?? ""] ?? emptyEmployeeIncrementFormData);
}

export function findEmployeePromotionFormData(id: string | null): EmployeePromotionFormData {
  return cloneFormData(employeePromotionFormSeed[id ?? ""] ?? emptyEmployeePromotionFormData);
}

export function findEmployeeRosterFormData(id: string | null): EmployeeRosterFormData {
  return cloneFormData(employeeRosterFormSeed[id ?? ""] ?? emptyEmployeeRosterFormData);
}

export function findEmployeeTransferFormData(id: string | null): EmployeeTransferFormData {
  return cloneFormData(employeeTransferFormSeed[id ?? ""] ?? emptyEmployeeTransferFormData);
}

export function findEmployeeLoanFormData(id: string | null): EmployeeLoanFormData {
  return cloneFormData(employeeLoanFormSeed[id ?? ""] ?? emptyEmployeeLoanFormData);
}


export function findSalaryComponentFormData(id: string | null): SalaryComponentFormData {
  return cloneFormData(salaryComponentFormSeed[id ?? ""] ?? emptySalaryComponentFormData);
}

export function findProvidentFundFormData(id: string | null): ProvidentFundFormData {
  return cloneFormData(providentFundFormSeed[id ?? ""] ?? emptyProvidentFundFormData);
}

export function findPayslipFormData(id: string | null): PayslipFormData {
  return cloneFormData(payslipFormSeed[id ?? ""] ?? emptyPayslipFormData);
}

export function findPayrollProcessFormData(id: string | null): PayrollProcessFormData {
  return cloneFormData(payrollProcessFormSeed[id ?? ""] ?? emptyPayrollProcessFormData);
}

export function findShiftFormData(id: string | null): ShiftFormData {
  return cloneFormData(shiftFormSeed[id ?? ""] ?? emptyShiftFormData);
}

export function findTaxSlabFormData(id: string | null): TaxSlabFormData {
  return cloneFormData(taxSlabFormSeed[id ?? ""] ?? emptyTaxSlabFormData);
}

export function createEmployeeEducationRow(index: number): EmployeeEducationFormData {
  return {
    id: `edu-${Date.now()}-${index}`,
    degreeName: "",
    institute: "",
    passingYear: "",
  };
}

export function createEmployeeExperienceRow(index: number): EmployeeExperienceFormData {
  return {
    id: `exp-${Date.now()}-${index}`,
    companyName: "",
    designation: "",
    fromDate: "",
    toDate: "",
  };
}

export function createEmployeeSalaryRow(index: number): EmployeeSalaryFormData {
  return {
    id: `sal-${Date.now()}-${index}`,
    grossSalary: "0",
  };
}

export function createLoanInstallmentRow(index: number): LoanInstallmentFormData {
  return {
    id: `ins-${Date.now()}-${index}`,
    dueDate: "",
    amount: "0",
  };
}


export function createPayslipComponentRow(index: number): PayslipComponentFormData {
  return {
    id: `psc-${Date.now()}-${index}`,
    salaryComponent: "",
    type: "Earning",
    amount: "0",
  };
}

function filterAndPaginate<T extends object>(
  records: T[],
  { page, limit, search }: FetchHrParams,
  searchableKeys?: Array<keyof T>,
): HrListResponse<T> {
  const cleanSearch = search?.trim().toLowerCase() ?? "";
  const keys = searchableKeys ?? (Object.keys(records[0] ?? {}) as Array<keyof T>);

  const filteredRecords = cleanSearch
    ? records.filter((record) =>
        keys.some((key) =>
          String((record as unknown as Record<string, unknown>)[String(key)] ?? "").toLowerCase().includes(cleanSearch),
        ),
      )
    : records;

  const start = (page - 1) * limit;

  return {
    data: filteredRecords.slice(start, start + limit),
    total: filteredRecords.length,
  };
}

function cloneFormData<T extends object>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}
