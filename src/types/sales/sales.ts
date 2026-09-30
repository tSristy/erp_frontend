export type SalesQuotationStatus = "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";
export type SalesOrderStatus = "DRAFT" | "CONFIRMED" | "SHIPPED" | "INVOICED" | "CANCELLED";
export type SalesOrderType = "STANDARD" | "RETURN";
export type DeliveryStatus = "DRAFT" | "SHIPPED" | "DELIVERED" | "CANCELLED";
export type DeliveryType = "OUTBOUND" | "INBOUND_RETURN";
export type SalesInvoiceStatus = "DRAFT" | "POSTED" | "PAID" | "CANCELLED";
export type SalesInvoiceType = "INVOICE" | "CREDIT_MEMO";

export interface SalesListResponse<T> {
  data: T[];
  total: number;
}

export interface SalesSelectOption {
  value: string;
  label: string;
  meta?: string;
}

export interface SalesFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: SalesSelectOption[];
  searchable?: boolean;
  colSpan?: "full";
}

export interface SalesQuotationData {
  id: number;
  quotationNo: string;
  quotationDate: string;
  validUntil: string;
  customer: string;
  warehouse: string;
  status: SalesQuotationStatus;
  totalAmount: number;
}

export interface SalesQuotationDetailFormData {
  id: number;
  product: string;
  quantity: number;
  orderedQuantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SalesQuotationFormData {
  quotationNo: string;
  quotationDate: string;
  validUntil: string;
  status: SalesQuotationStatus;
  customer: string;
  warehouse: string;
  totalAmount: number;
  details: SalesQuotationDetailFormData[];
}

export interface SalesOrderData {
  id: number;
  orderNo: string;
  orderDate: string;
  customer: string;
  warehouse: string;
  status: SalesOrderStatus;
  orderType: SalesOrderType;
  referenceOrder: string;
  totalAmount: number;
}

export interface SalesOrderDetailFormData {
  id: number;
  product: string;
  quantity: number;
  shippedQuantity: number;
  returnedQuantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SalesOrderFormData {
  orderNo: string;
  orderDate: string;
  status: SalesOrderStatus;
  customer: string;
  warehouse: string;
  totalAmount: number;
  orderType: SalesOrderType;
  referenceOrder: string;
  details: SalesOrderDetailFormData[];
}

export interface DeliveryNoteData {
  id: number;
  deliveryNo: string;
  deliveryDate: string;
  salesOrder: string;
  customer: string;
  warehouse: string;
  status: DeliveryStatus;
  deliveryType: DeliveryType;
}

export interface DeliveryNoteDetailFormData {
  id: number;
  salesOrderDetail: string;
  product: string;
  quantity: number;
  invoicedQuantity: number;
  unitCost: number;
  batch: string;
  serialNumbers: string[];
}

export interface DeliveryNoteFormData {
  deliveryNo: string;
  deliveryDate: string;
  status: DeliveryStatus;
  salesOrder: string;
  customer: string;
  warehouse: string;
  deliveryType: DeliveryType;
  details: DeliveryNoteDetailFormData[];
}

export interface SalesInvoiceData {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  deliveryNote: string;
  customer: string;
  warehouse: string;
  status: SalesInvoiceStatus;
  invoiceType: SalesInvoiceType;
  totalAmount: number;
}

export interface SalesInvoiceDetailFormData {
  id: number;
  deliveryNoteDetail: string;
  product: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SalesInvoiceFormData {
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  status: SalesInvoiceStatus;
  deliveryNote: string;
  customer: string;
  warehouse: string;
  totalAmount: number;
  invoiceType: SalesInvoiceType;
  details: SalesInvoiceDetailFormData[];
}

export type SalesQuotationListResponse = SalesListResponse<SalesQuotationData>;
export type SalesOrderListResponse = SalesListResponse<SalesOrderData>;
export type DeliveryNoteListResponse = SalesListResponse<DeliveryNoteData>;
export type SalesInvoiceListResponse = SalesListResponse<SalesInvoiceData>;
