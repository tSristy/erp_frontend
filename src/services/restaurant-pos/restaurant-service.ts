import { RestaurantOrderFormData, RestaurantOrderDetailFormData, RestaurantPaymentFormData, RestaurantTransactionType } from "@/types/restaurant-pos/restaurant";

export const restaurantSelectOptions = {
  customers: [
    { value: "1", label: "Walk-in Customer" },
    { value: "2", label: "Jane Smith (VIP)" },
  ],
  warehouses: [
    { value: "3", label: "Main Kitchen" },
  ],
  products: [
    { value: "201", label: "Margherita Pizza" },
    { value: "202", label: "Spaghetti Carbonara" },
    { value: "203", label: "Caesar Salad" },
  ],
  paymentModes: [
    { value: "CASH", label: "Cash" },
    { value: "CARD", label: "Card" },
    { value: "MFS", label: "MFS (Bkash/Nagad)" },
    { value: "LOYALTY_POINTS", label: "Loyalty Points" },
  ],
  orderTypes: [
    { value: "DINE_IN", label: "Dine-in" },
    { value: "TAKE_AWAY", label: "Takeaway" },
    { value: "DELIVERY", label: "Delivery" },
    { value: "PRE_ORDER", label: "Pre-Order (Event)" },
  ],
  tables: [
    { value: "T1", label: "Table 1 (Window)" },
    { value: "T2", label: "Table 2 (Center)" },
    { value: "T3", label: "Table 3 (Patio)" },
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
  orderNo: `ORD-${Math.floor(Math.random() * 10000)}`,
  orderDate: new Date().toISOString().split('T')[0],
  customer: "",
  warehouse: "3",
  status: "NEW",
  orderType: "DINE_IN",
  type,
  totalAmount: 0,
  details: [createRestaurantDetail(1)],
  payments: [createRestaurantPayment(1)],
});

export const findRestaurantFormData = (id: string | null): RestaurantOrderFormData => {
  if (!id) return emptyRestaurantFormData();
  return {
    ...emptyRestaurantFormData(),
    id: Number(id),
    orderNo: `ORD-${id}`,
    customer: "1",
    totalAmount: 250,
  };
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
