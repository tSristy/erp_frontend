"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DataTable from "@/components/tables/DataTable";
import { Button } from "@/components/ui/Button";
import { Plus } from "lucide-react";
import { fetchGoodsReceipts } from "@/services/inventory/goods-receipt-service";

export default function GoodsReceiptListPage() {
  const router = useRouter();
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const limit = 10;

  useEffect(() => {
    loadData();
  }, [currentPage, searchTerm]);

  const loadData = async () => {
    try {
      const res = await fetchGoodsReceipts({
        page: currentPage,
        limit,
        search: searchTerm,
      });
      setData(res.data);
      setTotal(res.total || res.data.length); // fallback if total missing
    } catch (error) {
      console.error("Failed to fetch GRNs", error);
    }
  };

  const columns = [
    { header: "GRN No", accessorKey: "grnNo" },
    { header: "Date", accessorKey: "grnDate" },
    { header: "Vendor ID", accessorKey: "vendor.id" },
    { header: "PO ID", accessorKey: "purchaseOrder.id" },
    { header: "Total Amount", accessorKey: "totalAmount" },
    { 
      header: "Status", 
      accessorKey: "status",
      cell: (val: any) => (
        <span className={`px-2 py-1 rounded text-xs ${
          val === 'POSTED' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
        }`}>
          {val}
        </span>
      )
    },
  ];

  const goToNew = () => {
    router.push("/inventory/goodsreceipt/manage?mode=create");
  };

  const goToEdit = (id: number) => {
    router.push(`/inventory/goodsreceipt/manage?mode=edit&id=${id}`);
  };

  const goToView = (id: number) => {
    router.push(`/inventory/goodsreceipt/manage?mode=view&id=${id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Goods Receipts</h1>
        <Button onClick={goToNew} className="flex items-center gap-2">
          <Plus className="w-4 h-4" /> New GRN
        </Button>
      </div>
      <DataTable
        data={data}
        columns={columns}
        total={total}
        page={currentPage}
        limit={limit}
        onPageChange={setCurrentPage}
        onSearch={setSearchTerm}
        onEdit={goToEdit}
        onView={goToView}
      />
    </div>
  );
}
