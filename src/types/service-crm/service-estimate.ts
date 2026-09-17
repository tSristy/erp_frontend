export interface ServiceEstimateDetailFormData {
  id?: string | number;
  productId: string | number | null;
  description: string;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
  isPart: boolean;
}

export interface ServiceEstimateRecord {
  id: string | number;
  serviceRequestId: string | number | null;
  totalLaborAmount: number | string;
  totalPartsAmount: number | string;
  status: "DRAFT" | "SENT" | "APPROVED" | "REJECTED";
  details: ServiceEstimateDetailFormData[];
  serviceRequest?: { id?: string | number; requestNumber?: string } | null;
}

export type ServiceEstimateFormData = Omit<ServiceEstimateRecord, "id" | "serviceRequest">;
