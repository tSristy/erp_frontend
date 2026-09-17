import { api } from "@/utils/api.service";
import type { RegisteredProductFormData, RegisteredProductRecord } from "@/types/service-crm/registered-product";

const BASE_PATH = "/api/v1/crm/service/registered-products";

function normalizeList(data: unknown): RegisteredProductRecord[] {
  const payload = data as { content?: RegisteredProductRecord[]; data?: RegisteredProductRecord[] } | RegisteredProductRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function fetchRegisteredProducts(): Promise<RegisteredProductRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch registered products");
  return normalizeList(result.data);
}

export async function getRegisteredProductById(id: string | number): Promise<RegisteredProductRecord> {
  const records = await fetchRegisteredProducts();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Registered product not found in the current API response");
  return record;
}

export async function fetchRegisteredProductOptions(): Promise<{ value: string; label: string }[]> {
  const products = await fetchRegisteredProducts();
  return products.map((product) => ({
    value: String(product.id),
    label: `${product.serialNumber || "No SN"} - Product ID: ${product.productId ?? "—"}`,
  }));
}

export async function createRegisteredProduct(data: RegisteredProductFormData): Promise<RegisteredProductRecord> {
  const result = await api.post(BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create registered product");
  return result.data;
}

export async function updateRegisteredProduct(id: string | number, data: RegisteredProductFormData): Promise<RegisteredProductRecord> {
  const result = await api.put(`${BASE_PATH}/${encodeURIComponent(String(id))}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update registered product");
  return result.data;
}
