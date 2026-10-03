import { api } from '@/utils/api.service';

const BASE_PATH = '/api/v1/finance/aging';

export async function getCustomerAging() {
  const result = await api.get(`${BASE_PATH}/customers`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch customer aging');
  }
  return result.data;
}

export async function getVendorAging() {
  const result = await api.get(`${BASE_PATH}/vendors`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch vendor aging');
  }
  return result.data;
}
