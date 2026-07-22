import { api } from '@/utils/api.service';

const BASE_PATH = '/api/inventory/landed-cost-vouchers';

export async function fetchLandedCostVouchers(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch landed cost vouchers');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getLandedCostVoucherById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch landed cost voucher');
  }
  return result.data;
}

export async function createLandedCostVoucher(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create landed cost voucher');
  }
  return result.data;
}

export async function postLandedCostVoucher(id: string | number) {
  const result = await api.post(`${BASE_PATH}/${id}/post`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to post landed cost voucher');
  }
  return result.data;
}
