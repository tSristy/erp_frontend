export type WarrantyType =
  | "STANDARD"
  | "EXTENDED"
  | "LIMITED"
  | "VENDOR_BACKED";

export type WarrantyStartTrigger =
  | "SALE_DATE"
  | "DELIVERY_DATE"
  | "INSTALLATION_DATE";

export type WarrantyCoverageScope =
  | "FULL_REPLACEMENT"
  | "PARTS_AND_LABOR"
  | "PARTS_ONLY"
  | "PRORATED";

export type ReplacementWarrantyRule =
  | "REMAINING_ORIGINAL"
  | "NEW_FULL_WARRANTY";

export type WarrantyAccountingMethod =
  | "DIRECT_EXPENSE"
  | "PROVISION_OFFSET";

export type WarrantyRegistrationStatus =
  | "ACTIVE"
  | "IN_CLAIM"
  | "REPLACED"
  | "EXPIRED"
  | "VOIDED";

export type WarrantyEligibilityStatus =
  | "WITHIN_STANDARD_WARRANTY"
  | "WITHIN_BUFFER_PERIOD"
  | "OUT_OF_WARRANTY"
  | "NOT_REGISTERED";

export type WarrantyIssueCategory =
  | "HARDWARE_FAILURE"
  | "PERFORMANCE_DEGRADATION"
  | "MANUFACTURING_DEFECT"
  | "DOA_DEAD_ON_ARRIVAL"
  | "POWER_OR_ELECTRICAL"
  | "PHYSICAL_DAMAGE"
  | "OTHER";

export type WarrantyFailureCause =
  | "MANUFACTURING_DEFECT"
  | "COMPONENT_WEAR"
  | "EXTERNAL_OR_MISUSE"
  | "NO_FAULT_FOUND"
  | "PENDING_DIAGNOSIS";

export type WarrantyClaimStatus =
  | "SUBMITTED"
  | "UNDER_INSPECTION"
  | "APPROVED"
  | "REJECTED"
  | "ADVANCE_REPLACED"
  | "IN_REPAIR"
  | "SETTLED"
  | "CLOSED";

export type WarrantyResolutionType =
  | "FREE_REPLACEMENT"
  | "ADVANCE_REPLACEMENT"
  | "REPAIR"
  | "PRORATED_REPLACEMENT"
  | "CREDIT_NOTE_REFUND";

export type DefectiveReturnStatus =
  | "NOT_REQUIRED"
  | "PENDING_RETURN"
  | "RETURNED_TO_QUARANTINE"
  | "OVERDUE";

export type DefectiveDispositionAction =
  | "PENDING_IN_QUARANTINE"
  | "SCRAP_DISPOSAL"
  | "SALVAGE_RECOVERY"
  | "VENDOR_RMA_RECOVERY";

export interface WarrantyPolicyRecord {
  id: number;
  code: string;
  name: string;
  description: string;
  warrantyType: WarrantyType;
  productId?: number | null;
  productName?: string;
  categoryId?: number | null;
  categoryName?: string;
  durationMonths: number;
  bufferDays: number;
  startTrigger: WarrantyStartTrigger;
  coverageScope: WarrantyCoverageScope;
  allowAdvanceReplacement: boolean;
  advanceReturnDaysLimit: number;
  replacementWarrantyRule: ReplacementWarrantyRule;
  accountingMethod: WarrantyAccountingMethod;
  warrantyExpenseAccountId?: number | null;
  warrantyProvisionAccountId?: number | null;
  inventoryAccountId?: number | null;
  salvageAccountId?: number | null;
  active: boolean;
}

export interface WarrantyRegistrationRecord {
  id: number;
  registrationNumber: string;
  serialNumber: string;
  batchNumber: string;
  productId?: number | null;
  productCode: string;
  productName: string;
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  salesInvoiceNo: string;
  policyId?: number | null;
  policyCode: string;
  policyName: string;
  startDate: string;
  durationMonths: number;
  bufferDays: number;
  standardExpiryDate: string;
  finalClaimDeadline: string;
  replacesSerialNumber: string;
  replacedBySerialNumber: string;
  status: WarrantyRegistrationStatus;
  notes: string;
}

export interface WarrantyClaimRecord {
  id: number;
  claimNumber: string;
  claimDate: string;
  registrationId?: number | null;
  registrationNumber: string;
  serialNumber: string;
  batchNumber: string;
  productId?: number | null;
  productCode: string;
  productName: string;
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  salesInvoiceNo: string;
  policyId?: number | null;
  policyName: string;
  startDate: string;
  durationMonths: number;
  bufferDays: number;
  standardExpiryDate: string;
  finalClaimDeadline: string;
  daysToFinalDeadline: number;
  eligibilityStatus: WarrantyEligibilityStatus;
  isCommercialException: boolean;
  issueCategory: WarrantyIssueCategory;
  issueDescription: string;
  diagnosticMeasurements: string;
  inspectionNotes: string;
  failureCause: WarrantyFailureCause;
  status: WarrantyClaimStatus;
  rejectionReason: string;
  resolutionType: WarrantyResolutionType;
  isAdvanceReplacement: boolean;
  defectiveReturnDueDate: string;
  defectiveReturnStatus: DefectiveReturnStatus;
  replacementSerialNumber: string;
  returnWarehouseId?: number | null;
  returnWarehouseName: string;
  dispatchWarehouseId?: number | null;
  dispatchWarehouseName: string;
  partsOrUnitCost: number;
  laborCost: number;
  customerCopayAmount: number;
  salvageRecoveryAmount: number;
  netWarrantyExpense: number;
  accountingMethod: WarrantyAccountingMethod;
  debitAccountLabel: string;
  creditAccountLabel: string;
  glPosted: boolean;
  journalReference: string;
  approvedBy: string;
  remarks: string;
}

export interface WarrantyReplacementRecord {
  id: number;
  rmaNumber: string;
  transactionDate: string;
  claimId: number;
  claimNumber: string;
  customerName: string;
  productId?: number | null;
  productName: string;
  originalSerialNumber: string;
  replacementSerialNumber: string;
  isAdvanceReplacement: boolean;
  dispatchWarehouseId?: number | null;
  dispatchWarehouseName: string;
  quarantineWarehouseId?: number | null;
  quarantineWarehouseName: string;
  defectiveReturnDueDate: string;
  defectiveReceivedDate: string;
  defectiveReturnStatus: DefectiveReturnStatus;
  dispositionAction: DefectiveDispositionAction;
  replacementWarrantyRule: ReplacementWarrantyRule;
  newStandardExpiryDate: string;
  newFinalClaimDeadline: string;
  replacementUnitCost: number;
  customerCopayAmount: number;
  salvageRecoveryValue: number;
  netGlExpensePosted: number;
  journalReference: string;
  remarks: string;
}

export interface WarrantyDatesCalculation {
  startDate: string;
  durationMonths: number;
  bufferDays: number;
  standardExpiryDate: string;
  finalClaimDeadline: string;
  daysToStandardExpiry: number;
  daysToFinalDeadline: number;
  eligibilityStatus: WarrantyEligibilityStatus;
}

export interface SerialEntitlementLookupResult {
  serialNumber: string;
  found: boolean;
  registration: WarrantyRegistrationRecord | null;
  policy: WarrantyPolicyRecord | null;
  dates: WarrantyDatesCalculation | null;
  openOrRecentClaims: WarrantyClaimRecord[];
  hasActiveOpenClaim: boolean;
}
