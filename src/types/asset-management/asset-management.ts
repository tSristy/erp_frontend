export type DepreciationMethod = "STRAIGHT_LINE" | "DECLINING_BALANCE" | "NO_DEPRECIATION";

export type FixedAssetStatus = "DRAFT" | "ACTIVE" | "IN_MAINTENANCE" | "DISPOSED" | "WRITTEN_OFF";

export type DepreciationEntryStatus = "DRAFT" | "POSTED";

export type AssetTransferStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export type AssetDisposalType = "SALE" | "SCRAP" | "WRITE_OFF" | "DONATION" | "LOST";

export type AssetDisposalStatus = "DRAFT" | "APPROVED";

export interface AssetCategoryRecord {
  id: number;
  code: string;
  name: string;
  description: string;
  depreciationMethod: DepreciationMethod;
  usefulLifeYears: number;
  salvagePercent: number;
  assetAccountId?: number | null;
  accumulatedDepAccountId?: number | null;
  depExpenseAccountId?: number | null;
  active: boolean;
}

export interface FixedAssetRecord {
  id: number;
  assetCode: string;
  name: string;
  serialNumber: string;
  categoryId?: number;
  categoryName: string;
  depreciationMethod: DepreciationMethod;
  usefulLifeYears: number;
  purchaseDate: string;
  inServiceDate: string;
  purchaseCost: number;
  salvageValue: number;
  accumulatedDepreciation: number;
  currentBookValue: number;
  assignedEmployeeId?: number;
  assignedEmployeeName: string;
  departmentId?: number;
  departmentName: string;
  locationName: string;
  vendorId?: number;
  vendorName: string;
  purchaseOrderId?: number;
  purchaseOrderNo?: string;
  goodsReceiptId?: number;
  goodsReceiptNo?: string;
  productId?: number;
  productName?: string;
  warrantyExpiryDate: string;
  status: FixedAssetStatus;
  notes: string;
}

export interface AssetDepreciationEntryRecord {
  id: number;
  entryNumber: string;
  assetId: number;
  assetCode: string;
  assetName: string;
  periodDate: string;
  depreciationAmount: number;
  accumulatedDepreciationAfter: number;
  bookValueAfter: number;
  status: DepreciationEntryStatus;
  remarks: string;
}

export interface AssetTransferRecord {
  id: number;
  transferNumber: string;
  assetId: number;
  assetCode: string;
  assetName: string;
  transferDate: string;
  fromEmployeeId?: number;
  fromEmployeeName: string;
  toEmployeeId?: number;
  toEmployeeName: string;
  fromDepartmentId?: number;
  fromDepartmentName: string;
  toDepartmentId?: number;
  toDepartmentName: string;
  fromLocation: string;
  toLocation: string;
  reason: string;
  status: AssetTransferStatus;
}

export interface AssetDisposalRecord {
  id: number;
  disposalNumber: string;
  assetId: number;
  assetCode: string;
  assetName: string;
  disposalDate: string;
  disposalType: AssetDisposalType;
  saleAmount: number;
  bookValueAtDisposal: number;
  gainLossAmount: number;
  buyerName: string;
  reason: string;
  status: AssetDisposalStatus;
}
