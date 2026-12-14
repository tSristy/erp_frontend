import type { InventorySelectOption } from "@/types/inventory/inventory";

export type RetailTransactionType = "SALES" | "RETURN";
export type RetailTransactionStatus = "PENDING" | "COMPLETED" | "VOIDED" | string;
export type RetailPaymentMode = "CASH" | "CARD" | "MFS" | "DUE" | "LOYALTY_POINTS" | string;

export interface RetailDiscountFormData {
  id: number;
  apiId?: number;
  discountName: string;
  discountAmount: number;
}

export interface RetailTransactionDetailFormData {
  id: number;
  apiId?: number;
  sourceDetailId?: number;
  product: string;
  productName?: string;
  productSku?: string;
  variant?: string;
  variantId?: string;
  variantSku?: string;
  isBatchManaged?: boolean;
  batchId?: string;
  batchNo?: string;
  isSerialManaged?: boolean;
  serialNumbers?: string[];
  serialNo?: string;
  quantity: number;
  soldQuantity?: number;
  alreadyReturnedQuantity?: number;
  availableQuantity?: number;
  unitPrice: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  discounts: RetailDiscountFormData[];
  lineTotal: number;
}

export interface RetailTransactionPaymentFormData {
  id: number;
  apiId?: number;
  paymentMode: RetailPaymentMode;
  amount: number;
  referenceNumber: string;
}

export interface RetailTransactionFormData {
  id?: number;
  transactionNo: string;
  transactionDate: string;
  referenceTransactionId?: string;
  referenceTransactionNo?: string;
  referenceTransactionDate?: string;
  customer: string;
  customerName?: string;
  customerCode?: string;
  walkInCustomerName: string;
  walkInCustomerPhone: string;
  warehouse: string;
  warehouseName?: string;
  warehouseCode?: string;
  location?: string;
  locationName?: string;
  locationCode?: string;
  status: RetailTransactionStatus;
  transactionType: RetailTransactionType;
  subTotal: number;
  vatTotal?: number;
  totalAmount: number;
  discountAmount: number;
  amountPaid: number;
  amountDue: number;
  details: RetailTransactionDetailFormData[];
  payments: RetailTransactionPaymentFormData[];
}

export interface RetailTransactionRecord {
  id: number;
  transactionNo: string;
  transactionDate: string;
  referenceTransactionId?: string;
  referenceTransactionNo?: string;
  referenceTransactionDate?: string;
  customerId?: string;
  customerName: string;
  warehouseId?: string;
  warehouseName: string;
  status: RetailTransactionStatus;
  transactionType: RetailTransactionType;
  totalAmount: number;
  discountAmount: number;
  paidAmount: number;
  dueAmount: number;
  itemCount: number;
  returnQty?: number;
  createdBy?: string;
  createdAt?: string;
}

export interface RetailTransactionListResponse<T> {
  data: T[];
  total: number;
}

export interface RetailProductOption extends InventorySelectOption {
  price?: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  sku?: string;
  productType?: string;
  isBatchManaged?: boolean;
  isSerialManaged?: boolean;
  disabled?: boolean;
}

export interface RetailCustomerOption extends InventorySelectOption {
  code?: string;
  disabled?: boolean;
}

export interface RetailWarehouseOption extends InventorySelectOption {
  code?: string;
  binManaged?: boolean;
  disabled?: boolean;
}

export interface RetailSalesDependencies {
  products: RetailProductOption[];
  customers: RetailCustomerOption[];
  warehouses: RetailWarehouseOption[];
  locations?: InventorySelectOption[];
}

export interface RetailReferenceSaleOption extends InventorySelectOption {
  transactionId: number;
  transactionNo: string;
  customerName: string;
  warehouseName: string;
  totalAmount?: number;
  status: string;
  transactionDate?: string;
  disabled?: boolean;
}

export interface RetailReturnDependencies {
  referenceSales: RetailReferenceSaleOption[];
}

export interface RetailTransactionDiscountPayload {
  id?: number;
  discountName?: string;
  name?: string;
  discountAmount: number;
  amount?: number;
}

export interface RetailTransactionDetailPayload {
  id?: number;
  sourceDetailId?: number;
  referenceTransactionDetail?: { id: number };
  referenceTransactionDetailId?: number;
  originalTransactionDetail?: { id: number };
  originalTransactionDetailId?: number;
  product?: { id: number };
  productId: number;
  variant?: { id: number };
  variantId?: number;
  variantSku?: string;
  batch?: { id: number };
  batchId?: number;
  batchNo?: string;
  serialNumbers?: string[];
  serialNo?: string;
  serialNumber?: string;
  quantity: number;
  qty?: number;
  unitPrice: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  discount?: number;
  discountAmount: number;
  lineTotal: number;
  discounts?: RetailTransactionDiscountPayload[];
}

export interface RetailTransactionPaymentPayload {
  id?: number;
  paymentMode: string;
  amount: number;
  reference?: string;
  referenceNumber?: string;
}

export interface RetailTransactionPayload {
  id?: number;
  type: RetailTransactionType;
  transactionType: RetailTransactionType;
  status?: RetailTransactionStatus;
  transactionNo?: string;
  transactionDate: string;
  referenceTransaction?: { id: number };
  referenceTransactionId?: number;
  originalTransaction?: { id: number };
  originalTransactionId?: number;
  customer?: { id: number };
  customerId?: number;
  customerName?: string;
  customerPhone?: string;
  contactNo?: string;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouse: { id: number };
  warehouseId: number;
  location?: { id: number };
  locationId?: number;
  subTotal?: number;
  vatTotal?: number;
  discountTotal?: number;
  grandTotal?: number;
  amountPaid?: number;
  amountDue?: number;
  totalAmount: number;
  discountAmount: number;
  details: RetailTransactionDetailPayload[];
  payments: RetailTransactionPaymentPayload[];
}
