"use client";

import React from "react";
import type { Column } from "@/components/ui/DataTable";
import AssetListPage from "@/components/forms/asset-management/AssetListPage";
import { AssetStatusBadge, formatAssetStatus } from "@/components/forms/asset-management/AssetFormLayout";
import { deleteAssetCategory, fetchAssetCategories } from "@/services/asset-management/asset-management-service";
import { fetchAccounts } from "@/services/finance/account-service";
import type { AssetCategoryRecord } from "@/types/asset-management/asset-management";

type CategoryRow = AssetCategoryRecord & {
  assetAccountLabel: string;
  accumulatedDepAccountLabel: string;
  depExpenseAccountLabel: string;
};

async function fetchCategoryRows(): Promise<CategoryRow[]> {
  const [categories, accountResponse] = await Promise.all([
    fetchAssetCategories(),
    fetchAccounts({ size: 200 }).catch(() => ({ data: [] })),
  ]);
  const accounts = Array.isArray(accountResponse.data) ? accountResponse.data : [];
  const accountLabel = (id: number | null | undefined, fallback: string) => {
    if (!id) return fallback;
    const account = accounts.find((item) => Number(item.id) === Number(id));
    return account ? account.code + " - " + account.name : "Account #" + id;
  };
  return categories.map((category) => ({
    ...category,
    assetAccountLabel: accountLabel(category.assetAccountId, "1510 - PPE (Default)"),
    accumulatedDepAccountLabel: accountLabel(category.accumulatedDepAccountId, "1520 - Accumulated Depreciation (Default)"),
    depExpenseAccountLabel: accountLabel(category.depExpenseAccountId, "5030 - Depreciation Expense (Default)"),
  }));
}

const columns: Column<CategoryRow>[] = [
  { header: "Code", key: "code", render: (record) => <span className="font-mono text-xs font-semibold text-slate-600">{record.code || "—"}</span> },
  { header: "Category Name", key: "name", className: "min-w-[180px]", render: (record) => <div><div className="font-semibold text-slate-900">{record.name}</div>{record.description && <p className="mt-1 text-xs text-slate-500">{record.description}</p>}</div> },
  { header: "Depreciation Method", key: "depreciationMethod", render: (record) => <span className="text-xs font-medium text-slate-600">{formatAssetStatus(record.depreciationMethod)}</span> },
  { header: "Useful Life", key: "usefulLifeYears", render: (record) => <span className="whitespace-nowrap text-xs">{record.usefulLifeYears} Years</span> },
  { header: "Salvage %", key: "salvagePercent", render: (record) => <span className="text-xs">{Number(record.salvagePercent || 0)}%</span> },
  { header: "Finance GL Accounts", key: "assetAccountLabel", className: "min-w-[240px]", render: (record) => <div className="space-y-1 text-xs text-slate-600"><p><span className="font-semibold">Asset: </span>{record.assetAccountLabel}</p><p><span className="font-semibold">Acc. Dep: </span>{record.accumulatedDepAccountLabel}</p><p><span className="font-semibold">Expense: </span>{record.depExpenseAccountLabel}</p></div> },
  { header: "Status", key: "active", render: (record) => <AssetStatusBadge status={record.active !== false ? "ACTIVE" : "INACTIVE"} /> },
];

export default function AssetCategoriesPage() {
  return <AssetListPage title="Asset Categories" description="Define depreciation rules, useful life, salvage values, and Finance GL accounts." basePath="/asset-management/categories" columns={columns} fetchRecords={fetchCategoryRows} deleteRecord={deleteAssetCategory} deleteMessage={(record) => 'Delete asset category "' + record.name + '"?'} allowEdit createLabel="New Category" searchPlaceholder="Search category name, code, or account..." filterLabels={["Status"]} emptyMessage="No asset categories found. Create a category to define your asset defaults." />;
}
