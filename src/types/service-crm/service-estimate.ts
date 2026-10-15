export interface ServiceEstimateDetailFormData {
  id?: string | number;
  productId: string | number | null;
  variantId?: string | number | null;
  variantSku?: string | null;
  description: string;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
  isPart: boolean;
}

export interface ServiceEstimateRecord {
  id: string | number;
  serviceOrderId?: string | number | null;
  serviceRequestId?: string | number | null;
  totalLaborAmount: number | string;
  totalPartsAmount: number | string;
  status: "DRAFT" | "SENT" | "APPROVED" | "REJECTED";
  details: ServiceEstimateDetailFormData[];
  serviceOrder?: { id?: string | number; requestNumber?: string } | null;
  serviceRequest?: { id?: string | number; requestNumber?: string } | null;
}

export type ServiceEstimateFormData = Omit<ServiceEstimateRecord, "id" | "serviceOrder" | "serviceRequest">;
