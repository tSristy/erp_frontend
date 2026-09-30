export interface ServiceRequestRecord {
  id: string | number;
  requestNumber?: string;
  registeredProductId: string | number | null;
  customerId: string | number | null;
  issueDescription: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status:
    | "OPEN"
    | "DIAGNOSIS"
    | "PENDING_ESTIMATE"
    | "WAITING_APPROVAL"
    | "APPROVED"
    | "IN_PROGRESS"
    | "WAITING_PARTS"
    | "RESOLVED"
    | "CLOSED";
  resolutionNotes: string;
  assignedTechnicianId: string | number | null;
  serviceLocationType?: "IN_SHOP" | "ON_SITE" | "REMOTE";
  serviceAddress?: string;
  registeredProduct?: { id?: string | number } | null;
  customer?: { id?: string | number; name?: string } | null;
}

export type ServiceRequestFormData = Omit<
  ServiceRequestRecord,
  "id" | "registeredProduct" | "customer"
>;
