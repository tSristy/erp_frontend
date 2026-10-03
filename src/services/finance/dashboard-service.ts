import { api } from '@/utils/api.service';

export interface FinanceMetrics {
  totalAccounts: number;
  totalCostCenters: number;
  totalProfitCenters: number;
  totalJournalEntries: number;
}

export async function fetchFinanceMetrics(): Promise<FinanceMetrics> {
  const result = await api.get('/api/v1/finance/dashboard/metrics');
  
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch finance metrics');
  }
  
  return result.data as FinanceMetrics;
}
