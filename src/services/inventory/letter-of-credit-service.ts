import { api } from '@/utils/api.service';

const BASE_PATH = '/api/inventory/letters-of-credit';

export async function fetchLetterOfCredits(params: any = {}) {
  const result = await api.get(BASE_PATH, { params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch letters of credit');
  }
  return {
    data: result.data?.content || result.data || [],
    total: result.data?.totalElements || result.data?.length || 0,
  };
}

export async function getLetterOfCreditById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch letter of credit');
  }
  return result.data;
}

export async function createLetterOfCredit(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create letter of credit');
  }
  return result.data;
}

export async function updateLetterOfCreditStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update letter of credit status');
  }
  return result.data;
}
