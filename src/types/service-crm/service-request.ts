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
    | "DIAGNOSIS"
    | "PENDING_ESTIMATE"
    | "WAITING_APPROVAL"
    | "WAITING_PARTS"
    | "APPROVED"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "READY_FOR_DELIVERY"
    | "DELIVERED"
    | "CLOSED"
    | "CANCELLED";
  resolutionNotes: string;
  serviceLocationType?: "IN_SHOP" | "ON_SITE" | "REMOTE";
  serviceAddress?: string;
  registrationNumber?: string;
  odometerReading?: number | string | null;
  nextServiceMileage?: number | string | null;
  fuelLevel?: string;
  intakeConditionNotes?: string;
  warrantyCovered?: boolean;
  salesInvoiceId?: number | string | null;
  salesInvoiceNo?: string | null;
  registeredProduct?: { id?: string | number; productName?: string; serialNumber?: string; warrantyExpiryDate?: string } | null;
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
