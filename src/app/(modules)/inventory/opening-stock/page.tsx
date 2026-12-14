"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Barcode,
  Boxes,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "@/utils/api.service";
import { Badge } from "@/components/ui/Badge";

interface ProductLookup {
  id: number;
  sku: string;
  name: string;
  isBatchManaged: boolean;
  isSerialManaged: boolean;
  price: number;
}

interface WarehouseLookup {
  id: number;
  code: string;
  name: string;
  binManaged: boolean;
}

interface LocationLookup {
  id: number;
  code: string;
  name: string;
  type: string;
  warehouseId: string;
  active: boolean;
}

interface AccountLookup {
  id: number;
  code: string;
  name: string;
}

interface OpeningStockRow {
  rowKey: string;
  warehouseId: string;
  warehouseCode: string;
  locationId: string;
  locationCode: string;
  productId: string;
  productSku: string;
  quantity: string;
  unitCost: string;
  batchNo: string;
  manufactureDate: string;
  expiryDate: string;
  serialNumbersText: string;
}

interface OpeningStockHistoryRecord {
  id: number;
  documentId: number;
  transactionDate: string;
  warehouseCode?: string;
  warehouseName?: string;
  locationCode?: string;
  locationName?: string;
  productSku?: string;
  productName?: string;
  batchNo?: string;
  expiryDate?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  balanceQty: number;
  balanceCost: number;
}

function createEmptyStockRow(defaultWarehouseId = ""): OpeningStockRow {
  return {
    rowKey: `os-row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    warehouseId: defaultWarehouseId,
    warehouseCode: "",
    locationId: "",
    locationCode: "",
    productId: "",
    productSku: "",
    quantity: "",
    unitCost: "",
    batchNo: "",
    manufactureDate: "",
    expiryDate: "",
    serialNumbersText: "",
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function splitSerialNumbers(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(/[|,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function OpeningInventoryBalancePage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [asOfDate, setAsOfDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [postToGl, setPostToGl] = useState<boolean>(false);
  const [offsetAccountId, setOffsetAccountId] = useState<string>("");
  const [rows, setRows] = useState<OpeningStockRow[]>(() => [
    createEmptyStockRow(),
    createEmptyStockRow(),
  ]);

  const [warehouses, setWarehouses] = useState<WarehouseLookup[]>([]);
  const [locations, setLocations] = useState<LocationLookup[]>([]);
  const [products, setProducts] = useState<ProductLookup[]>([]);
  const [accounts, setAccounts] = useState<AccountLookup[]>([]);
  const [history, setHistory] = useState<OpeningStockHistoryRecord[]>([]);

  const [loadingLookups, setLoadingLookups] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string>("");
  const [successBanner, setSuccessBanner] = useState<string>("");

  const extractArray = (res: { success?: boolean; data?: unknown }): Record<string, unknown>[] => {
    if (!res?.success || !res.data) return [];
    if (Array.isArray(res.data)) return res.data as Record<string, unknown>[];
    const obj = res.data as { content?: unknown[]; data?: unknown[] };
    if (Array.isArray(obj.content)) return obj.content as Record<string, unknown>[];
    if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
    return [];
  };

  const loadHistory = useCallback(async () => {
    const res = await api.get("/api/v1/inventory/opening-stocks").catch(() => ({
      success: false,
      data: [],
    }));
    const list = extractArray(res) as unknown as OpeningStockHistoryRecord[];
    setHistory(list);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        setLoadingLookups(true);
        const [whRes, locRes, prodRes, accRes] = await Promise.all([
          api.get("/api/v1/inventory/warehouses").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/inventory/locations").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/inventory/products").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/finance/accounts").catch(() => ({ success: false, data: [] })),
        ]);
        if (cancelled) return;

        const mappedWh: WarehouseLookup[] = extractArray(whRes)
          .filter((w) => w && w.id !== undefined)
          .map((w) => ({
            id: Number(w.id),
            code: String(w.code || ""),
            name: String(w.name || w.code || `Warehouse #${w.id}`),
            binManaged: Boolean(w.binManaged ?? w.isBinManaged ?? false),
          }));

        const mappedLoc: LocationLookup[] = extractArray(locRes)
          .filter((l) => l && l.id !== undefined && l.active !== false)
          .map((l) => {
            const whObj = l.warehouse && typeof l.warehouse === "object" ? (l.warehouse as Record<string, unknown>) : null;
            const whId = l.warehouseId ?? whObj?.id ?? "";
            return {
              id: Number(l.id),
              code: String(l.code || ""),
              name: String(l.name || l.code || `Location #${l.id}`),
              type: String(l.type || ""),
              warehouseId: whId ? String(whId) : "",
              active: l.active !== false,
            };
          });

        const mappedProd: ProductLookup[] = extractArray(prodRes)
          .filter((p) => p && p.id !== undefined)
          .map((p) => ({
            id: Number(p.id),
            sku: String(p.sku || ""),
            name: String(p.name || p.sku || `Product #${p.id}`),
            isBatchManaged: Boolean(p.isBatchManaged),
            isSerialManaged: Boolean(p.isSerialManaged),
            price: Number(p.price || 0),
          }));

        const mappedAcc: AccountLookup[] = extractArray(accRes)
          .filter((a) => a && a.id !== undefined)
          .map((a) => ({
            id: Number(a.id),
            code: String(a.code || ""),
            name: String(a.name || a.code || `#${a.id}`),
          }));

        setWarehouses(mappedWh);
        setLocations(mappedLoc);
        setProducts(mappedProd);
        setAccounts(mappedAcc);

        if (mappedWh.length > 0) {
          const defaultWhId = String(mappedWh[0].id);
          setRows((prev) =>
            prev.map((r) => (r.warehouseId ? r : { ...r, warehouseId: defaultWhId })),
          );
        }

        const defaultEquity = mappedAcc.find(
          (a) => a.code === "3999" || a.name.toLowerCase().includes("opening balance"),
        );
        if (defaultEquity) {
          setOffsetAccountId(String(defaultEquity.id));
        }

        await loadHistory();
      } finally {
        if (!cancelled) setLoadingLookups(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [loadHistory]);

  const summary = useMemo(() => {
    let totalQty = 0;
    let totalValue = 0;
    let batchRows = 0;
    let serialRows = 0;
    for (const r of rows) {
      const q = parseFloat(r.quantity || "0");
      const c = parseFloat(r.unitCost || "0");
      if (!Number.isNaN(q) && q > 0) {
        totalQty += q;
        if (!Number.isNaN(c) && c >= 0) {
          totalValue += q * c;
        }
      }
      if (r.batchNo.trim()) batchRows++;
      if (splitSerialNumbers(r.serialNumbersText).length > 0) serialRows++;
    }
    return {
      totalQty: Number(totalQty.toFixed(2)),
      totalValue: Number(totalValue.toFixed(2)),
      batchRows,
      serialRows,
    };
  }, [rows]);

  const updateRow = (rowKey: string, patch: Partial<OpeningStockRow>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowKey !== rowKey) return r;
        const updated = { ...r, ...patch };
        if (patch.warehouseId !== undefined) {
          const wh = warehouses.find((w) => String(w.id) === patch.warehouseId);
          updated.warehouseCode = wh?.code || "";
          if (r.warehouseId !== patch.warehouseId) {
            updated.locationId = "";
            updated.locationCode = "";
          }
        }
        if (patch.locationId !== undefined) {
          const loc = locations.find((l) => String(l.id) === patch.locationId);
          updated.locationCode = loc?.code || "";
        }
        if (patch.productId !== undefined) {
          const prod = products.find((p) => String(p.id) === patch.productId);
          updated.productSku = prod?.sku || "";
          if (prod && (!updated.unitCost || parseFloat(updated.unitCost) === 0) && prod.price > 0) {
            updated.unitCost = String(prod.price);
          }
        }
        return updated;
      }),
    );
  };

  const addRow = () => {
    const defaultWhId = warehouses[0] ? String(warehouses[0].id) : "";
    setRows((prev) => [...prev, createEmptyStockRow(defaultWhId)]);
  };

  const removeRow = (rowKey: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowKey !== rowKey) : prev));
  };

  const handleDownloadSampleCsv = () => {
    const whCode = warehouses[0]?.code || "WH-0001";
    const locCode =
      locations.find((l) => !warehouses[0] || l.warehouseId === String(warehouses[0].id))?.code || "L01";
    const p1 = products[0]?.sku || "PRD-0001";
    const p2 = products[1]?.sku || p1;
    const p3 = products[2]?.sku || p1;
    const p4 = products[3]?.sku || p2;

    const csvContent = [
      "asOfDate,warehouseCode,locationCode,productSku,quantity,unitCost,batchNo,manufactureDate,expiryDate,serialNumbers",
      `${asOfDate},${whCode},${locCode},${p1},100,45.50,,,,`,
      `${asOfDate},${whCode},${locCode},${p2},50,120.00,BATCH-2026-A,2026-01-01,2027-01-01,`,
      `${asOfDate},${whCode},${locCode},${p3},3,8500.00,,,,SN-1001|SN-1002|SN-1003`,
      `${asOfDate},${whCode},${locCode},${p4},2,15000.00,LOT-99,2026-01-01,2028-01-01,SN-9001|SN-9002`,
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "opening_inventory_balance_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorBanner("");
    setSuccessBanner("");

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setErrorBanner("The uploaded CSV file is empty or only contains headers.");
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const idxDate = headers.findIndex((h) => h.includes("asofdate") || h === "date");
      const idxWh = headers.findIndex((h) => h.includes("warehouse"));
      const idxLoc = headers.findIndex((h) => h.includes("location") || h.includes("bin"));
      const idxProd = headers.findIndex((h) => h.includes("product") || h.includes("sku") || h.includes("item"));
      const idxQty = headers.findIndex((h) => h.includes("qty") || h.includes("quantity"));
      const idxCost = headers.findIndex((h) => h.includes("cost") || h.includes("price") || h.includes("rate"));
      const idxBatch = headers.findIndex((h) => h.includes("batch") || h.includes("lot"));
      const idxMfg = headers.findIndex((h) => h.includes("mfg") || h.includes("manufacture"));
      const idxExp = headers.findIndex((h) => h.includes("exp"));
      const idxSerial = headers.findIndex((h) => h.includes("serial"));

      const parsedRows: OpeningStockRow[] = [];
      let detectedDate = "";

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        if (cols.every((c) => !c)) continue;

        if (idxDate >= 0 && cols[idxDate] && !detectedDate) {
          detectedDate = cols[idxDate];
        }

        const rawWh = idxWh >= 0 ? cols[idxWh] || "" : "";
        const rawLoc = idxLoc >= 0 ? cols[idxLoc] || "" : "";
        const rawSku = idxProd >= 0 ? cols[idxProd] || "" : "";
        const rawQty = idxQty >= 0 ? cols[idxQty] || "" : "1";
        const rawCost = idxCost >= 0 ? cols[idxCost] || "0" : "0";
        const rawBatch = idxBatch >= 0 ? cols[idxBatch] || "" : "";
        const rawMfg = idxMfg >= 0 ? cols[idxMfg] || "" : "";
        const rawExp = idxExp >= 0 ? cols[idxExp] || "" : "";
        const rawSerials = idxSerial >= 0 ? cols[idxSerial] || "" : "";

        const matchedWh =
          warehouses.find(
            (w) =>
              w.code.toLowerCase() === rawWh.toLowerCase() ||
              w.name.toLowerCase() === rawWh.toLowerCase() ||
              String(w.id) === rawWh,
          ) || warehouses[0];

        const matchedProd = products.find(
          (p) =>
            p.sku.toLowerCase() === rawSku.toLowerCase() ||
            p.name.toLowerCase() === rawSku.toLowerCase() ||
            String(p.id) === rawSku,
        );

        const matchedLoc = rawLoc
          ? locations.find(
              (l) =>
                (!matchedWh || !l.warehouseId || l.warehouseId === String(matchedWh.id)) &&
                (l.code.toLowerCase() === rawLoc.toLowerCase() ||
                  l.name.toLowerCase() === rawLoc.toLowerCase() ||
                  String(l.id) === rawLoc),
            )
          : undefined;

        parsedRows.push({
          rowKey: `csv-os-${i}-${Date.now()}`,
          warehouseId: matchedWh ? String(matchedWh.id) : "",
          warehouseCode: matchedWh ? matchedWh.code : rawWh,
          locationId: matchedLoc ? String(matchedLoc.id) : "",
          locationCode: matchedLoc ? matchedLoc.code : rawLoc,
          productId: matchedProd ? String(matchedProd.id) : "",
          productSku: matchedProd ? matchedProd.sku : rawSku,
          quantity: rawQty,
          unitCost: rawCost,
          batchNo: rawBatch,
          manufactureDate: rawMfg,
          expiryDate: rawExp,
          serialNumbersText: rawSerials,
        });
      }

      if (detectedDate && /^\d{4}-\d{2}-\d{2}$/.test(detectedDate)) {
        setAsOfDate(detectedDate);
      }

      if (parsedRows.length > 0) {
        setRows(parsedRows);
        setSuccessBanner(
          `Loaded ${parsedRows.length} rows from "${file.name}" into the grid (supports both With and Without Serial/Batch No). Review and click "Post Opening Inventory".`,
        );
      } else {
        setErrorBanner("Could not parse any valid opening inventory rows from the CSV file.");
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to parse CSV file.");
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async () => {
    setErrorBanner("");
    setSuccessBanner("");

    const validLines = rows
      .map((r) => ({
        warehouseId: r.warehouseId ? Number(r.warehouseId) : null,
        warehouseCode: r.warehouseCode.trim() || null,
        locationId: r.locationId ? Number(r.locationId) : null,
        locationCode: r.locationCode.trim() || null,
        productId: r.productId ? Number(r.productId) : null,
        productSku: r.productSku.trim() || null,
        quantity: parseFloat(r.quantity || "0") || 0,
        unitCost: parseFloat(r.unitCost || "0") || 0,
        batchNo: r.batchNo.trim() || null,
        manufactureDate: r.manufactureDate || null,
        expiryDate: r.expiryDate || null,
        serialNumbers: splitSerialNumbers(r.serialNumbersText),
      }))
      .filter((l) => (l.productId || l.productSku) && l.quantity > 0);

    if (validLines.length === 0) {
      setErrorBanner(
        "Please enter at least one row with a Warehouse, Product, and Quantity greater than 0.",
      );
      return;
    }

    for (let i = 0; i < validLines.length; i++) {
      const line = validLines[i];
      const wh = warehouses.find(
        (w) =>
          (line.warehouseId && w.id === line.warehouseId) ||
          (line.warehouseCode && w.code.toLowerCase() === line.warehouseCode.toLowerCase()),
      );
      if (wh?.binManaged && !line.locationId && !line.locationCode) {
        setErrorBanner(
          `Row ${i + 1}: Bin / Location is required because warehouse "${wh.name}" is bin-managed.`,
        );
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        asOfDate,
        postToGl,
        offsetAccountId: offsetAccountId ? Number(offsetAccountId) : null,
        lines: validLines,
      };

      const res = await api.post("/api/v1/inventory/opening-stocks", payload);
      if (!res.success) {
        setErrorBanner(res.message || "Failed to upload opening inventory balances.");
        return;
      }

      const data = res.data as
        | {
            linesProcessed?: number;
            totalOpeningValue?: number;
            postedToGl?: boolean;
            journalNo?: string;
          }
        | undefined;

      const glMsg =
        data?.postedToGl && data?.journalNo
          ? ` & Posted GL Journal ${data.journalNo}`
          : " (Inventory Only — No GL Journal Posted)";

      setSuccessBanner(
        `Uploaded ${data?.linesProcessed ?? validLines.length} opening stock line(s) totaling ${Number(
          data?.totalOpeningValue ?? summary.totalValue,
        ).toLocaleString(undefined, { minimumFractionDigits: 2 })}${glMsg}!`,
      );

      const defaultWhId = warehouses[0] ? String(warehouses[0].id) : "";
      setRows([createEmptyStockRow(defaultWhId), createEmptyStockRow(defaultWhId)]);
      await loadHistory();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to upload opening inventory.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-8 font-sans">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-accent-blue">
            <Boxes size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Opening Inventory Balance (With or Without Serial & Batch No)
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Upload CSV/Excel or enter opening stock in the grid—supports standard items,
              batch-tracked items, and serial-tracked items in one unified screen.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Download size={15} />
            Download CSV Template (With & Without Batch/Serial)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-accent-blue shadow-2xs transition-all hover:bg-blue-100 hover:cursor-pointer"
          >
            <Upload size={15} />
            Upload CSV / Excel (.csv)
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {successBanner && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Configuration & GL Toggle Bar */}
      <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 lg:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Opening Stock As-Of Date
          </label>
          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Accounting Integration Toggle
          </label>
          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={postToGl}
              onChange={(e) => setPostToGl(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-accent-blue"
            />
            <span>Post to GL (Inventory vs. Opening Balance Equity)</span>
          </label>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Opening Balance Equity Account (Credit Offset)
          </label>
          <select
            value={offsetAccountId}
            onChange={(e) => setOffsetAccountId(e.target.value)}
            disabled={!postToGl}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">Auto (3999 - Opening Balance Equity)</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.code} — {acc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Table Grid */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet size={16} className="text-accent-blue" />
              <h2 className="text-sm font-bold text-slate-800">
                Opening Inventory Lines ({rows.length})
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Leave <strong>Batch No</strong> and <strong>Serial Numbers</strong> blank for standard
              products, or fill them for batch/serial-tracked items.
            </span>
            {loadingLookups && (
              <span className="text-xs text-slate-400">(Loading products & warehouses...)</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const defaultWhId = warehouses[0] ? String(warehouses[0].id) : "";
                setRows([createEmptyStockRow(defaultWhId), createEmptyStockRow(defaultWhId)]);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:cursor-pointer"
            >
              Clear Grid
            </button>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 hover:cursor-pointer"
            >
              <Plus size={14} />
              Add Row
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1250px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3 w-10">#</th>
                <th className="px-3 py-3 min-w-[175px]">Warehouse *</th>
                <th className="px-3 py-3 min-w-[165px]">Bin / Location</th>
                <th className="px-3 py-3 min-w-[250px]">Product *</th>
                <th className="px-3 py-3 w-28 text-right">Quantity *</th>
                <th className="px-3 py-3 w-32 text-right">Unit Cost *</th>
                <th className="px-3 py-3 w-32 text-right">Line Value</th>
                <th className="px-3 py-3 min-w-[140px]">Batch No (Optional)</th>
                <th className="px-3 py-3 w-34">Mfg Date</th>
                <th className="px-3 py-3 w-34">Expiry Date</th>
                <th className="px-3 py-3 min-w-[230px]">
                  Serial Numbers (Pipe | or Comma ,)
                </th>
                <th className="px-3 py-3 w-12 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, idx) => {
                const selectedWh = warehouses.find((w) => String(w.id) === row.warehouseId);
                const rowLocations = locations.filter(
                  (l) => !row.warehouseId || !l.warehouseId || l.warehouseId === row.warehouseId,
                );
                const selectedProd = products.find((p) => String(p.id) === row.productId);
                const qtyNum = parseFloat(row.quantity || "0") || 0;
                const costNum = parseFloat(row.unitCost || "0") || 0;
                const lineVal = Number((qtyNum * costNum).toFixed(2));
                const serialList = splitSerialNumbers(row.serialNumbersText);

                return (
                  <tr key={row.rowKey} className="hover:bg-slate-50/60 align-top">
                    <td className="px-3 py-2.5 font-mono text-slate-400">{idx + 1}</td>

                    <td className="px-3 py-2.5">
                      <select
                        value={row.warehouseId}
                        onChange={(e) => updateRow(row.rowKey, { warehouseId: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
                      >
                        <option value="">Select Warehouse...</option>
                        {warehouses.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.code ? `${w.code} — ${w.name}` : w.name}
                          </option>
                        ))}
                      </select>
                      {selectedWh?.binManaged && (
                        <div className="mt-1">
                          <span className="inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200">
                            Bin Required
                          </span>
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5">
                      <select
                        value={row.locationId}
                        onChange={(e) => updateRow(row.rowKey, { locationId: e.target.value })}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs font-medium focus:border-accent-blue focus:outline-hidden ${
                          selectedWh?.binManaged && !row.locationId && !row.locationCode
                            ? "border-blue-300 bg-blue-50/40 text-slate-900"
                            : "border-slate-200 bg-white text-slate-900"
                        }`}
                      >
                        <option value="">
                          {row.locationCode
                            ? `Code: ${row.locationCode}`
                            : selectedWh?.binManaged
                              ? "Select Bin *..."
                              : "Optional Bin..."}
                        </option>
                        {rowLocations.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.code ? `${l.code} — ${l.name}` : l.name}
                            {l.type ? ` (${l.type})` : ""}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="px-3 py-2.5">
                      <select
                        value={row.productId}
                        onChange={(e) => updateRow(row.rowKey, { productId: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
                      >
                        <option value="">
                          {row.productSku
                            ? `SKU: ${row.productSku} (Select Product)`
                            : "Select Product..."}
                        </option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.sku} — {p.name}
                          </option>
                        ))}
                      </select>
                      {selectedProd && (
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {selectedProd.isBatchManaged ? (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                              <Layers size={10} /> Batch Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              No Batch
                            </span>
                          )}
                          {selectedProd.isSerialManaged ? (
                            <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-1.5 py-0.5 text-[10px] font-bold text-purple-700 border border-purple-200">
                              <Barcode size={10} /> Serial Required ({qtyNum || 0})
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              No Serial
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="0"
                        value={row.quantity}
                        onChange={(e) => updateRow(row.rowKey, { quantity: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 focus:border-accent-blue focus:outline-hidden"
                      />
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={row.unitCost}
                        onChange={(e) => updateRow(row.rowKey, { unitCost: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 focus:border-accent-blue focus:outline-hidden"
                      />
                    </td>

                    <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-800 pt-4">
                      {lineVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        placeholder={
                          selectedProd?.isBatchManaged ? "Required Batch No *" : "Without Batch"
                        }
                        value={row.batchNo}
                        onChange={(e) => updateRow(row.rowKey, { batchNo: e.target.value })}
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs focus:border-accent-blue focus:outline-hidden ${
                          selectedProd?.isBatchManaged && !row.batchNo.trim()
                            ? "border-amber-300 bg-amber-50/40 text-slate-900"
                            : "border-slate-200 bg-white text-slate-800"
                        }`}
                      />
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        value={row.manufactureDate}
                        onChange={(e) =>
                          updateRow(row.rowKey, { manufactureDate: e.target.value })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-accent-blue focus:outline-hidden"
                      />
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="date"
                        value={row.expiryDate}
                        onChange={(e) => updateRow(row.rowKey, { expiryDate: e.target.value })}
                        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-accent-blue focus:outline-hidden"
                      />
                    </td>

                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        placeholder={
                          selectedProd?.isSerialManaged
                            ? "SN-001|SN-002 (Required *)"
                            : "Without Serial (or SN1|SN2)"
                        }
                        value={row.serialNumbersText}
                        onChange={(e) =>
                          updateRow(row.rowKey, { serialNumbersText: e.target.value })
                        }
                        className={`w-full rounded-lg border px-2.5 py-1.5 font-mono text-xs focus:border-accent-blue focus:outline-hidden ${
                          selectedProd?.isSerialManaged && serialList.length !== qtyNum
                            ? "border-purple-300 bg-purple-50/40 text-slate-900"
                            : "border-slate-200 bg-white text-slate-800"
                        }`}
                      />
                      {serialList.length > 0 && (
                        <div className="mt-1 text-[10px] font-semibold text-slate-500">
                          {serialList.length} serial(s) entered{" "}
                          {qtyNum > 0 && serialList.length !== qtyNum && (
                            <span className="text-amber-600">
                              (Expected {qtyNum} to match Qty)
                            </span>
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeRow(row.rowKey)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:cursor-pointer"
                        title="Remove Row"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals & Submit Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <span className="font-semibold text-slate-500">Total Opening Quantity: </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {summary.totalQty.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Total Opening Value: </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {summary.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="neutral">{summary.batchRows} Batch Row(s)</Badge>
              <Badge variant="neutral">{summary.serialRows} Serial Row(s)</Badge>
              <Badge variant={postToGl ? "success" : "warning"}>
                {postToGl
                  ? "Will Post GL Entry (Dr Inventory / Cr Opening Balance Equity)"
                  : "Inventory Sub-Ledger Only (No GL Post)"}
              </Badge>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-60 hover:cursor-pointer"
          >
            <Send size={14} />
            {submitting ? "Posting Opening Stock..." : "Post Opening Inventory"}
          </button>
        </div>
      </div>

      {/* History of Uploaded Opening Stock Entries */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Uploaded Opening Inventory Ledger Entries
            </h3>
            <p className="text-[11px] text-slate-500">
              All items received via `InventoryTransactionType.OPENING` (both With and Without
              Batch/Serial numbers).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:cursor-pointer"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Warehouse</th>
                <th className="px-4 py-3">Bin / Location</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Batch No</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3 text-right">Opening Qty</th>
                <th className="px-4 py-3 text-right">Unit Cost</th>
                <th className="px-4 py-3 text-right">Total Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                    No opening inventory balance entries uploaded yet.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 text-slate-600">
                      {item.transactionDate ? String(item.transactionDate).slice(0, 10) : "—"}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {item.warehouseCode
                        ? `${item.warehouseCode} — ${item.warehouseName || ""}`
                        : item.warehouseName || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {item.locationCode
                        ? `${item.locationCode}${item.locationName ? ` — ${item.locationName}` : ""}`
                        : item.locationName || "—"}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {item.productSku
                        ? `${item.productSku} — ${item.productName || ""}`
                        : item.productName || "—"}
                    </td>
                    <td className="px-4 py-3">
                      {item.batchNo ? (
                        <Badge variant="success">{item.batchNo}</Badge>
                      ) : (
                        <span className="text-slate-400">No Batch</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{item.expiryDate || "—"}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                      {Number(item.quantity || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      {Number(item.unitCost || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                      {Number(item.totalCost || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
