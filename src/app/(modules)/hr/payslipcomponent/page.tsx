"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { PayslipComponentData } from "@/types/hr/payslip-component";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchPayslipOptions } from "@/services/hr/payslip-service";
import { fetchSalaryComponentOptions } from "@/services/hr/salary-component-service";
import { deletePayslipComponent, fetchPayslipComponents } from "@/services/hr/payslip-component-service";

export default function PayslipComponentPage() {
  const router = useRouter();
  const [data, setData] = useState<PayslipComponentData[]>([]);
  const [payslips, setPayslips] = useState<HrSelectOption[]>([]);
  const [salaryComponents, setSalaryComponents] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const payslipById = useMemo(() => Object.fromEntries(payslips.map((item) => [item.value, item.label])) as Record<string, string>, [payslips]);
  const componentById = useMemo(() => Object.fromEntries(salaryComponents.map((item) => [item.value, item.label])) as Record<string, string>, [salaryComponents]);
  const columns: Column<PayslipComponentData>[] = [
    { header: "Payslip", key: "payslip", render: (record) => <span className="font-semibold text-slate-900">{record.payslip || (record.payslipId ? payslipById[String(record.payslipId)] : "") || (record.payslipId ? `Payslip #${record.payslipId}` : "—")}</span> },
    { header: "Salary Component", key: "salaryComponent", render: (record) => <span className="text-slate-700">{record.salaryComponent || (record.salaryComponentId ? componentById[String(record.salaryComponentId)] : "") || (record.salaryComponentId ? `Component #${record.salaryComponentId}` : "—")}</span> },
    { header: "Type", key: "type", render: (record) => <Badge variant={record.type === "Deduction" ? "error" : "success"}>{record.type || "—"}</Badge> },
    { header: "Amount", key: "amount", className: "font-mono text-xs font-semibold text-slate-700" },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;
    try {
      setLoading(true); setErrorMessage("");
      const [records, payslipOptions, componentOptions] = await Promise.allSettled([
        fetchPayslipComponents({ page: currentPage, limit: itemsPerPage, search: searchTerm }),
        fetchPayslipOptions(),
        fetchSalaryComponentOptions(),
      ]);
      if (requestId !== requestSequence.current) return;
      if (records.status === "rejected") throw records.reason;
      setData(records.value.data); setTotalItems(records.value.total);
      setPayslips(payslipOptions.status === "fulfilled" ? payslipOptions.value : []);
      setSalaryComponents(componentOptions.status === "fulfilled" ? componentOptions.value : []);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      setData([]); setTotalItems(0); setErrorMessage(error instanceof Error ? error.message : "Failed to fetch payslip components.");
    } finally { if (requestId === requestSequence.current) setLoading(false); }
  }, [currentPage, searchTerm]);

  useEffect(() => { const timer = setTimeout(() => void loadRecords(), 400); return () => { clearTimeout(timer); requestSequence.current += 1; }; }, [loadRecords]);
  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => { if (mode === "create") { router.push("/hr/payslipcomponent/new"); return; } if (id === undefined || id === null) return; router.push(`/hr/payslipcomponent/${encodeURIComponent(String(id))}${mode === "view" ? "?mode=view" : ""}`); };
  const handleDelete = async (record: PayslipComponentData) => { if (!confirm("Delete this payslip component?")) return; try { setErrorMessage(""); await deletePayslipComponent(record.id); if (data.length === 1 && currentPage > 1) setCurrentPage((page) => page - 1); else await loadRecords(); } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Failed to delete payslip component."); } };

  return <div className="min-h-screen bg-white p-10 font-sans"><div className="mb-10 flex items-center justify-between"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">Payslip Component Management</h1><p className="text-xs font-medium text-slate-500">Manage persisted earning and deduction rows under payslips.</p></div><button type="button" onClick={() => goToManage("create")} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white hover:bg-blue-700"><Plus size={16} strokeWidth={3}/>Add Payslip Component</button></div>{errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{errorMessage}</div>}<div className="relative mb-6"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18}/><input value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }} placeholder="Search payslip components..." className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none focus:border-accent-blue"/></div><div className="mb-8 flex items-center gap-2"><button className="rounded-lg border border-slate-200 p-2 text-slate-500"><Filter size={18}/></button><div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-[11px] font-bold uppercase text-white">API Connected <X size={14}/></div><button className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs text-slate-600">Type <ChevronDown size={14}/></button></div>{loading ? <div className="py-20 text-center text-sm text-slate-400">Synchronizing with server...</div> : <DataTable columns={columns} data={data} currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={itemsPerPage} onEdit={(record) => goToManage("edit", record.id)} onDelete={handleDelete} onView={(record) => goToManage("view", record.id)} />}</div>;
}
