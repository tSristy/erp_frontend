import { api } from "@/utils/api.service";

/* =========================================================
 * Types
 * ========================================================= */

export type ManufacturingOrderStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export interface ManufacturingOrderFormData {
  id?: number;
  orderNo: string;
  orderDate: string;
  finishedGoodId: string;
  bomId: string;
  productionWarehouseId: string;
  plannedQuantity: number;
  producedQuantity: number;
  status: ManufacturingOrderStatus;
}

export interface BomItemDTO {
  id?: number;
  bomId?: number;
  rawMaterialId: string;
  quantity: number;
}

export interface BillOfMaterialDTO {
  id?: number;
  finishedGoodId: string;
  baseQuantity: number;
  active: boolean;
  items: BomItemDTO[];
}

export interface ProductDTO {
  id: number;
  sku: string;
  name: string;
  code?: string;
  type?: string;
}

export interface WarehouseDTO {
  id: number;
  code: string;
  name: string;
}

export interface SelectOption {
  value: string;
  label: string;
}

/* =========================================================
 * Common Helpers
 * ========================================================= */

function extractArray<T>(response: any): T[] {
  if (!response?.success) {
    throw new Error(response?.message || "Request failed");
  }

  return Array.isArray(response.data)
    ? response.data
    : [];
}

function extractObject<T>(response: any): T {
  if (!response?.success) {
    throw new Error(response?.message || "Request failed");
  }

  return response.data as T;
}

/* =========================================================
 * Product Dropdowns
 * ========================================================= */

export async function fetchFinishedGoods(): Promise<SelectOption[]> {
  const response = await api.get("/inventory/products", {
    params: {
      type: "FINISHED_GOOD",
    },
  });

  const products = extractArray<ProductDTO>(response);

  return products.map((item) => ({
    value: item.sku,
    label: item.name,
  }));
}

export async function fetchRawMaterials(): Promise<SelectOption[]> {
  const response = await api.get("/inventory/products", {
    params: {
      type: "RAW_MATERIAL",
    },
  });

  const products = extractArray<ProductDTO>(response);

  return products.map((item) => ({
    value: item.sku,
    label: item.name,
  }));
}

/* =========================================================
 * Warehouses
 * ========================================================= */

export async function fetchWarehouses(): Promise<SelectOption[]> {
  const response = await api.get("/inventory/warehouses");

  const warehouses =
    extractArray<WarehouseDTO>(response);

  return warehouses.map((warehouse) => ({
    value: warehouse.code,
    label: warehouse.name,
  }));
}

/* =========================================================
 * BOM APIs
 * ========================================================= */

export async function fetchBoms(
  params?: Record<string, any>
): Promise<BillOfMaterialDTO[]> {
  const response = await api.get(
    "/api/v1/production/bill-of-materials",
    {
      params,
    }
  );

  return extractArray<BillOfMaterialDTO>(
    response
  );
}

export async function fetchBomById(
  id: number
): Promise<BillOfMaterialDTO> {
  const response = await api.get(
    `/api/v1/production/bill-of-materials/${id}`
  );

  return extractObject<BillOfMaterialDTO>(
    response
  );
}

export async function createBom(
  payload: BillOfMaterialDTO
): Promise<BillOfMaterialDTO> {
  const response = await api.post(
    "/api/v1/production/bill-of-materials",
    payload
  );

  return extractObject<BillOfMaterialDTO>(
    response
  );
}

export async function updateBom(
  id: number,
  payload: BillOfMaterialDTO
): Promise<BillOfMaterialDTO> {
  const response = await api.put(
    `/api/v1/production/bill-of-materials/${id}`,
    payload
  );

  return extractObject<BillOfMaterialDTO>(
    response
  );
}

export async function deleteBom(
  id: number
): Promise<void> {
  const response = await api.delete(
    `/api/v1/production/bill-of-materials/${id}`
  );

  if (!response?.success) {
    throw new Error(
      response?.message || "Failed to delete BOM"
    );
  }
}

export async function fetchBomDropdown(): Promise<SelectOption[]> {
  const boms = await fetchBoms();

  return boms.map((bom) => ({
    value: String(bom.id),
    label: `BOM #${bom.id} - ${bom.finishedGoodId}`,
  }));
}

/* =========================================================
 * Manufacturing Order APIs
 * ========================================================= */

export async function fetchManufacturingOrders(
  params?: Record<string, any>
): Promise<ManufacturingOrderFormData[]> {
  const { search: searchInput, ...listParams } = params ?? {};
  const search = searchInput?.trim() ?? "";
  const endpoint = search ? "/api/v1/production/manufacturing-orders/search" : "/api/v1/production/manufacturing-orders";
  const apiParams = {
    ...listParams,
    page: Math.max(0, (params?.page ?? 1) - 1),
    size: params?.limit ?? 10,
    ...(search ? { q: search } : {})
  };
  const response = await api.get(endpoint, { params: apiParams });

  return extractArray<ManufacturingOrderFormData>(
    response
  );
}

export async function fetchManufacturingOrderById(
  id: number
): Promise<ManufacturingOrderFormData> {
  const response = await api.get(
    `/api/v1/production/manufacturing-orders/${id}`
  );

  return extractObject<ManufacturingOrderFormData>(
    response
  );
}

export async function createManufacturingOrder(
  payload: ManufacturingOrderFormData
): Promise<ManufacturingOrderFormData> {
  const response = await api.post(
    "/api/v1/production/manufacturing-orders",
    payload
  );

  return extractObject<ManufacturingOrderFormData>(
    response
  );
}

export async function updateManufacturingOrder(
  id: number,
  payload: ManufacturingOrderFormData
): Promise<ManufacturingOrderFormData> {
  const response = await api.put(
    `/api/v1/production/manufacturing-orders/${id}`,
    payload
  );

  return extractObject<ManufacturingOrderFormData>(
    response
  );
}

export async function deleteManufacturingOrder(
  id: number
): Promise<void> {
  const response = await api.delete(
    `/api/v1/production/manufacturing-orders/${id}`
  );

  if (!response?.success) {
    throw new Error(
      response?.message ||
        "Failed to delete manufacturing order"
    );
  }
}

/* =========================================================
 * Form Helpers
 * ========================================================= */

export function createEmptyManufacturingOrder(): ManufacturingOrderFormData {
  return {
    orderNo: "",
    orderDate: new Date()
      .toISOString()
      .slice(0, 10),
    finishedGoodId: "",
    bomId: "",
    productionWarehouseId: "",
    plannedQuantity: 1,
    producedQuantity: 0,
    status: "PLANNED",
  };
}

export const productionSelectOptions = {
  status: [
    {
      value: "PLANNED",
      label: "Planned",
    },
    {
      value: "IN_PROGRESS",
      label: "In Progress",
    },
    {
      value: "COMPLETED",
      label: "Completed",
    },
    {
      value: "CANCELLED",
      label: "Cancelled",
    },
  ],
};
