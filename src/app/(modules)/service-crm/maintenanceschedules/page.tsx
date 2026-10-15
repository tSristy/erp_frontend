"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import type { MaintenanceScheduleRecord } from "@/types/service-crm/maintenance-schedule";
import { searchMaintenanceSchedules, deleteMaintenanceSchedule } from "@/services/service-crm/maintenance-schedule-service";
import { fetchRegisteredProductOptions } from "@/services/service-crm/registered-product-service";

const getColumns = (registeredProductMap: Record<string, string>): Column<MaintenanceScheduleRecord>[] => [
  {
    header: "ID",
    key: "id",
    render: (record) => (
      <span className="font-mono text-xs font-semibold text-slate-500">
        #{record.id}
      </span>
    ),
  },
  {
    header: "Registered Product",
    key: "product",
    render: (record) => {
      const prodId = String(record.registeredProductId ?? record.registeredProduct?.id ?? "");
      const mapLabel = registeredProductMap[prodId];
      const prodName = record.registeredProduct?.productName || record.registeredProduct?.product?.name;
      const sn = record.registeredProduct?.serialNumber;
      const label = mapLabel || (prodName ? `${prodName}${sn ? ` [SN: ${sn}]` : ""}` : (sn ? `SN: ${sn}` : (prodId ? `Product #${prodId}` : "—")));
      return (
        <span className="font-medium text-slate-700">
          {label}
        </span>
      );
    },
  },
  {
    header: "Scheduled Date",
    key: "scheduledDate",
    render: (record) => (
      <span className="font-semibold text-slate-900">
        {record.scheduledDate || "—"}
      </span>
    ),
  },
  {
    header: "Maintenance Type",
    key: "maintenanceType",
    render: (record) => (
      <span className="text-slate-600">{record.maintenanceType || "—"}</span>
    ),
  },
  {
    header: "Status",
    key: "status",
    render: (record) => (
      <Badge
        variant={
          record.status === "COMPLETED"
            ? "success"
            : record.status === "CANCELLED"
              ? "error"
              : record.status === "IN_PROGRESS"
                ? "warning"
                : "blue"
        }
      >
        {record.status || "—"}
      </Badge>
    ),
  },
];

export default function MaintenanceSchedulesPage() {
  const router = useRouter();
  const [data, setData] = useState<MaintenanceScheduleRecord[]>([]);
  const [registeredProductMap, setRegisteredProductMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const itemsPerPage = 10;

  useEffect(() => {
    let cancelled = false;
    fetchRegisteredProductOptions()
      .then((options) => {
        if (!cancelled) {
          setRegisteredProductMap(Object.fromEntries(
            options.map((option) => [option.value, option.label]),
          ));
        }
      })
      .catch((err) => console.error("Unable to load registered product labels", err));
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        setError("");

        const result = await searchMaintenanceSchedules({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (err) {
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
          setError(
            err instanceof Error
              ? err.message
              : "Failed to fetch records.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, reloadKey]);

  async function handleDelete(record: { id: string | number }) {
    if (deletingId !== null || !window.confirm("Delete this maintenance schedule? This action cannot be undone.")) {
      return;
    }

    setDeletingId(String(record.id));
    setError("");
    try {
      await deleteMaintenanceSchedule(record.id);
      // A new GET is the source of truth; never hide failures or remove only locally.
      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((previous) => previous - 1);
      }
      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete maintenance schedule.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Maintenance Schedules
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Plan and monitor scheduled customer product maintenance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/service-crm/maintenanceschedules/new")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      <div className="relative mb-6 max-w-lg">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />
        <input
          value={searchTerm}
          onChange={(event) => {
            setSearchTerm(event.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search maintenance schedules..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
        />
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white px-6 py-20 text-center text-sm text-slate-400 shadow-sm">
          Loading records...
        </div>
      ) : (
        <DataTable
          columns={getColumns(registeredProductMap)}
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => router.push(`/service-crm/maintenanceschedules/${record.id}`)}
          onView={(record) => router.push(`/service-crm/maintenanceschedules/${record.id}/view`)}
          onDelete={(record) => void handleDelete(record)}
          showDeleteIcon
        />
      )}
    </div>
  );
}
