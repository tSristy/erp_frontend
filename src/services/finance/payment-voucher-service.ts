import { api } from '@/utils/api.service';

const BASE_PATH = '/api/finance/payment-vouchers';

export async function fetchPaymentVouchers(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment vouchers');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getPaymentVoucherById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment voucher');
  }
  return result.data;
}

export async function createPaymentVoucher(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create payment voucher');
  }
  return result.data;
}

export async function updatePaymentVoucherStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment voucher status');
  }
  return result.data;
}
