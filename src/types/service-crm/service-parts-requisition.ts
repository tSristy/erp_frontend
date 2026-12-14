export interface ServicePartsRequisitionDetailFormData {
  id?: string | number;
  productId: string | number | null;
  variantId?: string | number | null;
  variantSku?: string | null;
  locationId?: string | number | null;
  locationCode?: string | null;
  locationName?: string | null;
  quantityRequested: number | string;
  quantityIssued: number | string;
}

export interface ServicePartsRequisitionRecord {
  id: string | number;
  serviceOrderId: string | number | null;
  requestedById: string | number | null;
  warehouseId: string | number | null;
  status: "REQUESTED" | "PARTIALLY_ISSUED" | "ISSUED" | "CANCELLED";
  details: ServicePartsRequisitionDetailFormData[];
  serviceOrder?: { id?: string | number; orderNumber?: string } | null;
  warehouse?: { id?: string | number; name?: string } | null;
}

export type ServicePartsRequisitionFormData = Omit<ServicePartsRequisitionRecord, "id" | "serviceOrder" | "warehouse">;
