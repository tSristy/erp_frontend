export interface RegisteredProductRecord {
  id: string | number;
  productId: string | number | null;
  customerId: string | number | null;
  productName?: string;
  brand?: string;
  serialNumber: string;
  purchaseDate: string;
  warrantyExpiryDate: string;
  status: "ACTIVE" | "INACTIVE" | "REPLACED" | "RETIRED";
  product?: { id?: string | number; name?: string } | null;
  customer?: { id?: string | number; name?: string } | null;
}

export type RegisteredProductFormData = Omit<RegisteredProductRecord, "id" | "product" | "customer">;
