export interface ServiceOrderRecord {
  id: string | number;
  orderNumber?: string;
  serviceOrderId?: string | number;
  serviceRequestId?: string | number;
  serviceRequestNumber?: string;
  assignedTechnicianId?: string | number | null;
  scheduledDate?: string;
  scheduledTime?: string;
  status: "OPEN" | "DIAGNOSED" | "IN_PROGRESS" | "WAITING_PARTS" | "RESOLVED";
  technicianNotes?: string;
  qcStatus: "PENDING" | "PASSED" | "FAILED";
  qcNotes?: string;
  qcInspectorId?: string | number | null;
}

export type ServiceOrderFormData = Omit<ServiceOrderRecord, "id" | "orderNumber">;
