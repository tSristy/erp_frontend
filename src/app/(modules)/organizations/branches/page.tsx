"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { deleteBranch, fetchBranches } from "@/services/organizations/branch-service";
import { fetchCompanyOptions } from "@/services/organizations/company-service";
import type { BranchRecord } from "@/types/organizations/branch";

export default function OrganizationBranchesPage() {
  const router = useRouter();
  const [data, setData] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const companyNameById = useRef(new Map<string, string>());
  const itemsPerPage = 10;

  const columns: Column<BranchRecord>[] = [
    { header: "Code", key: "code", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.code || "—"}</span> },
    {
      header: "Branch Details",
      key: "name",
      render: (item) => (
        <div className="flex flex-col"><span className="font-semibold leading-tight text-slate-900">{item.name || "—"}</span><span className="text-[11px] text-slate-500">{item.email || "No email"}</span></div>
      ),
    },
    { header: "Company", key: "company", className: "text-slate-500" },
    { header: "Contact", key: "phone", className: "text-slate-500" },
    { header: "Status", key: "active", render: (item) => <Badge variant={item.active ? "success" : "neutral"}>{item.headOffice ? `Head Office · ${item.active ? "Active" : "Inactive"}` : item.active ? "Active" : "Inactive"}</Badge> },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const result = await fetchBranches({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;

      const records = result.data.map((branch) => {
        const companyId = branch.companyId === null || branch.companyId === undefined
          ? ""
          : String(branch.companyId);

        return {
          ...branch,
          company: branch.company || companyNameById.current.get(companyId) || (companyId ? `Company #${companyId}` : ""),
        };
      });

      setData(records);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch branches:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to fetch branches.");
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  useEffect(() => {
    let cancelled = false;

    async function loadCompanyNames() {
      try {
        const companyOptions = await fetchCompanyOptions();
        if (cancelled) return;

        companyNameById.current = new Map(
          companyOptions.map((company) => [company.value, company.label]),
        );
        setData((records) => records.map((branch) => {
          const companyId = branch.companyId === null || branch.companyId === undefined
            ? ""
            : String(branch.companyId);

          return {
            ...branch,
            company: branch.company || companyNameById.current.get(companyId) || (companyId ? `Company #${companyId}` : ""),
          };
        }));
      } catch (error) {
        console.warn("Failed to resolve branch company names:", error);
      }
    }

    void loadCompanyNames();
    return () => {
      cancelled = true;
    };
  }, []);


  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") { router.push("/organizations/branches/new"); return; }
    if (id === undefined || id === null) return;
    const encodedId = encodeURIComponent(String(id));
    router.push(`/organizations/branches/${encodedId}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: BranchRecord) => {
    if (record.id === "" || record.id === null || record.id === undefined) return;
    if (!confirm("Are you sure you want to delete this branch?")) return;

    try {
      setErrorMessage("");
      await deleteBranch(record.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete branch:", error);
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete branch.");
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div><h1 className="text-xl font-semibold tracking-tight text-slate-900">Branch Management</h1><p className="text-xs font-medium text-slate-500">Organization branch records</p></div>
        <button onClick={() => goToManage("create")} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                              >
                                <Plus size={16} strokeWidth={3} />
                                Create new</button>
      </div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="relative mb-6"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input type="text" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }} placeholder="Search by code, branch, company, or email..." className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue" /></div>

      <div className="mb-8 flex items-center gap-2"><button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50"><Filter size={18} /></button><div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">API Connected <X size={14} className="cursor-pointer" /></div>{["Company", "Type"].map((filter) => <button key={filter} className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50">{filter} <ChevronDown size={14} /></button>)}</div>

      {loading ? <div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Synchronizing with server...</div></div> : (
        <DataTable columns={columns} data={data} currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={itemsPerPage} onEdit={(record) => goToManage("edit", record.id)} onDelete={handleDelete} onView={(record) => goToManage("view", record.id)} />
      )}
    </div>
  );
}
