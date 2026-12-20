import { api } from "@/utils/api.service";

export interface ReportFilter {
  companyId?: number;
  warehouseId?: number;
  locationId?: number;
  transactionType?: string;
  serialNo?: string;
  startDate?: string;
  endDate?: string;
  asOfDate?: string;
}

const buildQueryString = (filters?: ReportFilter) => {
  if (!filters) return "";
  const params = new URLSearchParams();
  if (filters.companyId) params.append("companyId", filters.companyId.toString());
  if (filters.warehouseId) params.append("warehouseId", filters.warehouseId.toString());
  if (filters.locationId) params.append("locationId", filters.locationId.toString());
  if (filters.transactionType) params.append("transactionType", filters.transactionType);
  if (filters.serialNo) params.append("serialNo", filters.serialNo);
  if (filters.startDate) params.append("startDate", filters.startDate);
  if (filters.endDate) params.append("endDate", filters.endDate);
  if (filters.asOfDate) params.append("asOfDate", filters.asOfDate);
  
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const getMovementRegister = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/movement-register${query}`);
  return response.success ? response.data : [];
};

export const getInventoryStock = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/stock${query}`);
  return response.success ? response.data : [];
};

export const getInventoryAging = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/aging${query}`);
  return response.success ? response.data : [];
};

export const getInventoryValuation = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/valuation${query}`);
  return response.success ? response.data : [];
};

export const getCurrentStockSerialNo = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/current-serial-no${query}`);
  return response.success ? response.data : [];
};

export const getSerialMovementReport = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/serial-movements${query}`);
  return response.success ? response.data : [];
};

export const getPurchaseSummary = async (filters?: ReportFilter) => {
  const query = buildQueryString(filters);
  const response = await api.get(`/api/v1/inventory/reports/purchase-summary${query}`);
  return response.success ? response.data : [];
};
