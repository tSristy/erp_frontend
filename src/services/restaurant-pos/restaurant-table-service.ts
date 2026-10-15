import { api } from "@/utils/api.service";
import { getCurrentCompanyId } from "@/utils/company-context";
import type { RestaurantTableFormData, RestaurantTableRecord } from "@/types/restaurant-pos/restaurant-table";

const BASE_PATH = "/api/v1/pos/restaurant/tables";

function getLocalKey(warehouseId?: string | number) {
  return `pos_restaurant_tables_${warehouseId || "default"}`;
}

function getLocalTables(warehouseId?: string | number): RestaurantTableRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getLocalKey(warehouseId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalTables(warehouseId: string | number | undefined, tables: RestaurantTableRecord[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(getLocalKey(warehouseId), JSON.stringify(tables));
  } catch (err) {
    console.error("Failed to save local tables", err);
  }
}

export async function fetchRestaurantTables(warehouseId?: string | number): Promise<RestaurantTableRecord[]> {
  try {
    const query = warehouseId ? `?warehouseId=${encodeURIComponent(String(warehouseId))}` : "";
    const response = await api.get(`${BASE_PATH}${query}`);
    if (response.success && Array.isArray(response.data) && response.data.length > 0) {
      saveLocalTables(warehouseId, response.data);
      return response.data;
    }
    const local = getLocalTables(warehouseId);
    if (local.length > 0) {
      return local;
    }
    if (response.success && Array.isArray(response.data)) {
      return response.data;
    }
  } catch (err) {
    console.warn("Backend tables API fetch failed, checking local storage", err);
  }
  return getLocalTables(warehouseId);
}

export async function createRestaurantTable(payload: RestaurantTableFormData): Promise<RestaurantTableRecord> {
  const companyId = getCurrentCompanyId();
  const body = {
    ...payload,
    companyId,
    warehouseId: payload.warehouseId ? Number(payload.warehouseId) : null,
    capacity: Number(payload.capacity || 4),
    displayOrder: Number(payload.displayOrder || 0),
    active: payload.active !== false,
    status: payload.status || "AVAILABLE",
  };

  try {
    const response = await api.post(BASE_PATH, body);
    if (response.success && response.data) {
      const created = response.data;
      const current = getLocalTables(payload.warehouseId);
      saveLocalTables(payload.warehouseId, [...current, created]);
      return created;
    }

    if (response.status === 404) {
      console.warn("Backend /api/v1/pos/restaurant/tables not loaded yet (404). Saved to local storage until Spring Boot is restarted.");
      const localRecord: RestaurantTableRecord = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        tableNumber: payload.tableNumber,
        name: payload.name,
        capacity: Number(payload.capacity || 4),
        section: payload.section,
        status: payload.status || "AVAILABLE",
        active: payload.active !== false,
        displayOrder: Number(payload.displayOrder || 0),
        warehouseId: payload.warehouseId,
      };
      const current = getLocalTables(payload.warehouseId);
      saveLocalTables(payload.warehouseId, [...current, localRecord]);
      return localRecord;
    }

    throw new Error(response.message || "Failed to create table");
  } catch (err: any) {
    console.warn("Create table API failed, saving to local storage fallback", err);
    const localRecord: RestaurantTableRecord = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      tableNumber: payload.tableNumber,
      name: payload.name,
      capacity: Number(payload.capacity || 4),
      section: payload.section,
      status: payload.status || "AVAILABLE",
      active: payload.active !== false,
      displayOrder: Number(payload.displayOrder || 0),
      warehouseId: payload.warehouseId,
    };
    const current = getLocalTables(payload.warehouseId);
    saveLocalTables(payload.warehouseId, [...current, localRecord]);
    return localRecord;
  }
}

export async function updateRestaurantTable(id: string | number, payload: Partial<RestaurantTableFormData>): Promise<RestaurantTableRecord> {
  const body = {
    ...payload,
    warehouseId: payload.warehouseId ? Number(payload.warehouseId) : undefined,
    capacity: payload.capacity !== undefined ? Number(payload.capacity) : undefined,
    displayOrder: payload.displayOrder !== undefined ? Number(payload.displayOrder) : undefined,
  };

  try {
    const response = await api.put(`${BASE_PATH}/${id}`, body);
    if (response.success && response.data) {
      const updated = response.data;
      const current = getLocalTables(payload.warehouseId);
      saveLocalTables(payload.warehouseId, current.map(t => String(t.id) === String(id) ? updated : t));
      return updated;
    }
  } catch (err) {
    console.warn("Backend update failed, updating local storage", err);
  }

  const current = getLocalTables(payload.warehouseId);
  let updatedRecord: RestaurantTableRecord | null = null;
  const updatedList = current.map(t => {
    if (String(t.id) === String(id)) {
      updatedRecord = {
        ...t,
        ...payload,
        capacity: payload.capacity !== undefined ? Number(payload.capacity) : t.capacity,
      } as RestaurantTableRecord;
      return updatedRecord;
    }
    return t;
  });
  saveLocalTables(payload.warehouseId, updatedList);
  return updatedRecord || ({ id, ...payload } as any);
}

export async function deleteRestaurantTable(id: string | number, warehouseId?: string | number): Promise<void> {
  try {
    await api.delete(`${BASE_PATH}/${id}`);
  } catch (err) {
    console.warn("Backend delete failed, removing from local storage", err);
  }
  const current = getLocalTables(warehouseId);
  saveLocalTables(warehouseId, current.filter(t => String(t.id) !== String(id)));
}

export async function seedDefaultTables(warehouseId: string | number): Promise<void> {
  const defaults: Omit<RestaurantTableFormData, "warehouseId">[] = [
    { tableNumber: "T-01", name: "Window 1", capacity: 4, section: "Window", status: "AVAILABLE", displayOrder: 1, active: true },
    { tableNumber: "T-02", name: "Window 2", capacity: 4, section: "Window", status: "AVAILABLE", displayOrder: 2, active: true },
    { tableNumber: "T-03", name: "Center 1", capacity: 2, section: "Main Hall", status: "AVAILABLE", displayOrder: 3, active: true },
    { tableNumber: "T-04", name: "Center 2", capacity: 2, section: "Main Hall", status: "AVAILABLE", displayOrder: 4, active: true },
    { tableNumber: "T-05", name: "Booth 1", capacity: 6, section: "Family Booth", status: "AVAILABLE", displayOrder: 5, active: true },
    { tableNumber: "T-06", name: "Booth 2", capacity: 6, section: "Family Booth", status: "AVAILABLE", displayOrder: 6, active: true },
    { tableNumber: "T-07", name: "Patio 1", capacity: 4, section: "Outdoor Patio", status: "AVAILABLE", displayOrder: 7, active: true },
    { tableNumber: "T-08", name: "Patio 2", capacity: 8, section: "Outdoor Patio", status: "AVAILABLE", displayOrder: 8, active: true },
  ];

  for (const item of defaults) {
    await createRestaurantTable({
      ...item,
      warehouseId,
    });
  }
}
