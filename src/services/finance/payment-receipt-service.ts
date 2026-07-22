import { api } from '@/utils/api.service';

const BASE_PATH = '/api/finance/payment-receipts';

export async function fetchPaymentReceipts(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment receipts');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getPaymentReceiptById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment receipt');
  }
  return result.data;
}

export async function createPaymentReceipt(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create payment receipt');
  }
  return result.data;
}

export async function updatePaymentReceiptStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment receipt status');
  }
  return result.data;
}
