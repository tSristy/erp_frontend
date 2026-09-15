export interface RoutingOperationFormData {
  id?: string;
  sequence: string;
  operationName: string;
  workCenterId: string;
  durationMinutes: string;
}

export interface RoutingRecord {
  id: string;
  code: string;

  name: string;
  active: boolean;
}

export interface RoutingFormData {
  code: string;

  name: string;
  active: boolean;
  operations: RoutingOperationFormData[];
}

export const emptyRoutingFormData: RoutingFormData = {
  code: "",

  name: "",
  active: true,
  operations: [],
};
