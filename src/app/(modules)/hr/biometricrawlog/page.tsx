"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react"; import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { BiometricRawLogData } from "@/types/hr/biometric-raw-log";
import type { HrSelectOption } from "@/types/hr/hr";
import { fetchBiometricRawLogs } from "@/services/hr/biometric-raw-log-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBiometricDevices } from "@/services/hr/biometric-device-service";

export default function BiometricRawLogPage() {
  const [data, setData] = useState<BiometricRawLogData[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<HrSelectOption[]>([]);
  const [deviceOptions, setDeviceOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  const requestSequence = useRef(0);
  const itemsPerPage = 20;

  const employeeNameById = useMemo(
    () =>
      Object.fromEntries(
        employeeOptions.map((option) => [option.value, option.label]),
      ) as Record<string, string>,
    [employeeOptions],
  );

  const deviceNameById = useMemo(
    () =>
      Object.fromEntries(
        deviceOptions.map((option) => [option.value, option.label]),
      ) as Record<string, string>,
    [deviceOptions],
  );

  const columns: Column<BiometricRawLogData>[] = [
    {
      header: "Device",
      key: "device",
      render: (record) => (
        <span className="font-semibold text-slate-900">
          {record.device ||
            (record.deviceId
              ? deviceNameById[String(record.deviceId)]
              : "") ||
            (record.deviceId ? `Device #${record.deviceId}` : "—")}
        </span>
      ),
    },
    {
      header: "Employee / Device User",
      key: "employee",
      render: (record) => (
        <div className="flex flex-col">
          <span className="text-slate-700">
            {record.employee ||
              (record.employeeId
                ? employeeNameById[String(record.employeeId)]
                : "") ||
              "—"}
          </span>
          <span className="font-mono text-xs text-slate-500">
            {record.deviceUserId || "—"}
          </span>
        </div>
      ),
    },
    {
      header: "Log Time",
      key: "logTime",
      render: (record) => (
        <span className="font-mono text-xs text-slate-500">
          {record.logTime?.replace("T", " ") || "—"}
        </span>
      ),
    },
    {
      header: "Punch Type",
      key: "punchType",
      render: (record) => (
        <span className="text-slate-600">{record.punchType || "—"}</span>
      ),
    },
    {
      header: "Verify Mode",
      key: "verifyMode",
      render: (record) => (
        <span className="text-slate-500">{record.verifyMode || "—"}</span>
      ),
    },
    {
      header: "Processed",
      key: "processed",
      render: (record) => (
        <span
          className={`text-xs font-semibold ${record.processed === true
            ? "text-emerald-600"
            : record.processed === false
              ? "text-amber-600"
              : "text-slate-400"
            }`}
        >
          {record.processed === true
            ? "Yes"
            : record.processed === false
              ? "No"
              : "—"}
        </span>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [logsResult, employeesResult, devicesResult] =
        await Promise.allSettled([
          fetchBiometricRawLogs({
            page: currentPage,
            limit: itemsPerPage,
            search: searchTerm,
          }),
          fetchEmployeeOptions(),
          fetchBiometricDevices({
            page: 1,
            limit: 500,
          }),
        ]);

      if (requestId !== requestSequence.current) {
        return;
      }

      if (logsResult.status === "rejected") {
        throw logsResult.reason;
      }

      setData(logsResult.value.data);
      setTotalItems(logsResult.value.total);

      setEmployeeOptions(
        employeesResult.status === "fulfilled"
          ? employeesResult.value
          : [],
      );

      setDeviceOptions(
        devicesResult.status === "fulfilled"
          ? devicesResult.value.data.map((device) => ({
            value: String(device.id),
            label: String(
              device.deviceName ||
              device.deviceCode ||
              device.id,
            ),
            meta: device.deviceCode
              ? String(device.deviceCode)
              : undefined,
          }))
          : [],
      );
    } catch (error) {
      if (requestId !== requestSequence.current) {
        return;
      }

      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch biometric raw logs.",
      );
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
      }
    }
  }, [currentPage, searchTerm]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadRecords();
    }, 400);

    return () => {
      clearTimeout(timeout);
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-xl font-semibold text-slate-900">
          Biometric Raw Logs
        </h1>
        <p className="text-xs font-medium text-slate-500">
          Read-only biometric device events received from the backend.
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
          {errorMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search raw biometric logs..."
        records={data}
        filterLabels={[]}
        filterValues={listFilters}
        onFilterChange={(values) => {
          setListFilters(values);
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <div className="py-20 text-center text-sm text-slate-400">
          Synchronizing with server...
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredData}
          currentPage={currentPage}
          totalPages={Math.max(
            1,
            Math.ceil(totalItems / itemsPerPage),
          )}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
        />
      )}
    </div>
  );
}
