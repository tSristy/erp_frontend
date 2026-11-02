"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Layers, Pencil } from "lucide-react";
import SearchableSelect, { type SearchableSelectOption } from "@/components/ui/SearchableSelect";
import { fetchAccounts } from "@/services/finance/account-service";
import { getAssetCategoryById, saveAssetCategory } from "@/services/asset-management/asset-management-service";
import type { AccountRecord } from "@/types/finance/account";
import type { AssetCategoryRecord, DepreciationMethod } from "@/types/asset-management/asset-management";
import AssetFormLayout, { AssetField, AssetFormSection, AssetStatusBadge, AssetSummary, assetFieldGridClassName, assetInputClassName, formatAssetStatus, type AssetManageMode } from "./AssetFormLayout";

type CategoryFormData = Omit<AssetCategoryRecord, "id" | "assetAccountId" | "accumulatedDepAccountId" | "depExpenseAccountId"> & {
  assetAccountId: string | number;
  accumulatedDepAccountId: string | number;
  depExpenseAccountId: string | number;
};

function emptyCategory(accounts: AccountRecord[] = []): CategoryFormData {
  return {
    code: "", name: "", description: "", depreciationMethod: "STRAIGHT_LINE", usefulLifeYears: 5, salvagePercent: 0, active: true,
    assetAccountId: accounts.find((account) => account.code === "1510")?.id || "",
    accumulatedDepAccountId: accounts.find((account) => account.code === "1520")?.id || "",
    depExpenseAccountId: (accounts.find((account) => account.code === "5030") || accounts.find((account) => account.code === "5010"))?.id || "",
  };
}

export default function AssetCategoryForm({ mode = "create", id = null }: { mode?: AssetManageMode; id?: string | null }) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<CategoryFormData>(() => emptyCategory());
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [accountWarning, setAccountWarning] = useState("");
  const saveLock = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setReady(false);
      setErrorMessage("");
      setAccountWarning("");
      try {
        if (mode !== "create" && !id) throw new Error("No asset category was selected.");
        const [accountResult, record] = await Promise.all([
          fetchAccounts({ size: 200 }).catch(() => {
            if (!cancelled) setAccountWarning("The account list could not be loaded. Existing account selections will be retained.");
            return { data: [] };
          }),
          mode === "create" ? Promise.resolve(null) : getAssetCategoryById(id!),
        ]);
        if (cancelled) return;
        const loadedAccounts = Array.isArray(accountResult.data) ? accountResult.data : [];
        setAccounts(loadedAccounts);
        if (mode === "create") {
          setFormData(emptyCategory(loadedAccounts));
        } else {
          if (!record) throw new Error("This asset category could not be loaded. Return to the list or refresh to try again.");
          setFormData({
            code: record.code, name: record.name, description: record.description || "",
            depreciationMethod: record.depreciationMethod, usefulLifeYears: Number(record.usefulLifeYears || 5),
            salvagePercent: Number(record.salvagePercent || 0), active: record.active !== false,
            assetAccountId: record.assetAccountId || "", accumulatedDepAccountId: record.accumulatedDepAccountId || "",
            depExpenseAccountId: record.depExpenseAccountId || "",
          });
        }
        setReady(true);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Unable to load the asset category.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id, mode]);

  const update = <K extends keyof CategoryFormData>(key: K, value: CategoryFormData[K]) => {
    if (!isView && !saving) setFormData((previous) => ({ ...previous, [key]: value }));
  };
  const accountOptions = (selectedId: string | number): SearchableSelectOption[] => {
    const options: SearchableSelectOption[] = accounts.map((account) => ({ value: String(account.id), label: account.code + " - " + account.name }));
    if (selectedId && !options.some((option) => String(option.value) === String(selectedId))) {
      options.push({ value: String(selectedId), label: "Account #" + selectedId });
    }
    return options;
  };
  const accountLabel = (selectedId: string | number, fallback: string) => {
    if (!selectedId) return fallback;
    const account = accounts.find((item) => String(item.id) === String(selectedId));
    return account ? account.code + " - " + account.name : "Account #" + selectedId;
  };
  const handleSubmit = async () => {
    if (isView || !ready || loading || saveLock.current || (mode === "edit" && !id)) return;
    if (!formData.name.trim()) { setErrorMessage("Enter an asset category name."); return; }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveAssetCategory({
        ...formData,
        assetAccountId: formData.assetAccountId ? Number(formData.assetAccountId) : null,
        accumulatedDepAccountId: formData.accumulatedDepAccountId ? Number(formData.accumulatedDepAccountId) : null,
        depExpenseAccountId: formData.depExpenseAccountId ? Number(formData.depExpenseAccountId) : null,
      }, mode === "edit" ? id! : undefined);
      router.push("/asset-management/categories");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save the asset category.");
      saveLock.current = false;
      setSaving(false);
    }
  };
  const disabled = isView || saving || !ready;
  const title = isView ? "View Asset Category" : mode === "edit" ? "Edit Asset Category" : "Create Asset Category";

  return (
    <AssetFormLayout title={title} subtitle="Fixed Asset Management · Categories" backHref="/asset-management/categories" mode={mode} icon={Layers} loading={loading} loadingLabel="Loading asset category..." saving={saving} submitDisabled={!ready} errorMessage={errorMessage} onSubmit={handleSubmit}
      actions={isView && ready && id ? <Link href={"/asset-management/categories/" + encodeURIComponent(id)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-slate-50"><Pencil size={14} />Edit</Link> : undefined}
      aside={ready ? <><AssetSummary title="Depreciation Defaults" rows={[{ label: "Status", value: <AssetStatusBadge status={formData.active ? "ACTIVE" : "INACTIVE"} /> }, { label: "Method", value: formatAssetStatus(formData.depreciationMethod) }, { label: "Useful life", value: formData.usefulLifeYears + " years" }, { label: "Salvage", value: formData.salvagePercent + "%" }]} /><AssetSummary title="Finance Accounts" rows={[{ label: "Asset cost", value: accountLabel(formData.assetAccountId, "1510 - PPE (Default)") }, { label: "Accumulated depreciation", value: accountLabel(formData.accumulatedDepAccountId, "1520 - Accum. Dep. (Default)") }, { label: "Depreciation expense", value: accountLabel(formData.depExpenseAccountId, "5030 - Dep. Expense (Default)") }]} /></> : undefined}>
      {!ready ? <p className="py-10 text-center text-sm text-slate-500">Select an available category from the list to continue.</p> : <>
        <AssetFormSection title="Category Information" description="Identify the category and maintain its availability for asset registration.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="asset-category-code" label="Code" hint="Leave blank to generate a code when saved."><input id="asset-category-code" className={assetInputClassName} value={formData.code} onChange={(event) => update("code", event.target.value)} placeholder="Auto-generated if empty" /></AssetField>
            <AssetField htmlFor="asset-category-name" label="Category Name" required><input id="asset-category-name" className={assetInputClassName} required value={formData.name} onChange={(event) => update("name", event.target.value)} placeholder="e.g. IT Equipment, Vehicles" /></AssetField>
            <AssetField htmlFor="asset-category-description" label="Description" className="md:col-span-2"><textarea id="asset-category-description" className={assetInputClassName} rows={3} value={formData.description} onChange={(event) => update("description", event.target.value)} placeholder="Describe the assets included in this category" /></AssetField>
            <label htmlFor="asset-category-active" className="flex items-center gap-3 text-sm font-medium text-slate-700"><input id="asset-category-active" type="checkbox" checked={formData.active} onChange={(event) => update("active", event.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />Active category</label>
          </div>
        </AssetFormSection>
        <AssetFormSection title="Depreciation Rules" description="These defaults are applied when an asset is assigned to this category.">
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="asset-category-method" label="Depreciation Method"><select id="asset-category-method" className={assetInputClassName} value={formData.depreciationMethod} onChange={(event) => update("depreciationMethod", event.target.value as DepreciationMethod)}><option value="STRAIGHT_LINE">Straight Line</option><option value="DECLINING_BALANCE">Declining Balance</option><option value="NO_DEPRECIATION">No Depreciation</option></select></AssetField>
            <AssetField htmlFor="asset-category-life" label="Useful Life (Years)"><input id="asset-category-life" className={assetInputClassName} type="number" min="1" value={formData.usefulLifeYears} onChange={(event) => update("usefulLifeYears", Number(event.target.value))} /></AssetField>
            <AssetField htmlFor="asset-category-salvage" label="Salvage (%)"><input id="asset-category-salvage" className={assetInputClassName} type="number" min="0" max="100" step="0.01" value={formData.salvagePercent} onChange={(event) => update("salvagePercent", Number(event.target.value))} /></AssetField>
          </div>
        </AssetFormSection>
        <AssetFormSection title="Finance GL Accounts" description="Select the accounts used for asset cost, accumulated depreciation, and depreciation expense.">
          {accountWarning && <p role="status" className="mb-5 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-xs text-amber-800">{accountWarning}</p>}
          <div className={assetFieldGridClassName}>
            <AssetField htmlFor="asset-category-cost-account" label="Asset Cost GL Account"><SearchableSelect id="asset-category-cost-account" className={assetInputClassName} disabled={disabled} value={String(formData.assetAccountId)} options={accountOptions(formData.assetAccountId)} placeholder="Default (1510 - PPE)" onChange={(event) => update("assetAccountId", event.target.value)} /></AssetField>
            <AssetField htmlFor="asset-category-accum-account" label="Accum. Dep. GL Account"><SearchableSelect id="asset-category-accum-account" className={assetInputClassName} disabled={disabled} value={String(formData.accumulatedDepAccountId)} options={accountOptions(formData.accumulatedDepAccountId)} placeholder="Default (1520 - Accum. Dep.)" onChange={(event) => update("accumulatedDepAccountId", event.target.value)} /></AssetField>
            <AssetField htmlFor="asset-category-expense-account" label="Dep. Expense GL Account"><SearchableSelect id="asset-category-expense-account" className={assetInputClassName} disabled={disabled} value={String(formData.depExpenseAccountId)} options={accountOptions(formData.depExpenseAccountId)} placeholder="Default (5030 - Dep. Expense)" onChange={(event) => update("depExpenseAccountId", event.target.value)} /></AssetField>
          </div>
        </AssetFormSection>
      </>}
    </AssetFormLayout>
  );
}
