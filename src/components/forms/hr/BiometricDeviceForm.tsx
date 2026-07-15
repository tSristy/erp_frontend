"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, Save, Undo2 } from "lucide-react";
import type { BiometricDeviceFormData, HrFormMode } from "@/types/hr/hr";
import {
  emptyBiometricDeviceFormData,
  findBiometricDeviceFormData,
} from "@/services/hr/hr-service";

type BiometricDeviceFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

export default function BiometricDeviceForm({ mode = "create", id = null }: BiometricDeviceFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Biometric Device";
    if (isEditMode) return "Edit Biometric Device";
    return "Create New Biometric Device";
  }, [isEditMode, isViewMode]);

  const initialFormData = useMemo(
    () => (mode === "create" ? { ...emptyBiometricDeviceFormData } : findBiometricDeviceFormData(id)),
    [id, mode],
  );

  return (
    <BiometricDeviceManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
      initialFormData={initialFormData}
    />
  );
}

function BiometricDeviceManageForm({
  id,
  pageTitle,
  isViewMode,
  isEditMode,
  initialFormData,
}: {
  id: string | null;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
  initialFormData: BiometricDeviceFormData;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<BiometricDeviceFormData>(initialFormData);

  const updateForm = <K extends keyof BiometricDeviceFormData>(key: K, value: BiometricDeviceFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    console.log(isEditMode ? "Updating biometric device:" : "Creating biometric device:", { id, ...formData });
    router.push("/hr/biometricdevice");
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Biometric Device</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} />
              {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <Fingerprint size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Biometric Device Information</h3>
                <p className="text-xs text-slate-500">Set device code, name, IP address and port.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Device Code *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="BIO-DHK-01"
                  value={formData.deviceCode}
                  onChange={(event) => updateForm("deviceCode", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Device Name *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Head Office Entry Device"
                  value={formData.deviceName}
                  onChange={(event) => updateForm("deviceName", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>IP Address</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  className={inputClasses}
                  placeholder="192.168.10.25"
                  value={formData.ipAddress}
                  onChange={(event) => updateForm("ipAddress", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Port</label>
                <input
                  type="number"
                  disabled={isViewMode}
                  className={inputClasses}
                  placeholder="4370"
                  value={formData.port}
                  onChange={(event) => updateForm("port", event.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <Fingerprint size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Device Connectivity</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Biometric device setup stores the network information used for attendance punch synchronization.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}
