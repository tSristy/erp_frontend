export type SalesOrderStatus = "DRAFT" | "SUBMITTED" | "CONFIRMED" | "SHIPPED" | "INVOICED" | "REJECTED" | "CANCELLED" | string;
export type SalesOrderType = "STANDARD" | "RETURN" | string;

export interface SalesOrderListResponse<T> {
  data: T[];
  total: number;
}

export interface SalesOrderSelectOption {
  value: string;
  label: string;
  meta?: string;
  customerId?: string;
  priceList?: string;
}

export interface SalesOrderFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: SalesOrderSelectOption[];
  searchable?: boolean;
  colSpan?: "full";
  readOnly?: boolean;
}

export interface SalesOrderRecord {
  id: number;
  orderNo: string;
  orderDate: string;
  customer: string;
  customerId: string;
  warehouse: string;
  warehouseId: string;
  status: SalesOrderStatus;
  workflowInstanceId?: number;
  orderType: SalesOrderType;
  referenceOrder: string;
  referenceOrderId: string;
  salesQuotation: string;
  salesQuotationId: string;
  totalAmount: number;
  salesChannel?: string;
  salesPerson?: string;
  salesPersonId?: string;
  territoryManager?: string;
  territoryManagerId?: string;
  areaManager?: string;
  areaManagerId?: string;
  regionalManager?: string;
  regionalManagerId?: string;
}

export interface DiscountDetailFormData {
  id: number;
  discountName: string;
  discountAmount: number;
}

export interface DiscountPayload {
  id?: number | string;
  discountName?: string;
  discountAmount?: number;
}

export interface SalesOrderDetailFormData {
  id: number;
  apiId?: number | string;
  product: string;
  productName?: string;
  variant?: string;
  variantId?: string;
  variantSku?: string;
  productSerialTracked?: boolean;
  quantity: number;
  /** Source quotation quantity when the order line is created from a quotation. UI-only. */
  quotationQuantity?: number;
  /** Quantity already converted from the quotation before this order. UI-only. */
  quotationOrderedQuantity?: number;
  /** Remaining quantity currently available from the quotation. UI-only. */
  quotationAvailableQuantity?: number;
  /** Original quotation discounts used for proportional allocation. UI-only. */
  sourceDiscounts?: DiscountDetailFormData[];
  shippedQuantity: number;
  invoicedQuantity?: number;
  returnedQuantity: number;
  unitPrice: number;
  discounts: DiscountDetailFormData[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal: number;
}

export interface SalesOrderFormData {
  orderNo: string;
  orderDate: string;
  status: SalesOrderStatus;
  workflowInstanceId?: number;
  customer: string;
  opportunity?: string;
  warehouse: string;
  salesQuotation: string;
  subTotal?: number;
  vatTotal?: number;
  totalAmount: number;
  discounts: DiscountDetailFormData[];
  orderType: SalesOrderType;
  referenceOrder: string;
  remarks: string;
  salesChannel: string;
  salesPerson: string;
  territoryManager: string;
  areaManager: string;
  regionalManager: string;
  details: SalesOrderDetailFormData[];
}

export interface SalesOrderEntityReference {
  id: number;
}

export interface SalesOrderDetailPayload {
  id?: number | string;
  product?: SalesOrderEntityReference;
  productId?: number;
  variant?: SalesOrderEntityReference;
  variantId?: number;
  quantity?: number;
  qty?: number;
  orderedQty?: number;
  shippedQuantity?: number;
  shippedQty?: number;
  returnedQuantity?: number;
  returnedQty?: number;
  unitPrice?: number;
  discounts?: DiscountPayload[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal?: number;
  totalPrice?: number;
}

export interface SalesOrderPayload {
  orderNo?: string;
  orderDate?: string;
  status?: string;
  workflowInstanceId?: number;
  customer?: SalesOrderEntityReference;
  customerId?: number;
  warehouse?: SalesOrderEntityReference;
  warehouseId?: number;
  salesQuotation?: SalesOrderEntityReference;
  quotation?: SalesOrderEntityReference;
  salesQuotationId?: number;
  quotationId?: number;
  opportunity?: SalesOrderEntityReference;
  opportunityId?: number;
  subTotal?: number;
  vatTotal?: number;
  totalAmount?: number;
  discounts?: DiscountPayload[];
  orderType?: string;
  referenceOrder?: SalesOrderEntityReference;
  referenceOrderId?: number;
  remarks?: string;
  salesChannel?: string;
  salesPerson?: SalesOrderEntityReference;
  salesPersonId?: number;
  territoryManager?: SalesOrderEntityReference;
  territoryManagerId?: number;
  areaManager?: SalesOrderEntityReference;
  areaManagerId?: number;
  regionalManager?: SalesOrderEntityReference;
  regionalManagerId?: number;
  details?: SalesOrderDetailPayload[];
}
