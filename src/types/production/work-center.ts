export interface WorkCenterRecord {
  id: string;
  name: string;
  code: string;
  costPerHour: number;
  capacityPerHour: number;
  active: boolean;
}

export interface WorkCenterFormData {
  name: string;
  code: string;
  costPerHour: string;
  capacityPerHour: string;
  active: boolean;
}

export const emptyWorkCenterFormData: WorkCenterFormData = {
  name: "",
  code: "",
  costPerHour: "0",
  capacityPerHour: "1",
  active: true,
};
