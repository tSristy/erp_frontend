import { api } from "@/utils/api.service";

export interface RegisteredProductFormData {
  id?: number | string;
  productId: number | string | null;
  customerId: number | string | null;
  serialNumber: string;
  purchaseDate: string;
  warrantyExpiryDate: string;
  status: "ACTIVE" | "INACTIVE" | "REPLACED" | "RETIRED";
}

export interface ServiceRequestFormData {
  id?: number | string;
  requestNumber?: string;
  registeredProductId: number | string | null;
  customerId: number | string | null;
  issueDescription: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  status: "OPEN" | "DIAGNOSIS" | "PENDING_ESTIMATE" | "WAITING_APPROVAL" | "APPROVED" | "IN_PROGRESS" | "WAITING_PARTS" | "RESOLVED" | "CLOSED";
  resolutionNotes: string;
  assignedTechnicianId: number | string | null;
}

export interface MaintenanceScheduleFormData {
  id?: number | string;
  registeredProductId: number | string | null;
  scheduledDate: string;
  maintenanceType: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
  notes: string;
}

export interface ServiceEstimateDetailFormData {
  id?: number | string;
  productId: number | string | null;
  description: string;
  quantity: number | string;
  unitPrice: number | string;
  lineTotal: number | string;
  isPart: boolean;
}

export interface ServiceEstimateFormData {
  id?: number | string;
  serviceRequestId: number | string | null;
  totalLaborAmount: number | string;
  totalPartsAmount: number | string;
  status: "DRAFT" | "SENT" | "APPROVED" | "REJECTED";
  details: ServiceEstimateDetailFormData[];
}

export interface ServicePartsRequisitionDetailFormData {
  id?: number | string;
  productId: number | string | null;
  quantityRequested: number | string;
  quantityIssued: number | string;
}

export interface ServicePartsRequisitionFormData {
  id?: number | string;
  serviceRequestId: number | string | null;
  requestedById: number | string | null;
  warehouseId: number | string | null;
  status: "REQUESTED" | "PARTIALLY_ISSUED" | "ISSUED" | "CANCELLED";
  details: ServicePartsRequisitionDetailFormData[];
}

const SERVICE_BASE_PATH = "/api/v1/crm/service";

// Registered Products API
export const createRegisteredProduct = async (data: RegisteredProductFormData): Promise<RegisteredProductFormData> => {
  const result = await api.post(`${SERVICE_BASE_PATH}/registered-products`, data);
  if (!result.success) throw new Error(result.message || "Failed to create registered product");
  return result.data;
};

export const updateRegisteredProduct = async (id: string | number, data: RegisteredProductFormData): Promise<RegisteredProductFormData> => {
  const result = await api.put(`${SERVICE_BASE_PATH}/registered-products/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update registered product");
  return result.data;
};

export const fetchRegisteredProducts = async (): Promise<RegisteredProductFormData[]> => {
  const result = await api.get(`${SERVICE_BASE_PATH}/registered-products`);
  if (!result.success) throw new Error(result.message || "Failed to fetch registered products");
  return result.data || [];
};

export const fetchRegisteredProductOptions = async (): Promise<{value: string, label: string}[]> => {
  const products = await fetchRegisteredProducts();
  return products.map(p => ({
    value: String(p.id),
    label: `${p.serialNumber || 'No SN'} - Product ID: ${p.productId}`
  }));
};

// Service Requests API
export const createServiceRequest = async (data: ServiceRequestFormData): Promise<ServiceRequestFormData> => {
  const result = await api.post(`${SERVICE_BASE_PATH}/service-requests`, data);
  if (!result.success) throw new Error(result.message || "Failed to create service request");
  return result.data;
};

export const updateServiceRequest = async (id: string | number, data: ServiceRequestFormData): Promise<ServiceRequestFormData> => {
  const result = await api.put(`${SERVICE_BASE_PATH}/service-requests/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update service request");
  return result.data;
};

export const fetchServiceRequests = async (): Promise<ServiceRequestFormData[]> => {
  const result = await api.get(`${SERVICE_BASE_PATH}/service-requests`);
  if (!result.success) throw new Error(result.message || "Failed to fetch service requests");
  return result.data || [];
};

export const fetchServiceRequestOptions = async (): Promise<{value: string, label: string}[]> => {
  const requests = await fetchServiceRequests();
  return requests.map(r => ({
    value: String(r.id),
    label: `${r.requestNumber || 'SR-???'} - Status: ${r.status}`
  }));
};

// Maintenance Schedules API
export const createMaintenanceSchedule = async (data: MaintenanceScheduleFormData): Promise<MaintenanceScheduleFormData> => {
  const result = await api.post(`${SERVICE_BASE_PATH}/maintenance-schedules`, data);
  if (!result.success) throw new Error(result.message || "Failed to create maintenance schedule");
  return result.data;
};

export const updateMaintenanceSchedule = async (id: string | number, data: MaintenanceScheduleFormData): Promise<MaintenanceScheduleFormData> => {
  const result = await api.put(`${SERVICE_BASE_PATH}/maintenance-schedules/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update maintenance schedule");
  return result.data;
};

// Service Estimates API
export const createServiceEstimate = async (data: ServiceEstimateFormData): Promise<ServiceEstimateFormData> => {
  const result = await api.post(`${SERVICE_BASE_PATH}/service-estimates`, data);
  if (!result.success) throw new Error(result.message || "Failed to create service estimate");
  return result.data;
};

export const updateServiceEstimate = async (id: string | number, data: ServiceEstimateFormData): Promise<ServiceEstimateFormData> => {
  const result = await api.put(`${SERVICE_BASE_PATH}/service-estimates/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update service estimate");
  return result.data;
};

// Service Parts Requisitions API
export const createServicePartsRequisition = async (data: ServicePartsRequisitionFormData): Promise<ServicePartsRequisitionFormData> => {
  const result = await api.post(`${SERVICE_BASE_PATH}/parts-requisitions`, data);
  if (!result.success) throw new Error(result.message || "Failed to create parts requisition");
  return result.data;
};

export const updateServicePartsRequisition = async (id: string | number, data: ServicePartsRequisitionFormData): Promise<ServicePartsRequisitionFormData> => {
  const result = await api.put(`${SERVICE_BASE_PATH}/parts-requisitions/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update parts requisition");
  return result.data;
};
