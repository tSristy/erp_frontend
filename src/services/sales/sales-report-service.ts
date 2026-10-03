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

export async function fetchDailySalesReport(startDate?: string, endDate?: string): Promise<DailySalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/daily", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch daily sales report"));
  return result.data as DailySalesReportDto[];
}

export async function fetchCustomerSalesReport(startDate?: string, endDate?: string): Promise<CustomerSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-customer", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch customer sales report"));
  return result.data as CustomerSalesReportDto[];
}

export async function fetchProductSalesReport(startDate?: string, endDate?: string): Promise<ProductSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-product", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch product sales report"));
  return result.data as ProductSalesReportDto[];
}

export async function fetchWarehouseSalesReport(startDate?: string, endDate?: string): Promise<WarehouseSalesReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-warehouse", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch warehouse sales report"));
  return result.data as WarehouseSalesReportDto[];
}

export async function fetchSalespersonReport(startDate?: string, endDate?: string): Promise<SalespersonReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/by-salesperson", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch salesperson report"));
  return result.data as SalespersonReportDto[];
}

export async function fetchProfitabilityReport(startDate?: string, endDate?: string): Promise<ProfitabilityReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/sales/reports/profitability", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch profitability report"));
  return result.data as ProfitabilityReportDto[];
}
