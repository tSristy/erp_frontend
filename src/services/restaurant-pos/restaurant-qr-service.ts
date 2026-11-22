import { api } from "@/utils/api.service";
import { extractProductPrice } from "@/services/inventory/product-service";
import type { RestaurantTableRecord } from "@/types/restaurant-pos/restaurant-table";

export interface QrMenuProduct {
  id: number;
  name: string;
  sku?: string;
  price: number;
  categoryName: string;
  description?: string;
  imageUrl?: string;
}

export interface QrActiveTableOrder {
  id: number;
  orderNo: string;
  tableNumber: string;
  status: string;
  totalAmount: number;
  walkInCustomerName?: string;
  walkInCustomerPhone?: string;
  details: Array<{
    id: number;
    productId?: number;
    productName?: string;
    product?: string | number | { id?: number; name?: string };
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    status?: string;
  }>;
}

const QR_BASE_PATH = "/api/v1/pos/restaurant/qr";

export async function fetchQrOutlets(): Promise<{ value: string; label: string }[]> {
  const res = await api.get(`${QR_BASE_PATH}/outlets`);
  if (!res.success || !Array.isArray(res.data)) return [];
  return (res.data as Record<string, unknown>[])
    .filter((w) => w && w.id !== undefined)
    .map((w) => ({
      value: String(w.id),
      label: String(w.name || w.code || `Outlet #${w.id}`),
    }));
}

export async function fetchQrMenuProducts(): Promise<QrMenuProduct[]> {
  const res = await api.get(`${QR_BASE_PATH}/products`);
  if (!res.success || !Array.isArray(res.data)) return [];

  return (res.data as Record<string, unknown>[]).map((raw) => {
    const catObj = raw.category as { name?: string } | undefined;
    const imagesArr = Array.isArray(raw.images)
      ? (raw.images as Array<{ imageUrl?: string; isPrimary?: boolean }>)
      : [];
    const primaryImg =
      (typeof raw.imageUrl === "string" && raw.imageUrl ? raw.imageUrl : undefined) ||
      imagesArr.find((img) => img.isPrimary && img.imageUrl)?.imageUrl ||
      imagesArr.find((img) => img.imageUrl)?.imageUrl;

    return {
      id: Number(raw.id || 0),
      name: String(raw.name || "Menu Item"),
      sku: raw.sku ? String(raw.sku) : undefined,
      price: extractProductPrice(raw),
      categoryName: String(raw.categoryName || catObj?.name || "Chef Specials"),
      description: raw.description ? String(raw.description) : undefined,
      imageUrl: primaryImg,
    };
  });
}

export async function fetchQrTables(
  warehouseId?: string | number | null,
): Promise<RestaurantTableRecord[]> {
  const query =
    warehouseId !== undefined && warehouseId !== null && String(warehouseId).trim() !== ""
      ? `?warehouseId=${encodeURIComponent(String(warehouseId))}`
      : "";
  const res = await api.get(`${QR_BASE_PATH}/tables${query}`);
  if (!res.success || !Array.isArray(res.data)) return [];
  return res.data as RestaurantTableRecord[];
}

export async function fetchQrActiveOrders(
  warehouseId?: string | number | null,
): Promise<QrActiveTableOrder[]> {
  const query =
    warehouseId !== undefined && warehouseId !== null && String(warehouseId).trim() !== ""
      ? `?warehouseId=${encodeURIComponent(String(warehouseId))}`
      : "";
  const res = await api.get(`${QR_BASE_PATH}/orders${query}`);
  if (!res.success || !Array.isArray(res.data)) return [];
  return res.data as QrActiveTableOrder[];
}

export async function createQrTableOrder(payload: Record<string, unknown>): Promise<{
  success: boolean;
  data?: QrActiveTableOrder;
  message?: string;
}> {
  const res = await api.post(`${QR_BASE_PATH}/orders`, payload);
  return {
    success: Boolean(res.success && res.data),
    data: res.data as QrActiveTableOrder | undefined,
    message: res.message,
  };
}
