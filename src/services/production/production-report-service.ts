import { api } from "@/utils/api.service";
import { formatApiError } from "@/utils/api-error-formatter";
import type {
  DailyProductionReportDto,
  ProductProductionReportDto,
  ProductionStatusReportDto,
  ProductionYieldReportDto,
  BomUsageReportDto,
} from "@/types/production/production-report";

export async function fetchDailyProductionReport(startDate?: string, endDate?: string): Promise<DailyProductionReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/production/reports/daily", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch daily production report"));
  return result.data as DailyProductionReportDto[];
}

export async function fetchProductProductionReport(startDate?: string, endDate?: string): Promise<ProductProductionReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/production/reports/by-product", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch product production report"));
  return result.data as ProductProductionReportDto[];
}

export async function fetchProductionStatusReport(startDate?: string, endDate?: string): Promise<ProductionStatusReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/production/reports/status", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch production status report"));
  return result.data as ProductionStatusReportDto[];
}

export async function fetchProductionYieldReport(startDate?: string, endDate?: string): Promise<ProductionYieldReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/production/reports/yield", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch production yield report"));
  return result.data as ProductionYieldReportDto[];
}

export async function fetchBomUsageReport(startDate?: string, endDate?: string): Promise<BomUsageReportDto[]> {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const result = await api.get("/api/v1/production/reports/bom-usage", { params });
  if (!result.success) throw new Error(formatApiError(result, "Failed to fetch BOM usage report"));
  return result.data as BomUsageReportDto[];
}
