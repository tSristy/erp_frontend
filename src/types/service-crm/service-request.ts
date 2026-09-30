export interface ServiceRequestRecord {
  id: string | number;
  requestNumber?: string;
  registeredProductId: string | number | null;
  customerId: string | number | null;
  issueDescription: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status:
    | "OPEN"
    | "PENDING_ESTIMATE"
    | "WAITING_APPROVAL"
    | "APPROVED"
    | "IN_PROGRESS"
    | "RESOLVED"
    | "READY_FOR_DELIVERY"
    | "DELIVERED"
    | "CLOSED";
  resolutionNotes: string;
  serviceLocationType?: "IN_SHOP" | "ON_SITE" | "REMOTE";
  serviceAddress?: string;
  registeredProduct?: { id?: string | number } | null;
  customer?: { id?: string | number; name?: string } | null;
}

export type ServiceRequestFormData = Omit<
  ServiceRequestRecord,
  "id" | "registeredProduct" | "customer"
>;
