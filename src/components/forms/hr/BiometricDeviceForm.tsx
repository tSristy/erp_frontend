"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint, Save, Undo2 } from "lucide-react";
import type { BiometricDeviceFormData } from "@/types/hr/biometric-device";
import type { HrFormMode } from "@/types/hr/hr";
import {
  buildBiometricDevicePayload,
  createBiometricDevice,
  emptyBiometricDeviceFormData,
  getBiometricDeviceById,
  updateBiometricDevice,
} from "@/services/hr/biometric-device-service";

type BiometricDeviceFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

export default function BiometricDeviceForm({ mode = "create", id = null }: BiometricDeviceFormProps) {
  const router = useRouter();
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const [formData, setFormData] = useState<BiometricDeviceFormData>({ ...emptyBiometricDeviceFormData });
  const [loading, setLoading] = useState(isEditMode || isViewMode);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Biometric Device";
    if (isEditMode) return "Edit Biometric Device";
    return "Create New Biometric Device";
  }, [isEditMode, isViewMode]);

  useEffect(() => {
    let cancelled = false;

    async function loadBiometricDevice() {
      if (!isEditMode && !isViewMode) {
        setFormData({ ...emptyBiometricDeviceFormData });
        setLoading(false);
        return;
      }

      if (!id) {
        setErrorMessage("Biometric device ID is required to load this record.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setErrorMessage("");
        const record = await getBiometricDeviceById(id);
        if (!cancelled) setFormData(record);
      } catch (error) {
        console.error("Failed to load biometric device:", error);
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Failed to load biometric device.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadBiometricDevice();
    return () => {
      cancelled = true;
    };
  }, [id, isEditMode, isViewMode]);

  const updateForm = <K extends keyof BiometricDeviceFormData>(
    key: K,
    value: BiometricDeviceFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildBiometricDevicePayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Biometric device ID is required to update this record.");
        await updateBiometricDevice(id, payload);
      } else {
        await createBiometricDevice(payload);
      }

      router.push("/hr/biometricdevice");
      router.refresh();
    } catch (error) {
      console.error(
        isEditMode ? "Failed to update biometric device:" : "Failed to create biometric device:",
        error,
      );
      setErrorMessage(
        error instanceof Error
          ? error.message
          : isEditMode
            ? "Failed to update biometric device."
            : "Failed to create biometric device.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white p-10 font-sans">
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">Loading biometric device...</div>
        </div>
      </div>
    );
  }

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
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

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
                  disabled={isViewMode || saving}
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
                  disabled={isViewMode || saving}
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
                  disabled={isViewMode || saving}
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
                  min="1"
                  max="65535"
                  disabled={isViewMode || saving}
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

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="space-y-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mode</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{mode.toUpperCase()}</p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Record ID</span>
                <p className="mt-1 text-xs font-semibold text-slate-700">{id ?? "New"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
