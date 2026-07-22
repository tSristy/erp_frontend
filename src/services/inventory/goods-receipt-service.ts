import { api } from "@/utils/api.service";

const BASE_PATH = "/api/inventory/goods-receipts";

export async function fetchGoodsReceipts(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch goods receipts');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getGoodsReceiptById(id: string) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch goods receipt');
  }
  return result.data;
}

export async function createGoodsReceipt(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create goods receipt');
  }
  return result.data;
}

export async function updateGoodsReceipt(id: string, data: any) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update goods receipt');
  }
  return result.data;
}

export async function postGoodsReceipt(id: string) {
  const result = await api.post(`${BASE_PATH}/${id}/post`, {});
  if (!result.success) {
    throw new Error(result.message || 'Failed to post goods receipt');
  }
  return result.data;
}

export async function createGoodsReceiptReturn(id: string) {
  const result = await api.post(`${BASE_PATH}/${id}/create-return`, {});
  if (!result.success) {
    throw new Error(result.message || 'Failed to create goods receipt return');
  }
  return result.data;
}
