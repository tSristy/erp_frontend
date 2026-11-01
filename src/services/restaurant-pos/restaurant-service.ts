import type { RestaurantOrderFormData, RestaurantOrderDetailFormData, RestaurantPaymentFormData, RestaurantTransactionType, RestaurantSelectOption } from "@/types/restaurant-pos/restaurant";

const restaurantProductOptions: RestaurantSelectOption[] = [];

export const restaurantSelectOptions = {
  customers: [
    { value: "1", label: "Walk-in Customer" },
    { value: "2", label: "Jane Smith (VIP)" },
  ],
  warehouses: [
    { value: "3", label: "Main Kitchen" },
  ],
  products: restaurantProductOptions, // Loaded dynamically now
  paymentModes: [
    { value: "CASH", label: "Cash" },
    { value: "CARD", label: "Card" },
    { value: "MFS", label: "MFS (Bkash/Nagad)" },
    { value: "ADVANCE_RECEIPT", label: "Advance Receipt / Deposit" },
    { value: "LOYALTY_POINTS", label: "Loyalty Points" },
  ],
  orderTypes: [
    { value: "DINE_IN", label: "Dine-in" },
    { value: "TAKE_AWAY", label: "Takeaway" },
    { value: "DELIVERY", label: "Delivery" },
    { value: "PRE_ORDER", label: "Pre-Order (Event)" },
  ],
  tables: [
    { value: "T1", label: "Table 1 (Window)", status: "AVAILABLE", seats: 4 },
    { value: "T2", label: "Table 2 (Center)", status: "OCCUPIED", seats: 2 },
    { value: "T3", label: "Table 3 (Patio)", status: "RESERVED", seats: 6 },
    { value: "T4", label: "Table 4 (Patio)", status: "AVAILABLE", seats: 4 },
    { value: "T5", label: "Table 5 (Booth)", status: "OCCUPIED", seats: 4 },
    { value: "T6", label: "Table 6 (Booth)", status: "AVAILABLE", seats: 6 },
  ],
  waiters: [
    { value: "W1", label: "Michael" },
    { value: "W2", label: "Sarah" },
  ],
  referenceOrders: [
    { value: "ORD-001", label: "ORD-001 (Sales - 3 items)" },
    { value: "ORD-002", label: "ORD-002 (Sales - 1 item)" },
  ],
};

export const createRestaurantDetail = (id: number): RestaurantOrderDetailFormData => ({
  id,
  product: "",
  quantity: 1,
  unitPrice: 0,
  lineTotal: 0,
});

export const createRestaurantPayment = (id: number): RestaurantPaymentFormData => ({
  id,
  paymentMode: "CASH",
  amount: 0,
});

export const emptyRestaurantFormData = (type: RestaurantTransactionType = "SALES"): RestaurantOrderFormData => ({
  orderNo: "",
  orderDate: "",
  customer: "",
  walkInCustomerName: "",
  walkInCustomerPhone: "",
  warehouse: "3",
  status: "NEW",
  orderType: "DINE_IN",
  type,
  totalAmount: 0,
  details: [createRestaurantDetail(1)],
  payments: [createRestaurantPayment(1)],
});

let mockRestaurantProducts = [
  { value: "201", label: "Margherita Pizza", price: 12, category: "Pizza" },
  { value: "202", label: "Spaghetti Carbonara", price: 15, category: "Pasta" },
  { value: "203", label: "Caesar Salad", price: 9, category: "Salads" },
  { value: "204", label: "Garlic Bread", price: 5, category: "Starters" },
  { value: "205", label: "Tiramisu", price: 8, category: "Desserts" },
  { value: "206", label: "Coke", price: 3, category: "Drinks" },
];

export const getMockRestaurantProducts = () => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("mockRestaurantProducts");
    if (stored) return JSON.parse(stored);
    localStorage.setItem("mockRestaurantProducts", JSON.stringify(mockRestaurantProducts));
  }
  return [...mockRestaurantProducts];
};

export const saveRestaurantProduct = (data: any) => {
  const current = getMockRestaurantProducts();
  if (data.value) {
    const updated = current.map((p: any) => p.value === data.value ? data : p);
    if (!current.find((p: any) => p.value === data.value)) updated.push(data);
    if (typeof window !== "undefined") localStorage.setItem("mockRestaurantProducts", JSON.stringify(updated));
  } else {
    data.value = Date.now().toString();
    const updated = [...current, data];
    if (typeof window !== "undefined") localStorage.setItem("mockRestaurantProducts", JSON.stringify(updated));
  }
};

let mockRestaurantOrders: RestaurantOrderFormData[] = [
  {
    ...emptyRestaurantFormData(),
    id: 101,
    orderNo: "ORD-101",
    customer: "1",
    status: "NEW",
    orderType: "DINE_IN",
    tableNumber: "T2",
    totalAmount: 15,
    details: [
      { id: 1, product: "202", quantity: 1, unitPrice: 15, lineTotal: 15 }
    ]
  },
  {
    ...emptyRestaurantFormData(),
    id: 102,
    orderNo: "ORD-102",
    customer: "1",
    status: "NEW",
    orderType: "DINE_IN",
    tableNumber: "T5",
    totalAmount: 24,
    details: [
      { id: 1, product: "201", quantity: 2, unitPrice: 12, lineTotal: 24 }
    ]
  }
];

export const getMockRestaurantOrders = (): RestaurantOrderFormData[] => {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("mockRestaurantOrders");
    if (stored) return JSON.parse(stored);
    localStorage.setItem("mockRestaurantOrders", JSON.stringify(mockRestaurantOrders));
  }
  return [...mockRestaurantOrders];
};

export const findRestaurantFormData = (id: string | null): RestaurantOrderFormData => {
  if (!id) return emptyRestaurantFormData();
  const existing = getMockRestaurantOrders().find(t => t.id === Number(id));
  if (existing) return JSON.parse(JSON.stringify(existing));
  return emptyRestaurantFormData();
};

export const saveRestaurantOrder = (data: RestaurantOrderFormData) => {
  const current = getMockRestaurantOrders();
  if (data.id) {
    const updated = current.map(t => t.id === data.id ? data : t);
    if (typeof window !== "undefined") localStorage.setItem("mockRestaurantOrders", JSON.stringify(updated));
  } else {
    data.id = Date.now();
    if (!data.orderNo) data.orderNo = `ORD-${data.id}`;
    const updated = [...current, data];
    if (typeof window !== "undefined") localStorage.setItem("mockRestaurantOrders", JSON.stringify(updated));
  }
};

export const validateReturnQuantity = (referenceId: string, currentDetails: RestaurantOrderDetailFormData[]): string | null => {
  const invalid = currentDetails.find(d => d.quantity <= 0);
  if (invalid) {
    return "Return quantity must be greater than 0.";
  }
  return null;
};

export const splitRestaurantOrder = (sourceId: string, detailIds: number[]): boolean => {
  console.log(`Splitting order ${sourceId}, moving details:`, detailIds);
  return true;
};

export const mergeRestaurantOrders = (targetId: string, sourceId: string): boolean => {
  console.log(`Merging order ${sourceId} into ${targetId}`);
  return true;
};
