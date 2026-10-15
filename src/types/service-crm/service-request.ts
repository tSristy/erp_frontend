export interface ServiceRequestRecord {
  id: string | number;
  requestNumber?: string;
  registeredProductId: string | number | null;
  customerId: string | number | null;
  customerName?: string;
  productId?: string | number | null;
  productName?: string;
  variantId?: string | number | null;
  variantSku?: string;
  issueDescription: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status:
    | "OPEN"
    | "PENDING_ESTIMATE"
    | "WAITING_APPROVAL"
    | "WAITING_PARTS"
    | "APPROVED"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "READY_FOR_DELIVERY"
    | "DELIVERED"
    | "CLOSED";
  resolutionNotes: string;
  serviceLocationType?: "IN_SHOP" | "ON_SITE" | "REMOTE";
  serviceAddress?: string;
  registeredProduct?: { id?: string | number; productName?: string; serialNumber?: string } | null;
  customer?: { id?: string | number; name?: string } | null;
  product?: { id?: string | number; name?: string; sku?: string } | null;
  variant?: { id?: string | number; sku?: string; attributesJson?: string } | null;
}

export type ServiceRequestFormData = Omit<
  ServiceRequestRecord,
  "id" | "registeredProduct" | "customer" | "product" | "variant"
> & {
  registeredProduct?: { id: number } | null;
  customer?: { id: number } | null;
  product?: { id: number } | null;
  variant?: { id: number } | null;
};
