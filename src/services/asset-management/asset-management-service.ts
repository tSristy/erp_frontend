import { api } from "@/utils/api.service";
import type {
  AssetCategoryRecord,
  AssetDepreciationEntryRecord,
  AssetDisposalRecord,
  AssetTransferRecord,
  FixedAssetRecord,
} from "@/types/asset-management/asset-management";

const BASE = "/api/v1/asset-management";

const STORAGE_KEYS = {
  categories: "fam_categories_v1",
  assets: "fam_assets_v1",
  depreciation: "fam_depreciation_v1",
  transfers: "fam_transfers_v1",
  disposals: "fam_disposals_v1",
};

function readStorage<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeStorage<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function extractArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

// 1. Asset Categories
export async function fetchAssetCategories(): Promise<AssetCategoryRecord[]> {
  try {
    const res = await api.get(`${BASE}/categories`);
    if (res.success && res.data) {
      const list = extractArray<AssetCategoryRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.categories, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<AssetCategoryRecord>(STORAGE_KEYS.categories);
}

export async function getAssetCategoryById(id: string | number): Promise<AssetCategoryRecord | null> {
  try {
    const res = await api.get(`${BASE}/categories/${id}`);
    if (res.success && res.data) return res.data as AssetCategoryRecord;
  } catch {
    // fallback
  }
  return readStorage<AssetCategoryRecord>(STORAGE_KEYS.categories).find((c) => String(c.id) === String(id)) || null;
}

export async function saveAssetCategory(
  payload: Partial<AssetCategoryRecord>,
  id?: string | number,
): Promise<AssetCategoryRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/categories/${id}`, payload)
      : await api.post(`${BASE}/categories`, payload);
    if (res.success && res.data) {
      return res.data as AssetCategoryRecord;
    }
  } catch {
    // fallback
  }
  const list = readStorage<AssetCategoryRecord>(STORAGE_KEYS.categories);
  const record: AssetCategoryRecord = {
    id: id ? Number(id) : Date.now(),
    code: payload.code || `ACAT-${Date.now() % 10000}`,
    name: payload.name || "",
    description: payload.description || "",
    depreciationMethod: payload.depreciationMethod || "STRAIGHT_LINE",
    usefulLifeYears: Number(payload.usefulLifeYears ?? 5),
    salvagePercent: Number(payload.salvagePercent ?? 0),
    active: payload.active !== false,
  };
  const next = id ? list.map((item) => (String(item.id) === String(id) ? record : item)) : [record, ...list];
  writeStorage(STORAGE_KEYS.categories, next);
  return record;
}

export async function deleteAssetCategory(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/categories/${id}`);
  } catch {
    // fallback
  }
  const list = readStorage<AssetCategoryRecord>(STORAGE_KEYS.categories).filter((c) => String(c.id) !== String(id));
  writeStorage(STORAGE_KEYS.categories, list);
}

// 2. Fixed Assets
export async function fetchFixedAssets(): Promise<FixedAssetRecord[]> {
  try {
    const res = await api.get(`${BASE}/assets`);
    if (res.success && res.data) {
      const list = extractArray<FixedAssetRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.assets, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<FixedAssetRecord>(STORAGE_KEYS.assets);
}

export async function getFixedAssetById(id: string | number): Promise<FixedAssetRecord | null> {
  try {
    const res = await api.get(`${BASE}/assets/${id}`);
    if (res.success && res.data) return res.data as FixedAssetRecord;
  } catch {
    // fallback
  }
  return readStorage<FixedAssetRecord>(STORAGE_KEYS.assets).find((a) => String(a.id) === String(id)) || null;
}

export async function saveFixedAsset(
  payload: Partial<FixedAssetRecord>,
  id?: string | number,
): Promise<FixedAssetRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/assets/${id}`, payload)
      : await api.post(`${BASE}/assets`, payload);
    if (res.success && res.data) {
      return res.data as FixedAssetRecord;
    }
  } catch {
    // fallback
  }
  const list = readStorage<FixedAssetRecord>(STORAGE_KEYS.assets);
  const cost = Number(payload.purchaseCost ?? 0);
  const accDep = Number(payload.accumulatedDepreciation ?? 0);
  const record: FixedAssetRecord = {
    id: id ? Number(id) : Date.now(),
    assetCode: payload.assetCode || `FA-${Date.now() % 100000}`,
    name: payload.name || "",
    serialNumber: payload.serialNumber || "",
    categoryId: payload.categoryId,
    categoryName: payload.categoryName || "",
    depreciationMethod: payload.depreciationMethod || "STRAIGHT_LINE",
    usefulLifeYears: Number(payload.usefulLifeYears ?? 5),
    purchaseDate: payload.purchaseDate || new Date().toISOString().slice(0, 10),
    inServiceDate: payload.inServiceDate || payload.purchaseDate || new Date().toISOString().slice(0, 10),
    purchaseCost: cost,
    salvageValue: Number(payload.salvageValue ?? 0),
    accumulatedDepreciation: accDep,
    currentBookValue: Math.max(0, cost - accDep),
    assignedEmployeeId: payload.assignedEmployeeId,
    assignedEmployeeName: payload.assignedEmployeeName || "",
    departmentId: payload.departmentId,
    departmentName: payload.departmentName || "",
    locationName: payload.locationName || "",
    vendorId: payload.vendorId,
    vendorName: payload.vendorName || "",
    purchaseOrderId: payload.purchaseOrderId,
    purchaseOrderNo: payload.purchaseOrderNo || "",
    goodsReceiptId: payload.goodsReceiptId,
    goodsReceiptNo: payload.goodsReceiptNo || "",
    productId: payload.productId,
    productName: payload.productName || "",
    warrantyExpiryDate: payload.warrantyExpiryDate || "",
    status: payload.status || "ACTIVE",
    notes: payload.notes || "",
  };
  const next = id ? list.map((item) => (String(item.id) === String(id) ? record : item)) : [record, ...list];
  writeStorage(STORAGE_KEYS.assets, next);
  return record;
}

export async function deleteFixedAsset(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/assets/${id}`);
  } catch {
    // fallback
  }
  const list = readStorage<FixedAssetRecord>(STORAGE_KEYS.assets).filter((a) => String(a.id) !== String(id));
  writeStorage(STORAGE_KEYS.assets, list);
}

// 3. Depreciation Entries
export type DepreciationFrequency = "DAILY" | "MONTHLY" | "YEARLY";

export function calculateAssetPeriodicDepreciation(
  asset: FixedAssetRecord,
  frequency: DepreciationFrequency = "MONTHLY",
): number {
  if (!asset || asset.status !== "ACTIVE" || asset.depreciationMethod === "NO_DEPRECIATION") {
    return 0;
  }
  const purchaseCost = Number(asset.purchaseCost || 0);
  const salvageValue = Number(asset.salvageValue || 0);
  const currentBookValue = Number(asset.currentBookValue ?? purchaseCost);
  const maxRemaining = Math.max(0, currentBookValue - salvageValue);

  if (maxRemaining <= 0) return 0;

  const usefulYears = Math.max(1, Number(asset.usefulLifeYears || 5));
  let annualDep = 0;

  if (asset.depreciationMethod === "DECLINING_BALANCE") {
    const rate = 2 / usefulYears;
    annualDep = currentBookValue * rate;
  } else {
    const depreciableBase = Math.max(0, purchaseCost - salvageValue);
    annualDep = depreciableBase / usefulYears;
  }

  let periodDep = annualDep / 12;
  if (frequency === "DAILY") {
    periodDep = annualDep / 365;
  } else if (frequency === "YEARLY") {
    periodDep = annualDep;
  }

  const rounded = Number(periodDep.toFixed(2));
  return Number(Math.min(rounded, maxRemaining).toFixed(2));
}

export async function runBulkDepreciation(params: {
  periodDate: string;
  frequency: DepreciationFrequency;
  remarks?: string;
  items: { assetId: number; depreciationAmount: number }[];
}): Promise<AssetDepreciationEntryRecord[]> {
  const assetIds = params.items.map((i) => i.assetId);
  try {
    const res = await api.post(`${BASE}/depreciation/bulk-run`, {
      periodDate: params.periodDate,
      frequency: params.frequency,
      remarks: params.remarks,
      assetIds,
    });
    if (res.success && res.data) {
      const created = extractArray<AssetDepreciationEntryRecord>(res.data);
      if (created.length > 0) {
        return created;
      }
    }
  } catch {
    // Fallback to individual save calls if bulk-run endpoint is not yet active
  }

  const results: AssetDepreciationEntryRecord[] = [];
  let seq = 1;
  const dateCompact = (params.periodDate || new Date().toISOString().slice(0, 10)).replace(/-/g, "");
  for (const item of params.items) {
    if (item.depreciationAmount <= 0) continue;
    const saved = await saveDepreciationEntry({
      entryNumber: `DEP-${dateCompact}-${String((Date.now() % 1000) + seq++).padStart(3, "0")}`,
      assetId: item.assetId,
      periodDate: params.periodDate,
      depreciationAmount: item.depreciationAmount,
      status: "POSTED",
      remarks:
        params.remarks?.trim() ||
        `Bulk ${params.frequency.toLowerCase()} depreciation run`,
    });
    results.push(saved);
  }
  return results;
}

export async function fetchDepreciationEntries(): Promise<AssetDepreciationEntryRecord[]> {
  try {
    const res = await api.get(`${BASE}/depreciation`);
    if (res.success && res.data) {
      const list = extractArray<AssetDepreciationEntryRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.depreciation, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<AssetDepreciationEntryRecord>(STORAGE_KEYS.depreciation);
}

export async function saveDepreciationEntry(
  payload: Partial<AssetDepreciationEntryRecord>,
): Promise<AssetDepreciationEntryRecord> {
  try {
    const res = await api.post(`${BASE}/depreciation`, payload);
    if (res.success && res.data) {
      return res.data as AssetDepreciationEntryRecord;
    }
  } catch {
    // fallback
  }
  const list = readStorage<AssetDepreciationEntryRecord>(STORAGE_KEYS.depreciation);
  const assets = readStorage<FixedAssetRecord>(STORAGE_KEYS.assets);
  const asset = assets.find((a) => Number(a.id) === Number(payload.assetId));
  const depAmt = Number(payload.depreciationAmount ?? 0);
  const prevAcc = Number(asset?.accumulatedDepreciation ?? 0);
  const cost = Number(asset?.purchaseCost ?? 0);
  const nextAcc = Math.min(cost, prevAcc + depAmt);
  const nextBook = Math.max(0, cost - nextAcc);

  if (asset && (payload.status || "POSTED") === "POSTED") {
    const updatedAssets = assets.map((a) =>
      Number(a.id) === Number(asset.id)
        ? { ...a, accumulatedDepreciation: nextAcc, currentBookValue: nextBook }
        : a,
    );
    writeStorage(STORAGE_KEYS.assets, updatedAssets);
  }

  const record: AssetDepreciationEntryRecord = {
    id: Date.now(),
    entryNumber: payload.entryNumber || `DEP-${Date.now() % 100000}`,
    assetId: Number(payload.assetId ?? 0),
    assetCode: asset?.assetCode || payload.assetCode || "",
    assetName: asset?.name || payload.assetName || "",
    periodDate: payload.periodDate || new Date().toISOString().slice(0, 10),
    depreciationAmount: depAmt,
    accumulatedDepreciationAfter: nextAcc,
    bookValueAfter: nextBook,
    status: payload.status || "POSTED",
    remarks: payload.remarks || "",
  };
  writeStorage(STORAGE_KEYS.depreciation, [record, ...list]);
  return record;
}

export async function deleteDepreciationEntry(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/depreciation/${id}`);
  } catch {
    // fallback
  }
  const list = readStorage<AssetDepreciationEntryRecord>(STORAGE_KEYS.depreciation).filter(
    (d) => String(d.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.depreciation, list);
}

// 4. Asset Transfers
export async function fetchAssetTransfers(): Promise<AssetTransferRecord[]> {
  try {
    const res = await api.get(`${BASE}/transfers`);
    if (res.success && res.data) {
      const list = extractArray<AssetTransferRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.transfers, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<AssetTransferRecord>(STORAGE_KEYS.transfers);
}

export async function saveAssetTransfer(
  payload: Partial<AssetTransferRecord>,
): Promise<AssetTransferRecord> {
  try {
    const res = await api.post(`${BASE}/transfers`, payload);
    if (res.success && res.data) {
      return res.data as AssetTransferRecord;
    }
  } catch {
    // fallback
  }
  const list = readStorage<AssetTransferRecord>(STORAGE_KEYS.transfers);
  const assets = readStorage<FixedAssetRecord>(STORAGE_KEYS.assets);
  const asset = assets.find((a) => Number(a.id) === Number(payload.assetId));

  if (asset && (payload.status || "COMPLETED") === "COMPLETED") {
    const updatedAssets = assets.map((a) =>
      Number(a.id) === Number(asset.id)
        ? {
            ...a,
            assignedEmployeeId: payload.toEmployeeId,
            assignedEmployeeName: payload.toEmployeeName || a.assignedEmployeeName,
            departmentId: payload.toDepartmentId,
            departmentName: payload.toDepartmentName || a.departmentName,
            locationName: payload.toLocation || a.locationName,
          }
        : a,
    );
    writeStorage(STORAGE_KEYS.assets, updatedAssets);
  }

  const record: AssetTransferRecord = {
    id: Date.now(),
    transferNumber: payload.transferNumber || `ATR-${Date.now() % 100000}`,
    assetId: Number(payload.assetId ?? 0),
    assetCode: asset?.assetCode || payload.assetCode || "",
    assetName: asset?.name || payload.assetName || "",
    transferDate: payload.transferDate || new Date().toISOString().slice(0, 10),
    fromEmployeeId: asset?.assignedEmployeeId ?? payload.fromEmployeeId,
    fromEmployeeName: asset?.assignedEmployeeName || payload.fromEmployeeName || "",
    toEmployeeId: payload.toEmployeeId,
    toEmployeeName: payload.toEmployeeName || "",
    fromDepartmentId: asset?.departmentId ?? payload.fromDepartmentId,
    fromDepartmentName: asset?.departmentName || payload.fromDepartmentName || "",
    toDepartmentId: payload.toDepartmentId,
    toDepartmentName: payload.toDepartmentName || "",
    fromLocation: asset?.locationName || payload.fromLocation || "",
    toLocation: payload.toLocation || "",
    reason: payload.reason || "",
    status: payload.status || "COMPLETED",
  };
  writeStorage(STORAGE_KEYS.transfers, [record, ...list]);
  return record;
}

export async function deleteAssetTransfer(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/transfers/${id}`);
  } catch {
    // fallback
  }
  const list = readStorage<AssetTransferRecord>(STORAGE_KEYS.transfers).filter(
    (t) => String(t.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.transfers, list);
}

// 5. Asset Disposals
export async function fetchAssetDisposals(): Promise<AssetDisposalRecord[]> {
  try {
    const res = await api.get(`${BASE}/disposals`);
    if (res.success && res.data) {
      const list = extractArray<AssetDisposalRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.disposals, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<AssetDisposalRecord>(STORAGE_KEYS.disposals);
}

export async function saveAssetDisposal(
  payload: Partial<AssetDisposalRecord>,
): Promise<AssetDisposalRecord> {
  try {
    const res = await api.post(`${BASE}/disposals`, payload);
    if (res.success && res.data) {
      return res.data as AssetDisposalRecord;
    }
  } catch {
    // fallback
  }
  const list = readStorage<AssetDisposalRecord>(STORAGE_KEYS.disposals);
  const assets = readStorage<FixedAssetRecord>(STORAGE_KEYS.assets);
  const asset = assets.find((a) => Number(a.id) === Number(payload.assetId));
  const bookVal = Number(payload.bookValueAtDisposal ?? asset?.currentBookValue ?? 0);
  const saleAmt = Number(payload.saleAmount ?? 0);

  if (asset && (payload.status || "APPROVED") === "APPROVED") {
    const newStatus =
      payload.disposalType === "WRITE_OFF" ||
      payload.disposalType === "SCRAP" ||
      payload.disposalType === "LOST"
        ? "WRITTEN_OFF"
        : "DISPOSED";
    const updatedAssets = assets.map((a) =>
      Number(a.id) === Number(asset.id)
        ? { ...a, status: newStatus as FixedAssetRecord["status"], currentBookValue: 0 }
        : a,
    );
    writeStorage(STORAGE_KEYS.assets, updatedAssets);
  }

  const record: AssetDisposalRecord = {
    id: Date.now(),
    disposalNumber: payload.disposalNumber || `ADSP-${Date.now() % 100000}`,
    assetId: Number(payload.assetId ?? 0),
    assetCode: asset?.assetCode || payload.assetCode || "",
    assetName: asset?.name || payload.assetName || "",
    disposalDate: payload.disposalDate || new Date().toISOString().slice(0, 10),
    disposalType: payload.disposalType || "SALE",
    saleAmount: saleAmt,
    bookValueAtDisposal: bookVal,
    gainLossAmount: saleAmt - bookVal,
    buyerName: payload.buyerName || "",
    reason: payload.reason || "",
    status: payload.status || "APPROVED",
  };
  writeStorage(STORAGE_KEYS.disposals, [record, ...list]);
  return record;
}

export async function deleteAssetDisposal(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/disposals/${id}`);
  } catch {
    // fallback
  }
  const list = readStorage<AssetDisposalRecord>(STORAGE_KEYS.disposals).filter(
    (d) => String(d.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.disposals, list);
}
