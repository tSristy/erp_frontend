import { api } from "@/utils/api.service";

export interface HRReportFilter {
  departmentId?: string;
  designationId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
}

const buildQueryString = (filters: HRReportFilter) => {
  const query = new URLSearchParams();
  if (filters.departmentId) query.append('departmentId', filters.departmentId);
  if (filters.designationId) query.append('designationId', filters.designationId);
  if (filters.startDate) query.append('startDate', filters.startDate);
  if (filters.endDate) query.append('endDate', filters.endDate);
  if (filters.status) query.append('status', filters.status);
  
  const queryString = query.toString();
  return queryString ? `?${queryString}` : '';
};

export const getEmployeeSummary = async (filters: HRReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/hr/reports/employee-summary${query}`);
  return response.success ? (response.data?.content || response.data) : [];
};

export const getAttendanceReport = async (filters: HRReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/hr/reports/attendance${query}`);
  return response.success ? (response.data?.content || response.data) : [];
};

export const getLeaveBalanceReport = async (filters: HRReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/hr/reports/leave-balance${query}`);
  return response.success ? (response.data?.content || response.data) : [];
};

export const getPayrollSummary = async (filters: HRReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/hr/reports/payroll-summary${query}`);
  return response.success ? (response.data?.content || response.data) : [];
};
