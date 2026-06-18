import { RetailTransactionFormData, RetailTransactionDetailFormData, RetailTransactionPaymentFormData, RetailTransactionType } from "@/types/retail-pos/retail";

export const retailSelectOptions = {
  customers: [
    { value: "1", label: "Walk-in Customer" },
    { value: "2", label: "John Doe (Loyalty: GOLD)" },
  ],
  warehouses: [
    { value: "1", label: "Main Retail Store" },
    { value: "2", label: "Downtown Branch" },
  ],
  products: [
    { value: "101", label: "T-Shirt" },
    { value: "102", label: "Jeans" },
    { value: "103", label: "Sneakers" },
  ],
  paymentModes: [
    { value: "CASH", label: "Cash" },
    { value: "CARD", label: "Card" },
    { value: "MFS", label: "MFS (Bkash/Nagad)" },
    { value: "LOYALTY_POINTS", label: "Loyalty Points" },
  ],
  referenceTransactions: [
    { value: "TXN-001", label: "TXN-001 (Sales - 2 items)" },
    { value: "TXN-002", label: "TXN-002 (Sales - 1 item)" },
  ],
};

export const createRetailDetail = (id: number): RetailTransactionDetailFormData => ({
  id,
  product: "",
  quantity: 1,
  unitPrice: 0,
  lineTotal: 0,
});

export const createRetailPayment = (id: number): RetailTransactionPaymentFormData => ({
  id,
  paymentMode: "CASH",
  amount: 0,
});

export const emptyRetailFormData = (type: RetailTransactionType = "SALES"): RetailTransactionFormData => ({
  transactionNo: `TXN-${Math.floor(Math.random() * 10000)}`,
  transactionDate: new Date().toISOString().split('T')[0],
  customer: "",
  warehouse: "1",
  status: "PENDING",
  type,
  totalAmount: 0,
  details: [createRetailDetail(1)],
  payments: [createRetailPayment(1)],
});

export const findRetailFormData = (id: string | null): RetailTransactionFormData => {
  if (!id) return emptyRetailFormData();
  // Mock data
  return {
    ...emptyRetailFormData(),
    id: Number(id),
    transactionNo: `TXN-${id}`,
    customer: "1",
    totalAmount: 150,
  };
};

export const validateReturnQuantity = (referenceId: string, currentDetails: RetailTransactionDetailFormData[]): string | null => {
  // Mock validation: normally this would check the backend for the original transaction's quantities.
  // For now, we just enforce that a return detail must have a quantity > 0.
  // In a real app, you would fetch the original TXN, and ensure currentDetails[i].quantity <= original[i].quantity
  const invalid = currentDetails.find(d => d.quantity <= 0);
  if (invalid) {
    return "Return quantity must be greater than 0.";
  }
  return null;
};
