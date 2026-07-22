import { api } from '@/utils/api.service';

const BASE_PATH = '/api/inventory/purchase-invoices';

export async function fetchPurchaseInvoices(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch purchase invoices');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getPurchaseInvoiceById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch purchase invoice');
  }
  return result.data;
}

export async function createPurchaseInvoice(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create purchase invoice');
  }
  return result.data;
}

export async function updatePurchaseInvoiceStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update purchase invoice status');
  }
  return result.data;
}

export async function getUnpaidPurchaseInvoices(vendorId: string | number) {
  const result = await api.get(`${BASE_PATH}/unpaid?vendorId=${vendorId}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch unpaid purchase invoices');
  }
  return result.data;
}
