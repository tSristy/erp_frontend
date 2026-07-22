import { fetchApi } from "@/lib/api";

export async function fetchGoodsReceipts(params: any = {}) {
  const query = new URLSearchParams(params).toString();
  return fetchApi(`/inventory/goods-receipts?${query}`);
}

export async function getGoodsReceiptById(id: string) {
  return fetchApi(`/inventory/goods-receipts/${id}`);
}

export async function createGoodsReceipt(data: any) {
  return fetchApi("/inventory/goods-receipts", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateGoodsReceipt(id: string, data: any) {
  return fetchApi(`/inventory/goods-receipts/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function postGoodsReceipt(id: string) {
  return fetchApi(`/inventory/goods-receipts/${id}/post`, {
    method: "POST",
  });
}

export async function createGoodsReceiptReturn(id: string) {
  return fetchApi(`/inventory/goods-receipts/${id}/create-return`, {
    method: "POST",
  });
}
