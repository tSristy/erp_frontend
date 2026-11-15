"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import ListToolbar from "@/components/ui/ListToolbar";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchInternalOrders, deleteInternalOrder } from "@/services/finance/internal-order-service";
import type { InternalOrderData } from "@/types/finance/internal-order";

export default function InternalOrderPage() {
  const router = useRouter();
  const [data, setData] = useState<InternalOrderData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const itemsPerPage = 10;

  const columns: Column<InternalOrderData>[] = [
    {
      header: "Code",
      key: "code",
      render: (item) => (
        <span className="font-mono text-[13px] font-semibold text-slate-700">
          {item.code}
        </span>
      ),
    },
    {
      header: "Description",
      key: "description",
      render: (item) => (
        <span className="font-semibold leading-tight text-slate-900">
          {item.description || item.name}
        </span>
      ),
    },
    {
      header: "Budget",
      key: "budget",
      render: (item) => (
        <span className="text-slate-600 font-medium">
          ${Number(item.budget || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Utilized",
      key: "utilizedAmount",
      render: (item) => (
        <span className="text-slate-500">
          ${Number(item.utilizedAmount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Available",
      key: "availableBudget",
      render: (item) => {
        const available =
          item.availableBudget !== undefined
            ? Number(item.availableBudget)
            : Number(item.budget || 0) - Number(item.utilizedAmount || 0);
        return (
          <span className={available < 0 ? "font-semibold text-red-600" : "font-semibold text-emerald-700"}>
            ${available.toFixed(2)}
          </span>
        );
      },
    },
    {
      header: "Control",
      key: "budgetControlled",
      render: (item) => (
        <Badge variant={(item.budgetControlled ?? true) ? "blue" : "neutral"}>
          {(item.budgetControlled ?? true) ? "Enforced" : "Advisory"}
        </Badge>
      ),
    },
    {
      header: "Status",
      key: "active",
      render: (item) => (
        <Badge variant={item.active ? "success" : "neutral"}>
          {item.active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
  ];

  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchInternalOrders({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });

        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setData([]);
          setTotalItems(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);


  const handleDelete = async (item: any) => {
    if (confirm("Are you sure you want to delete this internal order?")) {
      try {
        await deleteInternalOrder(item.id);
        // Reload data
        setCurrentPage(1);
        const result = await fetchInternalOrders({ page: 1, limit: itemsPerPage, search: searchTerm });
        setData(result.data);
        setTotalItems(result.total);
      } catch (error) {
        console.error("Failed to delete internal order:", error);
        alert("Could not delete internal order. It may be in use.");
      }
    }
  };

  const goToManage = (mode: "create" | "edit" | "view", item?: any) => {
    if (mode === "create") {
      router.push(`/finance/internal-order/new`);
    } else if (item && item.id) {
      const modeQuery = mode === "view" ? "?mode=view" : "";
      router.push(`/finance/internal-order/${item.id}${modeQuery}`);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Internal Order Management
          </h1>
          <p className="text-xs font-medium text-slate-500">
            Finance internal orders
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

      

            <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search records..."
        records={data}
      />

      {loading ? (
        <div className="py-5">
          <div className="z-50 h-1 w-full overflow-hidden bg-gray-200">
            <div className="h-full animate-linear-loading bg-blue-100" />
          </div>
          <div className="py-20 text-center text-sm text-slate-400 animate-pulse">
            Synchronizing with server...
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(item) => goToManage("edit", item)}
          onView={(item) => goToManage("view", item)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
