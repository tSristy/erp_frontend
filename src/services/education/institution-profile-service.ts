import { api } from "@/utils/api.service";
import {
  createDefaultProfile,
  type InstitutionProfileFormData,
  type InstitutionProfileRecord,
} from "@/types/education/institution-profile";

const BASE_PATH = "/api/v1/education/profiles";
const LOCAL_STORAGE_KEY = "nexerp_education_profile_v1";

function readCachedProfile(): InstitutionProfileRecord {
  if (typeof window === "undefined") {
    return createDefaultProfile("MEDICAL_COLLEGE");
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createDefaultProfile("MEDICAL_COLLEGE");
    const parsed = JSON.parse(raw) as Partial<InstitutionProfileRecord>;
    const base = createDefaultProfile(parsed.institutionType || "MEDICAL_COLLEGE");
    return {
      ...base,
      ...parsed,
      labels: { ...base.labels, ...(parsed.labels || {}) },
      features: { ...base.features, ...(parsed.features || {}) },
    };
  } catch {
    return createDefaultProfile("MEDICAL_COLLEGE");
  }
}

function writeCachedProfile(profile: InstitutionProfileRecord) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ProfileLoadResult {
  profile: InstitutionProfileRecord;
  source: "backend" | "local-fallback";
}

export async function fetchActiveInstitutionProfile(): Promise<ProfileLoadResult> {
  const result = await api.get(`${BASE_PATH}/active`, { silent: true });

  if (result.success && result.data && typeof result.data === "object") {
    const record = result.data as Partial<InstitutionProfileRecord>;
    const base = createDefaultProfile(record.institutionType || "MEDICAL_COLLEGE");
    const merged: InstitutionProfileRecord = {
      ...base,
      ...record,
      id: String(record.id ?? base.id),
      erpBranchId: record.erpBranchId ? String(record.erpBranchId) : "",
      erpCostCenterId: record.erpCostCenterId ? String(record.erpCostCenterId) : "",
      erpProfitCenterId: record.erpProfitCenterId ? String(record.erpProfitCenterId) : "",
      labels: { ...base.labels, ...(record.labels || {}) },
      features: { ...base.features, ...(record.features || {}) },
    };
    writeCachedProfile(merged);
    return { profile: merged, source: "backend" };
  }

  return {
    profile: readCachedProfile(),
    source: "local-fallback",
  };
}

function toNullableLong(value: string): number | null {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function saveInstitutionProfile(
  formData: InstitutionProfileFormData,
  existingId?: string
): Promise<ProfileLoadResult> {
  const isPersistedBackendId =
    Boolean(existingId) && existingId !== "default-pilot-profile";

  const payload = {
    ...formData,
    erpBranchId: toNullableLong(formData.erpBranchId),
    erpCostCenterId: toNullableLong(formData.erpCostCenterId),
    erpProfitCenterId: toNullableLong(formData.erpProfitCenterId),
  };

  const idempotencyKey = `edu-profile-save-${formData.code || "default"}-${Date.now()}`;

  const result = isPersistedBackendId
    ? await api.put(`${BASE_PATH}/${encodeURIComponent(existingId!)}`, payload, {
        idempotencyKey,
        silent: true,
      })
    : await api.post(BASE_PATH, payload, {
        idempotencyKey,
        silent: true,
      });

  if (result.success && result.data && typeof result.data === "object") {
    const record = result.data as Partial<InstitutionProfileRecord>;
    const base = createDefaultProfile(formData.institutionType);
    const saved: InstitutionProfileRecord = {
      ...base,
      ...formData,
      ...record,
      id: String(record.id ?? existingId ?? base.id),
      labels: { ...base.labels, ...formData.labels, ...(record.labels || {}) },
      features: { ...base.features, ...formData.features, ...(record.features || {}) },
      updatedAt: record.updatedAt || new Date().toISOString(),
    };
    writeCachedProfile(saved);
    return { profile: saved, source: "backend" };
  }

  // Graceful local fallback while Spring Boot /api/v1/education/profiles is being deployed
  const localSaved: InstitutionProfileRecord = {
    ...formData,
    id: existingId || "default-pilot-profile",
    updatedAt: new Date().toISOString(),
  };
  writeCachedProfile(localSaved);
  return { profile: localSaved, source: "local-fallback" };
}
