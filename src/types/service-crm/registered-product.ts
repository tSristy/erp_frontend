export interface RegisteredProductRecord {
  id: string | number;
  productId: string | number | null;
  productName?: string;
  brand?: string;
  variantId?: string | number | null;
  variantSku?: string;
  customerId: string | number | null;
  customerName?: string;
  serialNumber: string;
  purchaseDate: string;
  warrantyExpiryDate: string;
  status: "ACTIVE" | "INACTIVE" | "REPLACED" | "RETIRED";
  product?: { id?: string | number; name?: string; sku?: string } | null;
  variant?: { id?: string | number; sku?: string; attributesJson?: string } | null;
  customer?: { id?: string | number; name?: string; code?: string } | null;
}

export type RegisteredProductFormData = Omit<
  RegisteredProductRecord,
  "id" | "product" | "customer" | "variant"
> & {
  product?: { id: number } | null;
  customer?: { id: number } | null;
  variant?: { id: number } | null;
};
