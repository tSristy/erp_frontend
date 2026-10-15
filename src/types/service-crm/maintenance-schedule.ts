export interface MaintenanceScheduleRecord {
  id: string | number;
  registeredProductId: string | number | null;
  scheduledDate: string;
  maintenanceType: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  notes: string;
  registeredProduct?: {
    id?: string | number;
    serialNumber?: string;
    productName?: string;
    product?: { id?: string | number; name?: string };
    customerName?: string;
  } | null;
}

export type MaintenanceScheduleFormData = {
  registeredProductId: string | number | null;
  registeredProduct?: { id: string | number } | null;
  scheduledDate: string;
  maintenanceType: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  notes: string;
};
