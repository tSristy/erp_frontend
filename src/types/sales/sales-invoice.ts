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
}

export interface SalesInvoiceFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: SalesInvoiceSelectOption[];
  colSpan?: "full";
  readOnly?: boolean;
}

export interface SalesInvoiceRecord {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  dueDate: string;
  deliveryNote: string;
  deliveryNoteId: string;
  customer: string;
  customerId: string;
  warehouse: string;
  warehouseId: string;
  status: SalesInvoiceStatus;
  invoiceType: SalesInvoiceType;
  totalAmount: number;
}

export interface SalesInvoiceDetailFormData {
  id: number;
  apiId?: number | string;
  deliveryNoteDetail: string;
  product: string;
  productName?: string;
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
  remarks: string;
  details: SalesInvoiceDetailFormData[];
}

export interface SalesInvoiceEntityReference {
  id: number;
}

export interface SalesInvoiceDetailPayload {
  id?: number | string;
  deliveryNoteDetail?: SalesInvoiceEntityReference;
  deliveryNoteDetailId?: number;
  deliveryDetail?: SalesInvoiceEntityReference;
  deliveryDetailId?: number;
  product?: SalesInvoiceEntityReference;
  productId?: number;
  quantity?: number;
  qty?: number;
  invoiceQty?: number;
  unitPrice?: number;
  price?: number;
  lineTotal?: number;
  totalPrice?: number;
  amount?: number;
}

export interface SalesInvoicePayload {
  invoiceNo?: string;
  invoiceDate?: string;
  dueDate?: string;
  status?: string;
  deliveryNote?: SalesInvoiceEntityReference;
  deliveryNoteId?: number;
  delivery?: SalesInvoiceEntityReference;
  deliveryId?: number;
  customer?: SalesInvoiceEntityReference;
  customerId?: number;
  warehouse?: SalesInvoiceEntityReference;
  warehouseId?: number;
  totalAmount?: number;
  invoiceType?: string;
  remarks?: string;
  details?: SalesInvoiceDetailPayload[];
}
