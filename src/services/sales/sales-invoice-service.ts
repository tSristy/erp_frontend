import { api } from '@/utils/api.service';

const BASE_PATH = '/api/sales-invoices';

export async function fetchSalesInvoices(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch sales invoices');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getSalesInvoiceById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch sales invoice');
  }
  return result.data;
}

export async function createSalesInvoice(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create sales invoice');
  }
  return result.data;
}

export async function updateSalesInvoiceStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update sales invoice status');
  }
  return result.data;
}

export async function getUnpaidSalesInvoices(customerId: string | number) {
  const result = await api.get(`${BASE_PATH}/unpaid?customerId=${customerId}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch unpaid sales invoices');
  }
  return result.data;
}
