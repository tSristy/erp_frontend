import type { PurchaseCostFormData } from "@/utils/purchase-costs";

export interface InventoryListResponse<T> {
  data: T[];
  total: number;
}

export interface BulkUploadRowError {
  rowNumber: number;
  identifier: string;
  message: string;
}

export interface BulkUploadCreatedRecord {
  groupKey: string;
  documentNo: string;
  secondaryDocumentNo?: string | null;
  lineCount: number;
  summary?: string;
}

export interface BulkUploadResult {
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  errors: BulkUploadRowError[];
  createdRecords?: BulkUploadCreatedRecord[];
}

export interface InventorySelectOption {
  value: string;
  label: string;
  meta?: string;
  vendorId?: string;
  purchaseOrderId?: string;
  totalAmount?: string | number;
  priceList?: string;
  binManaged?: boolean;
  warehouseId?: string;
  locationType?: string;
  active?: boolean;
}

export type InventoryFieldType =
  | "text"
  | "email"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "checkbox";

export interface InventoryFieldConfig {
  key: string;
  label: string;
  type: InventoryFieldType;
  placeholder?: string;
  options?: InventorySelectOption[];
  searchable?: boolean;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  colSpan?: "full" | "half";
}

export interface InventorySectionConfig {
  title: string;
  description?: string;
  fields: InventoryFieldConfig[];
}

export interface PurchaseOrderDetailCostFormData {
  id: number;
  costHead: string;
  amount: string;
  includedInInventoryCost: boolean;
}

export interface PurchaseOrderDetailFormData {
  id: string | number;
  product: string;
  variant: string;
  variantId: string;
  orderedQty: string;
  receivedQty: string;
  returnedQty: string;
  unitPrice: string;
  discountAmount?: string;
  totalPrice: string;
  costs: PurchaseOrderDetailCostFormData[];
}

export interface StockReclassificationDetailFormData {
  id: number;
  sourceProduct: string;
  destinationProduct: string;
  sourceLocation?: string;
  destinationLocation?: string;
  sourceQuantity: string;
  destinationQuantity: string;
  unitCost: string;
  lineTotal: string;
}

export interface StockTransferDetailFormData {
  id: number;
  product: string;
  sourceLocation: string;
  destinationLocation: string;
  quantity: string;
  unitCost: string;
  lineTotal: string;
}

export interface AttributeData {
  id: number;
  name: string | number;
}

export interface AttributeFormData {
  name: string;
}

export interface BrandData {
  id: number;
  name: string | number;
}

export interface BrandFormData {
  name: string;
}

export interface BatchData {
  id: number;
  batchNo: string | number;
  product: string | number;
  manufactureDate: string | number;
  expiryDate: string | number;
  active: boolean;
}

export interface BatchFormData {
  batchNo: string;
  product: string;
  manufactureDate: string;
  expiryDate: string;
  active: boolean;
}

export interface CategoryData {
  id: number;
  name: string | number;
  parent: string | number;
}

export interface CategoryFormData {
  name: string;
  parent: string;
}

export interface CostHeadData {
  id: number;
  code: string | number;
  name: string | number;
  type: string | number;
}

export interface CostHeadFormData {
  code: string;
  name: string;
  type: string;
}

export interface TaxData {
  id: number;
  name: string | number;
  rate: string | number;
}

export interface TaxFormData {
  name: string;
  rate: string;
}

export interface UnitOfMeasureData {
  id: number;
  code: string | number;
  name: string | number;
  active: boolean;
}

export interface UnitOfMeasureFormData {
  code: string;
  name: string;
  active: boolean;
}

export interface VendorDetailData {
  id: number;
  partner: string | number;
  leadTimeDays: number;
  supplierType: string | number;
  preferredVendor: boolean;
}

export interface VendorDetailFormData {
  partner: string;
  leadTimeDays: string;
  supplierType: string;
  preferredVendor: boolean;
}

export interface BusinessPartnerData {
  id: number;
  code: string | number;
  name: string | number;
  partnerType: string | number;
  mobile: string | number;
  active: boolean;
}

export interface BusinessPartnerFormData {
  code: string;
  name: string;
  partnerType: string;
  role: string;
  email: string;
  phone: string;
  mobile: string;
  website: string;
  active: boolean;
  remarks: string;
  addressType: string;
  country: string;
  city: string;
  zipCode: string;
  addressLine: string;
  isDefault: boolean;
  creditLimit: string;
  paymentTermDays: string;
  currency: string;
  taxNumber: string;
  vatNumber: string;
  bankAccount: string;
  grnClearingAccount: string;
  accountsReceivableAccount: string;
}

export interface ProductData {
  id: number;
  sku: string | number;
  name: string | number;
  productType: string | number;
  category: string | number;
  baseUom: string | number;
  inventoryItem: boolean;
}

export interface ProductFormData {
  sku: string;
  name: string;
  productType: string;
  category: string;
  baseUom: string;
  costingMethod: string;
  isBatchManaged: boolean;
  isSerialManaged: boolean;
  inventoryItem: boolean;
  purchasable: boolean;
  saleable: boolean;
  inventoryAccount: string;
  cogsAccount: string;
  salesAccount: string;
  priceType: string;
  currency: string;
  price: string;
  validFrom: string;
  validTo: string;
  supplier: string;
  supplierSku: string;
  costPrice: string;
  leadTimeDays: string;
  warehouse: string;
  quantity: string;
  reservedQty: string;
  reorderLevel: string;
  attribute: string;
  attributeValue: string;
  batchNo: string;
  expiryDate: string;
  serialNo: string;
  imageUrl: string;
  isPrimary: boolean;
  tax: string;
}

export interface PurchaseOrderData {
  id: number;
  poNo: string | number;
  poDate: string | number;
  vendor: string | number;
  warehouse: string | number;
  status: string | number;
  totalAmount: string | number;
}

export interface PurchaseOrderFormData {
  poNo: string;
  poDate: string;
  vendor: string;
  warehouse: string;
  status: string;
  orderType: string;
  expectedDeliveryDate: string;
  workflowInstanceId: string;
  subTotal?: string;
  totalAmount: string;
  taxAmount: string;
  discountAmount: string;
  netPayableAmount?: string;
  remarks: string;
  details: PurchaseOrderDetailFormData[];
  costs?: PurchaseCostFormData[];
}

export interface StockReclassificationData {
  id: number;
  reclassNo: string | number;
  reclassDate: string | number;
  warehouse: string | number;
  status: string | number;
}

export interface StockReclassificationFormData {
  reclassNo: string;
  reclassDate: string;
  warehouse: string;
  status: string;
  details: StockReclassificationDetailFormData[];
}

export interface StockTransferData {
  id: number;
  transferNo: string | number;
  transferDate: string | number;
  sourceWarehouse: string | number;
  destinationWarehouse: string | number;
  status: string | number;
}

export interface StockTransferFormData {
  transferNo: string;
  transferDate: string;
  sourceWarehouse: string;
  destinationWarehouse: string;
  status: string;
  details: StockTransferDetailFormData[];
}
