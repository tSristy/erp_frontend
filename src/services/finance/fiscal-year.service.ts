import { api } from '@/utils/api.service';

export interface FiscalPeriodDTO {
  id?: number;
  periodName: string;
  startDate: string;
  endDate: string;
  periodStatus: string; // 'OPEN', 'CLOSED'
  periodNo?: number;
}

export interface FiscalYearDTO {
  id?: number;
  yearCode: string;
  startDate: string;
  endDate: string;
  active: boolean;
  closed: boolean;
  lines: FiscalPeriodDTO[];
}

export const FiscalYearService = {
  getAll: async (): Promise<FiscalYearDTO[]> => {
    const response = await api.get('/api/v1/finance/fiscal-years');
    if (!response.success) throw new Error(response.message || 'Failed to fetch fiscal years');
    return response.data;
  },

  getById: async (id: number): Promise<FiscalYearDTO> => {
    const response = await api.get(`/api/v1/finance/fiscal-years/${id}`);
    if (!response.success) throw new Error(response.message || 'Failed to fetch fiscal year');
    return response.data;
  },

  create: async (data: FiscalYearDTO): Promise<FiscalYearDTO> => {
    const response = await api.post('/api/v1/finance/fiscal-years', data);
    if (!response.success) throw new Error(response.message || 'Failed to create fiscal year');
    return response.data;
  },

  update: async (id: number, data: FiscalYearDTO): Promise<FiscalYearDTO> => {
    const response = await api.put(`/api/v1/finance/fiscal-years/${id}`, data);
    if (!response.success) throw new Error(response.message || 'Failed to update fiscal year');
    return response.data;
  },

  delete: async (id: number): Promise<void> => {
    const response = await api.delete(`/api/v1/finance/fiscal-years/${id}`);
    if (!response.success) throw new Error(response.message || 'Failed to delete fiscal year');
  }
};
