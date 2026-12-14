import { api } from "@/utils/api.service";
import type {
  AppointmentStatus,
  BedStatus,
  HmsAdmissionRecord,
  HmsAllergyRecord,
  HmsAppointmentRecord,
  HmsBedRecord,
  HmsBillItemRecord,
  HmsBillingReconciliation,
  HmsBillRecord,
  HmsClinicalAddendumRecord,
  HmsClinicalAuditLogRecord,
  HmsClinicalRosterRecord,
  HmsClinicianRecord,
  HmsDispenseRecord,
  HmsEncounterRecord,
  HmsFormularyItemRecord,
  HmsLabOrderRecord,
  HmsOperationalOverview,
  HmsPatientEmrPayload,
  HmsPatientPortalPayload,
  HmsPatientRecord,
  HmsPaymentRecord,
  HmsPharmacyAlerts,
  HmsPrescriptionRecord,
  HmsRadiologyOrderRecord,
  HmsServicePriceRecord,
  HmsWardRecord,
} from "@/types/hospital/hospital";

const BASE = "/api/v1/hospital";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.content)) return rec.content as T[];
    if (Array.isArray(rec.data)) return rec.data as T[];
  }
  return [];
}

// --- Patients & Allergies ---
export async function fetchPatients(duplicatesOnly = false): Promise<HmsPatientRecord[]> {
  const res = await api.get(`${BASE}/patients`, {
    params: duplicatesOnly ? { duplicatesOnly: true } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load patients");
  return ensureList<HmsPatientRecord>(res.data);
}

export async function checkPatientDuplicates(payload: {
  nationalId?: string;
  birthRegNo?: string;
  phone?: string;
  fullName?: string;
  dateOfBirth?: string;
}): Promise<HmsPatientRecord[]> {
  const res = await api.post(`${BASE}/patients/check-duplicates`, payload, { silent: true });
  if (!res.success) return [];
  return ensureList<HmsPatientRecord>(res.data);
}

export async function registerPatient(payload: Partial<HmsPatientRecord>): Promise<HmsPatientRecord> {
  const res = await api.post(`${BASE}/patients`, payload);
  if (!res.success) throw new Error(res.message || "Failed to register patient");
  return res.data as HmsPatientRecord;
}

export async function resolvePatientDuplicate(id: number, notes: string): Promise<HmsPatientRecord> {
  const res = await api.post(`${BASE}/patients/${id}/resolve-duplicate`, { notes });
  if (!res.success) throw new Error(res.message || "Failed to resolve duplicate");
  return res.data as HmsPatientRecord;
}

export async function fetchPatientAllergies(patientId: number): Promise<HmsAllergyRecord[]> {
  const res = await api.get(`${BASE}/patients/${patientId}/allergies`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load allergies");
  return ensureList<HmsAllergyRecord>(res.data);
}

export async function addPatientAllergy(
  patientId: number,
  payload: Partial<HmsAllergyRecord>
): Promise<HmsAllergyRecord> {
  const res = await api.post(`${BASE}/patients/${patientId}/allergies`, payload);
  if (!res.success) throw new Error(res.message || "Failed to add allergy");
  return res.data as HmsAllergyRecord;
}

export async function removePatientAllergy(allergyId: number): Promise<void> {
  const res = await api.delete(`${BASE}/allergies/${allergyId}`);
  if (!res.success) throw new Error(res.message || "Failed to remove allergy");
}

// --- Clinicians & Appointments ---
export async function fetchClinicians(): Promise<HmsClinicianRecord[]> {
  const res = await api.get(`${BASE}/clinicians`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load clinicians");
  return ensureList<HmsClinicianRecord>(res.data);
}

export async function saveClinician(payload: Partial<HmsClinicianRecord>): Promise<HmsClinicianRecord> {
  const res = await api.post(`${BASE}/clinicians`, payload);
  if (!res.success) throw new Error(res.message || "Failed to save clinician");
  return res.data as HmsClinicianRecord;
}

export async function fetchAppointments(params?: {
  date?: string;
  patientId?: number;
}): Promise<HmsAppointmentRecord[]> {
  const res = await api.get(`${BASE}/appointments`, {
    params: {
      ...(params?.date ? { date: params.date } : {}),
      ...(params?.patientId ? { patientId: params.patientId } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load appointments");
  return ensureList<HmsAppointmentRecord>(res.data);
}

export async function bookAppointment(payload: Partial<HmsAppointmentRecord>): Promise<{
  booked: boolean;
  slotConflict: boolean;
  message?: string;
  appointment?: HmsAppointmentRecord;
}> {
  const res = await api.post(`${BASE}/appointments`, payload, { silent: true });
  if (res.status === 409 && res.error && typeof res.error === "object") {
    return res.error as { booked: boolean; slotConflict: boolean; message?: string };
  }
  if (!res.success) throw new Error(res.message || "Booking failed");
  return res.data as { booked: boolean; slotConflict: boolean; appointment?: HmsAppointmentRecord };
}

export async function updateAppointmentStatus(
  id: number,
  payload: { status?: AppointmentStatus; queueStatus?: string }
): Promise<HmsAppointmentRecord> {
  const res = await api.put(`${BASE}/appointments/${id}/status`, payload);
  if (!res.success) throw new Error(res.message || "Failed to update appointment");
  return res.data as HmsAppointmentRecord;
}

// --- Encounters, Addenda, Prescriptions & EMR ---
export async function fetchEncounters(patientId?: number): Promise<HmsEncounterRecord[]> {
  const res = await api.get(`${BASE}/encounters`, {
    params: patientId ? { patientId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load encounters");
  return ensureList<HmsEncounterRecord>(res.data);
}

export async function saveEncounter(payload: Partial<HmsEncounterRecord>, id?: number): Promise<HmsEncounterRecord> {
  const res = id
    ? await api.put(`${BASE}/encounters/${id}`, payload)
    : await api.post(`${BASE}/encounters`, payload);
  if (!res.success) throw new Error(res.message || "Failed to save encounter");
  return res.data as HmsEncounterRecord;
}

export async function signEncounter(id: number): Promise<HmsEncounterRecord> {
  const res = await api.post(`${BASE}/encounters/${id}/sign`, {});
  if (!res.success) throw new Error(res.message || "Failed to sign encounter");
  return res.data as HmsEncounterRecord;
}

export async function addClinicalAddendum(
  encounterId: number,
  payload: { reason: string; addendumText: string }
): Promise<HmsClinicalAddendumRecord> {
  const res = await api.post(`${BASE}/encounters/${encounterId}/addenda`, payload);
  if (!res.success) throw new Error(res.message || "Failed to add addendum");
  return res.data as HmsClinicalAddendumRecord;
}

export async function fetchPrescriptions(params?: {
  patientId?: number;
  encounterId?: number;
}): Promise<HmsPrescriptionRecord[]> {
  const res = await api.get(`${BASE}/prescriptions`, {
    params: {
      ...(params?.patientId ? { patientId: params.patientId } : {}),
      ...(params?.encounterId ? { encounterId: params.encounterId } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load prescriptions");
  return ensureList<HmsPrescriptionRecord>(res.data);
}

export async function createPrescription(payload: Partial<HmsPrescriptionRecord>): Promise<HmsPrescriptionRecord> {
  const res = await api.post(`${BASE}/prescriptions`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create prescription");
  return res.data as HmsPrescriptionRecord;
}

export async function fetchPatientEmr(patientId: number, purpose = "CLINICAL_CARE"): Promise<HmsPatientEmrPayload> {
  const res = await api.get(`${BASE}/emr/${patientId}`, {
    params: { purpose },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load patient EMR");
  return res.data as HmsPatientEmrPayload;
}

// --- Break-Glass & Clinical Audit ---
export async function requestBreakGlass(patientId: number, reason: string): Promise<Record<string, unknown>> {
  const res = await api.post(`${BASE}/patients/${patientId}/break-glass`, { reason });
  if (!res.success) throw new Error(res.message || "Failed to grant break-glass access");
  return res.data as Record<string, unknown>;
}

export async function fetchClinicalAuditLogs(breakGlassOnly = false): Promise<HmsClinicalAuditLogRecord[]> {
  const res = await api.get(`${BASE}/audit`, {
    params: breakGlassOnly ? { breakGlassOnly: true } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load clinical audit logs");
  return ensureList<HmsClinicalAuditLogRecord>(res.data);
}

export async function reviewClinicalAuditLog(
  id: number,
  payload: { reviewStatus: string; reviewNotes: string }
): Promise<HmsClinicalAuditLogRecord> {
  const res = await api.post(`${BASE}/audit/${id}/review`, payload);
  if (!res.success) throw new Error(res.message || "Failed to review audit log");
  return res.data as HmsClinicalAuditLogRecord;
}

// --- Phase 2B: IPD, Wards & Beds ---
export async function fetchWards(): Promise<HmsWardRecord[]> {
  const res = await api.get(`${BASE}/ipd/wards`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load wards");
  return ensureList<HmsWardRecord>(res.data);
}

export async function createWard(payload: Partial<HmsWardRecord>): Promise<HmsWardRecord> {
  const res = await api.post(`${BASE}/ipd/wards`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create ward");
  return res.data as HmsWardRecord;
}

export async function fetchBeds(wardId?: number): Promise<HmsBedRecord[]> {
  const res = await api.get(`${BASE}/ipd/beds`, {
    params: wardId ? { wardId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load beds");
  return ensureList<HmsBedRecord>(res.data);
}

export async function createBed(payload: Partial<HmsBedRecord>): Promise<HmsBedRecord> {
  const res = await api.post(`${BASE}/ipd/beds`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create bed");
  return res.data as HmsBedRecord;
}

export async function updateBedStatus(id: number, status: BedStatus, notes?: string): Promise<HmsBedRecord> {
  const res = await api.patch(`${BASE}/ipd/beds/${id}/status`, { status, notes });
  if (!res.success) throw new Error(res.message || "Failed to update bed status");
  return res.data as HmsBedRecord;
}

export async function fetchAdmissions(activeOnly = false): Promise<HmsAdmissionRecord[]> {
  const res = await api.get(`${BASE}/ipd/admissions`, {
    params: activeOnly ? { activeOnly: true } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load admissions");
  return ensureList<HmsAdmissionRecord>(res.data);
}

export async function admitPatient(payload: Partial<HmsAdmissionRecord>): Promise<HmsAdmissionRecord> {
  const res = await api.post(`${BASE}/ipd/admissions`, payload);
  if (!res.success) throw new Error(res.message || "Failed to admit patient");
  return res.data as HmsAdmissionRecord;
}

export async function transferBed(
  admissionId: number,
  targetBedId: number,
  reason?: string
): Promise<HmsAdmissionRecord> {
  const res = await api.post(`${BASE}/ipd/admissions/${admissionId}/transfer`, { targetBedId, reason });
  if (!res.success) throw new Error(res.message || "Failed to transfer bed");
  return res.data as HmsAdmissionRecord;
}

export async function dischargePatient(
  admissionId: number,
  payload: { dischargeDiagnosis: string; dischargeSummary: string; dischargeMedications?: string }
): Promise<HmsAdmissionRecord> {
  const res = await api.post(`${BASE}/ipd/admissions/${admissionId}/discharge`, payload);
  if (!res.success) throw new Error(res.message || "Failed to discharge patient");
  return res.data as HmsAdmissionRecord;
}

// --- Phase 2B: Laboratory LIS & Radiology ---
export async function fetchLabOrders(patientId?: number): Promise<HmsLabOrderRecord[]> {
  const res = await api.get(`${BASE}/lab/orders`, {
    params: patientId ? { patientId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load lab orders");
  return ensureList<HmsLabOrderRecord>(res.data);
}

export async function createLabOrder(payload: Partial<HmsLabOrderRecord>): Promise<HmsLabOrderRecord> {
  const res = await api.post(`${BASE}/lab/orders`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create lab order");
  return res.data as HmsLabOrderRecord;
}

export async function collectLabSample(orderId: number, sampleBarcode?: string): Promise<HmsLabOrderRecord> {
  const res = await api.post(`${BASE}/lab/orders/${orderId}/collect-sample`, { sampleBarcode });
  if (!res.success) throw new Error(res.message || "Failed to collect sample");
  return res.data as HmsLabOrderRecord;
}

export async function enterLabResult(
  orderId: number,
  payload: {
    resultValue: string;
    unit?: string;
    referenceRange?: string;
    abnormalFlag?: boolean;
    resultNotes?: string;
  }
): Promise<HmsLabOrderRecord> {
  const res = await api.post(`${BASE}/lab/orders/${orderId}/result`, payload);
  if (!res.success) throw new Error(res.message || "Failed to enter lab result");
  return res.data as HmsLabOrderRecord;
}

export async function validateLabOrder(orderId: number, release = true): Promise<HmsLabOrderRecord> {
  const res = await api.post(`${BASE}/lab/orders/${orderId}/validate`, {}, { params: { release } });
  if (!res.success) throw new Error(res.message || "Failed to validate lab result");
  return res.data as HmsLabOrderRecord;
}

export async function fetchRadiologyOrders(patientId?: number): Promise<HmsRadiologyOrderRecord[]> {
  const res = await api.get(`${BASE}/radiology/orders`, {
    params: patientId ? { patientId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load radiology orders");
  return ensureList<HmsRadiologyOrderRecord>(res.data);
}

export async function createRadiologyOrder(
  payload: Partial<HmsRadiologyOrderRecord>
): Promise<HmsRadiologyOrderRecord> {
  const res = await api.post(`${BASE}/radiology/orders`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create radiology order");
  return res.data as HmsRadiologyOrderRecord;
}

export async function saveRadiologyReport(
  orderId: number,
  payload: { findings: string; impression: string; attachmentDocumentId?: number | null; release?: boolean }
): Promise<HmsRadiologyOrderRecord> {
  const res = await api.post(`${BASE}/radiology/orders/${orderId}/report`, payload);
  if (!res.success) throw new Error(res.message || "Failed to save radiology report");
  return res.data as HmsRadiologyOrderRecord;
}

// --- Phase 2B: Pharmacy Formulary & FEFO Dispensing ---
export async function fetchFormulary(): Promise<HmsFormularyItemRecord[]> {
  const res = await api.get(`${BASE}/pharmacy/formulary`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load formulary");
  return ensureList<HmsFormularyItemRecord>(res.data);
}

export async function createFormularyItem(
  payload: Partial<HmsFormularyItemRecord>
): Promise<HmsFormularyItemRecord> {
  const res = await api.post(`${BASE}/pharmacy/formulary`, payload);
  if (!res.success) throw new Error(res.message || "Failed to save formulary item");
  return res.data as HmsFormularyItemRecord;
}

export async function fetchPharmacyAlerts(): Promise<HmsPharmacyAlerts> {
  const res = await api.get(`${BASE}/pharmacy/alerts`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load pharmacy alerts");
  return res.data as HmsPharmacyAlerts;
}

export async function fetchDispenses(patientId?: number): Promise<HmsDispenseRecord[]> {
  const res = await api.get(`${BASE}/pharmacy/dispenses`, {
    params: patientId ? { patientId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load dispense history");
  return ensureList<HmsDispenseRecord>(res.data);
}

export async function dispenseMedicine(
  payload: {
    prescriptionId?: number | null;
    patientId?: number | null;
    formularyItemId: number;
    quantity: number;
    batchId?: number | null;
    locationId?: number | null;
  },
  idempotencyKey?: string
): Promise<HmsDispenseRecord> {
  const res = await api.post(`${BASE}/pharmacy/dispense`, payload, {
    idempotencyKey: idempotencyKey || `hms-disp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to dispense medicine");
  return res.data as HmsDispenseRecord;
}

// --- Phase 2B: Hospital Billing, Deposits, Refunds & ERP Reconciliation ---
export async function fetchServicePrices(): Promise<HmsServicePriceRecord[]> {
  const res = await api.get(`${BASE}/billing/services`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load service catalog");
  return ensureList<HmsServicePriceRecord>(res.data);
}

export async function createServicePrice(
  payload: Partial<HmsServicePriceRecord>
): Promise<HmsServicePriceRecord> {
  const res = await api.post(`${BASE}/billing/services`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create service price");
  return res.data as HmsServicePriceRecord;
}

export async function fetchHospitalBills(patientId?: number): Promise<HmsBillRecord[]> {
  const res = await api.get(`${BASE}/billing/bills`, {
    params: patientId ? { patientId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load hospital bills");
  return ensureList<HmsBillRecord>(res.data);
}

export async function createHospitalBill(payload: {
  patientId: number;
  billType: "OPD" | "IPD" | "DIAGNOSTIC" | "PHARMACY";
  discountAmount?: number;
  items: HmsBillItemRecord[];
}): Promise<{ bill: HmsBillRecord; items: HmsBillItemRecord[] }> {
  const res = await api.post(`${BASE}/billing/bills`, payload, {
    idempotencyKey: `hms-bill-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to create bill");
  return res.data as { bill: HmsBillRecord; items: HmsBillItemRecord[] };
}

export async function fetchHospitalPayments(billId?: number): Promise<HmsPaymentRecord[]> {
  const res = await api.get(`${BASE}/billing/payments`, {
    params: billId ? { billId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load payments");
  return ensureList<HmsPaymentRecord>(res.data);
}

export async function recordHospitalPayment(payload: {
  billId: number;
  paymentType: "PAYMENT" | "DEPOSIT" | "REFUND";
  paymentChannel: "CASH" | "CARD" | "BANK_TRANSFER" | "SSLCOMMERZ" | "BKASH" | "NAGAD";
  amount: number;
  gatewayReference?: string;
  remarks?: string;
  onlineInitiateOnly?: boolean;
}): Promise<HmsPaymentRecord> {
  const res = await api.post(`${BASE}/billing/payments`, payload, {
    idempotencyKey: `hms-pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  });
  if (!res.success) throw new Error(res.message || "Failed to record payment");
  return res.data as HmsPaymentRecord;
}

export async function confirmOnlineHospitalPayment(
  paymentId: number,
  gatewayReference?: string
): Promise<HmsPaymentRecord> {
  const res = await api.post(`${BASE}/billing/payments/${paymentId}/confirm`, { gatewayReference });
  if (!res.success) throw new Error(res.message || "Failed to confirm online payment");
  return res.data as HmsPaymentRecord;
}

export async function fetchHospitalBillingReconciliation(): Promise<HmsBillingReconciliation> {
  const res = await api.get(`${BASE}/billing/reconciliation`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load billing reconciliation");
  return res.data as HmsBillingReconciliation;
}

export async function retryHospitalBillingSync(): Promise<{ retriedBills: number; retriedPayments: number }> {
  const res = await api.post(`${BASE}/billing/reconciliation/retry`, {});
  if (!res.success) throw new Error(res.message || "Failed to retry ERP sync");
  return res.data as { retriedBills: number; retriedPayments: number };
}

// --- Phase 2B: Clinical Rosters, Reports & Patient Portal ---
export async function fetchClinicalRosters(fromDate?: string, toDate?: string): Promise<HmsClinicalRosterRecord[]> {
  const res = await api.get(`${BASE}/rosters`, {
    params: {
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
    },
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load clinical rosters");
  return ensureList<HmsClinicalRosterRecord>(res.data);
}

export async function createClinicalRoster(
  payload: Partial<HmsClinicalRosterRecord>
): Promise<HmsClinicalRosterRecord> {
  const res = await api.post(`${BASE}/rosters`, payload);
  if (!res.success) throw new Error(res.message || "Failed to schedule clinical roster");
  return res.data as HmsClinicalRosterRecord;
}

export async function updateClinicalRosterStatus(
  id: number,
  status: HmsClinicalRosterRecord["status"]
): Promise<HmsClinicalRosterRecord> {
  const res = await api.patch(`${BASE}/rosters/${id}/status`, { status });
  if (!res.success) throw new Error(res.message || "Failed to update roster status");
  return res.data as HmsClinicalRosterRecord;
}

export async function fetchHospitalOperationalOverview(): Promise<HmsOperationalOverview> {
  const res = await api.get(`${BASE}/reports/overview`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load hospital operational overview");
  return res.data as HmsOperationalOverview;
}

export async function fetchPatientPortalSummary(patientId: number): Promise<HmsPatientPortalPayload> {
  const res = await api.get(`${BASE}/portal/patient/${patientId}`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load patient portal");
  return res.data as HmsPatientPortalPayload;
}
