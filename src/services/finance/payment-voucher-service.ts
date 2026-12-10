import { api } from '@/utils/api.service';
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = '/api/v1/finance/payment-vouchers';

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

function normalizePaymentVoucherRecord(data: unknown) {
  const item = (data || {}) as UnknownRecord;
  const vendor = item.vendor ?? item.businessPartner ?? item.vendorId;
  const bankAccount = item.bankAccount ?? item.bank ?? item.bankAccountId;

  return {
    ...item,
    voucherNo:
      item.voucherNo ??
      item.paymentNo ??
      item.documentNo ??
      item.number ??
      '',
    voucherDate: normalizeDate(
      item.voucherDate ?? item.paymentDate ?? item.date,
    ),
    totalAmount: item.totalAmount ?? item.amount ?? 0,
    referenceNo: item.referenceNo ?? item.reference ?? '',
    paymentMethod: item.paymentMethod ?? item.paymentMode ?? 'CASH',
    vendor: toEntityReference(
      vendor,
      item.vendorId,
      item.vendorName ?? item.businessPartnerName ?? item.payeeName,
    ),
    bankAccount: toEntityReference(
      bankAccount,
      item.bankAccountId,
      item.bankAccountName,
    ),
    details: Array.isArray(item.details)
      ? item.details.map((detail: UnknownRecord) => ({
          ...detail,
          purchaseInvoice: toEntityReference(
            detail.purchaseInvoice ?? detail.invoice ?? detail.purchaseInvoiceId,
            detail.purchaseInvoiceId,
            detail.invoiceNo,
          ),
          allocatedAmount: detail.allocatedAmount ?? detail.amount ?? 0,
        }))
      : [],
  };
}

export async function fetchPaymentVouchers(params: any = {}) {
  const request = buildDedicatedSearchRequest(BASE_PATH, params, params.page ?? 1);
  const result = await api.get(request.endpoint, { params: request.params });
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment vouchers');
  }

  const records = result.data?.content || result.data || [];
  const data = Array.isArray(records)
    ? records.map(normalizePaymentVoucherRecord)
    : [];

  return {
    data,
    total: result.data?.totalElements ?? data.length,
  };
}

export async function fetchNextVoucherNo(): Promise<string> {
  try {
    const result = await api.get(`${BASE_PATH}/next-no`);
    if (result.success && result.data?.voucherNo) {
      return String(result.data.voucherNo);
    }
  } catch {
    // Fallback to server-side auto-generation on save
  }
  return '';
}

export async function getPaymentVoucherById(id: string | number) {
  const result = await api.get(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to fetch payment voucher');
  }
  return normalizePaymentVoucherRecord(result.data);
}

export async function createPaymentVoucher(data: any) {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to create payment voucher');
  }
  return normalizePaymentVoucherRecord(result.data);
}

export async function updatePaymentVoucher(id: string | number, data: any) {
  const result = await api.put(`${BASE_PATH}/${id}`, data);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment voucher');
  }
  return normalizePaymentVoucherRecord(result.data);
}


export async function deletePaymentVoucher(id: string | number) {
  const result = await api.delete(`${BASE_PATH}/${id}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to delete payment voucher');
  }
  return result.data;
}

export async function updatePaymentVoucherStatus(id: string | number, status: string) {
  const result = await api.put(`${BASE_PATH}/${id}/status?status=${status}`);
  if (!result.success) {
    throw new Error(result.message || 'Failed to update payment voucher status');
  }
  return normalizePaymentVoucherRecord(result.data);
}
