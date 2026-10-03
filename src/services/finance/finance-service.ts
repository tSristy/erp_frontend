import { api } from "@/utils/api.service";
import { buildDedicatedSearchRequest } from "@/utils/dedicated-search";

import type {
  AccountBalanceData,
  AccountBalanceFormData,
  AccountData,
  AccountFormData,
  FinanceListResponse,
  FinanceSelectOption,
  FiscalPeriodFormData,
  FiscalYearData,
  FiscalYearFormData,
  StatementSetupAccountFormData,
  StatementSetupData,
  StatementSetupFormData,
} from "@/types/finance/finance";
import type {
  JournalEntryData,
  JournalEntryFormData,
  JournalEntryLineFormData,
} from "@/types/finance/journal";

type FetchFinanceParams = {
  page: number;
  limit: number;
  search?: string;
};

export const financeSelectOptions: Record<string, FinanceSelectOption[]> = {
  accountTypes: [
    { value: "ASSET", label: "Asset" },
    { value: "LIABILITY", label: "Liability" },
    { value: "EQUITY", label: "Equity" },
    { value: "INCOME", label: "Income" },
    { value: "EXPENSE", label: "Expense" },
  ],
  accounts: [
    { value: "1000", label: "Cash in Hand", meta: "Asset" },
    { value: "1010", label: "Bank Account", meta: "Asset" },
    { value: "2000", label: "Accounts Payable", meta: "Liability" },
    { value: "3000", label: "Owner Equity", meta: "Equity" },
    { value: "4000", label: "Sales Revenue", meta: "Income" },
    { value: "5000", label: "Operating Expense", meta: "Expense" },
  ],
  parentAccounts: [
    { value: "", label: "No Parent" },
    { value: "1000", label: "Assets" },
    { value: "2000", label: "Liabilities" },
    { value: "4000", label: "Income" },
    { value: "5000", label: "Expenses" },
  ],
  fiscalYears: [
    { value: "FY-2026", label: "FY-2026", meta: "2026-01-01 to 2026-12-31" },
    { value: "FY-2025", label: "FY-2025", meta: "2025-01-01 to 2025-12-31" },
  ],
  fiscalPeriods: [
    { value: "JAN-2026", label: "January 2026" },
    { value: "FEB-2026", label: "February 2026" },
    { value: "MAR-2026", label: "March 2026" },
    { value: "APR-2026", label: "April 2026" },
  ],
  periodStatuses: [
    { value: "OPEN", label: "Open" },
    { value: "LOCKED", label: "Locked" },
    { value: "CLOSED", label: "Closed" },
  ],
  journalStatuses: [
    { value: "DRAFT", label: "Draft" },
    { value: "POSTED", label: "Posted" },
    { value: "REVERSED", label: "Reversed" },
  ],
  referenceTypes: [
    { value: "MANUAL", label: "Manual" },
    { value: "SALES_INVOICE", label: "Sales Invoice" },
    { value: "PURCHASE_BILL", label: "Purchase Bill" },
    { value: "PAYROLL", label: "Payroll" },
    { value: "ADJUSTMENT", label: "Adjustment" },
  ],
  reportTypes: [
    { value: "BALANCE_SHEET", label: "Balance Sheet" },
    { value: "PROFIT_LOSS", label: "Profit & Loss" },
    { value: "CASH_FLOW", label: "Cash Flow" },
  ],
  calculationTypes: [
    { value: "ACCOUNT_SUM", label: "Account Sum" },
    { value: "FORMULA", label: "Formula" },
    { value: "HEADING", label: "Heading" },
    { value: "SUBTOTAL", label: "Subtotal" },
  ],
  balanceTypes: [
    { value: "DEBIT", label: "Debit" },
    { value: "CREDIT", label: "Credit" },
    { value: "NET", label: "Net" },
  ],
  branches: [
    { value: "HEAD-OFFICE", label: "Head Office", meta: "Dhaka" },
    { value: "WAREHOUSE", label: "Warehouse Branch", meta: "Savar" },
    { value: "CHITTAGONG", label: "Chittagong Branch", meta: "Chattogram" },
  ],
  costCenters: [
    { value: "CC-ADMIN", label: "Administration" },
    { value: "CC-SALES", label: "Sales Operations" },
    { value: "CC-PROD", label: "Production" },
  ],
  profitCenters: [
    { value: "PC-RETAIL", label: "Retail Business" },
    { value: "PC-WHOLESALE", label: "Wholesale Business" },
    { value: "PC-PROJECT", label: "Project Business" },
  ],
  businessPartners: [
    { value: "BP-001", label: "Acme Corp (Customer)" },
    { value: "BP-002", label: "Tech Supplier Inc (Vendor)" },
    { value: "BP-003", label: "John Doe (Employee)" },
  ],
  projects: [
    { value: "PRJ-ALPHA", label: "Project Alpha" },
    { value: "PRJ-BETA", label: "Project Beta" },
  ],
  internalOrders: [
    { value: "IO-100", label: "Marketing Event 2026" },
  ],
  lettersOfCredit: [
    { value: "LC-8832", label: "Import LC #8832" },
  ],
  loans: [
    { value: "LN-552", label: "Vehicle Loan" },
  ],
};

const accountListSeed: AccountData[] = [
  { id: 1, code: "1000", name: "Cash in Hand", accountType: "ASSET", parent: "Assets", allowPosting: true, active: true },
  { id: 2, code: "1010", name: "Bank Account", accountType: "ASSET", parent: "Assets", allowPosting: true, active: true },
  { id: 3, code: "2000", name: "Accounts Payable", accountType: "LIABILITY", parent: "Liabilities", allowPosting: true, active: true },
  { id: 4, code: "4000", name: "Sales Revenue", accountType: "INCOME", parent: "Income", allowPosting: true, active: true },
  { id: 5, code: "5000", name: "Operating Expense", accountType: "EXPENSE", parent: "Expenses", allowPosting: true, active: true },
];

const accountBalanceListSeed: AccountBalanceData[] = [
  {
    id: 1,
    account: "Cash in Hand",
    fiscalYear: "FY-2026",
    fiscalPeriod: "January 2026",
    branch: "Head Office",
    openingDebit: "150000.00",
    openingCredit: "0.00",
    periodDebit: "95000.00",
    periodCredit: "42000.00",
    closingDebit: "203000.00",
    closingCredit: "0.00",
  },
  {
    id: 2,
    account: "Bank Account",
    fiscalYear: "FY-2026",
    fiscalPeriod: "January 2026",
    branch: "Head Office",
    openingDebit: "860000.00",
    openingCredit: "0.00",
    periodDebit: "540000.00",
    periodCredit: "305000.00",
    closingDebit: "1095000.00",
    closingCredit: "0.00",
  },
  {
    id: 3,
    account: "Accounts Payable",
    fiscalYear: "FY-2026",
    fiscalPeriod: "January 2026",
    branch: "Warehouse Branch",
    openingDebit: "0.00",
    openingCredit: "275000.00",
    periodDebit: "60000.00",
    periodCredit: "180000.00",
    closingDebit: "0.00",
    closingCredit: "395000.00",
  },
];

const fiscalYearListSeed: FiscalYearData[] = [
  { id: 1, yearCode: "FY-2026", startDate: "2026-01-01", endDate: "2026-12-31", active: true, closed: false, totalPeriods: 12 },
  { id: 2, yearCode: "FY-2025", startDate: "2025-01-01", endDate: "2025-12-31", active: false, closed: true, totalPeriods: 12 },
];

const journalEntryListSeed: JournalEntryData[] = [
  {
    id: 1,
    journalNo: "JV-2026-0001",
    postingDate: "2026-01-05",
    referenceType: "MANUAL",
    referenceId: "1001",
    status: "POSTED",
    totalDebit: "25000.00",
    totalCredit: "25000.00",
  },
  {
    id: 2,
    journalNo: "JV-2026-0002",
    postingDate: "2026-01-07",
    referenceType: "SALES_INVOICE",
    referenceId: "2045",
    status: "DRAFT",
    totalDebit: "85000.00",
    totalCredit: "85000.00",
  },
];

const statementSetupListSeed: StatementSetupData[] = [
  {
    id: 1,
    serialNo: "100",
    parentSerialNo: "",
    levelNo: "1",
    reportType: "BALANCE_SHEET",
    particulars: "Assets",
    calculationType: "HEADING",
    balanceType: "DEBIT",
    visible: true,
    bold: true,
    bottomLine: false,
  },
  {
    id: 2,
    serialNo: "110",
    parentSerialNo: "100",
    levelNo: "2",
    reportType: "BALANCE_SHEET",
    particulars: "Current Assets",
    calculationType: "ACCOUNT_SUM",
    balanceType: "DEBIT",
    visible: true,
    bold: false,
    bottomLine: true,
  },
  {
    id: 3,
    serialNo: "400",
    parentSerialNo: "",
    levelNo: "1",
    reportType: "PROFIT_LOSS",
    particulars: "Revenue",
    calculationType: "ACCOUNT_SUM",
    balanceType: "CREDIT",
    visible: true,
    bold: true,
    bottomLine: false,
  },
];

export const emptyAccountFormData: AccountFormData = {
  code: "",
  name: "",
  accountType: "ASSET",
  parent: "",
  allowPosting: true,
  active: true,
};

export const emptyAccountBalanceFormData: AccountBalanceFormData = {
  account: "",
  fiscalYear: "",
  fiscalPeriod: "",
  branch: "",
  openingDebit: "0.00",
  openingCredit: "0.00",
  periodDebit: "0.00",
  periodCredit: "0.00",
  closingDebit: "0.00",
  closingCredit: "0.00",
};

export const emptyFiscalYearFormData: FiscalYearFormData = {
  yearCode: "",
  startDate: "",
  endDate: "",
  active: true,
  closed: false,
  periods: [createFiscalPeriodRow(1)],
};

export const emptyJournalEntryFormData: JournalEntryFormData = {
  journalNo: "",
  postingDate: "",
  referenceType: "MANUAL",
  referenceId: "",
  status: "DRAFT",
  totalDebit: "0.00",
  totalCredit: "0.00",
  lines: [createJournalEntryLineRow(1), createJournalEntryLineRow(2)],
};

export const emptyStatementSetupFormData: StatementSetupFormData = {
  serialNo: "",
  parentSerialNo: "",
  levelNo: "1",
  reportType: "BALANCE_SHEET",
  particulars: "",
  calculationType: "ACCOUNT_SUM",
  formula: "",
  bold: false,
  visible: true,
  bottomLine: false,
  balanceType: "NET",
  accounts: [createStatementSetupAccountRow(1)],
};

export function createFiscalPeriodRow(index: number): FiscalPeriodFormData {
  return {
    id: `period-${Date.now()}-${index}`,
    periodName: "",
    startDate: "",
    endDate: "",
    status: "OPEN",
  };
}

export function createJournalEntryLineRow(index: number): JournalEntryLineFormData {
  return {
    id: `journal-line-${Date.now()}-${index}`,
    account: "",
    debit: "0.00",
    credit: "0.00",
    costCenter: "",
    profitCenter: "",
    branch: "",
    businessPartner: "",
    project: "",
    internalOrder: "",
    letterOfCredit: "",
    loan: "",
  };
}

export function createStatementSetupAccountRow(index: number): StatementSetupAccountFormData {
  return {
    id: `statement-account-${Date.now()}-${index}`,
    account: "",
  };
}

function filterAndPaginate<T extends object>(
  records: T[],
  params: FetchFinanceParams,
): FinanceListResponse<T> {
  const search = params.search?.trim().toLowerCase() ?? "";
  const filtered = search
    ? records.filter((record) =>
        Object.values(record as Record<string, unknown>).some((value) => String(value).toLowerCase().includes(search)),
      )
    : records;

  const startIndex = (params.page - 1) * params.limit;

  return {
    data: filtered.slice(startIndex, startIndex + params.limit),
    total: filtered.length,
  };
}

export async function fetchAccounts(params: FetchFinanceParams): Promise<FinanceListResponse<AccountData>> {
  return filterAndPaginate(accountListSeed, params);
}

export async function fetchAccountBalances(
  params: FetchFinanceParams,
): Promise<FinanceListResponse<AccountBalanceData>> {
  return filterAndPaginate(accountBalanceListSeed, params);
}

const FISCAL_YEAR_BASE_PATH = "/api/v1/finance/fiscal-years";

export async function fetchFiscalYears(
  params: FetchFinanceParams,
): Promise<FinanceListResponse<FiscalYearData>> {
  const request = buildDedicatedSearchRequest(
    FISCAL_YEAR_BASE_PATH,
    params,
    params.page,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  const payload = result.data as
    | { content?: Record<string, unknown>[]; data?: Record<string, unknown>[]; totalElements?: number }
    | Record<string, unknown>[];
  const records = Array.isArray(payload)
    ? payload
    : payload?.content || payload?.data || [];
  const data = records.map((record) => ({
    id: Number(record.id ?? 0),
    yearCode: String(record.yearCode ?? ""),
    startDate: String(record.startDate ?? ""),
    endDate: String(record.endDate ?? ""),
    active: Boolean(record.active),
    closed: Boolean(record.closed),
    totalPeriods: Array.isArray(record.lines)
      ? record.lines.length
      : Number(record.totalPeriods ?? 0),
  }));

  return {
    data,
    total: Array.isArray(payload)
      ? data.length
      : payload?.totalElements ?? data.length,
  };
}

export async function fetchJournalEntries(
  params: FetchFinanceParams,
): Promise<FinanceListResponse<JournalEntryData>> {
  return filterAndPaginate(journalEntryListSeed, params);
}

const STATEMENT_SETUP_BASE_PATH = "/api/v1/finance/statement-setups";

export async function fetchStatementSetups(
  params: FetchFinanceParams,
): Promise<FinanceListResponse<StatementSetupData>> {
  const request = buildDedicatedSearchRequest(
    STATEMENT_SETUP_BASE_PATH,
    params,
    params.page,
  );
  const result = await api.get(request.endpoint, { params: request.params });
  const payload = result.data as
    | { content?: StatementSetupData[]; data?: StatementSetupData[]; totalElements?: number }
    | StatementSetupData[];
  const data = Array.isArray(payload)
    ? payload
    : payload?.content || payload?.data || [];

  return {
    data,
    total: Array.isArray(payload)
      ? payload.length
      : payload?.totalElements ?? data.length,
  };
}

export async function fetchStatementSetupById(id: string | number): Promise<StatementSetupFormData> {
  const { data } = await api.get(`${STATEMENT_SETUP_BASE_PATH}/${id}`);
  
  if (data.accounts && Array.isArray(data.accounts)) {
    data.accounts = data.accounts.map((row: any) => ({
      ...row,
      account: row.account && typeof row.account === 'object' ? String(row.account.id) : String(row.account || "")
    }));
  }
  
  return data;
}

export async function createStatementSetup(payload: StatementSetupFormData): Promise<StatementSetupData> {
  const formattedPayload = { ...payload };
  if (formattedPayload.accounts) {
    formattedPayload.accounts = formattedPayload.accounts.map((row: any) => ({
      ...row,
      account: { id: parseInt(row.account) }
    }));
  }
  const { data } = await api.post('/api/v1/finance/statement-setups', formattedPayload);
  return data;
}

export async function updateStatementSetup(id: string | number, payload: StatementSetupFormData): Promise<StatementSetupData> {
  const formattedPayload = { ...payload };
  if (formattedPayload.accounts) {
    formattedPayload.accounts = formattedPayload.accounts.map((row: any) => ({
      ...row,
      account: { id: parseInt(row.account) }
    }));
  }
  const { data } = await api.put(`/api/v1/finance/statement-setups/${id}`, formattedPayload);
  return data;
}

export async function deleteStatementSetup(id: string | number): Promise<void> {
  await api.delete(`/api/v1/finance/statement-setups/${id}`);
}


export function findAccountFormData(id: string | null): AccountFormData {
  const record = accountListSeed.find((item) => String(item.id) === String(id));

  if (!record) return { ...emptyAccountFormData };

  return {
    code: record.code,
    name: record.name,
    accountType: record.accountType,
    parent: record.parent,
    allowPosting: record.allowPosting,
    active: record.active,
  };
}

export function findAccountBalanceFormData(id: string | null): AccountBalanceFormData {
  const record = accountBalanceListSeed.find((item) => String(item.id) === String(id));

  if (!record) return { ...emptyAccountBalanceFormData };

  return {
    account: record.account,
    fiscalYear: record.fiscalYear,
    fiscalPeriod: record.fiscalPeriod,
    branch: record.branch,
    openingDebit: String(record.openingDebit),
    openingCredit: String(record.openingCredit),
    periodDebit: String(record.periodDebit),
    periodCredit: String(record.periodCredit),
    closingDebit: String(record.closingDebit),
    closingCredit: String(record.closingCredit),
  };
}

export function findFiscalYearFormData(id: string | null): FiscalYearFormData {
  const record = fiscalYearListSeed.find((item) => String(item.id) === String(id));

  if (!record) return { ...emptyFiscalYearFormData, periods: [createFiscalPeriodRow(1)] };

  return {
    yearCode: record.yearCode,
    startDate: record.startDate,
    endDate: record.endDate,
    active: record.active,
    closed: record.closed,
    periods: [
      { id: "period-1", periodName: "January 2026", startDate: "2026-01-01", endDate: "2026-01-31", status: "OPEN" },
      { id: "period-2", periodName: "February 2026", startDate: "2026-02-01", endDate: "2026-02-28", status: "OPEN" },
      { id: "period-3", periodName: "March 2026", startDate: "2026-03-01", endDate: "2026-03-31", status: "LOCKED" },
    ],
  };
}

export function findJournalEntryFormData(id: string | null): JournalEntryFormData {
  const record = journalEntryListSeed.find((item) => String(item.id) === String(id));

  if (!record) return { ...emptyJournalEntryFormData, lines: [createJournalEntryLineRow(1), createJournalEntryLineRow(2)] };

  return {
    journalNo: record.journalNo,
    postingDate: record.postingDate,
    referenceType: record.referenceType,
    referenceId: String(record.referenceId),
    status: record.status,
    totalDebit: String(record.totalDebit),
    totalCredit: String(record.totalCredit),
    lines: [
      {
        id: "journal-line-1",
        account: "1000",
        debit: String(record.totalDebit),
        credit: "0.00",
        costCenter: "CC-ADMIN",
        profitCenter: "PC-RETAIL",
        branch: "HEAD-OFFICE",
        businessPartner: "",
        project: "",
        internalOrder: "",
        letterOfCredit: "",
        loan: "",
      },
      {
        id: "journal-line-2",
        account: "4000",
        debit: "0.00",
        credit: String(record.totalCredit),
        costCenter: "CC-SALES",
        profitCenter: "PC-RETAIL",
        branch: "HEAD-OFFICE",
        businessPartner: "",
        project: "",
        internalOrder: "",
        letterOfCredit: "",
        loan: "",
      },
    ],
  };
}

export function findStatementSetupFormData(id: string | null): StatementSetupFormData {
  const record = statementSetupListSeed.find((item) => String(item.id) === String(id));

  if (!record) return { ...emptyStatementSetupFormData, accounts: [createStatementSetupAccountRow(1)] };

  return {
    serialNo: String(record.serialNo),
    parentSerialNo: String(record.parentSerialNo || ""),
    levelNo: String(record.levelNo),
    reportType: record.reportType,
    particulars: record.particulars,
    calculationType: record.calculationType,
    formula: record.calculationType === "FORMULA" ? "110 + 120 - 130" : "",
    bold: record.bold,
    visible: record.visible,
    bottomLine: record.bottomLine,
    balanceType: record.balanceType,
    accounts: [
      { id: "statement-account-1", account: "1000" },
      { id: "statement-account-2", account: "1010" },
    ],
  };
}
