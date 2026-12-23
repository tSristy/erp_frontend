export type SalesInvoiceStatus = "DRAFT" | "POSTED" | "PAID" | "CANCELLED" | string;
export type SalesInvoiceType = "INVOICE" | "CREDIT_MEMO" | string;

export interface SalesInvoiceListResponse<T> {
  data: T[];
  total: number;
}

export interface SalesInvoiceSelectOption {
  value: string;
  label: string;
  meta?: string;
  deliveryType?: string;
  status?: string;
  salesOrderId?: string;
  priceList?: string;
}

export interface SalesInvoiceFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: SalesInvoiceSelectOption[];
  searchable?: boolean;
  colSpan?: "full";
  readOnly?: boolean;
}

export interface SalesInvoiceRecord {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  salesOrder?: string;
  salesOrderId?: string;
  deliveryNote: string;
  deliveryNoteId: string;
  deliveryNoteIds?: string[];
  deliveryNoteNos?: string[];
  customer: string;
  customerId: string;
  warehouse: string;
  warehouseId: string;
  status: SalesInvoiceStatus;
  invoiceType: SalesInvoiceType;
  totalAmount: number;
  salesChannel: string;
  salesPerson: string;
  salesPersonId: string;
  territoryManager: string;
  territoryManagerId: string;
  areaManager: string;
  areaManagerId: string;
  regionalManager: string;
  regionalManagerId: string;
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

export interface SalesInvoiceDetailFormData {
  id: number;
  apiId?: number | string;
  salesOrderDetail?: string;
  deliveryNoteDetail: string;
  deliveryNoteNo?: string;
  product: string;
  productName?: string;
  variant?: string;
  variantId?: string;
  variantSku?: string;
  quantity: number;
  /** Quantity supplied by the selected order/delivery line. UI-only. */
  sourceQuantity?: number;
  /** Quantity already invoiced before this document. UI-only. */
  invoicedQuantity?: number;
  /** Remaining quantity available to invoice. UI-only. */
  availableQuantity?: number;
  /** Base quantity used to prorate source line discounts. UI-only. */
  discountBaseQuantity?: number;
  /** Original source discounts before proportional allocation. UI-only. */
  sourceDiscounts?: DiscountDetailFormData[];
  unitPrice: number;
  discounts: DiscountDetailFormData[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal: number;
}

export interface SalesInvoiceFormData {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  status: SalesInvoiceStatus;
  salesOrder: string;
  salesOrderNo?: string;
  deliveryNote: string;
  deliveryNoteNo?: string;
  deliveryNoteIds?: string[];
  deliveryNoteNos?: string[];
  customer: string;
  customerName?: string;
  customerId?: string;
  warehouse: string;
  warehouseName?: string;
  warehouseVatNumber?: string;
  warehouseAddress?: string;
  subTotal?: number;
  vatTotal?: number;
  totalAmount: number;
  discounts: DiscountDetailFormData[];
  invoiceType: SalesInvoiceType;
  remarks: string;
  salesChannel: string;
  salesPerson: string;
  territoryManager: string;
  areaManager: string;
  regionalManager: string;
  details: SalesInvoiceDetailFormData[];
}

export interface SalesInvoiceEntityReference {
  id: number;
}

export interface SalesInvoiceDetailPayload {
  id?: number | string;
  salesOrderDetail?: SalesInvoiceEntityReference;
  salesOrderDetailId?: number;
  deliveryNoteDetail?: SalesInvoiceEntityReference;
  deliveryNoteDetailId?: number;
  deliveryDetail?: SalesInvoiceEntityReference;
  deliveryDetailId?: number;
  product?: SalesInvoiceEntityReference;
  productId?: number;
  variant?: SalesInvoiceEntityReference;
  variantId?: number;
  variantSku?: string;
  quantity?: number;
  qty?: number;
  invoiceQty?: number;
  unitPrice?: number;
  price?: number;
  discounts?: DiscountPayload[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal?: number;
  totalPrice?: number;
  amount?: number;
}

export interface SalesInvoicePayload {
  invoiceNo?: string;
  invoiceDate?: string;
  dueDate?: string;
  status?: string;
  salesOrder?: SalesInvoiceEntityReference;
  salesOrderId?: number;
  deliveryNote?: SalesInvoiceEntityReference;
  deliveryNoteId?: number;
  deliveryNoteIds?: number[];
  delivery?: SalesInvoiceEntityReference;
  deliveryId?: number;
  customer?: SalesInvoiceEntityReference;
  customerId?: number;
  warehouse?: SalesInvoiceEntityReference;
  warehouseId?: number;
  subTotal?: number;
  vatTotal?: number;
  totalAmount?: number;
  discounts?: DiscountPayload[];
  invoiceType?: string;
  remarks?: string;
  salesChannel?: string;
  salesPerson?: SalesInvoiceEntityReference;
  salesPersonId?: number;
  territoryManager?: SalesInvoiceEntityReference;
  territoryManagerId?: number;
  areaManager?: SalesInvoiceEntityReference;
  areaManagerId?: number;
  regionalManager?: SalesInvoiceEntityReference;
  regionalManagerId?: number;
  details?: SalesInvoiceDetailPayload[];
}
