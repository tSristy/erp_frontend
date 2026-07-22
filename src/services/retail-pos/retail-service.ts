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
    { value: "TXN-101", label: "TXN-101 (Sales - 1 items)" },
    { value: "TXN-102", label: "TXN-102 (Sales - 1 item)" },
  ],
};

export const createRetailDetail = (id: number): RetailTransactionDetailFormData => ({
  id,
  product: "",
  quantity: 1,
  unitPrice: 0,
  discounts: [],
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
  walkInCustomerName: "",
  walkInCustomerPhone: "",
  warehouse: "1",
  status: "PENDING",
  type,
  totalAmount: 0,
  discountAmount: 0,
  details: [createRetailDetail(1)],
  payments: [createRetailPayment(1)],
});

let mockTransactions: RetailTransactionFormData[] = [
  {
    ...emptyRetailFormData(),
    id: 101,
    transactionNo: "TXN-101",
    customer: "1",
    totalAmount: 150,
    discountAmount: 0,
    details: [
      { id: 1, product: "101", quantity: 2, unitPrice: 75, discounts: [], lineTotal: 150 }
    ],
    payments: [
      { id: 1, paymentMode: "CASH", amount: 150, referenceNumber: "" }
    ]
  },
  {
    ...emptyRetailFormData(),
    id: 102,
    transactionNo: "TXN-102",
    customer: "2",
    totalAmount: 300,
    discountAmount: 0,
    details: [
      { id: 2, product: "102", quantity: 1, unitPrice: 300, discounts: [], lineTotal: 300 }
    ],
    payments: [
      { id: 2, paymentMode: "CARD", amount: 300, referenceNumber: "REF123" }
    ]
  }
];

export const getMockTransactions = (): RetailTransactionFormData[] => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("mockTransactions");
    if (stored) return JSON.parse(stored);
    localStorage.setItem("mockTransactions", JSON.stringify(mockTransactions));
  }
  return [...mockTransactions];
};

export const findRetailFormData = (id: string | null): RetailTransactionFormData => {
  if (!id) return emptyRetailFormData();
  const existing = getMockTransactions().find(t => t.id === Number(id));
  if (existing) return JSON.parse(JSON.stringify(existing)); // return clone
  return emptyRetailFormData();
};

export const saveRetailTransaction = (data: RetailTransactionFormData) => {
  const current = getMockTransactions();
  if (data.id) {
    const updated = current.map(t => t.id === data.id ? data : t);
    if (typeof window !== "undefined") localStorage.setItem("mockTransactions", JSON.stringify(updated));
  } else {
    data.id = Date.now();
    if (!data.transactionNo) data.transactionNo = `TXN-${data.id}`;
    const updated = [...current, data];
    if (typeof window !== "undefined") localStorage.setItem("mockTransactions", JSON.stringify(updated));
  }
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
