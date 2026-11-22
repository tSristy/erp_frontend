"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Landmark,
  Plus,
  RefreshCw,
  Scale,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "@/utils/api.service";
import { Badge } from "@/components/ui/Badge";

interface LookupOption {
  id: number;
  code: string;
  name: string;
  accountType?: string;
}

interface OpeningBalanceRow {
  rowKey: string;
  accountId: string;
  accountCode: string;
  branchId: string;
  branchCode: string;
  debit: string;
  credit: string;
  businessPartnerId: string;
  businessPartnerCode: string;
  costCenterId: string;
  costCenterCode: string;
  projectId: string;
  projectCode: string;
  remarks: string;
}

interface PostedOpeningJournal {
  id: number;
  journalNo: string;
  postingDate: string;
  referenceType: string;
  status: string;
  totalDebit: number;
  totalCredit: number;
  lines?: Array<{
    id: number;
    debit: number;
    credit: number;
    account?: { id: number; code: string; name: string };
  }>;
}

function createEmptyRow(): OpeningBalanceRow {
  return {
    rowKey: `ob-row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    accountId: "",
    accountCode: "",
    branchId: "",
    branchCode: "",
    debit: "",
    credit: "",
    businessPartnerId: "",
    businessPartnerCode: "",
    costCenterId: "",
    costCenterCode: "",
    projectId: "",
    projectCode: "",
    remarks: "",
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export default function OpeningLedgerBalancePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [postingDate, setPostingDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [journalNo, setJournalNo] = useState<string>("");
  const [autoBalanceToEquity, setAutoBalanceToEquity] = useState<boolean>(true);
  const [offsetAccountId, setOffsetAccountId] = useState<string>("");
  const [rows, setRows] = useState<OpeningBalanceRow[]>(() => [
    createEmptyRow(),
    createEmptyRow(),
  ]);

  const [accounts, setAccounts] = useState<LookupOption[]>([]);
  const [branches, setBranches] = useState<LookupOption[]>([]);
  const [businessPartners, setBusinessPartners] = useState<LookupOption[]>([]);
  const [costCenters, setCostCenters] = useState<LookupOption[]>([]);
  const [projects, setProjects] = useState<LookupOption[]>([]);
  const [history, setHistory] = useState<PostedOpeningJournal[]>([]);

  const [loadingLookups, setLoadingLookups] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string>("");
  const [successBanner, setSuccessBanner] = useState<string>("");

  const extractArray = (res: { success?: boolean; data?: unknown }): Record<string, unknown>[] => {
    if (!res?.success || !res.data) return [];
    if (Array.isArray(res.data)) return res.data as Record<string, unknown>[];
    const obj = res.data as { content?: unknown[]; data?: unknown[] };
    if (Array.isArray(obj.content)) return obj.content as Record<string, unknown>[];
    if (Array.isArray(obj.data)) return obj.data as Record<string, unknown>[];
    return [];
  };

  const loadHistory = useCallback(async () => {
    const res = await api.get("/api/v1/finance/opening-balances").catch(() => ({
      success: false,
      data: [],
    }));
    const list = extractArray(res) as unknown as PostedOpeningJournal[];
    setHistory(list);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        setLoadingLookups(true);
        const [accRes, brRes, bpRes, ccRes, prjRes] = await Promise.all([
          api.get("/api/v1/finance/accounts").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/organization/branches").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/inventory/business-partners").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/finance/cost-centers").catch(() => ({ success: false, data: [] })),
          api.get("/api/v1/finance/projects").catch(() => ({ success: false, data: [] })),
        ]);
        if (cancelled) return;

        const mapLookup = (arr: Record<string, unknown>[]): LookupOption[] =>
          arr
            .filter((x) => x && x.id !== undefined)
            .map((x) => ({
              id: Number(x.id),
              code: String(x.code || ""),
              name: String(x.name || x.code || `#${x.id}`),
              accountType: x.accountType ? String(x.accountType) : undefined,
            }));

        const mappedAccounts = mapLookup(extractArray(accRes));
        setAccounts(mappedAccounts);
        setBranches(mapLookup(extractArray(brRes)));
        setBusinessPartners(mapLookup(extractArray(bpRes)));
        setCostCenters(mapLookup(extractArray(ccRes)));
        setProjects(mapLookup(extractArray(prjRes)));

        const defaultEquity = mappedAccounts.find(
          (a) => a.code === "3999" || a.name.toLowerCase().includes("opening balance"),
        );
        if (defaultEquity) {
          setOffsetAccountId(String(defaultEquity.id));
        }

        await loadHistory();
      } finally {
        if (!cancelled) setLoadingLookups(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [loadHistory]);

  const totals = useMemo(() => {
    let debit = 0;
    let credit = 0;
    for (const r of rows) {
      const d = parseFloat(r.debit || "0");
      const c = parseFloat(r.credit || "0");
      if (!Number.isNaN(d) && d > 0) debit += d;
      if (!Number.isNaN(c) && c > 0) credit += c;
    }
    const diff = Number((debit - credit).toFixed(2));
    return {
      totalDebit: Number(debit.toFixed(2)),
      totalCredit: Number(credit.toFixed(2)),
      difference: diff,
      isBalanced: Math.abs(diff) < 0.005,
    };
  }, [rows]);

  const updateRow = (rowKey: string, patch: Partial<OpeningBalanceRow>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowKey !== rowKey) return r;
        const updated = { ...r, ...patch };
        if (patch.accountId !== undefined) {
          const found = accounts.find((a) => String(a.id) === patch.accountId);
          updated.accountCode = found?.code || "";
        }
        if (patch.branchId !== undefined) {
          const found = branches.find((b) => String(b.id) === patch.branchId);
          updated.branchCode = found?.code || "";
        }
        if (patch.businessPartnerId !== undefined) {
          const found = businessPartners.find((bp) => String(bp.id) === patch.businessPartnerId);
          updated.businessPartnerCode = found?.code || "";
        }
        if (patch.costCenterId !== undefined) {
          const found = costCenters.find((cc) => String(cc.id) === patch.costCenterId);
          updated.costCenterCode = found?.code || "";
        }
        if (patch.projectId !== undefined) {
          const found = projects.find((p) => String(p.id) === patch.projectId);
          updated.projectCode = found?.code || "";
        }
        return updated;
      }),
    );
  };

  const addRow = () => {
    setRows((prev) => [...prev, createEmptyRow()]);
  };

  const removeRow = (rowKey: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r.rowKey !== rowKey) : prev));
  };

  const handleDownloadSampleCsv = () => {
    const sampleAcc1 = accounts[0]?.code || "1010";
    const sampleAcc2 = accounts[1]?.code || "1100";
    const sampleAcc3 = accounts[2]?.code || "2100";
    const sampleBranch = branches[0]?.code || "";
    const sampleBp1 = businessPartners[0]?.code || "";
    const sampleBp2 = businessPartners[1]?.code || "";
    const sampleCc = costCenters[0]?.code || "";
    const samplePrj = projects[0]?.code || "";

    const csvContent = [
      "postingDate,accountCode,branchCode,debit,credit,businessPartnerCode,costCenterCode,projectCode,remarks",
      `${postingDate},${sampleAcc1},${sampleBranch},250000.00,0.00,,,,Opening Bank/Cash Balance`,
      `${postingDate},${sampleAcc2},${sampleBranch},75000.00,0.00,${sampleBp1},${sampleCc},${samplePrj},Opening Customer Receivable`,
      `${postingDate},${sampleAcc3},${sampleBranch},0.00,45000.00,${sampleBp2},,,Opening Vendor Payable`,
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "opening_ledger_balance_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorBanner("");
    setSuccessBanner("");

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lines.length < 2) {
        setErrorBanner("The uploaded CSV file is empty or only contains headers.");
        return;
      }

      const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
      const idxDate = headers.findIndex((h) => h.includes("date"));
      const idxAcc = headers.findIndex((h) => h.includes("account"));
      const idxBr = headers.findIndex((h) => h.includes("branch"));
      const idxDebit = headers.findIndex((h) => h.includes("debit"));
      const idxCredit = headers.findIndex((h) => h.includes("credit"));
      const idxBp = headers.findIndex((h) => h.includes("partner") || h.includes("customer") || h.includes("vendor") || h === "bpcode");
      const idxCc = headers.findIndex((h) => h.includes("costcenter"));
      const idxPrj = headers.findIndex((h) => h.includes("project"));
      const idxRem = headers.findIndex((h) => h.includes("remark") || h.includes("note") || h.includes("desc"));

      const parsedRows: OpeningBalanceRow[] = [];
      let detectedDate = "";

      for (let i = 1; i < lines.length; i++) {
        const cols = parseCsvLine(lines[i]);
        if (cols.every((c) => !c)) continue;

        if (idxDate >= 0 && cols[idxDate] && !detectedDate) {
          detectedDate = cols[idxDate];
        }

        const rawAccCode = idxAcc >= 0 ? cols[idxAcc] || "" : cols[0] || "";
        const rawBrCode = idxBr >= 0 ? cols[idxBr] || "" : "";
        const rawDebit = idxDebit >= 0 ? cols[idxDebit] || "0" : "0";
        const rawCredit = idxCredit >= 0 ? cols[idxCredit] || "0" : "0";
        const rawBpCode = idxBp >= 0 ? cols[idxBp] || "" : "";
        const rawCcCode = idxCc >= 0 ? cols[idxCc] || "" : "";
        const rawPrjCode = idxPrj >= 0 ? cols[idxPrj] || "" : "";
        const rawRemarks = idxRem >= 0 ? cols[idxRem] || "" : "";

        const matchedAcc = accounts.find(
          (a) =>
            a.code.toLowerCase() === rawAccCode.toLowerCase() ||
            String(a.id) === rawAccCode ||
            a.name.toLowerCase() === rawAccCode.toLowerCase(),
        );
        const matchedBr = branches.find(
          (b) =>
            b.code.toLowerCase() === rawBrCode.toLowerCase() ||
            String(b.id) === rawBrCode ||
            b.name.toLowerCase() === rawBrCode.toLowerCase(),
        );
        const matchedBp = businessPartners.find(
          (bp) =>
            bp.code.toLowerCase() === rawBpCode.toLowerCase() ||
            String(bp.id) === rawBpCode ||
            bp.name.toLowerCase() === rawBpCode.toLowerCase(),
        );
        const matchedCc = costCenters.find(
          (cc) =>
            cc.code.toLowerCase() === rawCcCode.toLowerCase() ||
            String(cc.id) === rawCcCode,
        );
        const matchedPrj = projects.find(
          (p) =>
            p.code.toLowerCase() === rawPrjCode.toLowerCase() ||
            String(p.id) === rawPrjCode,
        );

        parsedRows.push({
          rowKey: `csv-ob-${i}-${Date.now()}`,
          accountId: matchedAcc ? String(matchedAcc.id) : "",
          accountCode: matchedAcc ? matchedAcc.code : rawAccCode,
          branchId: matchedBr ? String(matchedBr.id) : "",
          branchCode: matchedBr ? matchedBr.code : rawBrCode,
          debit: rawDebit,
          credit: rawCredit,
          businessPartnerId: matchedBp ? String(matchedBp.id) : "",
          businessPartnerCode: matchedBp ? matchedBp.code : rawBpCode,
          costCenterId: matchedCc ? String(matchedCc.id) : "",
          costCenterCode: matchedCc ? matchedCc.code : rawCcCode,
          projectId: matchedPrj ? String(matchedPrj.id) : "",
          projectCode: matchedPrj ? matchedPrj.code : rawPrjCode,
          remarks: rawRemarks,
        });
      }

      if (detectedDate && /^\d{4}-\d{2}-\d{2}$/.test(detectedDate)) {
        setPostingDate(detectedDate);
      }

      if (parsedRows.length > 0) {
        setRows(parsedRows);
        setSuccessBanner(
          `Loaded ${parsedRows.length} rows from "${file.name}" into the grid. Review and click "Post Opening Ledger Balances".`,
        );
      } else {
        setErrorBanner("Could not parse any valid opening balance rows from the CSV file.");
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to parse CSV file.");
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSubmit = async () => {
    setErrorBanner("");
    setSuccessBanner("");

    const validLines = rows
      .map((r) => ({
        accountId: r.accountId ? Number(r.accountId) : null,
        accountCode: r.accountCode.trim() || null,
        branchId: r.branchId ? Number(r.branchId) : null,
        branchCode: r.branchCode.trim() || null,
        debit: parseFloat(r.debit || "0") || 0,
        credit: parseFloat(r.credit || "0") || 0,
        businessPartnerId: r.businessPartnerId ? Number(r.businessPartnerId) : null,
        businessPartnerCode: r.businessPartnerCode.trim() || null,
        costCenterId: r.costCenterId ? Number(r.costCenterId) : null,
        costCenterCode: r.costCenterCode.trim() || null,
        projectId: r.projectId ? Number(r.projectId) : null,
        projectCode: r.projectCode.trim() || null,
        remarks: r.remarks.trim() || null,
      }))
      .filter((l) => (l.accountId || l.accountCode) && (l.debit > 0 || l.credit > 0));

    if (validLines.length === 0) {
      setErrorBanner(
        "Please enter at least one row with an Account and a non-zero Debit or Credit amount.",
      );
      return;
    }

    if (!totals.isBalanced && !autoBalanceToEquity) {
      setErrorBanner(
        `Total Debit (${totals.totalDebit.toLocaleString()}) does not equal Total Credit (${totals.totalCredit.toLocaleString()}). Either balance the rows or enable "Auto-Balance to Opening Balance Equity".`,
      );
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        postingDate,
        journalNo: journalNo.trim() || null,
        autoBalanceToEquity,
        offsetAccountId: offsetAccountId ? Number(offsetAccountId) : null,
        lines: validLines,
      };

      const res = await api.post("/api/v1/finance/opening-balances", payload);
      if (!res.success) {
        setErrorBanner(res.message || "Failed to post opening ledger balances.");
        return;
      }

      const created = res.data as PostedOpeningJournal | undefined;
      setSuccessBanner(
        `Opening Ledger Balances posted successfully! Journal No: ${
          created?.journalNo || "Posted"
        }`,
      );
      setRows([createEmptyRow(), createEmptyRow()]);
      setJournalNo("");
      await loadHistory();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to upload opening balances.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-8 font-sans">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-accent-blue">
              <Landmark size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Opening Ledger Balance (Upload & Grid Entry)
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Upload CSV/Excel or manually enter General Ledger & Customer/Vendor Sub-Ledger
                opening balances.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Download size={15} />
            Download CSV Template
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-accent-blue shadow-2xs transition-all hover:bg-blue-100 hover:cursor-pointer"
          >
            <Upload size={15} />
            Upload CSV / Excel (.csv)
          </button>
        </div>
      </div>

      {errorBanner && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {successBanner && (
        <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* Configuration & Summary Bar */}
      <div className="mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5 lg:grid-cols-4">
        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Opening Balance Date
          </label>
          <input
            type="date"
            value={postingDate}
            onChange={(e) => setPostingDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Reference / Journal No (Optional)
          </label>
          <input
            type="text"
            placeholder="Auto-generated (e.g. OB-JV-...)"
            value={journalNo}
            onChange={(e) => setJournalNo(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Auto-Balance Unbalanced Difference
          </label>
          <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={autoBalanceToEquity}
              onChange={(e) => setAutoBalanceToEquity(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-accent-blue"
            />
            <span>Offset to Opening Balance Equity</span>
          </label>
        </div>

        <div>
          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Opening Balance Equity Account
          </label>
          <select
            value={offsetAccountId}
            onChange={(e) => setOffsetAccountId(e.target.value)}
            disabled={!autoBalanceToEquity}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
          >
            <option value="">Auto (3999 - Opening Balance Equity)</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.code} — {acc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Table Grid */}
      <div className="mb-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-accent-blue" />
            <h2 className="text-sm font-bold text-slate-800">
              Opening Ledger Lines ({rows.length})
            </h2>
            {loadingLookups && (
              <span className="text-xs text-slate-400">(Loading accounts & dimensions...)</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRows([createEmptyRow(), createEmptyRow()])}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:cursor-pointer"
            >
              Clear Grid
            </button>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 hover:cursor-pointer"
            >
              <Plus size={14} />
              Add Row
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/60 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-3 w-10">#</th>
                <th className="px-3 py-3 min-w-[230px]">GL Account *</th>
                <th className="px-3 py-3 min-w-[150px]">Branch</th>
                <th className="px-3 py-3 w-36 text-right">Opening Debit</th>
                <th className="px-3 py-3 w-36 text-right">Opening Credit</th>
                <th className="px-3 py-3 min-w-[180px]">Business Partner (AR/AP)</th>
                <th className="px-3 py-3 min-w-[145px]">Cost Center</th>
                <th className="px-3 py-3 min-w-[145px]">Project</th>
                <th className="px-3 py-3 min-w-[160px]">Remarks</th>
                <th className="px-3 py-3 w-12 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row, idx) => (
                <tr key={row.rowKey} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2.5 font-mono text-slate-400">{idx + 1}</td>
                  <td className="px-3 py-2.5">
                    <select
                      value={row.accountId}
                      onChange={(e) => updateRow(row.rowKey, { accountId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-accent-blue focus:outline-hidden"
                    >
                      <option value="">
                        {row.accountCode
                          ? `Code: ${row.accountCode} (Select Account)`
                          : "Select GL Account..."}
                      </option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.code} — {a.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2.5">
                    <select
                      value={row.branchId}
                      onChange={(e) => updateRow(row.rowKey, { branchId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-accent-blue focus:outline-hidden"
                    >
                      <option value="">All / Default</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code ? `${b.code} — ${b.name}` : b.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={row.debit}
                      onChange={(e) =>
                        updateRow(row.rowKey, {
                          debit: e.target.value,
                          credit: parseFloat(e.target.value) > 0 ? "" : row.credit,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 focus:border-accent-blue focus:outline-hidden"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={row.credit}
                      onChange={(e) =>
                        updateRow(row.rowKey, {
                          credit: e.target.value,
                          debit: parseFloat(e.target.value) > 0 ? "" : row.debit,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-right font-mono text-xs font-semibold text-slate-900 focus:border-accent-blue focus:outline-hidden"
                    />
                  </td>

                  <td className="px-3 py-2.5">
                    <select
                      value={row.businessPartnerId}
                      onChange={(e) =>
                        updateRow(row.rowKey, { businessPartnerId: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-accent-blue focus:outline-hidden"
                    >
                      <option value="">— Optional —</option>
                      {businessPartners.map((bp) => (
                        <option key={bp.id} value={bp.id}>
                          {bp.code ? `${bp.code} — ${bp.name}` : bp.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2.5">
                    <select
                      value={row.costCenterId}
                      onChange={(e) => updateRow(row.rowKey, { costCenterId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-accent-blue focus:outline-hidden"
                    >
                      <option value="">— Optional —</option>
                      {costCenters.map((cc) => (
                        <option key={cc.id} value={cc.id}>
                          {cc.code} — {cc.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2.5">
                    <select
                      value={row.projectId}
                      onChange={(e) => updateRow(row.rowKey, { projectId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-accent-blue focus:outline-hidden"
                    >
                      <option value="">— Optional —</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code} — {p.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-3 py-2.5">
                    <input
                      type="text"
                      placeholder="Opening note..."
                      value={row.remarks}
                      onChange={(e) => updateRow(row.rowKey, { remarks: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-accent-blue focus:outline-hidden"
                    />
                  </td>

                  <td className="px-3 py-2.5 text-center">
                    <button
                      type="button"
                      onClick={() => removeRow(row.rowKey)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:cursor-pointer"
                      title="Remove Row"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals & Submit Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <div>
              <span className="font-semibold text-slate-500">Total Debit: </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {totals.totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div>
              <span className="font-semibold text-slate-500">Total Credit: </span>
              <span className="font-mono text-sm font-bold text-slate-900">
                {totals.totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Scale size={14} className="text-slate-500" />
              <span className="font-semibold text-slate-500">Difference: </span>
              {totals.isBalanced ? (
                <Badge variant="success">Balanced (0.00)</Badge>
              ) : autoBalanceToEquity ? (
                <Badge variant="warning">
                  {Math.abs(totals.difference).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                  })}{" "}
                  → Auto-Offset to Opening Balance Equity
                </Badge>
              ) : (
                <Badge variant="neutral">
                  Unbalanced ({totals.difference.toLocaleString(undefined, { minimumFractionDigits: 2 })})
                </Badge>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-60 hover:cursor-pointer"
          >
            <Send size={14} />
            {submitting ? "Posting Opening Balances..." : "Post Opening Ledger Balances"}
          </button>
        </div>
      </div>

      {/* History of Posted Opening Balance Journals */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              Posted Opening Ledger Balance Batches
            </h3>
            <p className="text-[11px] text-slate-500">
              Audit trail of all Opening Balance Journal Entries (`referenceType = OPENING_BALANCE`).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadHistory()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:cursor-pointer"
          >
            <RefreshCw size={13} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Journal No</th>
                <th className="px-4 py-3">Posting Date</th>
                <th className="px-4 py-3">Reference Type</th>
                <th className="px-4 py-3">Lines</th>
                <th className="px-4 py-3 text-right">Total Debit</th>
                <th className="px-4 py-3 text-right">Total Credit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                    No opening ledger balance batches posted yet.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {item.journalNo}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.postingDate}</td>
                    <td className="px-4 py-3 font-mono text-slate-500">{item.referenceType}</td>
                    <td className="px-4 py-3 text-slate-600">{item.lines?.length ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-800">
                      {Number(item.totalDebit || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-800">
                      {Number(item.totalCredit || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={item.status === "POSTED" ? "success" : "neutral"}>
                        {item.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/finance/journal-voucher/${item.id}?mode=view`)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-accent-blue hover:bg-blue-50 hover:cursor-pointer"
                      >
                        <Eye size={13} />
                        View Voucher
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
