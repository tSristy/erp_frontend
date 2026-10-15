import { api } from "@/utils/api.service";
import type { RegisteredProductFormData, RegisteredProductRecord } from "@/types/service-crm/registered-product";
import { buildDedicatedSearchRequest, type DedicatedSearchParams } from "@/utils/dedicated-search";

const BASE_PATH = "/api/v1/crm/service/registered-products";

function normalizeList(data: unknown): RegisteredProductRecord[] {
  const payload = data as { content?: RegisteredProductRecord[]; data?: RegisteredProductRecord[] } | RegisteredProductRecord[];
  if (Array.isArray(payload)) return payload;
  return payload?.content || payload?.data || [];
}

export async function searchRegisteredProducts(
  params: DedicatedSearchParams = {},
): Promise<{ data: RegisteredProductRecord[]; total: number }> {
  const request = buildDedicatedSearchRequest(
    BASE_PATH,
    params,
    params.page ?? 1,
  );
  const searchParam = String(params.search ?? params.query ?? "").trim();
  const queryParams = {
    ...request.params,
    ...(searchParam ? { q: searchParam, query: searchParam, search: searchParam } : {}),
  };
  const result = await api.get(request.endpoint, { params: queryParams });

  if (!result.success) {
    throw new Error(result.message || "Failed to fetch registered products");
  }

  let data = normalizeList(result.data);
  const payload = result.data as { totalElements?: number; total?: number };

  if (searchParam) {
    const term = searchParam.toLowerCase();
    data = data.filter((item) => {
      const sn = String(item.serialNumber || "").toLowerCase();
      const pName = String(item.product?.name || item.productName || item.productId || "").toLowerCase();
      const cName = String(item.customer?.name || item.customerName || item.customerId || "").toLowerCase();
      const brand = String(item.brand || "").toLowerCase();
      const variant = String(item.variantSku || item.variant?.sku || item.variantId || "").toLowerCase();
      const status = String(item.status || "").toLowerCase();

      return (
        sn.includes(term) ||
        pName.includes(term) ||
        cName.includes(term) ||
        brand.includes(term) ||
        variant.includes(term) ||
        status.includes(term)
      );
    });
  }

  return {
    data,
    total: searchParam ? data.length : (payload?.totalElements ?? payload?.total ?? data.length),
  };
}

export async function fetchRegisteredProducts(): Promise<RegisteredProductRecord[]> {
  const result = await api.get(BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch registered products");
  return normalizeList(result.data);
}

export async function getRegisteredProductById(id: string | number): Promise<RegisteredProductRecord> {
  const result = await api.get(`${BASE_PATH}/${encodeURIComponent(String(id))}`);
  if (result.success && result.data) {
    return result.data as RegisteredProductRecord;
  }
  const records = await fetchRegisteredProducts();
  const record = records.find((item) => String(item.id) === String(id));
  if (!record) throw new Error("Registered product not found in the current API response");
  return record;
}

export async function fetchRegisteredProductOptions(): Promise<{ value: string; label: string }[]> {
  const products = await fetchRegisteredProducts();
<<<<<<< Updated upstream
  return products.map((product) => ({
    value: String(product.id),
    label: [
      product.serialNumber,
      product.product?.name || product.productName,
      product.productId != null ? `Product #${product.productId}` : "",
    ].filter(Boolean).join(" — ") || `Registered Product #${product.id}`,
  }));
=======
  return products.map((product) => {
    const name = product.product?.name || product.productName || (product.productId ? `Product #${product.productId}` : `Item #${product.id}`);
    const sn = product.serialNumber ? ` [SN: ${product.serialNumber}]` : "";
    const cust = product.customer?.name || product.customerName ? ` - ${product.customer?.name || product.customerName}` : "";
    return {
      value: String(product.id),
      label: `${name}${sn}${cust}`,
    };
  });
>>>>>>> Stashed changes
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

// Conventional DELETE /{id} route inferred from existing PUT /{id}.
// Verify method support with the backend before marking Delete as PASS.
export async function deleteRegisteredProduct(id: string | number): Promise<void> {
  const result = await api.delete(
    `${BASE_PATH}/${encodeURIComponent(String(id))}`,
  );

  if (!result.success) {
    throw new Error(
      `HTTP ${result.status ?? "unknown"}: ${result.message || "Failed to delete registered product"}`,
    );
  }
}
