"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { fetchProducts } from "@/services/inventory/product-service";

const columns: Column<any>[] = [
  {
    header: "Item ID",
    key: "id",
    render: (record) => <span className="font-mono text-xs font-semibold text-slate-500">{record.id}</span>,
  },
  {
    header: "Item Name",
    key: "name",
    render: (record) => <span className="font-semibold text-slate-900">{record.name}</span>,
  },
  {
    header: "Category",
    key: "category",
    render: (record) => <Badge variant="blue">{record.category?.name || "Uncategorized"}</Badge>,
  },
  {
    header: "Price (৳)",
    key: "price",
    render: (record) => <span className="font-bold text-slate-800">৳{record.price}</span>,
  },
];

export default function MenuItemsPage() {
  const router = useRouter();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;

  useEffect(() => {
    const loadProducts = async () => {
      setLoading(true);
      try {
        const response = await fetchProducts({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });
        setData(response.data);
        setTotalItems(response.total);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadProducts();
  }, [currentPage, searchTerm]);

  const goToManage = (mode: "create" | "edit", id?: string) => {
    if (mode === "create") {
      router.push("/restaurant-pos/items/new");
    } else if (id) {
      router.push(`/restaurant-pos/items/${id}`);
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Menu Items</h1>
          <p className="text-xs font-medium text-slate-500">Manage your restaurant catalog, prices, and categories.</p>
        </div>

        <button
          onClick={() => goToManage("create")}
          className="flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-xs font-bold uppercase text-white transition-all hover:bg-slate-800"
        >
          <Plus size={16} strokeWidth={3} />
          Add New Item
        </button>
      </div>

      <div className="relative mb-6">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
          placeholder="Search menu items..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-slate-400"
        />
      </div>

      {loading ? (
        <div className="py-5 text-sm text-slate-400">Loading menu items...</div>
      ) : (
        <DataTable
          columns={columns}
          data={data}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}
          onPageChange={setCurrentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onEdit={(record) => goToManage("edit", record.id)}
        />
      )}
    </div>
  );
}
