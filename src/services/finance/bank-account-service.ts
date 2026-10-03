import { api } from '@/utils/api.service';
import type { BankAccountRecord } from '@/types/finance/bank-account';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/bank-accounts';

export async function fetchBankAccounts(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch bank accounts');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getBankAccountById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch bank account');
  }
  return result.data;
}

export async function createBankAccount(data: BankAccountRecord) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create bank account');
  }
  return result.data;
}

export async function updateBankAccount(id: string | number, data: Partial<BankAccountRecord>) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update bank account');
  }
  return result.data;
}

export async function deleteBankAccount(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete bank account');
  }
  return result.data;
}
