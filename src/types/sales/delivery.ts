export type DeliveryStatus = "DRAFT" | "CONFIRMED" | "SHIPPED" | "DELIVERED" | "CANCELLED" | string;
export type DeliveryType = "OUTBOUND" | "INBOUND_RETURN" | string;

export interface DeliveryListResponse<T> {
  data: T[];
  total: number;
}

export interface DeliverySelectOption {
  value: string;
  label: string;
  meta?: string;
  serialTracked?: boolean;
  batchTracked?: boolean;
  orderType?: string;
  status?: string;
  binManaged?: boolean;
  warehouseId?: string;
  locationType?: string;
}

export interface DeliveryFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  required?: boolean;
  placeholder?: string;
  options?: DeliverySelectOption[];
  searchable?: boolean;
  colSpan?: "full";
  readOnly?: boolean;
}

export interface DeliveryRecord {
  id: number;
  deliveryNo: string;
  deliveryDate: string;
  salesOrder: string;
  salesOrderId: string;
  customer: string;
  customerId: string;
  warehouse: string;
  warehouseId: string;
  salesChannel?: string;
  status: DeliveryStatus;
  deliveryType: DeliveryType;
}

export interface DeliveryDetailFormData {
  id: number;
  apiId?: number | string;
  salesOrderDetail: string;
  product: string;
  productName?: string;
  variant?: string;
  variantId?: string;
  variantSku?: string;
  productSerialTracked: boolean;
  /** Original ordered/return quantity. UI-only helper for partial fulfillment. */
  sourceQuantity: number;
  /** Quantity delivered before the current delivery. UI-only. */
  previouslyDeliveredQuantity?: number;
  /** Quantity still available to deliver before the current delivery. UI-only. */
  remainingQuantity?: number;
  quantity: number;
  invoicedQuantity: number;
  unitCost: number;
  batch: string;
  location: string;
  serialNumbers: string[];
}

export interface DeliveryFormData {
  deliveryNo: string;
  deliveryDate: string;
  status: DeliveryStatus;
  salesOrder: string;
  customer: string;
  warehouse: string;
  salesChannel: string;
  deliveryType: DeliveryType;
  remarks: string;
  details: DeliveryDetailFormData[];
}

export interface DeliveryEntityReference {
  id: number;
}

export interface DeliveryDetailPayload {
  id?: number | string;
  salesOrderDetail?: DeliveryEntityReference;
  salesOrderDetailId?: number;
  orderDetail?: DeliveryEntityReference;
  orderDetailId?: number;
  product?: DeliveryEntityReference;
  productId?: number;
  variant?: DeliveryEntityReference;
  variantId?: number;
  batch?: DeliveryEntityReference;
  batchId?: number;
  location?: DeliveryEntityReference;
  locationId?: number;
  quantity?: number;
  qty?: number;
  deliveredQty?: number;
  invoicedQuantity?: number;
  invoicedQty?: number;
  unitCost?: number;
  unitPrice?: number;
  lineTotal?: number;
  serialNumbers?: string[];
}

export interface DeliveryPayload {
  deliveryNo?: string;
  deliveryDate?: string;
  status?: string;
  salesOrder?: DeliveryEntityReference;
  salesOrderId?: number;
  order?: DeliveryEntityReference;
  orderId?: number;
  customer?: DeliveryEntityReference;
  customerId?: number;
  warehouse?: DeliveryEntityReference;
  warehouseId?: number;
  salesChannel?: string;
  deliveryType?: string;
  remarks?: string;
  details?: DeliveryDetailPayload[];
}
