"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation"; import { DataTable, type Column } from "@/components/ui/DataTable";
import ListToolbar, { applyListFilters, type ListFilterValues } from "@/components/ui/ListToolbar";
import type { AccountBalanceData } from "@/types/finance/finance";
import { fetchAccountBalances } from "@/services/finance/finance-service";

const columns: Column<AccountBalanceData>[] = [
  {
    header: "Account",
    key: "account",
    render: (record) => (
      <div className="flex flex-col">
        <span className="font-semibold leading-tight text-slate-900">{record.account}</span>
        <span className="text-[11px] text-slate-500">{record.branch}</span>
      </div>
    ),
  },
  { header: "Fiscal Year", key: "fiscalYear" },
  { header: "Period", key: "fiscalPeriod", className: "text-slate-500" },
  { header: "Period Debit", key: "periodDebit", className: "font-semibold text-slate-700" },
  { header: "Period Credit", key: "periodCredit", className: "font-semibold text-slate-700" },
  { header: "Closing Debit", key: "closingDebit", className: "font-semibold text-slate-900" },
  { header: "Closing Credit", key: "closingCredit", className: "font-semibold text-slate-900" },
];

export default function AccountbalancePage() {
  const router = useRouter();
  const [data, setData] = useState<AccountBalanceData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [listFilters, setListFilters] = useState<ListFilterValues>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  useEffect(() => {
    let cancelled = false;

    async function loadRecords() {
      try {
        setLoading(true);
        const result = await fetchAccountBalances({ page: currentPage, limit: itemsPerPage, search: searchTerm });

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
        if (!cancelled) setLoading(false);
      }
    }

    loadRecords();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]);

  const goToManage = (item: AccountBalanceData) => {
    router.push(`/finance/accountbalance/${item.id}?mode=view`);
  };

  const filteredData = applyListFilters(data, listFilters);

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Account Balance</h1>
          <p className="text-xs font-medium text-slate-500">View account balance by period and branch.</p>
        </div>

        <div className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-500">
          List and View Only
        </div>
      </div>

      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search by account, period or branch..."
        records={data}
        filterLabels={["Fiscal Year", "Branch"]}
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

          onView={(record) => goToManage(record)}
        />
      )}
    </div>
  );
}
