"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { BiometricDeviceData } from "@/types/hr/biometric-device";
import { deleteBiometricDevice, fetchBiometricDevices } from "@/services/hr/biometric-device-service";

export default function BiometricdevicePage() {
  const router = useRouter();
  const [data, setData] = useState<BiometricDeviceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);

  const itemsPerPage = 10;
  const permissions = ["hr-create", "hr-edit", "hr-view", "hr-delete"];
  const canCreate = permissions.includes("hr-create");
  const canEdit = permissions.includes("hr-edit");
  const canDelete = permissions.includes("hr-delete");

  const columns: Column<BiometricDeviceData>[] = [
    {
      header: "Device",
      key: "deviceName",
      render: (record) => (
        <div className="flex flex-col">
          <span className="font-semibold leading-tight text-slate-900">{record.deviceName || "—"}</span>
          <span className="font-mono text-xs text-slate-500">{record.deviceCode || "—"}</span>
        </div>
      ),
    },
    {
      header: "IP Address",
      key: "ipAddress",
      render: (record) => <span className="font-mono text-slate-500">{record.ipAddress || "—"}</span>,
    },
    {
      header: "Port",
      key: "port",
      render: (record) => <span className="font-mono text-slate-500">{record.port || "—"}</span>,
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");
      const result = await fetchBiometricDevices({
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      });

      if (requestId !== requestSequence.current) return;
      setData(result.data);
      setTotalItems(result.total);
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch biometric devices:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch biometric devices.",
      );
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRecords();
    }, 400);

    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (mode: "create" | "edit" | "view", id?: string | number) => {
    if (mode === "create") {
      router.push("/hr/biometricdevice/new");
      return;
    }

    if (id === undefined || id === null || String(id).trim() === "") return;
    const encodedId = encodeURIComponent(String(id));
    router.push(`/hr/biometricdevice/${encodedId}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (record: BiometricDeviceData) => {
    if (record.id === "" || record.id === null || record.id === undefined) return;
    if (!confirm(`Delete biometric device "${record.deviceName || record.deviceCode}"?`)) return;

    try {
      setErrorMessage("");
      await deleteBiometricDevice(record.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete biometric device:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete biometric device.",
      );
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Biometric Device Management</h1>
          <p className="text-xs font-medium text-slate-500">Maintain biometric attendance device setup.</p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
          >
            <Plus size={16} strokeWidth={3} />
            Create new
          </button>
        )}
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by device code, name, IP or port..."
        records={data}
        filterLabels={["Location", "Status"]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">Synchronizing with server...</div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={canEdit ? (record) => goToManage("edit", record.id) : undefined}
          onDelete={canDelete ? handleDelete : undefined}
          onView={(record) => goToManage("view", record.id)}
        />
      )}
    </div>
  );
}
