import { api } from '@/utils/api.service';

export interface TrialBalanceRowDto {
  accountId: number;
  accountCode: string;
  accountName: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

export interface LedgerRowDto {
  date: string;
  reference: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

export const ReportService = {
  getTrialBalance: async (periodId: number): Promise<TrialBalanceRowDto[]> => {
    const response = await api.get('/api/v1/finance/reports/trial-balance', { params: { periodId } });
    if (!response.success) throw new Error(response.message || 'Failed to fetch trial balance');
    return response.data;
  },

  getGlLedger: async (glCode: string, startDate: string, endDate: string): Promise<LedgerRowDto[]> => {
    const response = await api.get('/api/v1/finance/reports/gl-ledger', { params: { glCode, startDate, endDate } });
    if (!response.success) throw new Error(response.message || 'Failed to fetch GL ledger');
    return response.data;
  },

  getCustomerLedger: async (customerCode: string, startDate: string, endDate: string): Promise<LedgerRowDto[]> => {
    const response = await api.get('/api/v1/finance/reports/customer-ledger', { params: { customerCode, startDate, endDate } });
    if (!response.success) throw new Error(response.message || 'Failed to fetch customer ledger');
    return response.data;
  },

  getVendorLedger: async (vendorCode: string, startDate: string, endDate: string): Promise<LedgerRowDto[]> => {
    const response = await api.get('/api/v1/finance/reports/vendor-ledger', { params: { vendorCode, startDate, endDate } });
    if (!response.success) throw new Error(response.message || 'Failed to fetch vendor ledger');
    return response.data;
  },

  getSubledger: async (dimensionType: string, dimensionCode: string, startDate: string, endDate: string): Promise<LedgerRowDto[]> => {
    const response = await api.get('/api/v1/finance/reports/subledger', { params: { dimensionType, dimensionCode, startDate, endDate } });
    if (!response.success) throw new Error(response.message || 'Failed to fetch subledger');
    return response.data;
  }
};
