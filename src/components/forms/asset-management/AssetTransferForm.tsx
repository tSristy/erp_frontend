"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, RefreshCw } from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  fetchAssetTransfers,
  fetchFixedAssets,
  saveAssetTransfer,
} from "@/services/asset-management/asset-management-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import type { AssetTransferRecord, FixedAssetRecord } from "@/types/asset-management/asset-management";
import AssetFormLayout, {
  AssetField,
  AssetFormSection,
  AssetStatusBadge,
  AssetSummary,
  assetFieldGridClassName,
  assetInputClassName,
} from "./AssetFormLayout";

type Option = { value: string; label: string; meta?: string };
type TransferFormData = {
  assetId: string;
  transferDate: string;
  toEmployeeId: string;
  toEmployeeName: string;
  toDepartmentId: string;
  toDepartmentName: string;
  toLocation: string;
  reason: string;
};

const emptyForm: TransferFormData = {
  assetId: "",
  transferDate: "",
  toEmployeeId: "",
  toEmployeeName: "",
  toDepartmentId: "",
  toDepartmentName: "",
  toLocation: "",
  reason: "",
};
const basePath = "/asset-management/transfers";

export default function AssetTransferForm({ mode = "create", id }: { mode?: "create" | "view"; id?: string }) {
  const router = useRouter();
  const isView = mode === "view";
  const [formData, setFormData] = useState<TransferFormData>(emptyForm);
  const [record, setRecord] = useState<AssetTransferRecord | null>(null);
  const [assets, setAssets] = useState<FixedAssetRecord[]>([]);
  const [employees, setEmployees] = useState<Option[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [branches, setBranches] = useState<Option[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupWarning, setLookupWarning] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const saveLock = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        if (isView) {
          if (!id) throw new Error("A transfer ID is required to view this record.");
          const records = await fetchAssetTransfers();
          if (cancelled) return;
          const savedRecord = records.find((item) => String(item.id) === String(id));
          if (!savedRecord) throw new Error("This transfer record could not be found. It may have been deleted or is unavailable in the current records.");
          setRecord(savedRecord);
          setFormData({
            assetId: String(savedRecord.assetId),
            transferDate: savedRecord.transferDate?.slice(0, 10) || "",
            toEmployeeId: savedRecord.toEmployeeId == null ? "" : String(savedRecord.toEmployeeId),
            toEmployeeName: savedRecord.toEmployeeName || "",
            toDepartmentId: savedRecord.toDepartmentId == null ? "" : String(savedRecord.toDepartmentId),
            toDepartmentName: savedRecord.toDepartmentName || "",
            toLocation: savedRecord.toLocation || "",
            reason: savedRecord.reason || "",
          });
        } else {
          const [assetResult, employeeResult, departmentResult, branchResult] = await Promise.allSettled([
            fetchFixedAssets(),
            fetchEmployeeOptions(),
            fetchDepartmentOptions(),
            fetchBranchOptions(),
          ]);
          if (cancelled) return;
          if (assetResult.status === "rejected") throw assetResult.reason;
          setAssets(assetResult.value.filter((asset) => asset.status === "ACTIVE"));
          setEmployees(employeeResult.status === "fulfilled" ? employeeResult.value.map((item) => ({ value: String(item.value), label: item.label, meta: item.meta })) : []);
          setDepartments(departmentResult.status === "fulfilled" ? departmentResult.value.map((item) => ({ value: String(item.value), label: item.label, meta: item.meta })) : []);
          setBranches(branchResult.status === "fulfilled" ? branchResult.value.map((item) => ({ value: String(item.value), label: item.label, meta: item.meta })) : []);
          const unavailable = [
            employeeResult.status === "rejected" ? "employees" : "",
            departmentResult.status === "rejected" ? "departments" : "",
            branchResult.status === "rejected" ? "branches" : "",
          ].filter(Boolean);
          if (unavailable.length) setLookupWarning(`Could not load ${unavailable.join(", ")}. Retry loading to see those assignment options.`);
          setFormData({ ...emptyForm, transferDate: new Date().toISOString().slice(0, 10) });
        }
        if (!cancelled) setReady(true);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Unable to load the transfer. Please try again.");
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
  // Saved transfers must display their original assignment, even if the asset has moved again.
  const fromEmployee = isView ? record?.fromEmployeeName || (record?.fromEmployeeId == null ? "" : `Employee #${record.fromEmployeeId}`) : selectedAsset?.assignedEmployeeName;
  const fromDepartment = isView ? record?.fromDepartmentName || (record?.fromDepartmentId == null ? "" : `Department #${record.fromDepartmentId}`) : selectedAsset?.departmentName;
  const fromLocation = isView ? record?.fromLocation : selectedAsset?.locationName;
  const toEmployeeLabel = formData.toEmployeeName || (isView && record?.toEmployeeId != null ? `Employee #${record.toEmployeeId}` : "Unassigned");
  const toDepartmentLabel = formData.toDepartmentName || (isView && record?.toDepartmentId != null ? `Department #${record.toDepartmentId}` : "—");
  const disabled = isView || saving || loading;

  function updateForm(values: Partial<TransferFormData>) {
    if (isView || saving || loading || !ready) return;
    setFormData((current) => ({ ...current, ...values }));
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isView || saving || loading || !ready || saveLock.current) return;
    if (!selectedAsset || selectedAsset.status !== "ACTIVE") {
      setErrorMessage("Select an active fixed asset to transfer.");
      return;
    }
    if (!formData.transferDate) {
      setErrorMessage("Enter the transfer date.");
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setErrorMessage("");
    try {
      await saveAssetTransfer({
        assetId: Number(formData.assetId),
        transferDate: formData.transferDate,
        toEmployeeId: formData.toEmployeeId ? Number(formData.toEmployeeId) : undefined,
        toEmployeeName: formData.toEmployeeName,
        toDepartmentId: formData.toDepartmentId ? Number(formData.toDepartmentId) : undefined,
        toDepartmentName: formData.toDepartmentName,
        toLocation: formData.toLocation,
        reason: formData.reason,
        status: "COMPLETED",
      });
      router.push(basePath);
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save the transfer. Please try again.");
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
    setLookupWarning("");
    setReloadKey((value) => value + 1);
  }

  return (
    <AssetFormLayout
      title={isView ? "View Asset Transfer" : "New Asset Transfer"}
      subtitle={isView ? "Review the recorded handover and destination assignment." : "Move an active asset to an employee, department, or branch."}
      backHref={basePath}
      mode={mode}
      icon={ArrowLeftRight}
      loading={loading}
      loadingLabel={isView ? "Loading asset transfer..." : "Loading assets and assignment options..."}
      saving={saving}
      submitDisabled={!ready || !selectedAsset}
      submitLabel="Confirm transfer"
      errorMessage={errorMessage}
      onSubmit={ready && !isView ? handleSave : undefined}
      actions={!loading && (!ready || lookupWarning) ? (
        <button type="button" disabled={saving} onClick={handleRetryLoading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 hover:bg-white disabled:opacity-50"><RefreshCw size={14} />Retry loading</button>
      ) : undefined}
      aside={ready ? (
        <AssetSummary title="Transfer summary" rows={[
          { label: "Status", value: <AssetStatusBadge status={isView ? record?.status || "" : "COMPLETED"} /> },
          ...(isView ? [{ label: "Transfer number", value: record?.transferNumber || "—" }] : []),
          { label: "Fixed asset", value: assetLabel },
          { label: "Transfer date", value: formData.transferDate || "—" },
          { label: "To employee", value: toEmployeeLabel },
          { label: "To department", value: toDepartmentLabel },
          { label: "To location", value: formData.toLocation || "—" },
        ]}>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">{isView ? "Assignment details reflect the saved transfer record." : "Confirming saves this handover as a completed transfer."}</p>
        </AssetSummary>
      ) : undefined}
    >
      {!ready ? (
        <AssetFormSection title={isView ? "Transfer unavailable" : "Transfer form unavailable"}>
          <p className="text-sm text-slate-500">{isView ? "Return to the transfer list or retry loading this record." : "Retry loading the asset options before creating a transfer."}</p>
        </AssetFormSection>
      ) : (
        <>
          {lookupWarning && <p role="status" className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">{lookupWarning}</p>}
          <AssetFormSection title="Transfer details" description="Choose the asset and the date of handover.">
            <div className={assetFieldGridClassName}>
              <AssetField label="Fixed asset" htmlFor="transfer-asset" required>
                {isView ? <input id="transfer-asset" disabled value={assetLabel} className={assetInputClassName} /> : (
                  <SearchableSelect id="transfer-asset" required disabled={disabled} value={formData.assetId} placeholder="Search active assets..." className={assetInputClassName}
                    options={assets.map((asset) => ({ value: String(asset.id), label: `${asset.assetCode} — ${asset.name}`, meta: asset.assignedEmployeeName || asset.locationName || "Unassigned" }))}
                    onChange={(event) => updateForm({ assetId: event.target.value })} />
                )}
                {!isView && assets.length === 0 && <p className="mt-2 text-xs text-amber-700">No active assets are available for transfer.</p>}
              </AssetField>
              <AssetField label="Transfer date" htmlFor="transfer-date" required>
                <input id="transfer-date" type="date" required disabled={disabled} value={formData.transferDate} onChange={(event) => updateForm({ transferDate: event.target.value })} className={assetInputClassName} />
              </AssetField>
            </div>
          </AssetFormSection>

          <AssetFormSection title={isView ? "Previous assignment" : "Current assignment"} description={isView ? "The assignment saved with this transfer." : "Assignment of the selected asset before this transfer."}>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <AssetField label="Employee" htmlFor="transfer-from-employee"><input id="transfer-from-employee" disabled value={fromEmployee || "Unassigned"} className={assetInputClassName} /></AssetField>
              <AssetField label="Department" htmlFor="transfer-from-department"><input id="transfer-from-department" disabled value={fromDepartment || "—"} className={assetInputClassName} /></AssetField>
              <AssetField label="Location / branch" htmlFor="transfer-from-location"><input id="transfer-from-location" disabled value={fromLocation || "—"} className={assetInputClassName} /></AssetField>
            </div>
          </AssetFormSection>

          <AssetFormSection title="Destination assignment" description="Employee, department, and location for the handover.">
            <div className={assetFieldGridClassName}>
              <AssetField label="Assign to employee" htmlFor="transfer-employee">
                {isView ? <input id="transfer-employee" disabled value={toEmployeeLabel} className={assetInputClassName} /> : (
                  <SearchableSelect id="transfer-employee" disabled={disabled} value={formData.toEmployeeId} options={employees} placeholder="Search employees..." className={assetInputClassName}
                    onChange={(event) => { const employee = employees.find((item) => item.value === event.target.value); updateForm({ toEmployeeId: event.target.value, toEmployeeName: employee?.label || "" }); }} />
                )}
              </AssetField>
              <AssetField label="Target department" htmlFor="transfer-department">
                {isView ? <input id="transfer-department" disabled value={toDepartmentLabel} className={assetInputClassName} /> : (
                  <SearchableSelect id="transfer-department" disabled={disabled} value={formData.toDepartmentId} options={departments} placeholder="Search departments..." className={assetInputClassName}
                    onChange={(event) => { const department = departments.find((item) => item.value === event.target.value); updateForm({ toDepartmentId: event.target.value, toDepartmentName: department?.label || "" }); }} />
                )}
              </AssetField>
              <AssetField label="Target location / branch" htmlFor="transfer-location" className="md:col-span-2">
                {isView ? <input id="transfer-location" disabled value={formData.toLocation || "—"} className={assetInputClassName} /> : (
                  <SearchableSelect id="transfer-location" disabled={disabled} value={formData.toLocation} options={branches.map((branch) => ({ value: branch.label, label: branch.label, meta: branch.meta }))} placeholder="Search branches..." className={assetInputClassName} onChange={(event) => updateForm({ toLocation: event.target.value })} />
                )}
              </AssetField>
              <AssetField label="Reason / handover notes" htmlFor="transfer-reason" className="md:col-span-2">
                <textarea id="transfer-reason" rows={3} disabled={disabled} value={formData.reason} onChange={(event) => updateForm({ reason: event.target.value })} placeholder="New employee onboarding / branch relocation" className={assetInputClassName} />
              </AssetField>
            </div>
          </AssetFormSection>
        </>
      )}
    </AssetFormLayout>
  );
}
