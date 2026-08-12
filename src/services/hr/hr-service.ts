import type { HrSelectOption } from "@/types/hr/hr";

// Controlled enum-style UI options. Persisted master-data relations use entity-specific API services.
export const hrSelectOptions: Record<string, HrSelectOption[]> = {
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
  attendanceTypes: [
    { value: "IN", label: "Check In" },
    { value: "OUT", label: "Check Out" },
    { value: "BREAK_IN", label: "Break In" },
    { value: "BREAK_OUT", label: "Break Out" },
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
