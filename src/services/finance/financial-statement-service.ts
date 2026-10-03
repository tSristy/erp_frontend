import { api } from '@/utils/api.service';

export interface FinancialStatementRowDto {
  serialNo: number;
  parentSerialNo: number | null;
  levelNo: number;
  particulars: string;
  amount: number;
  bold: boolean;
  bottomLine: boolean;
  visible: boolean;
}

export type ReportType = 'BALANCE_SHEET' | 'INCOME_STATEMENT' | 'CASH_FLOW';

export async function generateFinancialStatement(reportType: ReportType, periodId: number | string): Promise<FinancialStatementRowDto[]> {
  const result = await api.get(`/api/v1/financial-statements?reportType=${reportType}&periodId=${periodId}`);
  if (!result.success) {
    throw new Error(result.message || `Failed to generate ${reportType}`);
  }
  return Array.isArray(result.data) ? result.data : [];
}
