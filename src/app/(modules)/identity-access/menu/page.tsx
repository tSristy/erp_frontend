"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import { deleteMenu, fetchMenus } from "@/services/identity-access/menu-service";
import { fetchIamModules } from "@/services/identity-access/module-service";
import type { MenuData } from "@/types/identity-access/iam";

export default function MenuListPage() {
  const router = useRouter();
  const [data, setData] = useState<MenuData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const requestSequence = useRef(0);
  const itemsPerPage = 10;

  const columns: Column<MenuData>[] = [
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
      key: "module",
      render: (item) => <Badge variant="blue">{item.module || "—"}</Badge>,
    },
    {
      header: "Path",
      key: "path",
      render: (item) => (
        <span className="font-mono text-[13px] text-slate-500">
          {item.path || "—"}
        </span>
      ),
    },
  ];

  const loadRecords = useCallback(async () => {
    const requestId = ++requestSequence.current;

    try {
      setLoading(true);
      setErrorMessage("");

      const [menuResult, moduleResult] = await Promise.allSettled([
        fetchMenus({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        }),
        fetchIamModules({ page: 1, limit: 1000, search: "" }),
      ]);

      if (requestId !== requestSequence.current) return;

      if (menuResult.status === "rejected") {
        throw menuResult.reason;
      }

      const modulesById = new Map<string, string>();
      if (moduleResult.status === "fulfilled") {
        moduleResult.value.data.forEach((module) => {
          modulesById.set(
            String(module.id),
            module.name || module.code || `Module #${module.id}`,
          );
        });
      }

      const records = menuResult.value.data.map((menu) => ({
        ...menu,
        module:
          (menu.moduleId && modulesById.get(menu.moduleId)) || menu.module || "",
      }));

      setData(records);
      setTotalItems(menuResult.value.total);

      if (moduleResult.status === "rejected") {
        console.error("Failed to resolve menu module names:", moduleResult.reason);
      }
    } catch (error) {
      if (requestId !== requestSequence.current) return;
      console.error("Failed to fetch menus:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to fetch menus.",
      );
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

  const goToManage = (mode: "create" | "edit" | "view", item?: MenuData) => {
    if (mode === "create") {
      router.push("/identity-access/menu/new");
      return;
    }

    if (!item?.id) return;
    const encodedId = encodeURIComponent(String(item.id));
    router.push(
      `/identity-access/menu/${encodedId}${mode === "view" ? "?mode=view" : ""}`,
    );
  };

  const handleDelete = async (menu: MenuData) => {
    if (!menu.id) return;
    if (!confirm(`Are you sure you want to delete menu "${menu.name || menu.code}"?`)) {
      return;
    }

    try {
      setErrorMessage("");
      await deleteMenu(menu.id);

      if (data.length === 1 && currentPage > 1) {
        setCurrentPage((page) => Math.max(1, page - 1));
      } else {
        await loadRecords();
      }
    } catch (error) {
      console.error("Failed to delete menu:", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete menu.",
      );
    }
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Menu Management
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

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by code, name, module or path..."
        records={data}
        filterLabels={["Module", "Status"]}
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
