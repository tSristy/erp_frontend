"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Box, Pencil } from "lucide-react";
import SearchableSelect, { type SearchableSelectOption } from "@/components/ui/SearchableSelect";
import { fetchAssetCategories, getFixedAssetById, saveFixedAsset } from "@/services/asset-management/asset-management-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchGoodsReceipts, getGoodsReceiptById } from "@/services/inventory/goods-receipt-service";
import type { AssetCategoryRecord, DepreciationMethod, FixedAssetRecord, FixedAssetStatus } from "@/types/asset-management/asset-management";
import type { GoodsReceiptDetailFormData, GoodsReceiptRecord } from "@/types/inventory/goods-receipt";
import AssetFormLayout, { AssetField, AssetFormSection, AssetStatusBadge, AssetSummary, assetFieldGridClassName, assetInputClassName, formatAssetCurrency, formatAssetStatus, type AssetManageMode } from "./AssetFormLayout";

type FixedAssetFormData = {
  assetCode: string;
  name: string;
  serialNumber: string;
  categoryId: string | number;
  categoryName: string;
  depreciationMethod: DepreciationMethod;
  usefulLifeYears: number;
  purchaseDate: string;
  inServiceDate: string;
  purchaseCost: number;
  salvageValue: number;
  accumulatedDepreciation: number;
  assignedEmployeeId: string | number;
  assignedEmployeeName: string;
  departmentName: string;
  locationName: string;
  vendorId: string | number;
  vendorName: string;
  purchaseOrderId: string | number;
  purchaseOrderNo: string;
  goodsReceiptId: string | number;
  goodsReceiptNo: string;
  productId: string | number;
  productName: string;
  warrantyExpiryDate: string;
  status: FixedAssetStatus;
  notes: string;
};

function emptyAsset(): FixedAssetFormData {
  const today = new Date().toISOString().slice(0, 10);
  return {
    assetCode: "", name: "", serialNumber: "", categoryId: "", categoryName: "",
    depreciationMethod: "STRAIGHT_LINE", usefulLifeYears: 5, purchaseDate: today, inServiceDate: today,
    purchaseCost: 0, salvageValue: 0, accumulatedDepreciation: 0,
    assignedEmployeeId: "", assignedEmployeeName: "", departmentName: "", locationName: "",
    vendorId: "", vendorName: "", purchaseOrderId: "", purchaseOrderNo: "",
    goodsReceiptId: "", goodsReceiptNo: "", productId: "", productName: "",
    warrantyExpiryDate: "", status: "ACTIVE", notes: "",
  };
}

function formFromAsset(asset: FixedAssetRecord): FixedAssetFormData {
  return {
    assetCode: asset.assetCode, name: asset.name, serialNumber: asset.serialNumber || "",
    categoryId: asset.categoryId || "", categoryName: asset.categoryName || "",
    depreciationMethod: asset.depreciationMethod || "STRAIGHT_LINE", usefulLifeYears: Number(asset.usefulLifeYears || 5),
    purchaseDate: asset.purchaseDate ? String(asset.purchaseDate).slice(0, 10) : "",
    inServiceDate: asset.inServiceDate ? String(asset.inServiceDate).slice(0, 10) : "",
    purchaseCost: Number(asset.purchaseCost || 0), salvageValue: Number(asset.salvageValue || 0),
    accumulatedDepreciation: Number(asset.accumulatedDepreciation || 0),
    assignedEmployeeId: asset.assignedEmployeeId || "", assignedEmployeeName: asset.assignedEmployeeName || "",
    departmentName: asset.departmentName || "", locationName: asset.locationName || "",
    vendorId: asset.vendorId || "", vendorName: asset.vendorName || "",
    purchaseOrderId: asset.purchaseOrderId || "", purchaseOrderNo: asset.purchaseOrderNo || "",
    goodsReceiptId: asset.goodsReceiptId || "", goodsReceiptNo: asset.goodsReceiptNo || "",
    productId: asset.productId || "", productName: asset.productName || "",
    warrantyExpiryDate: asset.warrantyExpiryDate ? String(asset.warrantyExpiryDate).slice(0, 10) : "",
    status: asset.status || "ACTIVE", notes: asset.notes || "",
  };
}

function withSavedOption(options: SearchableSelectOption[], value: string | number, label: string): SearchableSelectOption[] {
  if (value && !options.some((option) => String(option.value) === String(value))) {
    return [...options, { value: String(value), label }];
  }
  return options;
}

function receiptLineKey(line: GoodsReceiptDetailFormData, index: number) {
  return String(line.id) + ":" + index;
}

function matchingSavedLine(lines: GoodsReceiptDetailFormData[], productId: string | number) {
  const matches = lines.map((line, index) => ({ line, index })).filter(({ line }) => String(line.productId) === String(productId));
  return matches.length === 1 ? receiptLineKey(matches[0].line, matches[0].index) : productId ? "saved-product" : "";
}

export default function FixedAssetForm({ mode = "create", id = null }: { mode?: AssetManageMode; id?: string | null }) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<FixedAssetFormData>(() => emptyAsset());
  const [savedRecord, setSavedRecord] = useState<FixedAssetRecord | null>(null);
  const [categories, setCategories] = useState<AssetCategoryRecord[]>([]);
  const [employees, setEmployees] = useState<{ value: string; label: string }[]>([]);
  const [goodsReceipts, setGoodsReceipts] = useState<GoodsReceiptRecord[]>([]);
  const [grnLines, setGrnLines] = useState<GoodsReceiptDetailFormData[]>([]);
  const [selectedLineKey, setSelectedLineKey] = useState("");
  const [pendingGrnId, setPendingGrnId] = useState<string | null>(null);
  const [loadingGrn, setLoadingGrn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupWarnings, setLookupWarnings] = useState<string[]>([]);
  const [grnWarning, setGrnWarning] = useState("");
  const saveLock = useRef(false);
  const grnRequest = useRef(0);
  const pendingGrn = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const request = ++grnRequest.current;
    async function load() {
      setLoading(true);
      setReady(false);
      setErrorMessage("");
      setLookupWarnings([]);
      setGrnWarning("");
      setGrnLines([]);
      setSelectedLineKey("");
      pendingGrn.current = null;
      setPendingGrnId(null);
      setLoadingGrn(false);
      const warnings: string[] = [];
      try {
        if (mode !== "create" && !id) throw new Error("No fixed asset was selected.");
        const [categoryList, employeeList, receiptResult, record] = await Promise.all([
          fetchAssetCategories().catch(() => { warnings.push("Asset categories could not be loaded."); return []; }),
          fetchEmployeeOptions().catch(() => { warnings.push("Employee options could not be loaded."); return []; }),
          fetchGoodsReceipts({ page: 1, limit: 200 }).catch(() => { warnings.push("Goods receipt options could not be loaded."); return { data: [], total: 0 }; }),
          mode === "create" ? Promise.resolve(null) : getFixedAssetById(id!),
        ]);
        if (cancelled) return;
        if (mode !== "create" && !record) throw new Error("This fixed asset could not be loaded. Return to the list or refresh to try again.");
        setCategories(categoryList);
        setEmployees(employeeList.map((employee) => ({ value: String(employee.value), label: employee.label })));
        setGoodsReceipts(Array.isArray(receiptResult.data) ? receiptResult.data : []);
        setLookupWarnings(warnings);
        setSavedRecord(record);
        setFormData(record ? formFromAsset(record) : emptyAsset());
        setSelectedLineKey(record?.productId ? "saved-product" : "");
        if (record?.goodsReceiptId) {
          try {
            const receipt = await getGoodsReceiptById(record.goodsReceiptId);
            if (cancelled || request !== grnRequest.current) return;
            const lines = receipt.details || [];
            // Loading saved receipt options must never re-apply its defaults to the asset.
            setGrnLines(lines);
            setSelectedLineKey(matchingSavedLine(lines, record.productId || ""));
          } catch {
            if (cancelled) return;
            setGrnWarning("The linked receipt details could not be loaded. The asset's saved procurement and financial values are retained.");
          }
        }
        if (!cancelled) setReady(true);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Unable to load the fixed asset.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; grnRequest.current += 1; pendingGrn.current = null; };
  }, [id, mode]);

  const update = <K extends keyof FixedAssetFormData>(key: K, value: FixedAssetFormData[K]) => {
    if (!isView && !saveLock.current && ready && !loadingGrn) setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSelectGrn = async (grnId: string) => {
    if (isView || saveLock.current || !ready) return;
    // The shared searchable select also commits on blur; only a changed receipt should apply defaults.
    if (grnId === (pendingGrn.current ?? String(formData.goodsReceiptId))) return;
    const request = ++grnRequest.current;
    setGrnWarning("");
    if (!grnId) {
      pendingGrn.current = null;
      setLoadingGrn(false);
      setPendingGrnId(null);
      setGrnLines([]);
      setSelectedLineKey(formData.productId ? "saved-product" : "");
      setFormData((previous) => ({
        ...previous, goodsReceiptId: "", goodsReceiptNo: "", purchaseOrderId: "", purchaseOrderNo: "", vendorId: "", vendorName: "",
      }));
      return;
    }
    pendingGrn.current = grnId;
    setPendingGrnId(grnId);
    setLoadingGrn(true);
    const listedReceipt = goodsReceipts.find((receipt) => String(receipt.id) === grnId);
    try {
      const receipt = await getGoodsReceiptById(grnId);
      if (request !== grnRequest.current) return;
      const lines = receipt.details || [];
      const firstLine = lines[0];
      const firstSerial = firstLine?.serialNumbers ? firstLine.serialNumbers.split(",")[0]?.trim() || "" : "";
      setGrnLines(lines);
      setSelectedLineKey(firstLine ? receiptLineKey(firstLine, 0) : formData.productId ? "saved-product" : "");
      setFormData((previous) => ({
        ...previous,
        goodsReceiptId: Number(grnId),
        goodsReceiptNo: listedReceipt?.grnNo || receipt.grnNo || "GRN-" + grnId,
        purchaseOrderId: listedReceipt?.purchaseOrderId || receipt.purchaseOrderId || "",
        purchaseOrderNo: listedReceipt?.purchaseOrderId || receipt.purchaseOrderId ? "PO #" + (listedReceipt?.purchaseOrderId || receipt.purchaseOrderId) : "",
        vendorId: listedReceipt?.vendorId || receipt.vendorId || "",
        vendorName: listedReceipt?.vendor || "",
        purchaseDate: receipt.grnDate ? String(receipt.grnDate).slice(0, 10) : previous.purchaseDate,
        inServiceDate: receipt.grnDate ? String(receipt.grnDate).slice(0, 10) : previous.inServiceDate,
        locationName: listedReceipt?.warehouse || previous.locationName,
        ...(firstLine ? {
          productId: firstLine.productId, productName: firstLine.productName,
          name: previous.name || firstLine.productName,
          purchaseCost: Number(firstLine.unitCost || 0),
          serialNumber: previous.serialNumber || firstSerial,
        } : {}),
      }));
    } catch {
      if (request === grnRequest.current) setGrnWarning("The selected receipt could not be loaded. Your previous selection and asset values have been retained. Select the receipt again to retry.");
    } finally {
      if (request === grnRequest.current) {
        pendingGrn.current = null;
        setPendingGrnId(null);
        setLoadingGrn(false);
      }
    }
  };

  const handleSelectLine = (key: string) => {
    if (isView || saveLock.current || !ready || loadingGrn) return;
    const line = grnLines.find((item, index) => receiptLineKey(item, index) === key);
    if (!line) return;
    const firstSerial = line.serialNumbers ? line.serialNumbers.split(",")[0]?.trim() || "" : "";
    setSelectedLineKey(key);
    setFormData((previous) => ({
      ...previous, productId: line.productId, productName: line.productName,
      name: line.productName || previous.name, purchaseCost: Number(line.unitCost || 0),
      serialNumber: firstSerial || previous.serialNumber,
    }));
  };

  const handleCategoryChange = (categoryId: string) => {
    if (isView || saveLock.current || !ready || loadingGrn) return;
    if (categoryId === String(formData.categoryId)) return;
    if (!categoryId) { setFormData((previous) => ({ ...previous, categoryId: "", categoryName: "" })); return; }
    const category = categories.find((item) => String(item.id) === categoryId);
    if (!category) return;
    setFormData((previous) => ({
      ...previous, categoryId: category.id, categoryName: category.name,
      depreciationMethod: category.depreciationMethod, usefulLifeYears: category.usefulLifeYears,
      salvageValue: Number(((Number(previous.purchaseCost || 0) * Number(category.salvagePercent || 0)) / 100).toFixed(2)),
    }));
  };

  const handleEmployeeChange = (employeeId: string) => {
    if (isView || saveLock.current || !ready || loadingGrn) return;
    const employee = employees.find((item) => item.value === employeeId);
    setFormData((previous) => ({
      ...previous,
      assignedEmployeeId: employeeId ? Number(employeeId) : "",
      assignedEmployeeName: employee ? employee.label : employeeId && String(previous.assignedEmployeeId) === employeeId ? previous.assignedEmployeeName : "",
    }));
  };

  const handleSubmit = async () => {
    if (isView || !ready || loading || loadingGrn || pendingGrn.current !== null || saveLock.current || (mode === "edit" && !id)) return;
    if (!formData.name.trim()) { setErrorMessage("Enter an asset name."); return; }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveFixedAsset({
        ...formData,
        categoryId: formData.categoryId ? Number(formData.categoryId) : undefined,
        assignedEmployeeId: formData.assignedEmployeeId ? Number(formData.assignedEmployeeId) : undefined,
        vendorId: formData.vendorId ? Number(formData.vendorId) : undefined,
        purchaseOrderId: formData.purchaseOrderId ? Number(formData.purchaseOrderId) : undefined,
        goodsReceiptId: formData.goodsReceiptId ? Number(formData.goodsReceiptId) : undefined,
        productId: formData.productId ? Number(formData.productId) : undefined,
      }, mode === "edit" ? id! : undefined);
      router.push("/asset-management/assets");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save the fixed asset.");
      saveLock.current = false;
      setSaving(false);
    }
  };

  const disabled = isView || saving || !ready || loadingGrn;
  const categoryOptions = withSavedOption(categories.map((category) => ({ value: String(category.id), label: category.name, meta: category.code })), formData.categoryId, formData.categoryName || "Category #" + formData.categoryId);
  const employeeOptions = withSavedOption(employees, formData.assignedEmployeeId, formData.assignedEmployeeName || "Employee #" + formData.assignedEmployeeId);
  const receiptOptions = withSavedOption(goodsReceipts.map((receipt) => ({ value: String(receipt.id), label: receipt.grnNo || "GRN-" + receipt.id, meta: receipt.vendor || undefined })), formData.goodsReceiptId, formData.goodsReceiptNo || "GRN-" + formData.goodsReceiptId);
  const title = isView ? "View Fixed Asset" : mode === "edit" ? "Edit Fixed Asset" : "Register Fixed Asset";

  return (
    <AssetFormLayout
      title={title} subtitle="Fixed Asset Management · Asset Register" backHref="/asset-management/assets"
      mode={mode} icon={Box} loading={loading} loadingLabel="Loading fixed asset..."
      saving={saving} submitDisabled={!ready || loadingGrn} errorMessage={errorMessage} onSubmit={handleSubmit}
      actions={isView && ready && id ? <Link href={"/asset-management/assets/" + encodeURIComponent(id)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"><Pencil size={14} />Edit</Link> : undefined}
      aside={ready ? <>
        <AssetSummary title="Asset Summary" rows={[
          { label: "Asset code", value: formData.assetCode || "Assigned when saved" },
          { label: "Status", value: <AssetStatusBadge status={formData.status} /> },
          { label: "Category", value: formData.categoryName || "Uncategorized" },
          { label: "Custodian", value: formData.assignedEmployeeName || "Unassigned" },
          { label: "Location", value: formData.locationName || "—" },
        ]} />
        <AssetSummary title="Financial Details" rows={[
          { label: "Purchase cost", value: formatAssetCurrency(formData.purchaseCost) },
          { label: "Salvage value", value: formatAssetCurrency(formData.salvageValue) },
          { label: "Accum. depreciation", value: formatAssetCurrency(formData.accumulatedDepreciation) },
          ...(savedRecord ? [{ label: "Saved net book value", value: formatAssetCurrency(savedRecord.currentBookValue) }] : []),
          { label: "Method", value: formatAssetStatus(formData.depreciationMethod) },
          { label: "Useful life", value: formData.usefulLifeYears + " years" },
        ]} />
        <AssetSummary title="Procurement Reference" rows={[
          { label: "Goods receipt", value: formData.goodsReceiptNo || "Direct entry" },
          { label: "Purchase order", value: formData.purchaseOrderNo || "—" },
          { label: "Vendor", value: formData.vendorName || "—" },
          { label: "Received product", value: formData.productName || "—" },
        ]} />
      </> : undefined}
    >
      {!ready ? <p className="py-10 text-center text-sm text-slate-500">Select an available asset from the register to continue.</p> : <>
        {lookupWarnings.length > 0 && <div role="status" className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">{lookupWarnings.join(" ")} Existing selections are retained.</div>}
        <AssetFormSection title="Asset Information" description="Maintain the asset's identity, category, and current status.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="fixed-asset-code" label="Asset Code" hint="Leave blank to generate a code when saved."><input id="fixed-asset-code" className={assetInputClassName} disabled={disabled} value={formData.assetCode} onChange={(event) => update("assetCode", event.target.value)} placeholder="Auto-generated if empty" /></AssetField>
            <AssetField htmlFor="fixed-asset-name" label="Asset Name" required><input id="fixed-asset-name" className={assetInputClassName} disabled={disabled} required value={formData.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. Office laptop, Delivery vehicle" /></AssetField>
            <AssetField htmlFor="fixed-asset-category" label="Asset Category" hint="Selecting a category applies its depreciation method, useful life, and salvage percentage to the current purchase cost."><SearchableSelect id="fixed-asset-category" className={assetInputClassName} disabled={disabled} value={String(formData.categoryId)} options={categoryOptions} placeholder="Select category" onChange={(event) => handleCategoryChange(event.target.value)} /></AssetField>
            <AssetField htmlFor="fixed-asset-serial" label="Serial Number"><input id="fixed-asset-serial" className={assetInputClassName} disabled={disabled} value={formData.serialNumber} onChange={(event) => update("serialNumber", event.target.value)} placeholder="Serial / identification number" /></AssetField>
            <AssetField htmlFor="fixed-asset-status" label="Status"><select id="fixed-asset-status" className={assetInputClassName} disabled={disabled} value={formData.status} onChange={(event) => update("status", event.target.value as FixedAssetStatus)}><option value="DRAFT">Draft</option><option value="ACTIVE">Active</option><option value="IN_MAINTENANCE">In Maintenance</option><option value="DISPOSED">Disposed</option><option value="WRITTEN_OFF">Written Off</option></select></AssetField>
          </div>
        </AssetFormSection>

        <AssetFormSection title="Procurement Source" description="Link a goods receipt to populate purchase details, or leave it empty for direct entry.">
          {grnWarning && <p role="status" className="mb-5 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800">{grnWarning}</p>}
          {loadingGrn && <p role="status" className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-700">Loading goods receipt details...</p>}
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="fixed-asset-grn" label="Goods Receipt (GRN)" hint="Selecting a receipt fills the purchase dates, vendor, location, and first received item's unit cost."><SearchableSelect id="fixed-asset-grn" className={assetInputClassName} disabled={isView || saving || !ready} value={pendingGrnId ?? String(formData.goodsReceiptId)} options={receiptOptions} placeholder="Select GRN or leave empty" onChange={(event) => { void handleSelectGrn(event.target.value); }} /></AssetField>
            <AssetField htmlFor="fixed-asset-received-line" label="Received Item" hint="Choose a different receipt line to update the asset name, unit cost, and serial number."><select id="fixed-asset-received-line" className={assetInputClassName} disabled={disabled || grnLines.length === 0} value={selectedLineKey} onChange={(event) => handleSelectLine(event.target.value)}>
              <option value="" disabled>{formData.goodsReceiptId ? "Select a received item" : "Select a goods receipt first"}</option>
              {selectedLineKey === "saved-product" && <option value="saved-product">Saved product: {formData.productName || "Product #" + formData.productId}</option>}
              {grnLines.map((line, index) => <option key={receiptLineKey(line, index)} value={receiptLineKey(line, index)}>{index + 1}. {line.productName}{line.variant ? " · " + line.variant : ""} · {formatAssetCurrency(line.unitCost)} / unit</option>)}
            </select></AssetField>
            <AssetField htmlFor="fixed-asset-po" label="Purchase Order Reference"><input id="fixed-asset-po" className={assetInputClassName + " bg-slate-50"} disabled={disabled} readOnly value={formData.purchaseOrderNo} placeholder="Populated from goods receipt" /></AssetField>
            <AssetField htmlFor="fixed-asset-vendor" label="Vendor / Supplier"><input id="fixed-asset-vendor" className={assetInputClassName} disabled={disabled} value={formData.vendorName} onChange={(event) => update("vendorName", event.target.value)} placeholder="Vendor / purchase reference" /></AssetField>
            <AssetField htmlFor="fixed-asset-product" label="Linked Product"><input id="fixed-asset-product" className={assetInputClassName + " bg-slate-50"} disabled={disabled} readOnly value={formData.productName} placeholder="Populated from the received item" /></AssetField>
          </div>
        </AssetFormSection>

        <AssetFormSection title="Acquisition & Depreciation" description="Record the capitalization values and depreciation settings for this asset.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="fixed-asset-purchase-date" label="Purchase Date"><input id="fixed-asset-purchase-date" className={assetInputClassName} disabled={disabled} type="date" value={formData.purchaseDate} onChange={(event) => update("purchaseDate", event.target.value)} /></AssetField>
            <AssetField htmlFor="fixed-asset-service-date" label="In-Service Date"><input id="fixed-asset-service-date" className={assetInputClassName} disabled={disabled} type="date" value={formData.inServiceDate} onChange={(event) => update("inServiceDate", event.target.value)} /></AssetField>
            <AssetField htmlFor="fixed-asset-purchase-cost" label="Purchase Cost" required><input id="fixed-asset-purchase-cost" className={assetInputClassName} disabled={disabled} required type="number" min="0" step="0.01" value={formData.purchaseCost} onChange={(event) => update("purchaseCost", Number(event.target.value))} /></AssetField>
            <AssetField htmlFor="fixed-asset-salvage" label="Salvage Value"><input id="fixed-asset-salvage" className={assetInputClassName} disabled={disabled} type="number" min="0" step="0.01" value={formData.salvageValue} onChange={(event) => update("salvageValue", Number(event.target.value))} /></AssetField>
            <AssetField htmlFor="fixed-asset-method" label="Depreciation Method"><select id="fixed-asset-method" className={assetInputClassName} disabled={disabled} value={formData.depreciationMethod} onChange={(event) => update("depreciationMethod", event.target.value as DepreciationMethod)}><option value="STRAIGHT_LINE">Straight Line</option><option value="DECLINING_BALANCE">Declining Balance</option><option value="NO_DEPRECIATION">No Depreciation</option></select></AssetField>
            <AssetField htmlFor="fixed-asset-life" label="Useful Life (Years)"><input id="fixed-asset-life" className={assetInputClassName} disabled={disabled} type="number" min="1" value={formData.usefulLifeYears} onChange={(event) => update("usefulLifeYears", Number(event.target.value))} /></AssetField>
            <AssetField htmlFor="fixed-asset-accumulated-dep" label="Accumulated Depreciation"><input id="fixed-asset-accumulated-dep" className={assetInputClassName} disabled={disabled} type="number" min="0" step="0.01" value={formData.accumulatedDepreciation} onChange={(event) => update("accumulatedDepreciation", Number(event.target.value))} /></AssetField>
            <AssetField htmlFor="fixed-asset-warranty" label="Warranty Expiry Date"><input id="fixed-asset-warranty" className={assetInputClassName} disabled={disabled} type="date" value={formData.warrantyExpiryDate} onChange={(event) => update("warrantyExpiryDate", event.target.value)} /></AssetField>
          </div>
        </AssetFormSection>

        <AssetFormSection title="Custody & Location" description="Keep the current custodian, department, and physical location up to date.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="fixed-asset-employee" label="Assigned Employee"><SearchableSelect id="fixed-asset-employee" className={assetInputClassName} disabled={disabled} value={String(formData.assignedEmployeeId)} options={employeeOptions} placeholder="Select employee" onChange={(event) => handleEmployeeChange(event.target.value)} /></AssetField>
            <AssetField htmlFor="fixed-asset-department" label="Department"><input id="fixed-asset-department" className={assetInputClassName} disabled={disabled} value={formData.departmentName} onChange={(event) => update("departmentName", event.target.value)} placeholder="Department name" /></AssetField>
            <AssetField htmlFor="fixed-asset-location" label="Location"><input id="fixed-asset-location" className={assetInputClassName} disabled={disabled} value={formData.locationName} onChange={(event) => update("locationName", event.target.value)} placeholder="Branch / floor / room" /></AssetField>
          </div>
        </AssetFormSection>

        <AssetFormSection title="Additional Information">
          <AssetField htmlFor="fixed-asset-notes" label="Notes"><textarea id="fixed-asset-notes" className={assetInputClassName} disabled={disabled} rows={4} value={formData.notes} onChange={(event) => update("notes", event.target.value)} placeholder="Additional details about this asset" /></AssetField>
        </AssetFormSection>
      </>}
    </AssetFormLayout>
  );
}
