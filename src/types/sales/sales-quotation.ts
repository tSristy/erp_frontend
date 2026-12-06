export type SalesQuotationStatus = "DRAFT" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED" | string;

export interface SalesQuotationListResponse<T> {
  data: T[];
  total: number;
}

export interface SalesQuotationSelectOption {
  value: string;
  label: string;
  meta?: string;
  customerId?: string;
  priceList?: string;
}

export interface SalesQuotationEntityReference {
  id: number;
}

export interface SalesQuotationFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: SalesQuotationSelectOption[];
  searchable?: boolean;
  colSpan?: "full";
  readOnly?: boolean;
}

export interface SalesQuotationRecord {
  id: number;
  quotationNo: string;
  quotationDate: string;
  validUntil: string;
  customer: string;
  customerId: string;
  warehouse: string;
  warehouseId: string;
  status: SalesQuotationStatus;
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

export interface SalesQuotationDetailFormData {
  id: number;
  apiId?: number | string;
  product: string;
  productName?: string;
  variant?: string;
  variantId?: string;
  variantSku?: string;
  quantity: number;
  orderedQuantity: number;
  /** Remaining quotation quantity available for future orders. UI-only. */
  availableQuantity?: number;
  unitPrice: number;
  discounts: DiscountDetailFormData[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal: number;
}

export interface SalesQuotationFormData {
  quotationNo: string;
  quotationDate: string;
  validUntil: string;
  status: SalesQuotationStatus;
  customer: string;
  opportunity?: string;
  warehouse: string;
  subTotal?: number;
  vatTotal?: number;
  totalAmount: number;
  discounts: DiscountDetailFormData[];
  remarks: string;
  salesChannel?: string;
  salesPerson?: string;
  territoryManager?: string;
  areaManager?: string;
  regionalManager?: string;
  details: SalesQuotationDetailFormData[];
}

export interface SalesQuotationDetailPayload {
  id?: number | string;
  product?: SalesQuotationEntityReference;
  productId?: number;
  variant?: SalesQuotationEntityReference;
  variantId?: number;
  quantity?: number;
  qty?: number;
  quotedQty?: number;
  orderedQuantity?: number;
  orderedQty?: number;
  unitPrice?: number;
  discounts?: DiscountPayload[];
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal?: number;
  totalPrice?: number;
}

export interface SalesQuotationPayload {
  quotationNo?: string;
  quotationDate?: string;
  validUntil?: string;
  status?: string;
  customer?: SalesQuotationEntityReference;
  customerId?: number;
  opportunity?: SalesQuotationEntityReference;
  opportunityId?: number;
  warehouse?: SalesQuotationEntityReference;
  warehouseId?: number;
  subTotal?: number;
  vatTotal?: number;
  totalAmount?: number;
  discounts?: DiscountPayload[];
  remarks?: string;
  salesChannel?: string;
  salesPerson?: SalesQuotationEntityReference;
  salesPersonId?: number;
  territoryManager?: SalesQuotationEntityReference;
  territoryManagerId?: number;
  areaManager?: SalesQuotationEntityReference;
  areaManagerId?: number;
  regionalManager?: SalesQuotationEntityReference;
  regionalManagerId?: number;
  details?: SalesQuotationDetailPayload[];
}
