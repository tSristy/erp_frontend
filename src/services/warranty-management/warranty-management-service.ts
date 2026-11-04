import { api } from "@/utils/api.service";
import type {
  DefectiveReturnStatus,
  SerialEntitlementLookupResult,
  WarrantyAccountingMethod,
  WarrantyClaimRecord,
  WarrantyDatesCalculation,
  WarrantyEligibilityStatus,
  WarrantyPolicyRecord,
  WarrantyRegistrationRecord,
  WarrantyReplacementRecord,
  WarrantyResolutionType,
} from "@/types/warranty-management/warranty-management";

const BASE = "/api/v1/warranty-management";

const STORAGE_KEYS = {
  seeded: "wm_generic_seeded_v1",
  policies: "wm_policies_v1",
  registrations: "wm_registrations_v1",
  claims: "wm_claims_v1",
  replacements: "wm_replacements_v1",
};

function addMonthsAndDays(baseDateStr: string, months: number, extraDays: number): string {
  const clean = (baseDateStr || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date().toISOString().slice(0, 10);
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  if (months > 0) {
    dt.setUTCMonth(dt.getUTCMonth() + Number(months));
    // Inclusive warranty period end: subtract 1 day when durationMonths > 0
    dt.setUTCDate(dt.getUTCDate() - 1);
  }
  if (extraDays !== 0) {
    dt.setUTCDate(dt.getUTCDate() + Number(extraDays));
  }
  return dt.toISOString().slice(0, 10);
}

export function addDaysToDate(baseDateStr: string, days: number): string {
  const clean = (baseDateStr || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date().toISOString().slice(0, 10);
  }
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  dt.setUTCDate(dt.getUTCDate() + Number(days || 0));
  return dt.toISOString().slice(0, 10);
}

export function diffDays(fromDateStr: string, toDateStr: string): number {
  const f = new Date(`${fromDateStr.slice(0, 10)}T00:00:00Z`).getTime();
  const t = new Date(`${toDateStr.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(f) || Number.isNaN(t)) return 0;
  return Math.round((t - f) / (1000 * 60 * 60 * 24));
}

export function calculateWarrantyDeadlines(params: {
  startDate: string;
  durationMonths: number;
  bufferDays: number;
  referenceDate?: string;
}): WarrantyDatesCalculation {
  const startDate = (params.startDate || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const durationMonths = Math.max(0, Number(params.durationMonths ?? 12));
  const bufferDays = Math.max(0, Number(params.bufferDays ?? 0));
  const refDate = (params.referenceDate || new Date().toISOString().slice(0, 10)).slice(0, 10);

  const standardExpiryDate = addMonthsAndDays(startDate, durationMonths, 0);
  const finalClaimDeadline = addDaysToDate(standardExpiryDate, bufferDays);

  const daysToStandardExpiry = diffDays(refDate, standardExpiryDate);
  const daysToFinalDeadline = diffDays(refDate, finalClaimDeadline);

  let eligibilityStatus: WarrantyEligibilityStatus = "OUT_OF_WARRANTY";
  if (refDate <= standardExpiryDate) {
    eligibilityStatus = "WITHIN_STANDARD_WARRANTY";
  } else if (refDate <= finalClaimDeadline) {
    eligibilityStatus = "WITHIN_BUFFER_PERIOD";
  }

  return {
    startDate,
    durationMonths,
    bufferDays,
    standardExpiryDate,
    finalClaimDeadline,
    daysToStandardExpiry,
    daysToFinalDeadline,
    eligibilityStatus,
  };
}

export function calculateClaimFinancialImpact(params: {
  partsOrUnitCost: number;
  laborCost?: number;
  customerCopayAmount?: number;
  salvageRecoveryAmount?: number;
  resolutionType: WarrantyResolutionType;
  accountingMethod: WarrantyAccountingMethod;
  expenseAccountLabel?: string;
  provisionAccountLabel?: string;
  inventoryAccountLabel?: string;
}): {
  grossCost: number;
  netWarrantyExpense: number;
  debitAccountLabel: string;
  creditAccountLabel: string;
} {
  const unitOrParts = Math.max(0, Number(params.partsOrUnitCost || 0));
  const labor = Math.max(0, Number(params.laborCost || 0));
  const copay = Math.max(0, Number(params.customerCopayAmount || 0));
  const salvage = Math.max(0, Number(params.salvageRecoveryAmount || 0));

  const grossCost = Number((unitOrParts + labor).toFixed(2));
  const netWarrantyExpense = Number(Math.max(0, grossCost - copay - salvage).toFixed(2));

  const debitAccountLabel =
    params.accountingMethod === "PROVISION_OFFSET"
      ? params.provisionAccountLabel || "2050 - Accrued Warranty Provision"
      : params.expenseAccountLabel || "6050 - Warranty Claim Expense";

  const creditAccountLabel =
    params.resolutionType === "CREDIT_NOTE_REFUND"
      ? "1210 - Accounts Receivable / Customer Credit"
      : params.resolutionType === "REPAIR"
        ? "1042 - Spare Parts & Service Absorption"
        : params.inventoryAccountLabel || "1040 - Finished Goods Inventory";

  return {
    grossCost,
    netWarrantyExpense,
    debitAccountLabel,
    creditAccountLabel,
  };
}

function ensureDefaultSeed(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(STORAGE_KEYS.seeded)) return;

    const defaultPolicies: WarrantyPolicyRecord[] = [
      {
        id: 101,
        code: "WP-STD-12M",
        name: "Standard 12M + 15D Buffer Replacement Policy",
        description:
          "Standard 1-year product warranty with 15 buffer days for transit/reporting and advance replacement option.",
        warrantyType: "STANDARD",
        productId: null,
        productName: "All Commercial Hardware & Equipment",
        categoryId: null,
        categoryName: "General Electronics & Equipment",
        durationMonths: 12,
        bufferDays: 15,
        startTrigger: "SALE_DATE",
        coverageScope: "FULL_REPLACEMENT",
        allowAdvanceReplacement: true,
        advanceReturnDaysLimit: 14,
        replacementWarrantyRule: "REMAINING_ORIGINAL",
        accountingMethod: "DIRECT_EXPENSE",
        warrantyExpenseAccountId: null,
        warrantyProvisionAccountId: null,
        inventoryAccountId: null,
        salvageAccountId: null,
        active: true,
      },
      {
        id: 102,
        code: "WP-PRO-24M",
        name: "Enterprise 24M + 30D Buffer Parts & Labor Policy",
        description:
          "2-year comprehensive parts & labor warranty with 30-day grace buffer and provision-offset accounting.",
        warrantyType: "EXTENDED",
        productId: null,
        productName: "Industrial Machinery & Power Systems",
        categoryId: null,
        categoryName: "Industrial Systems",
        durationMonths: 24,
        bufferDays: 30,
        startTrigger: "INSTALLATION_DATE",
        coverageScope: "PARTS_AND_LABOR",
        allowAdvanceReplacement: true,
        advanceReturnDaysLimit: 21,
        replacementWarrantyRule: "NEW_FULL_WARRANTY",
        accountingMethod: "PROVISION_OFFSET",
        warrantyExpenseAccountId: null,
        warrantyProvisionAccountId: null,
        inventoryAccountId: null,
        salvageAccountId: null,
        active: true,
      },
    ];

    const reg1Calc = calculateWarrantyDeadlines({
      startDate: "2026-01-15",
      durationMonths: 12,
      bufferDays: 15,
    });
    const reg2Calc = calculateWarrantyDeadlines({
      startDate: "2025-10-20",
      durationMonths: 12,
      bufferDays: 15,
    });
    const reg3Calc = calculateWarrantyDeadlines({
      startDate: "2025-05-01",
      durationMonths: 24,
      bufferDays: 30,
    });

    const defaultRegistrations: WarrantyRegistrationRecord[] = [
      {
        id: 201,
        registrationNumber: "WREG-2026-001",
        serialNumber: "SN-INV-2026-8801",
        batchNumber: "BATCH-26A",
        productId: 1,
        productCode: "PRD-INV-5KW",
        productName: "Smart Hybrid Power Inverter 5kW",
        customerId: 1,
        customerName: "Apex Retail Distribution Ltd.",
        customerPhone: "01711-223344",
        customerEmail: "support@apexretail.com",
        salesInvoiceNo: "SINV-2026-0142",
        policyId: 101,
        policyCode: "WP-STD-12M",
        policyName: "Standard 12M + 15D Buffer Replacement Policy",
        startDate: "2026-01-15",
        durationMonths: 12,
        bufferDays: 15,
        standardExpiryDate: reg1Calc.standardExpiryDate,
        finalClaimDeadline: reg1Calc.finalClaimDeadline,
        replacesSerialNumber: "",
        replacedBySerialNumber: "",
        status: "ACTIVE",
        notes: "Registered on customer invoice delivery.",
      },
      {
        id: 202,
        registrationNumber: "WREG-2025-089",
        serialNumber: "SN-POS-2025-4410",
        batchNumber: "BATCH-25Q4",
        productId: 2,
        productCode: "PRD-POS-T10",
        productName: "Touchscreen POS Terminal Pro X10",
        customerId: 2,
        customerName: "Metro Mart Superstores",
        customerPhone: "01819-556677",
        customerEmail: "it@metromart.com",
        salesInvoiceNo: "SINV-2025-0918",
        policyId: 101,
        policyCode: "WP-STD-12M",
        policyName: "Standard 12M + 15D Buffer Replacement Policy",
        startDate: "2025-10-20",
        durationMonths: 12,
        bufferDays: 15,
        standardExpiryDate: reg2Calc.standardExpiryDate,
        finalClaimDeadline: reg2Calc.finalClaimDeadline,
        replacesSerialNumber: "",
        replacedBySerialNumber: "SN-POS-2026-9902",
        status: "IN_CLAIM",
        notes: "Currently in Buffer Warranty Period; Advance Replacement issued.",
      },
      {
        id: 203,
        registrationNumber: "WREG-2025-042",
        serialNumber: "SN-SRV-2025-1105",
        batchNumber: "BATCH-25M2",
        productId: 3,
        productCode: "PRD-SRV-300",
        productName: "Industrial Servo Controller Unit 300A",
        customerId: 3,
        customerName: "Delta Precision Engineering",
        customerPhone: "01911-889900",
        customerEmail: "plant@deltaprecision.com",
        salesInvoiceNo: "SINV-2025-0311",
        policyId: 102,
        policyCode: "WP-PRO-24M",
        policyName: "Enterprise 24M + 30D Buffer Parts & Labor Policy",
        startDate: "2025-05-01",
        durationMonths: 24,
        bufferDays: 30,
        standardExpiryDate: reg3Calc.standardExpiryDate,
        finalClaimDeadline: reg3Calc.finalClaimDeadline,
        replacesSerialNumber: "",
        replacedBySerialNumber: "",
        status: "ACTIVE",
        notes: "24-month enterprise coverage with 30-day buffer.",
      },
    ];

    const defaultClaims: WarrantyClaimRecord[] = [
      {
        id: 301,
        claimNumber: "WCLM-2026-001",
        claimDate: "2026-10-28",
        registrationId: 202,
        registrationNumber: "WREG-2025-089",
        serialNumber: "SN-POS-2025-4410",
        batchNumber: "BATCH-25Q4",
        productId: 2,
        productCode: "PRD-POS-T10",
        productName: "Touchscreen POS Terminal Pro X10",
        customerId: 2,
        customerName: "Metro Mart Superstores",
        customerPhone: "01819-556677",
        salesInvoiceNo: "SINV-2025-0918",
        policyId: 101,
        policyName: "Standard 12M + 15D Buffer Replacement Policy",
        startDate: "2025-10-20",
        durationMonths: 12,
        bufferDays: 15,
        standardExpiryDate: reg2Calc.standardExpiryDate,
        finalClaimDeadline: reg2Calc.finalClaimDeadline,
        daysToFinalDeadline: 6,
        eligibilityStatus: "WITHIN_BUFFER_PERIOD",
        isCommercialException: false,
        issueCategory: "HARDWARE_FAILURE",
        issueDescription: "Mainboard display controller failure during store checkout operation.",
        diagnosticMeasurements: "Error Code E-404 on boot; 12V rail unstable",
        inspectionNotes: "Verified eligible within 15-day buffer period. Authorized Advance Replacement.",
        failureCause: "MANUFACTURING_DEFECT",
        status: "ADVANCE_REPLACED",
        rejectionReason: "",
        resolutionType: "ADVANCE_REPLACEMENT",
        isAdvanceReplacement: true,
        defectiveReturnDueDate: "2026-11-11",
        defectiveReturnStatus: "PENDING_RETURN",
        replacementSerialNumber: "SN-POS-2026-9902",
        returnWarehouseId: null,
        returnWarehouseName: "Quarantine / RMA Warehouse",
        dispatchWarehouseId: null,
        dispatchWarehouseName: "Central Finished Goods WH",
        partsOrUnitCost: 28500,
        laborCost: 0,
        customerCopayAmount: 0,
        salvageRecoveryAmount: 0,
        netWarrantyExpense: 28500,
        accountingMethod: "DIRECT_EXPENSE",
        debitAccountLabel: "6050 - Warranty Claim Expense",
        creditAccountLabel: "1040 - Finished Goods Inventory",
        glPosted: true,
        journalReference: "JV-WTY-2026-001",
        approvedBy: "Warranty Manager",
        remarks: "Advance replacement dispatched; awaiting defective unit return into Quarantine.",
      },
      {
        id: 302,
        claimNumber: "WCLM-2026-002",
        claimDate: "2026-11-01",
        registrationId: 203,
        registrationNumber: "WREG-2025-042",
        serialNumber: "SN-SRV-2025-1105",
        batchNumber: "BATCH-25M2",
        productId: 3,
        productCode: "PRD-SRV-300",
        productName: "Industrial Servo Controller Unit 300A",
        customerId: 3,
        customerName: "Delta Precision Engineering",
        customerPhone: "01911-889900",
        salesInvoiceNo: "SINV-2025-0311",
        policyId: 102,
        policyName: "Enterprise 24M + 30D Buffer Parts & Labor Policy",
        startDate: "2025-05-01",
        durationMonths: 24,
        bufferDays: 30,
        standardExpiryDate: reg3Calc.standardExpiryDate,
        finalClaimDeadline: reg3Calc.finalClaimDeadline,
        daysToFinalDeadline: 209,
        eligibilityStatus: "WITHIN_STANDARD_WARRANTY",
        isCommercialException: false,
        issueCategory: "POWER_OR_ELECTRICAL",
        issueDescription: "IGBT driver board fault under normal rated load.",
        diagnosticMeasurements: "Phase B output ripple > 15%; thermal sensor fault",
        inspectionNotes: "Replaced IGBT driver module and calibrated unit in service lab.",
        failureCause: "COMPONENT_WEAR",
        status: "SETTLED",
        rejectionReason: "",
        resolutionType: "REPAIR",
        isAdvanceReplacement: false,
        defectiveReturnDueDate: "",
        defectiveReturnStatus: "NOT_REQUIRED",
        replacementSerialNumber: "",
        returnWarehouseId: null,
        returnWarehouseName: "Service Repair Center",
        dispatchWarehouseId: null,
        dispatchWarehouseName: "Service Spare Parts WH",
        partsOrUnitCost: 6400,
        laborCost: 1600,
        customerCopayAmount: 0,
        salvageRecoveryAmount: 500,
        netWarrantyExpense: 7500,
        accountingMethod: "PROVISION_OFFSET",
        debitAccountLabel: "2050 - Accrued Warranty Provision",
        creditAccountLabel: "1042 - Spare Parts & Service Absorption",
        glPosted: true,
        journalReference: "JV-WTY-2026-002",
        approvedBy: "Head of Service",
        remarks: "In-house warranty repair completed; salvage module recovered.",
      },
    ];

    const defaultReplacements: WarrantyReplacementRecord[] = [
      {
        id: 401,
        rmaNumber: "RMA-2026-001",
        transactionDate: "2026-10-28",
        claimId: 301,
        claimNumber: "WCLM-2026-001",
        customerName: "Metro Mart Superstores",
        productId: 2,
        productName: "Touchscreen POS Terminal Pro X10",
        originalSerialNumber: "SN-POS-2025-4410",
        replacementSerialNumber: "SN-POS-2026-9902",
        isAdvanceReplacement: true,
        dispatchWarehouseId: null,
        dispatchWarehouseName: "Central Finished Goods WH",
        quarantineWarehouseId: null,
        quarantineWarehouseName: "Quarantine / RMA Warehouse",
        defectiveReturnDueDate: "2026-11-11",
        defectiveReceivedDate: "",
        defectiveReturnStatus: "PENDING_RETURN",
        dispositionAction: "PENDING_IN_QUARANTINE",
        replacementWarrantyRule: "REMAINING_ORIGINAL",
        newStandardExpiryDate: reg2Calc.standardExpiryDate,
        newFinalClaimDeadline: reg2Calc.finalClaimDeadline,
        replacementUnitCost: 28500,
        customerCopayAmount: 0,
        salvageRecoveryValue: 0,
        netGlExpensePosted: 28500,
        journalReference: "JV-WTY-2026-001",
        remarks: "Advance replacement issued; defective serial SN-POS-2025-4410 due back by 2026-11-11.",
      },
    ];

    window.localStorage.setItem(STORAGE_KEYS.policies, JSON.stringify(defaultPolicies));
    window.localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(defaultRegistrations));
    window.localStorage.setItem(STORAGE_KEYS.claims, JSON.stringify(defaultClaims));
    window.localStorage.setItem(STORAGE_KEYS.replacements, JSON.stringify(defaultReplacements));
    window.localStorage.setItem(STORAGE_KEYS.seeded, "true");
  } catch {
    // ignore storage errors
  }
}

function readStorage<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  ensureDefaultSeed();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeStorage<T>(key: string, items: T[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function extractArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (obj.fallback) return [];
    if (Array.isArray(obj.content)) return obj.content as T[];
    if (Array.isArray(obj.data)) return obj.data as T[];
  }
  return [];
}

function isValidBackendRecord<T>(data: unknown): data is T {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  if (obj.fallback) return false;
  return typeof obj.id !== "undefined" && obj.id !== null;
}

// 1. Warranty Policies
export async function fetchWarrantyPolicies(): Promise<WarrantyPolicyRecord[]> {
  try {
    const res = await api.get(`${BASE}/policies`, { silent: true });
    if (res.success && res.data) {
      const list = extractArray<WarrantyPolicyRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.policies, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<WarrantyPolicyRecord>(STORAGE_KEYS.policies);
}

export async function getWarrantyPolicyById(
  id: string | number,
): Promise<WarrantyPolicyRecord | null> {
  try {
    const res = await api.get(`${BASE}/policies/${id}`, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyPolicyRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }
  return (
    readStorage<WarrantyPolicyRecord>(STORAGE_KEYS.policies).find(
      (p) => String(p.id) === String(id),
    ) || null
  );
}

export async function saveWarrantyPolicy(
  payload: Partial<WarrantyPolicyRecord>,
  id?: string | number,
): Promise<WarrantyPolicyRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/policies/${id}`, payload, { silent: true })
      : await api.post(`${BASE}/policies`, payload, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyPolicyRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }
  const list = readStorage<WarrantyPolicyRecord>(STORAGE_KEYS.policies);
  const record: WarrantyPolicyRecord = {
    id: id ? Number(id) : Date.now(),
    code: payload.code || `WP-${Date.now() % 10000}`,
    name: payload.name || "Standard Warranty Policy",
    description: payload.description || "",
    warrantyType: payload.warrantyType || "STANDARD",
    productId: payload.productId ?? null,
    productName: payload.productName || "All Applicable Products",
    categoryId: payload.categoryId ?? null,
    categoryName: payload.categoryName || "General",
    durationMonths: Number(payload.durationMonths ?? 12),
    bufferDays: Number(payload.bufferDays ?? 15),
    startTrigger: payload.startTrigger || "SALE_DATE",
    coverageScope: payload.coverageScope || "FULL_REPLACEMENT",
    allowAdvanceReplacement: Boolean(payload.allowAdvanceReplacement ?? true),
    advanceReturnDaysLimit: Number(payload.advanceReturnDaysLimit ?? 14),
    replacementWarrantyRule: payload.replacementWarrantyRule || "REMAINING_ORIGINAL",
    accountingMethod: payload.accountingMethod || "DIRECT_EXPENSE",
    warrantyExpenseAccountId: payload.warrantyExpenseAccountId ?? null,
    warrantyProvisionAccountId: payload.warrantyProvisionAccountId ?? null,
    inventoryAccountId: payload.inventoryAccountId ?? null,
    salvageAccountId: payload.salvageAccountId ?? null,
    active: payload.active !== false,
  };
  const next = id
    ? list.map((item) => (String(item.id) === String(id) ? record : item))
    : [record, ...list];
  writeStorage(STORAGE_KEYS.policies, next);
  return record;
}

export async function deleteWarrantyPolicy(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/policies/${id}`, { silent: true });
  } catch {
    // fallback
  }
  const list = readStorage<WarrantyPolicyRecord>(STORAGE_KEYS.policies).filter(
    (p) => String(p.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.policies, list);
}

// 2. Warranty Registrations
export async function fetchWarrantyRegistrations(): Promise<WarrantyRegistrationRecord[]> {
  try {
    const res = await api.get(`${BASE}/registrations`, { silent: true });
    if (res.success && res.data) {
      const list = extractArray<WarrantyRegistrationRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.registrations, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<WarrantyRegistrationRecord>(STORAGE_KEYS.registrations);
}

export async function getWarrantyRegistrationById(
  id: string | number,
): Promise<WarrantyRegistrationRecord | null> {
  try {
    const res = await api.get(`${BASE}/registrations/${id}`, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyRegistrationRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }
  return (
    readStorage<WarrantyRegistrationRecord>(STORAGE_KEYS.registrations).find(
      (r) => String(r.id) === String(id),
    ) || null
  );
}

export async function saveWarrantyRegistration(
  payload: Partial<WarrantyRegistrationRecord>,
  id?: string | number,
): Promise<WarrantyRegistrationRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/registrations/${id}`, payload, { silent: true })
      : await api.post(`${BASE}/registrations`, payload, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyRegistrationRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }

  const list = readStorage<WarrantyRegistrationRecord>(STORAGE_KEYS.registrations);
  const serialTrimmed = (payload.serialNumber || "").trim();

  if (!id && serialTrimmed) {
    const duplicate = list.find(
      (r) =>
        r.serialNumber.toLowerCase() === serialTrimmed.toLowerCase() &&
        r.status === "ACTIVE",
    );
    if (duplicate) {
      throw new Error(
        `Serial Number "${serialTrimmed}" already has an ACTIVE warranty registration (${duplicate.registrationNumber}).`,
      );
    }
  }

  const startDate = payload.startDate || new Date().toISOString().slice(0, 10);
  const durationMonths = Number(payload.durationMonths ?? 12);
  const bufferDays = Number(payload.bufferDays ?? 15);
  const dates = calculateWarrantyDeadlines({
    startDate,
    durationMonths,
    bufferDays,
  });

  const record: WarrantyRegistrationRecord = {
    id: id ? Number(id) : Date.now(),
    registrationNumber:
      payload.registrationNumber || `WREG-${new Date().getFullYear()}-${Date.now() % 10000}`,
    serialNumber: serialTrimmed,
    batchNumber: payload.batchNumber || "",
    productId: payload.productId ?? null,
    productCode: payload.productCode || "",
    productName: payload.productName || "",
    customerId: payload.customerId ?? null,
    customerName: payload.customerName || "",
    customerPhone: payload.customerPhone || "",
    customerEmail: payload.customerEmail || "",
    salesInvoiceNo: payload.salesInvoiceNo || "",
    policyId: payload.policyId ?? null,
    policyCode: payload.policyCode || "",
    policyName: payload.policyName || "",
    startDate,
    durationMonths,
    bufferDays,
    standardExpiryDate: payload.standardExpiryDate || dates.standardExpiryDate,
    finalClaimDeadline: payload.finalClaimDeadline || dates.finalClaimDeadline,
    replacesSerialNumber: payload.replacesSerialNumber || "",
    replacedBySerialNumber: payload.replacedBySerialNumber || "",
    status: payload.status || "ACTIVE",
    notes: payload.notes || "",
  };

  const next = id
    ? list.map((item) => (String(item.id) === String(id) ? record : item))
    : [record, ...list];
  writeStorage(STORAGE_KEYS.registrations, next);
  return record;
}

export async function deleteWarrantyRegistration(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/registrations/${id}`, { silent: true });
  } catch {
    // fallback
  }
  const list = readStorage<WarrantyRegistrationRecord>(STORAGE_KEYS.registrations).filter(
    (r) => String(r.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.registrations, list);
}

// 3. Instant Serial / IMEI Entitlement Lookup
export async function lookupSerialEntitlement(
  serialQuery: string,
  referenceDate?: string,
): Promise<SerialEntitlementLookupResult> {
  const cleanSerial = (serialQuery || "").trim();
  const refDate = (referenceDate || new Date().toISOString().slice(0, 10)).slice(0, 10);

  const [registrations, policies, claims] = await Promise.all([
    fetchWarrantyRegistrations(),
    fetchWarrantyPolicies(),
    fetchWarrantyClaims(),
  ]);

  const reg =
    registrations.find(
      (r) =>
        r.serialNumber.toLowerCase() === cleanSerial.toLowerCase() ||
        r.registrationNumber.toLowerCase() === cleanSerial.toLowerCase(),
    ) || null;

  if (!reg) {
    return {
      serialNumber: cleanSerial,
      found: false,
      registration: null,
      policy: null,
      dates: null,
      openOrRecentClaims: [],
      hasActiveOpenClaim: false,
    };
  }

  const policy =
    policies.find((p) => Number(p.id) === Number(reg.policyId)) || policies[0] || null;

  const dates = calculateWarrantyDeadlines({
    startDate: reg.startDate,
    durationMonths: reg.durationMonths ?? policy?.durationMonths ?? 12,
    bufferDays: reg.bufferDays ?? policy?.bufferDays ?? 15,
    referenceDate: refDate,
  });

  const matchingClaims = claims.filter(
    (c) =>
      c.serialNumber.toLowerCase() === reg.serialNumber.toLowerCase() ||
      Number(c.registrationId) === Number(reg.id),
  );

  const hasActiveOpenClaim = matchingClaims.some(
    (c) => !["CLOSED", "REJECTED"].includes(c.status),
  );

  return {
    serialNumber: reg.serialNumber,
    found: true,
    registration: reg,
    policy,
    dates,
    openOrRecentClaims: matchingClaims,
    hasActiveOpenClaim,
  };
}

// 4. Warranty Claims (Generic Lifecycle + Financial Impact + Advance Replacement Sync)
export async function fetchWarrantyClaims(): Promise<WarrantyClaimRecord[]> {
  try {
    const res = await api.get(`${BASE}/claims`, { silent: true });
    if (res.success && res.data) {
      const list = extractArray<WarrantyClaimRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.claims, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<WarrantyClaimRecord>(STORAGE_KEYS.claims);
}

export async function getWarrantyClaimById(
  id: string | number,
): Promise<WarrantyClaimRecord | null> {
  try {
    const res = await api.get(`${BASE}/claims/${id}`, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyClaimRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }
  return (
    readStorage<WarrantyClaimRecord>(STORAGE_KEYS.claims).find(
      (c) => String(c.id) === String(id),
    ) || null
  );
}

export async function saveWarrantyClaim(
  payload: Partial<WarrantyClaimRecord>,
  id?: string | number,
): Promise<WarrantyClaimRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/claims/${id}`, payload, { silent: true })
      : await api.post(`${BASE}/claims`, payload, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyClaimRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }

  const list = readStorage<WarrantyClaimRecord>(STORAGE_KEYS.claims);
  const registrations = readStorage<WarrantyRegistrationRecord>(STORAGE_KEYS.registrations);
  const policies = readStorage<WarrantyPolicyRecord>(STORAGE_KEYS.policies);
  const replacements = readStorage<WarrantyReplacementRecord>(STORAGE_KEYS.replacements);

  const claimDate = payload.claimDate || new Date().toISOString().slice(0, 10);
  const startDate = payload.startDate || claimDate;
  const durationMonths = Number(payload.durationMonths ?? 12);
  const bufferDays = Number(payload.bufferDays ?? 15);

  const dates = calculateWarrantyDeadlines({
    startDate,
    durationMonths,
    bufferDays,
    referenceDate: claimDate,
  });

  const resolutionType: WarrantyResolutionType =
    payload.resolutionType || "FREE_REPLACEMENT";
  const isAdvanceReplacement =
    resolutionType === "ADVANCE_REPLACEMENT" || Boolean(payload.isAdvanceReplacement);
  const accountingMethod: WarrantyAccountingMethod =
    payload.accountingMethod || "DIRECT_EXPENSE";

  const fin = calculateClaimFinancialImpact({
    partsOrUnitCost: Number(payload.partsOrUnitCost ?? 0),
    laborCost: Number(payload.laborCost ?? 0),
    customerCopayAmount: Number(payload.customerCopayAmount ?? 0),
    salvageRecoveryAmount: Number(payload.salvageRecoveryAmount ?? 0),
    resolutionType,
    accountingMethod,
    expenseAccountLabel: payload.debitAccountLabel,
    provisionAccountLabel: payload.debitAccountLabel,
    inventoryAccountLabel: payload.creditAccountLabel,
  });

  const shouldPostGl = ["ADVANCE_REPLACED", "SETTLED", "CLOSED"].includes(
    payload.status || "SUBMITTED",
  );

  let defectiveReturnStatus: DefectiveReturnStatus =
    payload.defectiveReturnStatus ||
    (isAdvanceReplacement ? "PENDING_RETURN" : "NOT_REQUIRED");

  if (
    isAdvanceReplacement &&
    defectiveReturnStatus === "NOT_REQUIRED"
  ) {
    defectiveReturnStatus = "PENDING_RETURN";
  }

  const claimId = id ? Number(id) : Date.now();
  const claimNumber =
    payload.claimNumber || `WCLM-${new Date().getFullYear()}-${claimId % 10000}`;

  const record: WarrantyClaimRecord = {
    id: claimId,
    claimNumber,
    claimDate,
    registrationId: payload.registrationId ?? null,
    registrationNumber: payload.registrationNumber || "",
    serialNumber: (payload.serialNumber || "").trim(),
    batchNumber: payload.batchNumber || "",
    productId: payload.productId ?? null,
    productCode: payload.productCode || "",
    productName: payload.productName || "",
    customerId: payload.customerId ?? null,
    customerName: payload.customerName || "",
    customerPhone: payload.customerPhone || "",
    salesInvoiceNo: payload.salesInvoiceNo || "",
    policyId: payload.policyId ?? null,
    policyName: payload.policyName || "",
    startDate,
    durationMonths,
    bufferDays,
    standardExpiryDate: payload.standardExpiryDate || dates.standardExpiryDate,
    finalClaimDeadline: payload.finalClaimDeadline || dates.finalClaimDeadline,
    daysToFinalDeadline: dates.daysToFinalDeadline,
    eligibilityStatus: payload.eligibilityStatus || dates.eligibilityStatus,
    isCommercialException: Boolean(payload.isCommercialException),
    issueCategory: payload.issueCategory || "HARDWARE_FAILURE",
    issueDescription: payload.issueDescription || "",
    diagnosticMeasurements: payload.diagnosticMeasurements || "",
    inspectionNotes: payload.inspectionNotes || "",
    failureCause: payload.failureCause || "MANUFACTURING_DEFECT",
    status: payload.status || "SUBMITTED",
    rejectionReason: payload.rejectionReason || "",
    resolutionType,
    isAdvanceReplacement,
    defectiveReturnDueDate:
      payload.defectiveReturnDueDate ||
      (isAdvanceReplacement ? addDaysToDate(claimDate, 14) : ""),
    defectiveReturnStatus,
    replacementSerialNumber: (payload.replacementSerialNumber || "").trim(),
    returnWarehouseId: payload.returnWarehouseId ?? null,
    returnWarehouseName: payload.returnWarehouseName || "Quarantine / RMA Warehouse",
    dispatchWarehouseId: payload.dispatchWarehouseId ?? null,
    dispatchWarehouseName: payload.dispatchWarehouseName || "Central Finished Goods WH",
    partsOrUnitCost: Number(payload.partsOrUnitCost ?? 0),
    laborCost: Number(payload.laborCost ?? 0),
    customerCopayAmount: Number(payload.customerCopayAmount ?? 0),
    salvageRecoveryAmount: Number(payload.salvageRecoveryAmount ?? 0),
    netWarrantyExpense: fin.netWarrantyExpense,
    accountingMethod,
    debitAccountLabel: payload.debitAccountLabel || fin.debitAccountLabel,
    creditAccountLabel: payload.creditAccountLabel || fin.creditAccountLabel,
    glPosted: shouldPostGl ? true : Boolean(payload.glPosted),
    journalReference:
      payload.journalReference ||
      (shouldPostGl ? `JV-WTY-${new Date().getFullYear()}-${claimId % 1000}` : ""),
    approvedBy: payload.approvedBy || "",
    remarks: payload.remarks || "",
  };

  const nextClaims = id
    ? list.map((item) => (String(item.id) === String(id) ? record : item))
    : [record, ...list];
  writeStorage(STORAGE_KEYS.claims, nextClaims);

  // Sync registration status & replacement lineage
  if (record.serialNumber) {
    const updatedRegs = registrations.map((reg) => {
      if (
        reg.serialNumber.toLowerCase() === record.serialNumber.toLowerCase() ||
        Number(reg.id) === Number(record.registrationId)
      ) {
        const isReplaced =
          Boolean(record.replacementSerialNumber) &&
          ["ADVANCE_REPLACED", "SETTLED", "CLOSED"].includes(record.status);
        return {
          ...reg,
          replacedBySerialNumber:
            record.replacementSerialNumber || reg.replacedBySerialNumber,
          status: isReplaced
            ? ("REPLACED" as const)
            : ["REJECTED", "CLOSED"].includes(record.status)
              ? reg.status
              : ("IN_CLAIM" as const),
        };
      }
      return reg;
    });
    writeStorage(STORAGE_KEYS.registrations, updatedRegs);
  }

  // Auto-create or sync Replacement / RMA record when replacement serial or advance replacement is active
  const isReplacementResolution = [
    "FREE_REPLACEMENT",
    "ADVANCE_REPLACEMENT",
    "PRORATED_REPLACEMENT",
  ].includes(record.resolutionType);

  if (
    isReplacementResolution &&
    (record.replacementSerialNumber ||
      ["ADVANCE_REPLACED", "SETTLED", "CLOSED"].includes(record.status))
  ) {
    const matchedPolicy = policies.find((p) => Number(p.id) === Number(record.policyId));
    const repRule = matchedPolicy?.replacementWarrantyRule || "REMAINING_ORIGINAL";
    const freshDates = calculateWarrantyDeadlines({
      startDate: record.claimDate,
      durationMonths: record.durationMonths,
      bufferDays: record.bufferDays,
    });

    const existingRma = replacements.find((r) => Number(r.claimId) === Number(record.id));
    const rmaRecord: WarrantyReplacementRecord = {
      id: existingRma ? existingRma.id : Date.now() + 1,
      rmaNumber:
        existingRma?.rmaNumber ||
        `RMA-${new Date().getFullYear()}-${record.id % 10000}`,
      transactionDate: existingRma?.transactionDate || record.claimDate,
      claimId: record.id,
      claimNumber: record.claimNumber,
      customerName: record.customerName,
      productId: record.productId,
      productName: record.productName,
      originalSerialNumber: record.serialNumber,
      replacementSerialNumber:
        record.replacementSerialNumber || existingRma?.replacementSerialNumber || "",
      isAdvanceReplacement: record.isAdvanceReplacement,
      dispatchWarehouseId: record.dispatchWarehouseId,
      dispatchWarehouseName: record.dispatchWarehouseName,
      quarantineWarehouseId: record.returnWarehouseId,
      quarantineWarehouseName: record.returnWarehouseName,
      defectiveReturnDueDate: record.defectiveReturnDueDate,
      defectiveReceivedDate: existingRma?.defectiveReceivedDate || "",
      defectiveReturnStatus: record.defectiveReturnStatus,
      dispositionAction: existingRma?.dispositionAction || "PENDING_IN_QUARANTINE",
      replacementWarrantyRule: repRule,
      newStandardExpiryDate:
        repRule === "NEW_FULL_WARRANTY"
          ? freshDates.standardExpiryDate
          : record.standardExpiryDate,
      newFinalClaimDeadline:
        repRule === "NEW_FULL_WARRANTY"
          ? freshDates.finalClaimDeadline
          : record.finalClaimDeadline,
      replacementUnitCost: record.partsOrUnitCost,
      customerCopayAmount: record.customerCopayAmount,
      salvageRecoveryValue: record.salvageRecoveryAmount,
      netGlExpensePosted: record.netWarrantyExpense,
      journalReference: record.journalReference,
      remarks: record.remarks,
    };

    const nextRmas = existingRma
      ? replacements.map((r) => (r.id === existingRma.id ? rmaRecord : r))
      : [rmaRecord, ...replacements];
    writeStorage(STORAGE_KEYS.replacements, nextRmas);
  }

  return record;
}

export async function deleteWarrantyClaim(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/claims/${id}`, { silent: true });
  } catch {
    // fallback
  }
  const list = readStorage<WarrantyClaimRecord>(STORAGE_KEYS.claims).filter(
    (c) => String(c.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.claims, list);
}

// 5. Replacements, Advance Returns & Quarantine Disposition
export async function fetchWarrantyReplacements(): Promise<WarrantyReplacementRecord[]> {
  try {
    const res = await api.get(`${BASE}/replacements`, { silent: true });
    if (res.success && res.data) {
      const list = extractArray<WarrantyReplacementRecord>(res.data);
      if (list.length > 0) {
        writeStorage(STORAGE_KEYS.replacements, list);
        return list;
      }
    }
  } catch {
    // fallback
  }
  return readStorage<WarrantyReplacementRecord>(STORAGE_KEYS.replacements);
}

export async function getWarrantyReplacementById(
  id: string | number,
): Promise<WarrantyReplacementRecord | null> {
  try {
    const res = await api.get(`${BASE}/replacements/${id}`, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyReplacementRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }
  return (
    readStorage<WarrantyReplacementRecord>(STORAGE_KEYS.replacements).find(
      (r) => String(r.id) === String(id),
    ) || null
  );
}

export async function saveWarrantyReplacement(
  payload: Partial<WarrantyReplacementRecord>,
  id?: string | number,
): Promise<WarrantyReplacementRecord> {
  try {
    const res = id
      ? await api.put(`${BASE}/replacements/${id}`, payload, { silent: true })
      : await api.post(`${BASE}/replacements`, payload, { silent: true });
    if (res.success && isValidBackendRecord<WarrantyReplacementRecord>(res.data)) {
      return res.data;
    }
  } catch {
    // fallback
  }

  const list = readStorage<WarrantyReplacementRecord>(STORAGE_KEYS.replacements);
  const claims = readStorage<WarrantyClaimRecord>(STORAGE_KEYS.claims);

  const unitCost = Number(payload.replacementUnitCost ?? 0);
  const copay = Number(payload.customerCopayAmount ?? 0);
  const salvage = Number(payload.salvageRecoveryValue ?? 0);
  const netExpense = Math.max(0, unitCost - copay - salvage);

  const rmaId = id ? Number(id) : Date.now();
  const record: WarrantyReplacementRecord = {
    id: rmaId,
    rmaNumber: payload.rmaNumber || `RMA-${new Date().getFullYear()}-${rmaId % 10000}`,
    transactionDate: payload.transactionDate || new Date().toISOString().slice(0, 10),
    claimId: Number(payload.claimId ?? 0),
    claimNumber: payload.claimNumber || "",
    customerName: payload.customerName || "",
    productId: payload.productId ?? null,
    productName: payload.productName || "",
    originalSerialNumber: (payload.originalSerialNumber || "").trim(),
    replacementSerialNumber: (payload.replacementSerialNumber || "").trim(),
    isAdvanceReplacement: Boolean(payload.isAdvanceReplacement),
    dispatchWarehouseId: payload.dispatchWarehouseId ?? null,
    dispatchWarehouseName: payload.dispatchWarehouseName || "Central Finished Goods WH",
    quarantineWarehouseId: payload.quarantineWarehouseId ?? null,
    quarantineWarehouseName: payload.quarantineWarehouseName || "Quarantine / RMA Warehouse",
    defectiveReturnDueDate: payload.defectiveReturnDueDate || "",
    defectiveReceivedDate: payload.defectiveReceivedDate || "",
    defectiveReturnStatus: payload.defectiveReturnStatus || "RETURNED_TO_QUARANTINE",
    dispositionAction: payload.dispositionAction || "PENDING_IN_QUARANTINE",
    replacementWarrantyRule: payload.replacementWarrantyRule || "REMAINING_ORIGINAL",
    newStandardExpiryDate: payload.newStandardExpiryDate || "",
    newFinalClaimDeadline: payload.newFinalClaimDeadline || "",
    replacementUnitCost: unitCost,
    customerCopayAmount: copay,
    salvageRecoveryValue: salvage,
    netGlExpensePosted: netExpense,
    journalReference:
      payload.journalReference || `JV-WTY-${new Date().getFullYear()}-${rmaId % 1000}`,
    remarks: payload.remarks || "",
  };

  const next = id
    ? list.map((item) => (String(item.id) === String(id) ? record : item))
    : [record, ...list];
  writeStorage(STORAGE_KEYS.replacements, next);

  // Sync back to parent claim (reconcile advance replacement return & salvage recovery)
  if (record.claimId) {
    const updatedClaims = claims.map((c) => {
      if (Number(c.id) === Number(record.claimId)) {
        const nextStatus =
          c.status === "ADVANCE_REPLACED" &&
          record.defectiveReturnStatus === "RETURNED_TO_QUARANTINE"
            ? ("SETTLED" as const)
            : c.status;
        return {
          ...c,
          replacementSerialNumber:
            record.replacementSerialNumber || c.replacementSerialNumber,
          defectiveReturnStatus: record.defectiveReturnStatus,
          salvageRecoveryAmount: record.salvageRecoveryValue,
          netWarrantyExpense: netExpense,
          status: nextStatus,
        };
      }
      return c;
    });
    writeStorage(STORAGE_KEYS.claims, updatedClaims);
  }

  return record;
}

export async function deleteWarrantyReplacement(id: string | number): Promise<void> {
  try {
    await api.delete(`${BASE}/replacements/${id}`, { silent: true });
  } catch {
    // fallback
  }
  const list = readStorage<WarrantyReplacementRecord>(STORAGE_KEYS.replacements).filter(
    (r) => String(r.id) !== String(id),
  );
  writeStorage(STORAGE_KEYS.replacements, list);
}
