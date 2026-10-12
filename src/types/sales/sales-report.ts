export interface DailySalesReportDto {
  invoiceDate: string;
  invoiceCount: number;
  totalRevenue: number;
  totalDiscounts: number;
}

export interface CustomerSalesReportDto {
  customerId: number;
  customerName: string;
  invoiceCount: number;
  totalRevenue: number;
}

export interface ProductSalesReportDto {
  productId: number;
  productCode: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface WarehouseSalesReportDto {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  invoiceCount: number;
  totalRevenue: number;
}

export interface SalespersonReportDto {
  salespersonId: number;
  salespersonName: string;
  invoiceCount: number;
  totalRevenue: number;
}

export interface ProfitabilityReportDto {
  productId: number;
  productCode: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
  totalCost: number;
  grossProfit: number;
}
