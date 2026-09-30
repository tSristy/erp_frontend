export type RetailTransactionStatus = "PENDING" | "COMPLETED" | "VOIDED";
export type RetailTransactionType = "SALES" | "RETURN";
export type PaymentMode = "CASH" | "CARD" | "MFS" | "DUE" | "LOYALTY_POINTS";

export interface RetailTransactionDetailDiscountFormData {
  id: number;
  discountName: string;
  discountAmount: number;
}

export interface RetailTransactionDetailFormData {
  id: number;
  product: string;
  quantity: number;
  unitPrice: number;
  discounts: RetailTransactionDetailDiscountFormData[];
  lineTotal: number;
}

export interface RetailTransactionPaymentFormData {
  id: number;
  paymentMode: PaymentMode;
  amount: number;
  referenceNumber?: string;
}

export interface RetailTransactionFormData {
  id?: number;
  transactionNo: string;
  transactionDate: string;
  customer: string;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  warehouse: string;
  status: RetailTransactionStatus;
  type: RetailTransactionType;
  referenceTransactionId?: string; // For returns
  totalAmount: number;
  discountAmount: number;
  details: RetailTransactionDetailFormData[];
  payments: RetailTransactionPaymentFormData[];
}

export interface RetailFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "textarea";
  options?: { value: string; label: string; }[];
  searchable?: boolean;
  placeholder?: string;
  colSpan?: "full" | "half";
}
