import { api } from '@/utils/api.service';

export interface ReportParameterDto {
  paramName: string;
  title: string;
  paramType: 'TEXT' | 'NUMBER' | 'DATE' | 'DATETIME' | 'SELECT' | 'MULTISELECT' | 'CHECKBOX' | 'RADIO' | 'TEXTAREA';
  mandatory: boolean;
  dependedElement: string | null;
  defaultValue: string | null;
  multiple: boolean;
  placeholder: string | null;
}

const BASE_PATH = '/api/v1/reports';

export async function getReportGroups(): Promise<string[]> {
  const res = await api.get(`${BASE_PATH}/groups`);
  if (!res.success) throw new Error(res.message || 'Failed to fetch report groups');
  return res.data;
}

export async function getReportsByGroup(group: string): Promise<any[]> {
  const res = await api.get(`${BASE_PATH}/by-group/${encodeURIComponent(group)}`);
  if (!res.success) throw new Error(res.message || 'Failed to fetch reports');
  return res.data;
}

export async function getReportParameters(reportCode: string): Promise<ReportParameterDto[]> {
  const res = await api.get(`${BASE_PATH}/${encodeURIComponent(reportCode)}/parameters`);
  if (!res.success) throw new Error(res.message || 'Failed to fetch parameters');
  return res.data;
}

export async function getDropdownData(
  reportCode: string,
  paramName: string,
  currentValues: Record<string, any>
): Promise<any[]> {
  const res = await api.post(`${BASE_PATH}/dropdown-data`, {
    reportCode,
    paramName,
    currentValues,
  });
  if (!res.success) throw new Error(res.message || 'Failed to fetch dropdown data');
  return res.data;
}

export async function generateReport(
  reportCode: string,
  format: 'HTML' | 'XLSX' | 'PDF',
  parameters: Record<string, any>
): Promise<any> {
  const res = await api.post(`${BASE_PATH}/${encodeURIComponent(reportCode)}/generate?format=${format}`, {
    parameters,
  }, {
    // For XLSX/PDF, we might need a blob response, but api.service handles JSON primarily.
    // We will handle blob explicitly if needed for export.
  });
  
  if (!res.success) throw new Error(res.message || 'Failed to generate report');
  return res.data;
}

export async function downloadReportFile(
  reportCode: string,
  format: 'XLSX' | 'PDF',
  parameters: Record<string, any>,
  fileName: string
) {
  // Using native fetch to handle blob response since our api.service might try to parse JSON
  const tokenCookie = document.cookie.split('; ').find(row => row.startsWith('accessToken='));
  const token = tokenCookie ? tokenCookie.split('=')[1] : null;

  const url = `${process.env.NEXT_PUBLIC_API_URL || ''}${BASE_PATH}/${encodeURIComponent(reportCode)}/generate?format=${format}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    },
    body: JSON.stringify({ parameters })
  });

  if (!response.ok) {
    throw new Error('Failed to download report');
  }

  const blob = await response.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(downloadUrl);
}
