export type RestaurantOrderStatus = "NEW" | "KOT_SENT" | "SERVED" | "BILLED" | "PAID" | "CANCELLED";
export type RestaurantOrderType = "DINE_IN" | "TAKE_AWAY" | "DELIVERY" | "PRE_ORDER";
export type RestaurantTransactionType = "SALES" | "RETURN";
export type PaymentMode = "CASH" | "CARD" | "MFS" | "DUE" | "LOYALTY_POINTS" | "ADVANCE_RECEIPT";

export interface RestaurantOrderDetailFormData {
  id: number;
  product: string;
  quantity: number;
  unitPrice: number;
  vatRate?: number;
  isVatInclusive?: boolean;
  vatTotal?: number;
  lineTotal: number;
  status?: string;
}

export interface RestaurantPaymentFormData {
  id: number;
  paymentMode: PaymentMode;
  amount: number;
  referenceNumber?: string;
}

export interface RestaurantOrderFormData {
  id?: number;
  orderNo: string;
  orderDate: string;
  eventDateTime?: string; // For PRE_ORDER
  tableNumber?: string;
  waiterId?: string | number;
  waiterName?: string;
  customer?: string;
  customerId?: number;
  customerName?: string;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouse: string;
  location?: string;
  status: RestaurantOrderStatus;
  orderType: RestaurantOrderType;
  type: RestaurantTransactionType;
  referenceOrderId?: string; // For returns
  subTotal?: number;
  vatTotal?: number;
  totalAmount: number;
  details: RestaurantOrderDetailFormData[];
  payments: RestaurantPaymentFormData[];
}

export interface RestaurantOrderRecord extends RestaurantOrderFormData {
  id: number;
}

export interface RestaurantSelectOption {
  value: string;
  label: string;
}

export interface RestaurantFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "datetime-local" | "select" | "textarea";
  options?: RestaurantSelectOption[];
  searchable?: boolean;
  placeholder?: string;
  colSpan?: "full" | "half";
}
