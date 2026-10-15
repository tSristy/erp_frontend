export type RestaurantTableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

export interface RestaurantTableRecord {
  id: number | string;
  tableNumber: string;
  name?: string;
  capacity: number;
  section?: string;
  status: RestaurantTableStatus;
  active: boolean;
  displayOrder?: number;
  warehouseId?: number | string | null;
  warehouseName?: string;
  activeOrder?: any | null;
}

export interface RestaurantTableFormData {
  tableNumber: string;
  name?: string;
  capacity: number;
  section?: string;
  status?: RestaurantTableStatus;
  active?: boolean;
  displayOrder?: number;
  warehouseId: number | string;
}
