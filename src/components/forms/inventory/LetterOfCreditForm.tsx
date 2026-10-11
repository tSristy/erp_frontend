"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Save, Undo2 } from "lucide-react";
import type { InventoryFieldConfig } from "@/types/inventory/inventory";
import type { LetterOfCreditFormData } from "@/types/inventory/letter-of-credit";
import { buildLetterOfCreditPayload, createLetterOfCredit, emptyLetterOfCreditFormData, getLetterOfCreditById, letterOfCreditStatusOptions, updateLetterOfCredit, getPOsByLetterOfCredit } from "@/services/inventory/letter-of-credit-service";
import { fetchBankAccounts } from "@/services/finance/bank-account-service";
import type { InventorySelectOption } from "@/types/inventory/inventory";
import Link from "next/link";

type ManageMode = "create" | "edit" | "view";

type LetterOfCreditFormProps = { mode?: ManageMode; id?: string | null; };

const formSections: Array<{ title: string; description?: string; fields: InventoryFieldConfig[]; }> = [
  {
    title: "Letter of Credit Information",
    description: "Create and maintain import LC information.",
    fields: [
      { key: "lcNumber", label: "LC Number", type: "text", required: true, colSpan: "half" },
      { key: "lcDate", label: "LC Date", type: "date", colSpan: "half" },
      { key: "lcValue", label: "LC Value", type: "number", colSpan: "half" },
      { key: "currency", label: "Currency", type: "text", colSpan: "half" },
      { key: "exchangeRate", label: "Exchange Rate", type: "number", colSpan: "half" },
      { key: "issuingBank", label: "Issuing Bank", type: "select", options: [], colSpan: "half" },
      { key: "advisingBank", label: "Advising Bank", type: "text", colSpan: "half" },
      { key: "portOfLoading", label: "Port of Loading", type: "text", colSpan: "half" },
      { key: "portOfDischarge", label: "Port of Discharge", type: "text", colSpan: "half" },
      { key: "expiryDate", label: "Expiry Date", type: "date", colSpan: "half" },
      { key: "status", label: "Status", type: "select", options: letterOfCreditStatusOptions, colSpan: "half" },
      { key: "remarks", label: "Remarks", type: "textarea", colSpan: "full" },
    ],
  },
];

export default function LetterOfCreditForm({ mode = "create", id = null }: LetterOfCreditFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const pageTitle = useMemo(() => isViewMode ? "View Letter of Credit" : isEditMode ? "Edit Letter of Credit" : "Create New Letter of Credit", [isEditMode, isViewMode]);

  return <LetterOfCreditManageForm key={`${mode}:${id ?? "new"}`} id={id} pageTitle={pageTitle} isViewMode={isViewMode} isEditMode={isEditMode} />;
}

function LetterOfCreditManageForm({ id, pageTitle, isViewMode, isEditMode }: { id: string | null; pageTitle: string; isViewMode: boolean; isEditMode: boolean; }) {
  const router = useRouter();
  const [formData, setFormData] = useState<LetterOfCreditFormData>(emptyLetterOfCreditFormData);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [linkedPOs, setLinkedPOs] = useState<any[]>([]);
  const [bankOptions, setBankOptions] = useState<InventorySelectOption[]>([]);

  const dynamicFormSections = useMemo(() => {
    const sections = [...formSections];
    sections[0].fields = sections[0].fields.map(field => {
      if (field.key === "issuingBank") return { ...field, options: bankOptions };
      return field;
    });
    return sections;
  }, [bankOptions]);

  const utilizationTotal = useMemo(() => {
    return linkedPOs.reduce((sum, po) => sum + (Number(po.totalAmount) || 0), 0);
  }, [linkedPOs]);

  const lcValue = Number(formData.lcValue) || 0;
  const utilizationPercentage = lcValue > 0 ? Math.min(100, Math.round((utilizationTotal / lcValue) * 100)) : 0;

  useEffect(() => {
    let cancelled = false;
    async function loadLetterOfCredit() {
      if (!id || (!isEditMode && !isViewMode)) {
        setFormData(emptyLetterOfCreditFormData);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getLetterOfCreditById(id);
        if (!cancelled) {
          setFormData(record);
          if (isViewMode) {
            const pos = await getPOsByLetterOfCredit(id);
            setLinkedPOs(pos);
          }
        }
      } catch (error) {
        console.error("Failed to load letter of credit:", error);
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load letter of credit.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadLetterOfCredit();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadOptions() {
      try {
        const banks = await fetchBankAccounts();
        if (!cancelled) {
          setBankOptions(banks.data.map((b: any) => ({ value: String(b.id), label: b.accountName || b.bankName || String(b.id) })));
        }
      } catch (e) {
        console.error("Failed to load bank accounts", e);
      }
    }
    loadOptions();
    return () => { cancelled = true; };
  }, []);

  const updateForm = <K extends keyof LetterOfCreditFormData>(key: K, value: LetterOfCreditFormData[K]) => setFormData((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) { router.back(); return; }
    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildLetterOfCreditPayload(formData);
      if (isEditMode && id) {
        await updateLetterOfCredit(id, payload);
      } else {
        await createLetterOfCredit(payload);
      }
      router.push("/inventory/letter-of-credit");
      router.refresh();
    } catch (error) {
      console.error(isEditMode ? "Failed to update letter of credit:" : "Failed to create letter of credit:", error);
      setErrorMessage(error instanceof Error ? error.message : isEditMode ? "Failed to update letter of credit." : "Failed to create letter of credit.");
    } finally { setSaving(false); }
  };

  if (loading) return <div className="min-h-screen bg-white p-10 font-sans"><div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading letter of credit...</div></div></div>;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1><p className="text-xs font-medium text-slate-500">Inventory Management · Letter of Credit</p></div>
        <div className="flex items-center gap-3"><button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"><Undo2 size={16} />{isViewMode ? "Back" : "Discard"}</button>{!isViewMode && <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"><Save size={16} />{saving ? "Saving..." : isEditMode ? "Update" : "Save now"}</button>}</div>
      </div>
      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}
      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">{dynamicFormSections.map((section) => <InventoryFormSection key={section.title} title={section.title} description={section.description} fields={section.fields} formData={formData} disabled={isViewMode || saving} onChange={updateForm} />)}
        </div>
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2"><Package size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">LC Details</h3>
            </div>

            {isViewMode && (
              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Utilization</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">
                    {formData.currency} {utilizationTotal.toLocaleString()} / {lcValue.toLocaleString()}
                  </p>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full ${utilizationPercentage > 90 ? 'bg-red-500' : utilizationPercentage > 75 ? 'bg-amber-500' : 'bg-accent-blue'}`}
                      style={{ width: `${utilizationPercentage}%` }}
                    />
                  </div>
                  <p className="mt-1 text-right text-[10px] text-slate-500">{utilizationPercentage}% used</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {isViewMode && linkedPOs.length > 0 && (
        <div className="mx-auto mt-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Package size={18} /></div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Linked Purchase Orders</h3>
                <p className="text-xs text-slate-500">Orders placed under this letter of credit.</p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">PO No</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {linkedPOs.map(po => (
                    <tr key={po.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-3 font-medium text-accent-blue">
                        <Link href={`/inventory/purchaseorder/view/${po.id}`}>{po.poNo}</Link>
                      </td>
                      <td className="px-4 py-3">{po.poDate}</td>
                      <td className="px-4 py-3">{po.status}</td>
                      <td className="px-4 py-3 text-right font-medium">
                        {po.currency} {Number(po.totalAmount).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

function InventoryFormSection<T extends object>({ title, description, fields, formData, disabled, onChange }: { title: string; description?: string; fields: InventoryFieldConfig[]; formData: T; disabled: boolean; onChange: <K extends keyof T>(key: K, value: T[K]) => void; }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
        <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Package size={18} /></div>
        <div>
          <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
          {description && <p className="text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {fields.map((field) => (
          <InventoryField key={field.key} field={field} value={formData[field.key as keyof T]} disabled={disabled} onChange={(value) => onChange(field.key as keyof T, value as T[keyof T])} />
        ))}
      </div>
    </div>
  );
}

function InventoryField({ field, value, disabled, onChange }: { field: InventoryFieldConfig; value: unknown; disabled: boolean; onChange: (value: string | boolean) => void; }) {
  const inputClasses = "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const wrapperClass = field.colSpan === "full" ? "md:col-span-2" : "";

  return (
    <div className={wrapperClass}>
      <label className="mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500">{field.label}</label>
      {field.type === "select" ? (
        <div className="relative">
          {field.searchable ? (
            <SearchableSelect disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </SearchableSelect>
          ) : (
            <select disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={`${inputClasses} appearance-none pr-10`}>
              <option value="">Select {field.label}</option>
              {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` · ${option.meta}` : ""}</option>)}
            </select>
          )}
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        </div>
      ) : field.type === "textarea" ? (
        <textarea disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} rows={4} placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`} className={inputClasses} />
      ) : (
        <input type={field.type} disabled={disabled} required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder ?? `Enter ${field.label.toLowerCase()}`} className={inputClasses} />
      )}
    </div>
  );
}
