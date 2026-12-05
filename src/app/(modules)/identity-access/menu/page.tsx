"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Plus, RefreshCw, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, {
  applyListFilters,
  type ListFilterValues,
} from "@/components/ui/ListToolbar";
import {
  deleteMenu,
  fetchAllMenus,
  prepareMenuVisibilityUpdate,
  saveMenuVisibility,
} from "@/services/identity-access/menu-service";
import { fetchIamModules } from "@/services/identity-access/module-service";
import type { MenuData, MenuPayload } from "@/types/identity-access/iam";

const ITEMS_PER_PAGE = 10;
const WRITE_CONCURRENCY = 3;
const READ_CONCURRENCY = 4;

type MenuRow = MenuData & { status: string };
type VisibilityOperation = "show" | "hide" | "only";
type VisibilityChange = { menu: MenuData; visible: boolean };
type PreparedChange = VisibilityChange & { payload: MenuPayload | null };
type Progress = { stage: "Checking" | "Updating"; done: number; total: number };

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

// Bounded concurrency avoids launching 200+ GET/PUT requests at once.
async function runLimited<T, R>(
  records: T[],
  concurrency: number,
  processRecord: (record: T) => Promise<R>,
  onProgress: () => void,
): Promise<PromiseSettledResult<R>[]> {
  const outcomes: PromiseSettledResult<R>[] = new Array(records.length);
  let nextIndex = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, records.length) }, async () => {
      while (nextIndex < records.length) {
        const index = nextIndex++;
        try {
          outcomes[index] = {
            status: "fulfilled",
            value: await processRecord(records[index]),
          };
        } catch (reason) {
          outcomes[index] = { status: "rejected", reason };
        } finally {
          onProgress();
        }
      }
    }),
  );
  return outcomes;
}

export default function MenuListPage() {
  const router = useRouter();
  const [data, setData] = useState<MenuData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const requestSequence = useRef(0);

  const loadRecords = useCallback(async (): Promise<MenuData[] | null> => {
    const requestId = ++requestSequence.current;
    try {
      setLoading(true);
      setErrorMessage("");
      const [menuResult, moduleResult] = await Promise.allSettled([
        fetchAllMenus(),
        fetchIamModules({ page: 1, limit: 1000, search: "" }),
      ]);
      if (requestId !== requestSequence.current) return null;
      if (menuResult.status === "rejected") throw menuResult.reason;

      const moduleNames = new Map<string, string>();
      if (moduleResult.status === "fulfilled") {
        for (const module of moduleResult.value.data) {
          moduleNames.set(
            String(module.id),
            module.name || module.code || `Module #${module.id}`,
          );
        }
      }

      const records = menuResult.value.map((menu) => ({
        ...menu,
        module: (menu.moduleId && moduleNames.get(menu.moduleId)) || menu.module || "",
      }));
      const ids = new Set(records.map((menu) => menu.id));
      setData(records);
      setSelectedIds((previous) => new Set([...previous].filter((id) => ids.has(id))));
      return records;
    } catch (error) {
      if (requestId !== requestSequence.current) return null;
      setData([]);
      setErrorMessage(errorText(error));
      return null;
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
    return () => {
      requestSequence.current += 1;
    };
  }, [loadRecords]);

  const records = useMemo<MenuRow[]>(
    () =>
      data.map((menu) => ({
        ...menu,
        status: !menu.visibilityKnown ? "Unknown" : menu.visible ? "Visible" : "Hidden",
      })),
    [data],
  );
  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const searched = query
      ? records.filter((menu) =>
          [menu.code, menu.name, menu.path, menu.module, menu.parent]
            .some((value) => value.toLowerCase().includes(query)),
        )
      : records;
    return applyListFilters(searched, listFilters);
  }, [records, searchTerm, listFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const currentRows = filteredData.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );
  const pageAllSelected = currentRows.length > 0 && currentRows.every((m) => selectedIds.has(m.id));
  const pageSomeSelected = currentRows.some((m) => selectedIds.has(m.id));
  const selectedCount = selectedIds.size;
  const visibleCount = data.filter((menu) => menu.visibilityKnown && menu.visible).length;
  const unknownCount = data.filter((menu) => !menu.visibilityKnown).length;

  const toggleOne = (id: number, checked: boolean) => {
    if (saving) return;
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const togglePage = (checked: boolean) => {
    if (saving) return;
    setSelectedIds((previous) => {
      const next = new Set(previous);
      for (const menu of currentRows) {
        if (checked) next.add(menu.id);
        else next.delete(menu.id);
      }
      return next;
    });
  };

  const columns: Column<MenuRow>[] = [
    {
      header: (
        <input
          type="checkbox"
          aria-label="Select all menus on this page"
          title="Select all on this page"
          disabled={saving || currentRows.length === 0}
          checked={pageAllSelected}
          ref={(input: HTMLInputElement | null) => {
            if (input) input.indeterminate = pageSomeSelected && !pageAllSelected;
          }}
          onChange={(event: ChangeEvent<HTMLInputElement>) => togglePage(event.target.checked)}
          className="h-4 w-4 cursor-pointer accent-blue-600"
        />
      ),
      key: "selection",
      render: (menu) => (
        <input
          type="checkbox"
          aria-label={`Select ${menu.name || menu.code}`}
          checked={selectedIds.has(menu.id)}
          disabled={saving}
          onChange={(event: ChangeEvent<HTMLInputElement>) => toggleOne(menu.id, event.target.checked)}
          className="h-4 w-4 cursor-pointer accent-blue-600"
        />
      ),
      className: "w-10 text-center",
    },
    {
      header: "Code",
      key: "code",
      render: (menu) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {menu.code || "—"}
        </span>
      ),
    },
    {
      header: "Name",
      key: "name",
      render: (menu) => (
        <span className="font-semibold text-slate-900">{menu.name || "—"}</span>
      ),
    },
    {
      header: "Module",
      key: "module",
      render: (menu) => <Badge variant="blue">{menu.module || "—"}</Badge>,
    },
    {
      header: "Path",
      key: "path",
      render: (menu) => (
        <span className="font-mono text-[13px] text-slate-500">{menu.path || "—"}</span>
      ),
    },
    {
      header: "Visibility",
      key: "status",
      render: (menu) => (
        <Badge variant={!menu.visibilityKnown ? "warning" : menu.visible ? "success" : "neutral"}>
          {menu.status}
        </Badge>
      ),
    },
  ];

  const goToManage = (mode: "create" | "edit" | "view", menu?: MenuData) => {
    if (mode === "create") {
      router.push("/identity-access/menu/new");
      return;
    }
    if (!menu?.id) return;
    const id = encodeURIComponent(String(menu.id));
    router.push(`/identity-access/menu/${id}${mode === "view" ? "?mode=view" : ""}`);
  };

  const handleDelete = async (menu: MenuData) => {
    if (saving || !menu.id) return;
    if (!window.confirm(`Are you sure you want to delete menu "${menu.name || menu.code}"?`)) return;
    try {
      setErrorMessage("");
      setSuccessMessage("");
      await deleteMenu(menu.id);
      await loadRecords();
    } catch (error) {
      setErrorMessage(errorText(error));
    }
  };

  const changeVisibility = async (operation: VisibilityOperation) => {
    if (loading || saving || selectedCount === 0) return;
    if (unknownCount > 0) {
      setErrorMessage(
        `${unknownCount} menu records do not expose the visibility field. ` +
        "The backend must return visible/isVisible before a safe bulk update can run.",
      );
      return;
    }

    const changes: VisibilityChange[] = (operation === "only"
      ? data
      : data.filter((menu) => selectedIds.has(menu.id))
    ).map((menu) => ({
      menu,
      visible: operation === "only" ? selectedIds.has(menu.id) : operation === "show",
    }));

    const proposed = changes.filter(({ menu, visible }) => menu.visible !== visible);
    if (proposed.length === 0) {
      setSuccessMessage("Selected menus already have the requested visibility.");
      setErrorMessage("");
      return;
    }

    const toShow = proposed.filter((item) => item.visible).length;
    const toHide = proposed.length - toShow;
    const title = operation === "only"
      ? `Keep ONLY ${selectedCount} selected menu(s) visible across all ${data.length} menus?`
      : `${operation === "show" ? "Show" : "Hide"} ${selectedCount} selected menu(s)?`;
    const caution = operation === "only"
      ? "Unselected menus will be hidden. Make sure you keep Menu Management selected if you need sidebar access to this page."
      : "";
    if (!window.confirm(`${title}\n\n${toShow} will be shown; ${toHide} will be hidden.\n${caution}\n\nContinue?`)) {
      return;
    }

    setSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    setProgress({ stage: "Checking", done: 0, total: changes.length });

    try {
      // Read-only preflight: if even one detail cannot be read/validated,
      // abort the entire operation before changing any menu.
      const preflight = await runLimited(
        changes,
        READ_CONCURRENCY,
        async ({ menu, visible }): Promise<PreparedChange> => ({
          menu,
          visible,
          payload: await prepareMenuVisibilityUpdate(menu.id, visible),
        }),
        () => setProgress((previous) => previous && { ...previous, done: previous.done + 1 }),
      );
      const preflightErrors = preflight.flatMap((outcome, index) =>
        outcome.status === "rejected"
          ? [`${changes[index].menu.code || changes[index].menu.id}: ${errorText(outcome.reason)}`]
          : [],
      );
      if (preflightErrors.length) {
        setErrorMessage(
          `No changes were saved. ${preflightErrors.length} menu(s) failed validation: ` +
          preflightErrors.slice(0, 5).join(" | ") +
          (preflightErrors.length > 5 ? " | ..." : ""),
        );
        return;
      }

      const prepared = preflight
        .filter((result): result is PromiseFulfilledResult<PreparedChange> => result.status === "fulfilled")
        .map((result) => result.value)
        .filter((change): change is PreparedChange & { payload: MenuPayload } => change.payload !== null);

      setProgress({ stage: "Updating", done: 0, total: prepared.length });
      const results = await runLimited(
        prepared,
        WRITE_CONCURRENCY,
        async (change) => {
          await saveMenuVisibility(change.menu.id, change.payload);
          return change;
        },
        () => setProgress((previous) => previous && { ...previous, done: previous.done + 1 }),
      );
      const errors = results.flatMap((result, index) =>
        result.status === "rejected"
          ? [`${prepared[index].menu.code || prepared[index].menu.id}: ${errorText(result.reason)}`]
          : [],
      );
      const successfulChanges = results
        .filter((result): result is PromiseFulfilledResult<(typeof prepared)[number]> => result.status === "fulfilled")
        .map((result) => result.value);

      // Verify persisted visibility from a fresh complete list response.
      const reloaded = await loadRecords();
      const latest = new Map<number, MenuData>(
        (reloaded ?? []).map((menu) => [menu.id, menu] as const),
      );
      const notVerified = changes.filter(({ menu, visible }) => {
        const found = latest.get(menu.id);
        return !found?.visibilityKnown || found.visible !== visible;
      });

      if (errors.length || !reloaded || notVerified.length) {
        setErrorMessage(
          `${successfulChanges.length}/${prepared.length} update request(s) succeeded. ` +
          (errors.length ? `${errors.length} failed: ${errors.slice(0, 4).join(" | ")}. ` : "") +
          (!reloaded ? "Could not reload the menu list to verify changes. " : "") +
          (notVerified.length ? `${notVerified.length} change(s) were not confirmed by the menu GET API. ` : "") +
          "Review and retry after checking the backend response.",
        );
      } else {
        setSuccessMessage(
          `${successfulChanges.length} menu(s) updated successfully. ` +
          `${changes.length - successfulChanges.length} were already in the requested state. ` +
          "Refresh the module sidebar to see the new visibility.",
        );
      }
    } catch (error) {
      setErrorMessage(errorText(error));
    } finally {
      setSaving(false);
      setProgress(null);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Menu Management</h1>
          <p className="text-xs font-medium text-slate-500">Identity &amp; Access Management</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setSuccessMessage(""); void loadRecords(); }}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => goToManage("create")}
            className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-blue-700 disabled:opacity-50"
          >
            <Plus size={16} strokeWidth={3} /> Create new
          </button>
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </div>
      )}
      {successMessage && (
        <div role="status" className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {successMessage}
        </div>
      )}

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value: string) => { setSearchTerm(value); setCurrentPage(1); }}
        searchPlaceholder="Search by code, name, module or path..."
        records={records}
        filterLabels={["Module", "Status"]}
        filterValues={listFilters}
        onFilterChange={(values: ListFilterValues) => { setListFilters(values); setCurrentPage(1); }}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
        <div className="text-xs font-medium text-slate-600">
          <span className="font-bold text-slate-800">{selectedCount} selected</span>
          <span className="mx-2 text-slate-300">|</span>
          {visibleCount} visible · {data.length - visibleCount - unknownCount} hidden
          <span className="mx-2 text-slate-300">|</span>
          {filteredData.length} matching / {data.length} total
          {unknownCount > 0 && <span className="ml-2 text-amber-700">· {unknownCount} unknown</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving || loading || filteredData.length === 0}
            onClick={() => setSelectedIds((previous) => new Set([...previous, ...filteredData.map((menu) => menu.id)]))}
            className="rounded-lg px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-40"
          >
            Select all {filteredData.length} matching
          </button>
          <button
            type="button"
            disabled={saving || selectedCount === 0}
            onClick={() => setSelectedIds(new Set())}
            className="flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={13} /> Clear
          </button>
          <span className="hidden h-6 w-px bg-slate-200 sm:block" />
          <button
            type="button"
            disabled={saving || loading || selectedCount === 0}
            onClick={() => void changeVisibility("show")}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
          >
            <Eye size={15} /> Show selected
          </button>
          <button
            type="button"
            disabled={saving || loading || selectedCount === 0}
            onClick={() => void changeVisibility("hide")}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
          >
            <EyeOff size={15} /> Hide selected
          </button>
          <button
            type="button"
            disabled={saving || loading || selectedCount === 0 || unknownCount > 0}
            onClick={() => void changeVisibility("only")}
            title="Show selected menus and hide every unselected menu, across all pages"
            className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-40"
          >
            Keep only selected visible
          </button>
        </div>
      </div>

      {progress && (
        <div role="status" aria-live="polite" className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">
          {progress.stage} menus: {progress.done} / {progress.total}
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-blue-100">
            <div
              className="h-full bg-accent-blue transition-all"
              style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 100}%` }}
            />
          </div>
          <p className="mt-2 font-normal">Please keep this page open until the update finishes.</p>
        </div>
      )}

      {loading ? (
        <div className="py-5">
          <div className="h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="animate-pulse py-20 text-center text-sm text-slate-400">
            Loading the complete menu list...
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={currentRows}
          currentPage={safePage}
          totalPages={totalPages}
          onPageChange={(page) => { if (!saving) setCurrentPage(page); }}
          totalItems={filteredData.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onEdit={(menu) => { if (!saving) goToManage("edit", menu); }}
          onDelete={handleDelete}
          onView={(menu) => { if (!saving) goToManage("view", menu); }}
          canEditRow={() => !saving}
          canDeleteRow={() => !saving}
        />
      )}
    </div>
  );
}
