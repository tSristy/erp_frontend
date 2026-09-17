export interface MaintenanceScheduleRecord {
  id: string | number;
  registeredProductId: string | number | null;
  scheduledDate: string;
  maintenanceType: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  notes: string;
  registeredProduct?: { id?: string | number; serialNumber?: string } | null;
}

export type MaintenanceScheduleFormData = Omit<MaintenanceScheduleRecord, "id" | "registeredProduct">;
