export interface RoutingOperationFormData {
  id?: string;
  sequence: string;
  operationName: string;
  workCenterId: string;
  durationMinutes: string;
}

export interface RoutingRecord {
  id: string;
  name: string;
  active: boolean;
}

export interface RoutingFormData {
  name: string;
  active: boolean;
  operations: RoutingOperationFormData[];
}

export const emptyRoutingFormData: RoutingFormData = {
  name: "",
  active: true,
  operations: [],
};
