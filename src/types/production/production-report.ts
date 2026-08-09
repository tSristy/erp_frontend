export interface DailyProductionReportDto {
  orderDate: string;
  orderCount: number;
  totalPlannedQuantity: number;
  totalProducedQuantity: number;
}

export interface ProductProductionReportDto {
  productId: number;
  productCode: string;
  productName: string;
  orderCount: number;
  totalPlannedQuantity: number;
  totalProducedQuantity: number;
}

export interface ProductionStatusReportDto {
  status: "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  orderCount: number;
  totalPlannedQuantity: number;
  totalProducedQuantity: number;
}

export interface ProductionYieldReportDto {
  productId: number;
  productCode: string;
  productName: string;
  totalPlannedQuantity: number;
  totalProducedQuantity: number;
  yieldPercentage: number;
}

export interface BomUsageReportDto {
  rawMaterialId: number;
  rawMaterialCode: string;
  rawMaterialName: string;
  totalTheoreticalUsage: number;
}
