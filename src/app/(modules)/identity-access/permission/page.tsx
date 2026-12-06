"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { type ListFilterValues } from "@/components/ui/ListToolbar";
import {
  deletePermission,
  fetchPermissionModuleOptions,
  fetchPermissions,
} from "@/services/identity-access/permission-service";
import type { IamSelectOption, PermissionData } from "@/types/identity-access/iam";

const PAGE_SIZE = 10;
const FILTER_FETCH_SIZE = 500;
const MAX_FILTER_PAGES = 100;
const ACTION_TYPES = ["CREATE", "READ", "UPDATE", "DELETE", "APPROVE", "EXPORT"];

type FilterFetchResult = {
  records: PermissionData[];
  warning: string;
};

function normalizeCode(value: string) {
  return value.trim().toUpperCase();
}

/**
 * The permissions endpoint does not expose a verified server-side module filter.
 * Read its pages before filtering by module code. If the API ignores page/size,
 * keep the unique records that were returned and warn rather than throwing a
 * React dev-overlay error or claiming that incomplete results are complete.
 */
async function fetchPermissionsForFilter(search: string): Promise<FilterFetchResult> {
  const records = new Map<number, PermissionData>();
  const finish = (warning = ""): FilterFetchResult => ({
    records: Array.from(records.values()),
    warning,
  });

  for (let page = 1; page <= MAX_FILTER_PAGES; page += 1) {
    let result: Awaited<ReturnType<typeof fetchPermissions>>;
    try {
      result = await fetchPermissions({ page, limit: FILTER_FETCH_SIZE, search });
    } catch (error) {
      if (records.size === 0) throw error;
      return finish(
        `Only ${records.size} permission records could be loaded. ` +
        `Additional pages failed; module filter results may be incomplete.`,
      );
    }

    if (result.data.length === 0) {
      return result.total > records.size
        ? finish(`Only ${records.size} of ${result.total} permissions were returned. Filter results may be incomplete.`)
        : finish();
    }

    const previousCount = records.size;
    result.data.forEach((item) => records.set(item.id, item));

    // The endpoint returned an unpaginated array larger than our requested page.
    if (page === 1 && result.data.length > FILTER_FETCH_SIZE) {
      return result.total > records.size
        ? finish(`Only ${records.size} of ${result.total} permissions were returned. Filter results may be incomplete.`)
        : finish();
    }

    // A backend with a reliable cumulative total tells us when to stop.
    if (result.total > result.data.length && records.size >= result.total) {
      return finish();
    }

    // A short first response with total <= returned rows is a complete result.
    // This is the missing case that caused the unnecessary second request.
    if (page === 1 && result.data.length < FILTER_FETCH_SIZE && result.total <= records.size) {
      return finish();
    }

    // If page N repeats page N-1 and the server still claims more records,
    // do not fabricate a complete dataset or crash the entire page.
    if (records.size === previousCount) {
      return finish(
        `The Permission API returned repeated records for another page. ` +
        `Loaded ${records.size}${result.total > records.size ? ` of ${result.total}` : ""} permissions; ` +
        `module filter results may be incomplete. Please check backend pagination.`,
      );
    }

    // Short final pages without a reliable total should not trigger extra work.
    if (result.data.length < FILTER_FETCH_SIZE && result.total <= records.size) {
      return finish();
    }
  }

  return finish(
    `Stopped after ${MAX_FILTER_PAGES} permission pages. Filter results may be incomplete.`,
  );
}

export default function PermissionListPage() {
  const router = useRouter();
  const [data, setData] = useState<PermissionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [filterWarning, setFilterWarning] = useState("");
  const [moduleOptions, setModuleOptions] = useState<IamSelectOption[]>([]);
  const [moduleError, setModuleError] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = PAGE_SIZE;

  // Reuse the exact module lookup used by /identity-access/permission/new.
  useEffect(() => {
    let cancelled = false;
    void fetchPermissionModuleOptions()
      .then((options) => {
        if (!cancelled) setModuleOptions(options);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setModuleError(
            error instanceof Error ? error.message : "Could not load modules.",
          );
        }
      });
    return () => { cancelled = true; };
  }, []);

  const moduleFilter = listFilters.Module || "";
  const actionFilter = listFilters.Action || "";
  const hasFilters = Boolean(moduleFilter || actionFilter);
  const fetchPage = hasFilters ? 1 : currentPage;

  const filterOptions = useMemo(() => ({
    Module: moduleOptions.map(({ value, label }) => ({ value, label })),
    Action: [...new Set([...ACTION_TYPES, ...data.map((item) => item.actionType).filter(Boolean)])]
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value })),
  }), [moduleOptions, data]);

  const columns: Column<PermissionData>[] = [
    {
      header: "Code",
      key: "code",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.code || "—"}
        </span>
      ),
    },
    {
      header: "Name",
      key: "name",
      render: (item) => (
        <span className="font-semibold text-slate-900">{item.name || "—"}</span>
      ),
    },
    {
      header: "Module",
      key: "moduleCode",
      render: (item) => <Badge variant="blue">{item.moduleCode || "—"}</Badge>,
    },
    {
      header: "Action",
      key: "actionType",
      render: (item) => (
        <span className="text-xs font-semibold text-slate-600">
          {item.actionType || "—"}
        </span>
      ),
    },
    {
      header: "Action Path",
      key: "actionPath",
      render: (item) => (
        <span className="font-mono text-xs text-slate-500">
          {item.actionPath || "—"}
        </span>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");
      setFilterWarning("");
      if (hasFilters) {
        const result = await fetchPermissionsForFilter(searchTerm);
        if (requestId !== requestSequence.current) return;
        setFilterWarning(result.warning);
        const matching = result.records.filter((permission) =>
          (!moduleFilter || normalizeCode(permission.moduleCode) === normalizeCode(moduleFilter)) &&
          (!actionFilter || normalizeCode(permission.actionType) === normalizeCode(actionFilter)),
        );
        setData(matching);
        setTotalItems(matching.length);
      } else {
        const result = await fetchPermissions({
          page: fetchPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (requestId !== requestSequence.current) return;
        setData(result.data);
        setTotalItems(result.total);
      }
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      // Display the failure in the page rather than raising a Next.js dev overlay.
      console.warn("Failed to fetch permissions:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch permissions.",
      );
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [fetchPage, hasFilters, moduleFilter, actionFilter, searchTerm]);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const goToManage = (
    mode: "create" | "edit" | "view",
    item?: PermissionData,
  ) => {
    if (mode === "create") {
      router.push("/identity-access/permission/new");
      return;
    }

    if (!item || !item.id) return;
    const encodedId = encodeURIComponent(String(item.id));
    router.push(
      `/identity-access/permission/${encodedId}${mode === "view" ? "?mode=view" : ""}`,
    );
  };

  const handleDelete = async (permission: PermissionData) => {
    if (!permission.id) return;
    if (
      !confirm(
        `Are you sure you want to delete permission "${permission.name || permission.code}"?`,
      )
    ) {
      return;
    }

    try {
      setErrorMessage("");
      await deletePermission(permission.id);

      if (!hasFilters && data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
        if (hasFilters) {
          setCurrentPage((page) =>
            Math.min(page, Math.max(1, Math.ceil((totalItems - 1) / itemsPerPage))),
          );
        }
      }
    } catch (error) {
      console.error("Failed to delete permission:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete permission.",
      );
    }
  };

  const filteredData = hasFilters
    ? data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
    : data;

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Permission Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Identity & Access Management
          </p>
        </div>

        <button
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 hover:cursor-pointer"
        >
          <Plus size={16} strokeWidth={3} />
          Create new
        </button>
      </div>

      {errorMessage && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {filterWarning && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
          {filterWarning}
        </div>
      )}

      {moduleError && (
        <p className="mb-3 text-xs text-amber-700" role="status">
          Module filter unavailable: {moduleError}
        </p>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by code, name, module or action..."
        records={data}
        filterLabels={["Module", "Action"]}
        filterOptions={filterOptions}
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
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Synchronizing with server...
          </div>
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
          onEdit={(item) => goToManage("edit", item)}
          onDelete={handleDelete}
          onView={(item) => goToManage("view", item)}
        />
      )}
    </div>
  );
}
