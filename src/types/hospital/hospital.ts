export interface HmsPatientRecord {
  id: number;
  patientCode: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  phone: string;
  email?: string;
  nationalId?: string;
  birthRegNo?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelation?: string;
  studentClinicPatient: boolean;
  portalConsentGranted: boolean;
  duplicateFlagged: boolean;
  duplicateNotes?: string;
  active: boolean;
}

export interface HmsAllergyRecord {
  id: number;
  patientId: number;
  allergen: string;
  allergyType: string;
  severity: "MILD" | "MODERATE" | "SEVERE" | "LIFE_THREATENING";
  reaction?: string;
  active: boolean;
}

export interface HmsClinicianRecord {
  id: number;
  erpEmployeeId: number;
  employeeName: string;
  erpDepartmentId?: number | null;
  hmsDepartmentCode?: string;
  departmentName?: string;
  clinicianRole: string;
  specialty?: string;
  bmdcRegNo?: string;
  roomNo?: string;
  consultationFee: number;
  slotDurationMinutes: number;
  active: boolean;
}

export type AppointmentStatus = "BOOKED" | "CHECKED_IN" | "COMPLETED" | "CANCELLED" | "RESCHEDULED";

export interface HmsAppointmentRecord {
  id: number;
  appointmentNo: string;
  patientId: number;
  clinicianId: number;
  appointmentDate: string;
  slotStartTime: string;
  slotEndTime: string;
  visitType: string;
  queueTokenNo?: number;
  queueStatus: string;
  status: AppointmentStatus;
  chiefComplaint?: string;
  remarks?: string;
}

export interface HmsEncounterRecord {
  id: number;
  encounterNo: string;
  patientId: number;
  clinicianId: number;
  appointmentId?: number | null;
  encounterType: string;
  visitAt: string;
  bpSystolic?: number | null;
  bpDiastolic?: number | null;
  heartRate?: number | null;
  temperatureC?: number | null;
  spo2Percent?: number | null;
  weightKg?: number | null;
  chiefComplaint?: string;
  clinicalNotes?: string;
  icdCode?: string;
  diagnosisText?: string;
  treatmentPlan?: string;
  attachmentDocumentIds?: string;
  signed: boolean;
  signedAt?: string;
}

export interface HmsClinicalAddendumRecord {
  id: number;
  encounterId: number;
  patientId: number;
  addendumReason: string;
  addendumText: string;
  authoredAt: string;
}

export interface HmsPrescriptionRecord {
  id: number;
  prescriptionNo: string;
  encounterId: number;
  patientId: number;
  clinicianId: number;
  erpProductId?: number | null;
  medicineName: string;
  dosage?: string;
  frequency?: string;
  durationDays: number;
  quantityPrescribed: number;
  quantityDispensed: number;
  instructions?: string;
  allergyWarningTriggered: boolean;
  allergyWarningNote?: string;
  status: "ACTIVE" | "PARTIALLY_DISPENSED" | "DISPENSED" | "CANCELLED";
}

export interface HmsClinicalAuditLogRecord {
  id: number;
  patientId: number;
  actorUserId?: number;
  actionType: string;
  resourceRef?: string;
  purpose?: string;
  reason?: string;
  breakGlass: boolean;
  reviewStatus: string;
  reviewNotes?: string;
  occurredAt: string;
}

export interface HmsPatientEmrPayload {
  patient: HmsPatientRecord;
  allergies: HmsAllergyRecord[];
  encounters: HmsEncounterRecord[];
  addenda: HmsClinicalAddendumRecord[];
  prescriptions: HmsPrescriptionRecord[];
  accessedViaBreakGlass: boolean;
  viewedAt: string;
}

// --- Phase 2B: IPD, Diagnostics, Pharmacy, Billing, Rosters, Portal & Reports ---

export interface HmsWardRecord {
  id: number;
  code: string;
  name: string;
  wardType: "GENERAL" | "SEMI_PRIVATE" | "PRIVATE" | "ICU" | "NICU" | "EMERGENCY" | "MATERNITY";
  departmentCode?: string;
  floor?: string;
  dailyCharge: number;
  erpBranchId?: number | null;
  erpCostCenterId?: number | null;
  active: boolean;
}

export type BedStatus = "AVAILABLE" | "OCCUPIED" | "CLEANING" | "MAINTENANCE";

export interface HmsBedRecord {
  id: number;
  wardId: number;
  bedCode: string;
  status: BedStatus;
  currentAdmissionId?: number | null;
  notes?: string;
}

export interface HmsAdmissionRecord {
  id: number;
  admissionNo: string;
  patientId: number;
  attendingClinicianId?: number | null;
  wardId: number;
  bedId: number;
  encounterId?: number | null;
  admittedAt: string;
  dischargedAt?: string | null;
  admissionReason?: string;
  status: "ADMITTED" | "DISCHARGED" | "CANCELLED";
  dischargeDiagnosis?: string;
  dischargeSummary?: string;
  dischargeMedications?: string;
  dischargedBy?: string;
}

export interface HmsLabOrderRecord {
  id: number;
  orderNo: string;
  patientId: number;
  encounterId?: number | null;
  orderingClinicianId?: number | null;
  testCode: string;
  testName: string;
  sampleType?: string;
  priority: "ROUTINE" | "URGENT" | "STAT";
  status: "ORDERED" | "SAMPLE_COLLECTED" | "RESULT_ENTERED" | "VALIDATED" | "RELEASED" | "CANCELLED";
  sampleBarcode?: string;
  sampleCollectedAt?: string;
  resultValue?: string;
  unit?: string;
  referenceRange?: string;
  abnormalFlag: boolean;
  resultNotes?: string;
  resultEnteredAt?: string;
  validatedBy?: string;
  validatedAt?: string;
  releasedAt?: string;
}

export interface HmsRadiologyOrderRecord {
  id: number;
  orderNo: string;
  patientId: number;
  encounterId?: number | null;
  orderingClinicianId?: number | null;
  modality: "XRAY" | "CT" | "MRI" | "ULTRASOUND" | "ECG" | "ECHO";
  studyName: string;
  bodyPart?: string;
  priority: "ROUTINE" | "URGENT" | "STAT";
  status: "ORDERED" | "SCHEDULED" | "PERFORMED" | "REPORTED" | "RELEASED" | "CANCELLED";
  findings?: string;
  impression?: string;
  attachmentDocumentId?: number | null;
  reportedBy?: string;
  reportedAt?: string;
  releasedAt?: string;
}

export interface HmsFormularyItemRecord {
  id: number;
  drugCode: string;
  genericName: string;
  brandName?: string;
  strength?: string;
  dosageForm: string;
  erpProductId?: number | null;
  erpWarehouseId?: number | null;
  erpLocationId?: number | null;
  unitPrice: number;
  controlledSubstance: boolean;
  reorderLevel: number;
  nearExpiryDays: number;
  active: boolean;
}

export interface HmsDispenseRecord {
  id: number;
  dispenseNo: string;
  prescriptionId?: number | null;
  patientId: number;
  formularyItemId: number;
  erpProductId?: number | null;
  erpWarehouseId?: number | null;
  erpLocationId?: number | null;
  erpBatchId?: number | null;
  batchNo?: string;
  expiryDate?: string;
  quantityDispensed: number;
  unitPrice: number;
  totalAmount: number;
  dispensedBy?: string;
  dispensedAt: string;
  erpStockStatus: string;
  erpStockError?: string;
}

export interface HmsPharmacyAlerts {
  formularyCount: number;
  lowStockCount: number;
  nearExpiryCount: number;
  expiredCount: number;
  lowStockAlerts: Array<{
    drugCode: string;
    genericName: string;
    availableQty: number;
    reorderLevel: number;
  }>;
  nearExpiryAlerts: Array<{
    drugCode: string;
    genericName: string;
    batchNo: string;
    expiryDate: string;
    quantity: number;
  }>;
  expiredAlerts: Array<{
    drugCode: string;
    genericName: string;
    batchNo: string;
    expiryDate: string;
    quantity: number;
  }>;
}

export interface HmsServicePriceRecord {
  id: number;
  serviceCode: string;
  serviceName: string;
  category: "OPD" | "IPD" | "LAB" | "RADIOLOGY" | "PHARMACY" | "PROCEDURE" | "MISC";
  unitPrice: number;
  erpReceivableAccountId?: number | null;
  erpRevenueAccountId?: number | null;
  erpCashAccountId?: number | null;
  erpBranchId?: number | null;
  erpCostCenterId?: number | null;
  erpProfitCenterId?: number | null;
  active: boolean;
}

export interface HmsBillRecord {
  id: number;
  billNo: string;
  patientId: number;
  encounterId?: number | null;
  admissionId?: number | null;
  billType: "OPD" | "IPD" | "DIAGNOSTIC" | "PHARMACY";
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  depositApplied: number;
  paidAmount: number;
  refundedAmount: number;
  status: "OPEN" | "PARTIAL" | "PAID" | "REFUNDED" | "CANCELLED";
  erpJournalNo?: string;
  erpSyncStatus: string;
  erpSyncError?: string;
}

export interface HmsBillItemRecord {
  id?: number;
  billId?: number;
  servicePriceId?: number | null;
  category?: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface HmsPaymentRecord {
  id: number;
  receiptNo: string;
  billId: number;
  patientId: number;
  paymentType: "PAYMENT" | "DEPOSIT" | "REFUND";
  paymentChannel: "CASH" | "CARD" | "BANK_TRANSFER" | "SSLCOMMERZ" | "BKASH" | "NAGAD";
  gatewayReference?: string;
  amount: number;
  status: "INITIATED" | "COMPLETED" | "FAILED" | "REVERSED";
  paidAt: string;
  remarks?: string;
  erpJournalNo?: string;
  erpSyncStatus: string;
  erpSyncError?: string;
}

export interface HmsBillingReconciliation {
  totalBillsCount: number;
  totalBilledAmount: number;
  erpSyncedBilledAmount: number;
  billingVariance: number;
  unsyncedBillCount: number;
  totalPaymentsCount: number;
  totalCollectedAmount: number;
  totalRefundedAmount: number;
  netCollectedAmount: number;
  erpSyncedNetCashAmount: number;
  cashVariance: number;
  unsyncedPaymentCount: number;
  reconciled: boolean;
  generatedAt: string;
}

export interface HmsClinicalRosterRecord {
  id: number;
  clinicianId: number;
  erpEmployeeId?: number | null;
  departmentCode?: string;
  wardId?: number | null;
  dutyDate: string;
  shiftName: "MORNING" | "EVENING" | "NIGHT" | "ON_CALL";
  startTime?: string;
  endTime?: string;
  onCall: boolean;
  status: "SCHEDULED" | "COMPLETED" | "LEAVE_CONFLICT" | "CANCELLED";
  notes?: string;
}

export interface HmsOperationalOverview {
  totalPatients: number;
  totalAppointments: number;
  todayAppointments: number;
  totalWards: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  cleaningBeds: number;
  bedOccupancyPercent: number;
  activeAdmissions: number;
  labPendingCount: number;
  labReleasedCount: number;
  radiologyPendingCount: number;
  radiologyReleasedCount: number;
  pharmacyAlerts: HmsPharmacyAlerts;
  billingReconciliation: HmsBillingReconciliation;
}

export interface HmsPatientPortalPayload {
  patient: HmsPatientRecord;
  appointments: HmsAppointmentRecord[];
  releasedLabReports: HmsLabOrderRecord[];
  releasedRadiologyReports: HmsRadiologyOrderRecord[];
  prescriptions: HmsPrescriptionRecord[];
  bills: HmsBillRecord[];
  payments: HmsPaymentRecord[];
}
