import { api } from '@/utils/api.service';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/payment-receipts';

type UnknownRecord = Record<string, any>;

function toEntityReference(
  value: unknown,
  fallbackId?: unknown,
  fallbackName?: unknown,
) {
  if (value && typeof value === 'object') {
    const record = value as UnknownRecord;
    if (record.id !== null && record.id !== undefined && record.id !== '') {
      return record;
    }

    return fallbackId !== null &&
      fallbackId !== undefined &&
      fallbackId !== ''
      ? { ...record, id: fallbackId }
      : record;
  }

  const id = value ?? fallbackId;
  if (id === null || id === undefined || id === '') {
    return { id: null };
  }

  return {
    id,
    ...(fallbackName ? { name: String(fallbackName) } : {}),
  };
}

function normalizeDate(value: unknown) {
  if (value === null || value === undefined || value === '') return '';
  return String(value).slice(0, 10);
}

function normalizePaymentReceiptRecord(data: unknown) {
  const item = (data || {}) as UnknownRecord;
  const customer = item.customer ?? item.businessPartner ?? item.customerId;
  const bankAccount = item.bankAccount ?? item.bank ?? item.bankAccountId;

  return {
    ...item,
    receiptNo:
      item.receiptNo ??
      item.paymentNo ??
      item.documentNo ??
      item.number ??
      '',
    receiptDate: normalizeDate(
      item.receiptDate ?? item.paymentDate ?? item.date,
    ),
    totalAmount: item.totalAmount ?? item.amount ?? 0,
    utilizedAmount: item.utilizedAmount ?? 0,
    referenceNo: item.referenceNo ?? item.reference ?? '',
    paymentMethod: item.paymentMethod ?? item.paymentMode ?? 'CASH',
    walkInCustomerName: item.walkInCustomerName ?? '',
    walkInCustomerPhone: item.walkInCustomerPhone ?? '',
    customer: toEntityReference(
      customer,
      item.customerId,
      item.customerName ?? item.businessPartnerName ?? item.payerName ?? item.walkInCustomerName,
    ),
    bankAccount: toEntityReference(
      bankAccount,
      item.bankAccountId,
      item.bankAccountName,
    ),
    details: Array.isArray(item.details)
      ? item.details.map((detail: UnknownRecord) => ({
          ...detail,
          salesInvoice: toEntityReference(
            detail.salesInvoice ?? detail.invoice ?? detail.salesInvoiceId,
            detail.salesInvoiceId,
            detail.invoiceNo,
          ),
          allocatedAmount: detail.allocatedAmount ?? detail.amount ?? 0,
        }))
      : [],
  };
}

export async function fetchPaymentReceipts(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment receipts');
  }

  const records = result.data?.content || result.data || [];
  const data = Array.isArray(records)
    ? records.map(normalizePaymentReceiptRecord)
    : [];

  return {
    data,
    total: result.data?.totalElements ?? data.length,
  };
}

export async function fetchNextReceiptNo(): Promise<string> {
  try {
    const result = await api.get(`${BASE_PATH}/next-no`);
    if (result.success && result.data?.receiptNo) {
      return String(result.data.receiptNo);
    }
  } catch {
    // Fallback to server-side auto-generation on save
  }
  return '';
}

export async function getPaymentReceiptById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment receipt');
  }
  return normalizePaymentReceiptRecord(result.data);
}

export async function createPaymentReceipt(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create payment receipt');
  }
  return normalizePaymentReceiptRecord(result.data);
}

export async function updatePaymentReceipt(id: string | number, data: any) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment receipt');
  }
  return normalizePaymentReceiptRecord(result.data);
}


export async function deletePaymentReceipt(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete payment receipt');
  }
  return result.data;
}

export async function updatePaymentReceiptStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment receipt status');
  }
  return normalizePaymentReceiptRecord(result.data);
}
