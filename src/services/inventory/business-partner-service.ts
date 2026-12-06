import { api } from "@/utils/api.service";
import type { BulkUploadResult, InventoryListResponse, InventorySelectOption } from "@/types/inventory/inventory";
import type {
  BusinessPartnerFormData,
  BusinessPartnerPayload,
  BusinessPartnerRecord,
} from "@/types/inventory/business-partner";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/inventory/business-partners";

export const emptyBusinessPartnerFormData: BusinessPartnerFormData = {
  code: "",
  name: "",
  partnerType: "COMPANY",
  role: "VENDOR",
  email: "",
  phone: "",
  mobile: "",
  website: "",
  active: true,
  remarks: "",
  addressType: "BILLING",
  country: "Bangladesh",
  city: "Dhaka",
  zipCode: "",
  addressLine: "",
  isDefault: true,
  creditLimit: "0",
  paymentTermDays: "30",
  currency: "BDT",
  taxNumber: "",
  vatNumber: "",
  isWithholdingEntity: false,
  hasProofOfSubmissionReturn: false,
  bankAccount: "",
  grnClearingAccount: "",
  accountsReceivableAccount: "",
  accountsPayableAccount: "",
  equityPercentage: "",
  equityAccount: "",
  dividendPayableAccount: "",

  leadTimeDays: "",
  supplierType: "",
  preferredVendor: false,
  vendorPaymentTermDays: "",
  customerGroup: "",
  priceList: "",
  allowPartialDelivery: true,
  territory: "",
  customerPaymentTermDays: "",

};

type FetchBusinessPartnerParams = {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
};

type UnknownRecord = Record<string, unknown>;

function normalizeListResponse<T>(data: unknown): InventoryListResponse<T> {
  const payload = data as {
    content?: T[];
    totalElements?: number;
    data?: T[];
    total?: number;
    length?: number;
  };

  const records = payload?.content || payload?.data || (Array.isArray(data) ? data : []);

  return {
    data: records as T[],
    total: payload?.totalElements || payload?.total || records.length || 0,
  };
}

function formatApiError(result: { status?: number; message?: string; error?: unknown }, fallback: string) {
  if (typeof result.error === "string" && result.error.trim()) {
    return `${fallback}: ${result.error}`;
  }

  if (result.error && typeof result.error === "object") {
    const errorRecord = result.error as UnknownRecord;
    const details = errorRecord.message || errorRecord.error || errorRecord.detail || errorRecord.path;

    if (details) {
      return `${fallback}: ${String(details)}`;
    }

    return `${fallback}: ${JSON.stringify(result.error)}`;
  }

  return result.message || fallback;
}

function toStringValue(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;
    if (obj.code) return String(obj.code);
    if (obj.id) return String(obj.id);
    if (obj.name) return String(obj.name);
  }
  return String(value);
}

function toBooleanValue(value: unknown, fallback = true) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "boolean") return value;
  return ["true", "active", "yes", "1"].includes(String(value).toLowerCase());
}

function toNullableString(value: string) {
  const trimmedValue = value.trim();
  return trimmedValue ? trimmedValue : null;
}

function toNullableNumber(value: string) {
  const trimmedValue = value.trim();
  if (!trimmedValue) return null;

  const numericValue = Number(trimmedValue);
  return Number.isFinite(numericValue) ? numericValue : null;
}

function getIdFromObject(value: unknown, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "object" && value !== null) {
    const obj = value as Record<string, unknown>;
    if (obj.id) return String(obj.id);
  }
  return String(value);
}

export function mapBusinessPartnerRecord(record: unknown, index = 0): BusinessPartnerRecord {
  const item = (record || {}) as UnknownRecord;

  return {
    id: toStringValue(item.id ?? item.code, `business-partner-${index + 1}`),
    code: toStringValue(item.code),
    name: toStringValue(item.name),
    partnerType: toStringValue(item.partnerType, "COMPANY"),
    role: toStringValue(item.role),
    email: toStringValue(item.email),
    phone: toStringValue(item.phone),
    mobile: toStringValue(item.mobile ?? item.contactNo),
    website: toStringValue(item.website),
    active: toBooleanValue(item.active, true),
    remarks: toStringValue(item.remarks),
    addressType: toStringValue(item.addressType),
    country: toStringValue(item.country),
    city: toStringValue(item.city),
    zipCode: toStringValue(item.zipCode),
    addressLine: toStringValue(item.addressLine),
    isDefault: toBooleanValue(item.isDefault, false),
    currency: toStringValue(item.currency),
    taxNumber: toStringValue(item.taxNumber),
    vatNumber: toStringValue(item.vatNumber),
    isWithholdingEntity: toBooleanValue(item.isWithholdingEntity, false),
    hasProofOfSubmissionReturn: toBooleanValue(item.hasProofOfSubmissionReturn, false),
    bankAccount: toStringValue(item.bankAccount),
    
    // Original mappings
    grnClearingAccount: getIdFromObject((item.vendorDetail as any)?.grnClearingAccount),
    accountsReceivableAccount: getIdFromObject((item.customerDetail as any)?.accountsReceivableAccount),
    accountsPayableAccount: getIdFromObject((item.vendorDetail as any)?.accountsPayableAccount),
    creditLimit: toStringValue((item.customerDetail as any)?.creditLimit, "0"),
    paymentTermDays: toStringValue((item.customerDetail as any)?.paymentTermDays ?? (item.vendorDetail as any)?.paymentTermDays, "0"),
    equityPercentage: toStringValue((item.shareholderDetail as any)?.equityPercentage, "0"),
    equityAccount: getIdFromObject((item.shareholderDetail as any)?.equityAccount),
    dividendPayableAccount: getIdFromObject((item.shareholderDetail as any)?.dividendPayableAccount),
    
    // New fields directly passed to the record so they can be read by mapBusinessPartnerToFormData
    customerDetail: item.customerDetail,
    vendorDetail: item.vendorDetail,
    shareholderDetail: item.shareholderDetail,
  };
}

export function mapBusinessPartnerToFormData(record: unknown): BusinessPartnerFormData {
  const item = mapBusinessPartnerRecord(record);

  return {
    code: item.code,
    name: item.name,
    partnerType: item.partnerType,
    role: item.role ?? "",
    email: item.email ?? "",
    phone: item.phone ?? "",
    mobile: item.mobile ?? "",
    website: item.website ?? "",
    active: item.active,
    remarks: item.remarks ?? "",
    addressType: item.addressType ?? "",
    country: item.country ?? "",
    city: item.city ?? "",
    zipCode: item.zipCode ?? "",
    addressLine: item.addressLine ?? "",
    isDefault: Boolean(item.isDefault),
    creditLimit: toStringValue(item.creditLimit, "0"),
    paymentTermDays: toStringValue(item.paymentTermDays, "0"),
    currency: item.currency ?? "",
    taxNumber: item.taxNumber ?? "",
    vatNumber: item.vatNumber ?? "",
    isWithholdingEntity: Boolean(item.isWithholdingEntity),
    hasProofOfSubmissionReturn: Boolean(item.hasProofOfSubmissionReturn),
    bankAccount: item.bankAccount ?? "",
    grnClearingAccount: item.grnClearingAccount ?? "",
    accountsReceivableAccount: item.accountsReceivableAccount ?? "",
    accountsPayableAccount: item.accountsPayableAccount ?? "",
    equityPercentage: String(item.equityPercentage ?? ""),
    equityAccount: item.equityAccount ?? "",
    dividendPayableAccount: item.dividendPayableAccount ?? "",
    
    // New mappings
    leadTimeDays: item.vendorDetail?.leadTimeDays?.toString() || "",
    supplierType: item.vendorDetail?.supplierType || "",
    preferredVendor: item.vendorDetail?.preferredVendor || false,
    vendorPaymentTermDays: item.vendorDetail?.paymentTermDays?.toString() || "",
    
    customerGroup: item.customerDetail?.customerGroup || "",
    priceList: item.customerDetail?.priceList || "",
    allowPartialDelivery: item.customerDetail?.allowPartialDelivery ?? true,
    territory: item.customerDetail?.territory?.id?.toString() || "",
    customerPaymentTermDays: item.customerDetail?.paymentTermDays?.toString() || "",
  };
}

export function buildBusinessPartnerPayload(formData: BusinessPartnerFormData): BusinessPartnerPayload {
  return {
    code: formData.code.trim(),
    name: formData.name.trim(),
    partnerType: formData.partnerType,
    role: formData.role,
    email: toNullableString(formData.email),
    phone: toNullableString(formData.phone),
    mobile: toNullableString(formData.mobile),
    website: toNullableString(formData.website),
    active: formData.active,
    remarks: toNullableString(formData.remarks),
    addressType: toNullableString(formData.addressType),
    country: toNullableString(formData.country),
    city: toNullableString(formData.city),
    zipCode: toNullableString(formData.zipCode),
    addressLine: toNullableString(formData.addressLine),
    isDefault: formData.isDefault,
    creditLimit: toNullableNumber(formData.creditLimit),
    paymentTermDays: toNullableNumber(formData.paymentTermDays),
    currency: toNullableString(formData.currency),
    taxNumber: toNullableString(formData.taxNumber),
    vatNumber: toNullableString(formData.vatNumber),
    isWithholdingEntity: Boolean(formData.isWithholdingEntity),
    hasProofOfSubmissionReturn: Boolean(formData.hasProofOfSubmissionReturn),
    bankAccount: toNullableString(formData.bankAccount),
    
    customerDetail: ["CUSTOMER", "BOTH"].includes(formData.role) ? {
      creditLimit: toNullableNumber(formData.creditLimit),
      paymentTermDays: toNullableNumber(formData.customerPaymentTermDays),
      accountsReceivableAccount: formData.accountsReceivableAccount ? { id: Number(formData.accountsReceivableAccount) } : null,
      customerGroup: toNullableString(formData.customerGroup),
      priceList: toNullableString(formData.priceList),
      allowPartialDelivery: formData.allowPartialDelivery,
      territory: formData.territory ? { id: Number(formData.territory) } : null,
    } : null,
    
    vendorDetail: ["VENDOR", "BOTH"].includes(formData.role) ? {
      paymentTermDays: toNullableNumber(formData.vendorPaymentTermDays),
      accountsPayableAccount: formData.accountsPayableAccount ? { id: Number(formData.accountsPayableAccount) } : null,
      grnClearingAccount: formData.grnClearingAccount ? { id: Number(formData.grnClearingAccount) } : null,
      leadTimeDays: toNullableNumber(formData.leadTimeDays),
      supplierType: toNullableString(formData.supplierType),
      preferredVendor: formData.preferredVendor,
    } : null,
    
    shareholderDetail: formData.role === "SHAREHOLDER" ? {
      equityPercentage: toNullableNumber(formData.equityPercentage),
      equityAccount: formData.equityAccount ? { id: Number(formData.equityAccount) } : null,
      dividendPayableAccount: formData.dividendPayableAccount ? { id: Number(formData.dividendPayableAccount) } : null,
    } : null,
  };
}

export async function fetchBusinessPartners(params: FetchBusinessPartnerParams = {}): Promise<InventoryListResponse<BusinessPartnerRecord>> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const result = await api.get(request.endpoint, { params: request.params });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch business partners"));
  }

  const response = normalizeListResponse<unknown>(result.data);

  return {
    data: response.data.map(mapBusinessPartnerRecord),
    total: response.total,
  };
}

export async function getBusinessPartnerByCode(code: string | number): Promise<BusinessPartnerFormData> {
  const result = await api.get(`${BASE_PATH}/code/${encodeURIComponent(String(code))}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch business partner"));
  }

  return mapBusinessPartnerToFormData(result.data);
}

export async function createBusinessPartner(data: BusinessPartnerPayload) {
  const result = await api.post(BASE_PATH, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to create business partner"));
  }

  return result.data;
}

export async function updateBusinessPartner(code: string, data: BusinessPartnerPayload) {
  const result = await api.put(`${BASE_PATH}/code/${encodeURIComponent(code)}`, data);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to update business partner"));
  }

  return result.data;
}

export async function deleteBusinessPartner(code: string | number) {
  const result = await api.delete(`${BASE_PATH}/code/${encodeURIComponent(String(code))}`);

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to delete business partner"));
  }

  return result.data;
}

export async function fetchBusinessPartnerOptions(role?: string): Promise<InventorySelectOption[]> {
  const result = await fetchBusinessPartners({ page: 1, limit: 500, ...(role ? { role } : {}) });

  const records = role
    ? result.data.filter((partner) => {
        const partnerRole = String(partner.role || "").toUpperCase();
        const targetRole = role.toUpperCase();
        return partnerRole === targetRole || partnerRole === "BOTH";
      })
    : result.data;

  return records.map((partner) => {
    const phoneInfo = partner.phone || partner.mobile || "";
    const phoneDisplay = phoneInfo ? ` - ${phoneInfo}` : "";
    
    return {
      value: String(partner.id),
      label: `${partner.name || "Unknown"}${phoneDisplay} (${partner.code || partner.id})`,
      meta: partner.code || partner.role || "",
      priceList: partner.customerDetail?.priceList || undefined,
    };
  });
}

export async function downloadBusinessPartnerUploadTemplate(format: "xlsx" | "csv" = "xlsx") {
  const result = await api.download(`${BASE_PATH}/bulk-upload/template`, {
    params: { format },
  });

  if (!result.success || !result.blob) {
    throw new Error(result.message || "Failed to download business partner upload template.");
  }

  const fileName = result.fileName || `business_partner_upload_template.${format}`;
  const url = window.URL.createObjectURL(result.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function uploadBusinessPartnersFile(file: File, updateExisting = true): Promise<BulkUploadResult> {
  const formData = new FormData();
  formData.append("file", file);

  const result = await api.upload(`${BASE_PATH}/bulk-upload`, formData, {
    params: { updateExisting: String(updateExisting) },
  });

  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to upload business partners"));
  }

  return result.data as BulkUploadResult;
}
