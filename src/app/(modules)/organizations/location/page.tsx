"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Filter, Plus, Search, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { deleteLocation, fetchLocations } from "@/services/organizations/location-service";
import type { LocationRecord } from "@/types/organizations/location";

export default function OrganizationLocationPage() {
  const router = useRouter();
  const [data, setData] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const itemsPerPage = 10;

  const columns: Column<LocationRecord>[] = [
    { header: "Code", key: "code", render: (item) => <span className="font-mono text-[13px] font-semibold text-slate-700">{item.code || "—"}</span> },
    { header: "Location", key: "name", render: (item) => <div className="flex flex-col"><span className="font-semibold leading-tight text-slate-900">{item.name || "—"}</span><span className="text-[11px] text-slate-500">{item.type || "No type"}</span></div> },
    { header: "Warehouse", key: "warehouse", render: (item) => <span className="text-slate-500">{item.warehouse || "—"}</span> },
    { header: "Parent", key: "parent", render: (item) => <span className="text-slate-500">{item.parent || "Root location"}</span> },
    { header: "Capacity", key: "currentCapacity", render: (item) => <span className="text-slate-500">Seq {item.sequenceNo || "—"} | Cap {item.currentCapacity || "—"}</span> },
    { header: "Status", key: "active", render: (item) => <Badge variant={item.active ? "success" : "neutral"}>{item.active ? "Active" : "Inactive"}</Badge> },
  ];

  const loadRecords = useCallback(async (cancelled = false) => {
    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchLocations({ page: currentPage, limit: itemsPerPage, search: searchTerm });
      if (!cancelled) { setData(result.data); setTotalItems(result.total); }
    } catch (error) {
      console.error("Failed to fetch locations:", error);
      if (!cancelled) { setData([]); setTotalItems(0); setErrorMessage(error instanceof Error ? error.message : "Failed to fetch locations."); }
    } finally {
      if (!cancelled) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => { let cancelled = false; loadRecords(cancelled); return () => { cancelled = true; }; }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") { router.push("/organizations/location/new"); return; }
    if (id === undefined || id === null) return;
    router.push(`/organizations/location/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: LocationRecord) => {
    if (!record.id || !confirm("Are you sure you want to delete this location?")) return;
    try { setErrorMessage(""); await deleteLocation(record.id); await loadRecords(); }
    catch (error) { console.error("Failed to delete location:", error); setErrorMessage(error instanceof Error ? error.message : "Failed to delete location."); }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between"><div><h1 className="text-xl font-semibold tracking-tight text-slate-900">Location Management</h1><p className="text-xs font-medium text-slate-500">Storage hierarchy and movement rules</p></div><button onClick={() => goToManage("create")} className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
                            >
                              <Plus size={16} strokeWidth={3} />
                              Create new</button></div>

      {errorMessage && <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">{errorMessage}</div>}

      <div className="relative mb-6"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input type="text" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }} placeholder="Search by code, name, type, or parent..." className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm shadow-sm outline-none transition-all focus:border-accent-blue" /></div>

      <div className="mb-8 flex items-center gap-2"><button className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-50"><Filter size={18} /></button><div className="flex items-center gap-2 rounded-full bg-accent-blue px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white">API Connected <X size={14} className="cursor-pointer" /></div>{["Type", "Warehouse", "Parent"].map((filter) => <button key={filter} className="flex items-center gap-2 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50">{filter} <ChevronDown size={14} /></button>)}</div>

      {loading ? <div className="py-5"><div className="z-50 h-1 w-full overflow-hidden bg-gray-200"><div className="h-full animate-linear-loading bg-blue-100" /></div><div className="animate-pulse py-20 text-center text-sm text-slate-400">Synchronizing with server...</div></div> : (
        <DataTable columns={columns} data={data} currentPage={currentPage} totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={itemsPerPage} onEdit={(record) => goToManage("edit", record.id)} onDelete={handleDelete} onView={(record) => goToManage("view", record.id)} />
      )}
    </div>
  );
}
