"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronDown, Save, Undo2 } from "lucide-react";
import type { ProvidentFundFormData } from "@/types/hr/provident-fund";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { buildProvidentFundPayload, createProvidentFund, emptyProvidentFundFormData, getProvidentFundById, updateProvidentFund } from "@/services/hr/provident-fund-service";

type ProvidentFundFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function ProvidentFundForm({ mode = "create", id = null }: ProvidentFundFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const [formData, setFormData] = useState<ProvidentFundFormData>({ ...emptyProvidentFundFormData });
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupError, setLookupError] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Provident Fund";
    if (isEditMode) return "Edit Provident Fund";
    return "Create New Provident Fund";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadRecord() {
      if (!isEditMode && !isViewMode) {
        setLoading(false);
        return;
      }
      if (!id) {
        setErrorMessage("Provident fund ID is required.");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await getProvidentFundById(id);
        if (!cancelled) setFormData(data);
      } catch (error) {
        if (!cancelled) setErrorMessage(error instanceof Error ? error.message : "Failed to load provident fund.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadRecord();
    return () => { cancelled = true; };
  }, [id, isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;
    async function loadEmployees() {
      try {
        const options = await fetchEmployeeOptions();
        if (!cancelled) setEmployeeOptions(options);
      } catch (error) {
        if (!cancelled) setLookupError(error instanceof Error ? error.message : "Failed to load employees.");
      }
    }
    void loadEmployees();
    return () => { cancelled = true; };
  }, []);

  const resolvedEmployeeOptions = useMemo(
    () =>
      !formData.employeeId || employeeOptions.some((option) => option.value === formData.employeeId)
        ? employeeOptions
        : [{ value: formData.employeeId, label: `Employee #${formData.employeeId}`, meta: "Saved backend relation" }, ...employeeOptions],
    [employeeOptions, formData.employeeId],
  );

  const totalContribution =
    (Number(formData.employeeContribution) || 0) +
    (Number(formData.employerContribution) || 0);

  const updateForm = <K extends keyof ProvidentFundFormData>(key: K, value: ProvidentFundFormData[K]) =>
    setFormData((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isViewMode) {
      router.back();
      return;
    }
    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildProvidentFundPayload(formData);
      if (isEditMode) {
        if (!id) throw new Error("Provident fund ID is required.");
        await updateProvidentFund(id, payload);
      } else {
        await createProvidentFund(payload);
      }
      router.push("/hr/providentfund");
      router.refresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to save provident fund.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-white p-10"><div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading provident fund...</div></div>;

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Provident Fund</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 hover:cursor-pointer">
            <Undo2 size={16} />{isViewMode ? "Back" : "Discard"}
          </button>
          {!isViewMode && (
            <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700 disabled:opacity-70 hover:cursor-pointer">
              <Save size={16} />{saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {(errorMessage || lookupError) && <div className="mb-6 space-y-2">
        {errorMessage && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}
        {lookupError && <div className="rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-700">Employee lookup: {lookupError}</div>}
      </div>}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue"><Banknote size={18} /></div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Provident Fund Information</h3>
                <p className="text-xs text-slate-500">Set employee and employer contribution values.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Employee *</label>
                <SelectField disabled={isViewMode || saving} required value={formData.employeeId} onChange={(value) => updateForm("employeeId", value)} searchable options={resolvedEmployeeOptions} placeholder="Select Employee" />
              </div>
              <div>
                <label className={labelClasses}>Employee Contribution *</label>
                <input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.employeeContribution} onChange={(event) => updateForm("employeeContribution", event.target.value)} />
              </div>
              <div>
                <label className={labelClasses}>Employer Contribution *</label>
                <input type="number" min="0" step="0.01" disabled={isViewMode || saving} required className={inputClasses} value={formData.employerContribution} onChange={(event) => updateForm("employerContribution", event.target.value)} />
              </div>
            </div>
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center gap-2"><Banknote size={18} className="text-accent-blue" /><h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Provident Fund Setup</h3></div>
            <p className="text-xs leading-relaxed text-slate-500">Employee is loaded from the real Employee API.</p>
            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Contribution Preview</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{totalContribution}</p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({ disabled, required, value, onChange, options, placeholder, searchable,
}: {
  disabled?: boolean;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: HrSelectOption[];
  placeholder: string;
  searchable?: boolean;
}) {
  return <div className="relative">
    {searchable ? (
      <SearchableSelect disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}
      </SearchableSelect>
    ) : (
      <select disabled={disabled} required={required} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClasses} appearance-none pr-10`}>
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}{option.meta ? ` — ${option.meta}` : ""}</option>)}
      </select>
    )}
    <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
  </div>;
}
