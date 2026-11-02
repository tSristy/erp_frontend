"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Trash2 } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  fetchAssetDisposals,
  fetchFixedAssets,
  saveAssetDisposal,
} from "@/services/asset-management/asset-management-service";
import type { AssetDisposalRecord, AssetDisposalType, FixedAssetRecord } from "@/types/asset-management/asset-management";
import AssetFormLayout, {
  AssetField,
  AssetFormSection,
  AssetStatusBadge,
  AssetSummary,
  assetFieldGridClassName,
  assetInputClassName,
  formatAssetCurrency,
} from "./AssetFormLayout";

type DisposalFormData = {
  assetId: string;
  disposalDate: string;
  disposalType: AssetDisposalType;
  saleAmount: number;
  bookValueAtDisposal: number;
  buyerName: string;
  reason: string;
};

const emptyForm: DisposalFormData = {
  assetId: "",
  disposalDate: "",
  disposalType: "SALE",
  saleAmount: 0,
  bookValueAtDisposal: 0,
  buyerName: "",
  reason: "",
};
const disposalTypes: { value: AssetDisposalType; label: string }[] = [
  { value: "SALE", label: "Sale" },
  { value: "SCRAP", label: "Scrap" },
  { value: "WRITE_OFF", label: "Write-Off" },
  { value: "DONATION", label: "Donation" },
  { value: "LOST", label: "Lost / Stolen" },
];
const basePath = "/asset-management/disposals";

export default function AssetDisposalForm({ mode = "create", id }: { mode?: "create" | "view"; id?: string }) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<DisposalFormData>(emptyForm);
  const [record, setRecord] = useState<AssetDisposalRecord | null>(null);
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const saveLock = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        if (isView) {
          if (!id) throw new Error("A disposal ID is required to view this record.");
          const records = await fetchAssetDisposals();
          if (cancelled) return;
          const savedRecord = records.find((item) => String(item.id) === String(id));
          if (!savedRecord) throw new Error("This disposal record could not be found. It may have been deleted or is unavailable in the current records.");
          setRecord(savedRecord);
          setFormData({
            assetId: String(savedRecord.assetId),
            disposalDate: savedRecord.disposalDate?.slice(0, 10) || "",
            disposalType: savedRecord.disposalType,
            saleAmount: Number(savedRecord.saleAmount || 0),
            bookValueAtDisposal: Number(savedRecord.bookValueAtDisposal || 0),
            buyerName: savedRecord.buyerName || "",
            reason: savedRecord.reason || "",
          });
        } else {
          const records = await fetchFixedAssets();
          if (cancelled) return;
          setAssets(records.filter((asset) => asset.status !== "DISPOSED" && asset.status !== "WRITTEN_OFF"));
          setFormData({ ...emptyForm, disposalDate: new Date().toISOString().slice(0, 10) });
        }
        if (!cancelled) setReady(true);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Unable to load the disposal. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadData();
    return () => { cancelled = true; };
  }, [id, isView, reloadKey]);

  const selectedAsset = assets.find((asset) => String(asset.id) === formData.assetId);
  const assetLabel = isView
    ? [record?.assetCode, record?.assetName].filter(Boolean).join(" — ") || (record ? `Asset #${record.assetId}` : "—")
    : selectedAsset ? `${selectedAsset.assetCode} — ${selectedAsset.name}` : "Select an asset";
  // Historical values belong to the disposal record, never to the asset's current valuation.
  const bookValue = isView ? record?.bookValueAtDisposal : formData.bookValueAtDisposal;
  const saleAmount = isView ? record?.saleAmount : formData.saleAmount;
  const gainLoss = isView ? record?.gainLossAmount : formData.saleAmount - formData.bookValueAtDisposal;
  const disabled = isView || saving || loading;
  const amountLabel = (value: number | undefined) => value == null ? "—" : formatAssetCurrency(value);

  function updateForm(values: Partial<DisposalFormData>) {
    if (isView || saving || loading || !ready) return;
    setFormData((current) => ({ ...current, ...values }));
  }

  function handleSelectAsset(value: string) {
    if (isView || saving || loading || !ready) return;
    const asset = assets.find((item) => String(item.id) === value);
    updateForm({ assetId: value, bookValueAtDisposal: Number(asset?.currentBookValue || 0) });
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isView || saving || loading || !ready || saveLock.current) return;
    if (!selectedAsset || selectedAsset.status === "DISPOSED" || selectedAsset.status === "WRITTEN_OFF") {
      setErrorMessage("Select an available fixed asset to dispose of.");
      return;
    }
    if (!formData.disposalDate || !disposalTypes.some((item) => item.value === formData.disposalType)) {
      setErrorMessage("Enter the disposal date and select a disposal type.");
      return;
    }
    if (!Number.isFinite(formData.saleAmount) || formData.saleAmount < 0 || !Number.isFinite(formData.bookValueAtDisposal)) {
      setErrorMessage("Check the book value and enter a valid, non-negative sale amount.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveAssetDisposal({
        assetId: Number(formData.assetId),
        disposalDate: formData.disposalDate,
        disposalType: formData.disposalType,
        saleAmount: Number(formData.saleAmount || 0),
        bookValueAtDisposal: Number(formData.bookValueAtDisposal || 0),
        buyerName: formData.buyerName,
        reason: formData.reason,
        status: "APPROVED",
      });
      router.push(basePath);
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save the disposal. Please try again.");
      saveLock.current = false;
      setSaving(false);
    }
  }

  function handleRetryLoading() {
    if (saving || loading) return;
    setLoading(true);
    setReady(false);
    setRecord(null);
    setErrorMessage("");
    setReloadKey((value) => value + 1);
  }

  return (
    <AssetFormLayout
      title={isView ? "View Asset Disposal" : "New Asset Disposal"}
      subtitle={isView ? "Review the saved disposal and its recorded financial values." : "Record a sale, retirement, donation, or write-off for a fixed asset."}
      backHref={basePath}
      mode={mode}
      icon={Trash2}
      loading={loading}
      loadingLabel={isView ? "Loading asset disposal..." : "Loading available assets..."}
      saving={saving}
      submitDisabled={!ready || !selectedAsset}
      submitLabel="Confirm disposal"
      errorMessage={errorMessage}
      onSubmit={ready && !isView ? handleSave : undefined}
      actions={!loading && !ready ? (
        <button type="button" onClick={handleRetryLoading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-white"><RefreshCw size={14} />Retry loading</button>
      ) : undefined}
      aside={ready ? (
        <AssetSummary title="Disposal summary" rows={[
          { label: "Status", value: <AssetStatusBadge status={isView ? record?.status || "" : "APPROVED"} /> },
          ...(isView ? [{ label: "Disposal number", value: record?.disposalNumber || "—" }] : []),
          { label: "Fixed asset", value: assetLabel },
          { label: "Disposal type", value: disposalTypes.find((item) => item.value === formData.disposalType)?.label || formData.disposalType },
          { label: "Disposal date", value: formData.disposalDate || "—" },
          { label: "Book value", value: !isView && !selectedAsset ? "—" : amountLabel(bookValue) },
          { label: "Sale proceeds", value: amountLabel(saleAmount) },
          { label: isView ? "Gain / (loss)" : "Estimated gain / (loss)", value: !isView && !selectedAsset ? "—" : <span className={gainLoss == null ? "text-slate-500" : gainLoss >= 0 ? "text-emerald-700" : "text-rose-600"}>{amountLabel(gainLoss)}</span> },
        ]}>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">{isView ? "Book value and gain or loss reflect the saved disposal record." : "Confirming saves an approved disposal. The estimate is sale proceeds less the selected asset's book value."}</p>
        </AssetSummary>
      ) : undefined}
    >
      {!ready ? (
        <AssetFormSection title={isView ? "Disposal unavailable" : "Disposal form unavailable"}>
          <p className="text-sm text-slate-500">{isView ? "Return to the disposal list or retry loading this record." : "Retry loading the asset options before creating a disposal."}</p>
        </AssetFormSection>
      ) : (
        <>
          <AssetFormSection title="Disposal details" description="Select the asset and record how and when it is being disposed of.">
            <div className={assetFieldGridClassName}>
              <AssetField label="Fixed asset" htmlFor="disposal-asset" required className="md:col-span-2">
                {isView ? <input id="disposal-asset" disabled value={assetLabel} className={assetInputClassName} /> : (
                  <SearchableSelect id="disposal-asset" required disabled={disabled} value={formData.assetId} placeholder="Search available assets..." className={assetInputClassName}
                    options={assets.map((asset) => ({ value: String(asset.id), label: `${asset.assetCode} — ${asset.name}`, meta: `Book value: ${formatAssetCurrency(asset.currentBookValue)}` }))}
                    onChange={(event) => handleSelectAsset(event.target.value)} />
                )}
                {!isView && assets.length === 0 && <p className="mt-2 text-xs text-amber-700">No assets are available for disposal.</p>}
              </AssetField>
              <AssetField label="Disposal date" htmlFor="disposal-date" required>
                <input id="disposal-date" type="date" required disabled={disabled} value={formData.disposalDate} onChange={(event) => updateForm({ disposalDate: event.target.value })} className={assetInputClassName} />
              </AssetField>
              <AssetField label="Disposal type" htmlFor="disposal-type" required>
                <select id="disposal-type" required disabled={disabled} value={formData.disposalType} onChange={(event) => updateForm({ disposalType: event.target.value as AssetDisposalType })} className={assetInputClassName}>
                  {disposalTypes.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </select>
              </AssetField>
            </div>
          </AssetFormSection>

          <AssetFormSection title="Disposal values" description={isView ? "The financial values saved at the time of disposal." : "Review the selected asset's book value and any proceeds."}>
            <div className={assetFieldGridClassName}>
              <AssetField label="Book value at disposal (৳)" htmlFor="disposal-book-value" hint={isView ? "Recorded book value at disposal." : "Filled from the selected asset's current book value."}>
                <input id="disposal-book-value" type="number" step="0.01" disabled value={bookValue ?? ""} className={assetInputClassName} />
              </AssetField>
              <AssetField label="Sale proceeds (৳)" htmlFor="disposal-sale-amount">
                <input id="disposal-sale-amount" type="number" min="0" step="0.01" disabled={disabled} value={saleAmount ?? ""} onChange={(event) => updateForm({ saleAmount: Number(event.target.value) })} className={assetInputClassName} />
              </AssetField>
              <AssetField label="Buyer / recipient" htmlFor="disposal-buyer" className="md:col-span-2">
                <input id="disposal-buyer" disabled={disabled} value={formData.buyerName} onChange={(event) => updateForm({ buyerName: event.target.value })} placeholder="Optional buyer or recipient name" className={assetInputClassName} />
              </AssetField>
            </div>
          </AssetFormSection>

          <AssetFormSection title="Reason / notes" description="Keep the business reason with the disposal record.">
            <AssetField label="Reason for disposal" htmlFor="disposal-reason">
              <textarea id="disposal-reason" rows={4} disabled={disabled} value={formData.reason} onChange={(event) => updateForm({ reason: event.target.value })} placeholder="End of useful life / damaged beyond repair" className={assetInputClassName} />
            </AssetField>
          </AssetFormSection>
        </>
      )}
    </AssetFormLayout>
  );
}
