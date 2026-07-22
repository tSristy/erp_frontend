"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";

import { DataTable, type Column } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/Badge";

import {
  BillOfMaterialDTO,
  fetchBoms,
  fetchFinishedGoods,
} from "@/services/production/production-service";

export default function BillOfMaterialsPage() {
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  const [data, setData] = useState<BillOfMaterialDTO[]>([]);
  const [fgOptions, setFgOptions] = useState<
    { value: string; label: string }[]
  >([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      const [boms, finishedGoods] = await Promise.all([
        fetchBoms(),
        fetchFinishedGoods(),
      ]);

      setData(boms);
      setFgOptions(finishedGoods);
    } catch (error) {
      console.error("Failed to load BOMs", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    if (!searchTerm.trim()) return data;

    const search = searchTerm.toLowerCase();

    return data.filter((bom) => {
      const fgName =
        fgOptions.find(
          (fg) => fg.value === bom.finishedGoodId
        )?.label || "";

      return (
        String(bom.id || "")
          .toLowerCase()
          .includes(search) ||
        fgName.toLowerCase().includes(search) ||
        bom.finishedGoodId
          .toLowerCase()
          .includes(search)
      );
    });
  }, [data, fgOptions, searchTerm]);

  const columns: Column<BillOfMaterialDTO>[] = [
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
      header: "Finished Good",
      key: "finishedGoodId",
      render: (record) => (
        <span className="font-semibold text-slate-900">
          {fgOptions.find(
            (fg) => fg.value === record.finishedGoodId
          )?.label || record.finishedGoodId}
        </span>
      ),
    },

    {
      header: "Base Qty",
      key: "baseQuantity",
      render: (record) => (
        <span className="text-slate-600">
          {record.baseQuantity}
        </span>
      ),
    },

    {
      header: "Status",
      key: "active",
      render: (record) => (
        <Badge
          variant={
            record.active
              ? "success"
              : "neutral"
          }
        >
          {record.active
            ? "Active"
            : "Inactive"}
        </Badge>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Bill of Materials
          </h1>

          <p className="text-xs font-medium text-slate-500">
            Manage components required to build products.
          </p>
        </div>

        <button
          onClick={() =>
            router.push(
              "/manufacturing/billofmaterials/manage?mode=create"
            )
          }
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold uppercase text-white shadow-sm transition-all hover:bg-indigo-700"
        >
          <Plus size={16} strokeWidth={3} />
          Create New BOM
        </button>
      </div>

      <div className="relative mb-6">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          size={18}
        />

        <input
          type="text"
          value={searchTerm}
          onChange={(e) =>
            setSearchTerm(e.target.value)
          }
          placeholder="Search BOMs..."
          className="w-full max-w-lg rounded-xl border border-slate-200 bg-white py-2.5 pl-12 pr-4 text-sm outline-none transition-all focus:border-slate-400"
        />
      </div>

      <DataTable
        columns={columns}
        data={filteredData}
        loading={loading}
        currentPage={1}
        totalPages={1}
        totalItems={filteredData.length}
        itemsPerPage={10}
        onPageChange={() => {}}
        onEdit={(record) => {
          if (!record.id) return;

          router.push(
            `/manufacturing/billofmaterials/manage?mode=edit&id=${record.id}`
          );
        }}
        onView={(record) => {
          if (!record.id) return;

          router.push(
            `/manufacturing/billofmaterials/manage?mode=view&id=${record.id}`
          );
        }}
      />
    </div>
  );
}