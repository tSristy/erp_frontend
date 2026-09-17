export interface ServicePartsRequisitionDetailFormData {
  id?: string | number;
  productId: string | number | null;
  quantityRequested: number | string;
  quantityIssued: number | string;
}

export interface ServicePartsRequisitionRecord {
  id: string | number;
  serviceRequestId: string | number | null;
  requestedById: string | number | null;
  warehouseId: string | number | null;
  status: "REQUESTED" | "PARTIALLY_ISSUED" | "ISSUED" | "CANCELLED";
  details: ServicePartsRequisitionDetailFormData[];
  serviceRequest?: { id?: string | number; requestNumber?: string } | null;
  warehouse?: { id?: string | number; name?: string } | null;
}

export type ServicePartsRequisitionFormData = Omit<ServicePartsRequisitionRecord, "id" | "serviceRequest" | "warehouse">;
