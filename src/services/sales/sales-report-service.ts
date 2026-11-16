import { api } from "@/utils/api.service";
import { formatApiError } from "@/utils/api-error-formatter";
import type {
  DailySalesReportDto,
  CustomerSalesReportDto,
  ProductSalesReportDto,
  WarehouseSalesReportDto,
  SalespersonReportDto,
  ProfitabilityReportDto,
} from "@/types/sales/sales-report";

function normalizeReportRows<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;
  for (const key of ["data", "content", "items", "records", "results", "rows"]) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
    if (value && typeof value === "object") {
      const nested = normalizeReportRows<T>(value);
      if (nested.length) return nested;
    }
  }

  return [];
}

export async function fetchDailySalesReport(startDate?: string, endDate?: string): Promise<DailySalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/daily", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch daily sales report"));
  return normalizeReportRows<DailySalesReportDto>(result.data);
}

export async function fetchCustomerSalesReport(startDate?: string, endDate?: string): Promise<CustomerSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-customer", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch customer sales report"));
  return normalizeReportRows<CustomerSalesReportDto>(result.data);
}

export async function fetchProductSalesReport(startDate?: string, endDate?: string): Promise<ProductSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-product", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch product sales report"));
  return normalizeReportRows<ProductSalesReportDto>(result.data);
}

export async function fetchWarehouseSalesReport(startDate?: string, endDate?: string): Promise<WarehouseSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-warehouse", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch warehouse sales report"));
  return normalizeReportRows<WarehouseSalesReportDto>(result.data);
}

export async function fetchSalespersonReport(startDate?: string, endDate?: string): Promise<SalespersonReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-salesperson", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch salesperson report"));
  return normalizeReportRows<SalespersonReportDto>(result.data);
}

export async function fetchProfitabilityReport(startDate?: string, endDate?: string): Promise<ProfitabilityReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/profitability", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch profitability report"));
  return normalizeReportRows<ProfitabilityReportDto>(result.data);
}
