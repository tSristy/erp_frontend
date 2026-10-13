"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit, Eye, Plus, Trash2 } from "lucide-react";

import ListToolbar from "@/components/ui/ListToolbar";
import {
  deleteWorkflowDefinition,
  fetchWorkflowDefinitions,
  type WorkflowDefinitionFormData,
} from "@/services/workflow/workflow-service";

export default function WorkflowdefinitionsPage() {
  const router = useRouter();
  const [data, setData] = useState<WorkflowDefinitionFormData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const records = await fetchWorkflowDefinitions();
      setData(Array.isArray(records) ? records : []);
    } catch (error) {
      console.error("Failed to fetch workflow definitions", error);
      setData([]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to fetch workflow definitions.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredData = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return data;

    return data.filter((item) =>
      [
        item.code,
        item.name,
        item.module,
        item.entityName,
        item.active ? "active" : "inactive",
        item.version,
      ].some((value) =>
        String(value ?? "").toLowerCase().includes(query),
      ),
    );
  }, [data, searchTerm]);

  const handleDelete = async (item: WorkflowDefinitionFormData) => {
    if (!item.id || !confirm(`Delete workflow "${item.name || item.code}"?`)) {
      return;
    }

    try {
      setErrorMessage("");
      await deleteWorkflowDefinition(item.id);
      await loadData();
    } catch (error) {
      console.error("Failed to delete workflow", error);
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to delete workflow.",
      );
    }
  };

  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Workflow Definitions
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Configure approval workflows, steps, rules, and execution behavior.
          </p>
        </div>

        <button
          type="button"
          onClick={() => router.push("/workflow/definitions/new")}
          className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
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

      <div className="rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-100/50">
        <ListToolbar
          searchValue={searchTerm}
          onSearchChange={setSearchTerm}
          searchPlaceholder="Search by code, name, module, entity, or status..."
          records={data}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Code
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Name
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Module
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Entity
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Version
                </th>
                <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Status
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-slate-400">
                    Loading workflow definitions...
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-14 text-center text-slate-400">
                    {searchTerm.trim()
                      ? "No workflow definitions match your search."
                      : "No workflow definitions found."}
                  </td>
                </tr>
              ) : (
                filteredData.map((item) => (
                  <tr
                    key={item.id ?? item.code}
                    className="transition-colors hover:bg-slate-50/50"
                  >
                    <td className="px-6 py-4 font-mono text-[13px] font-semibold text-slate-700">
                      {item.code || "—"}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      {item.name || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {item.module || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {item.entityName || "—"}
                    </td>
                    <td className="px-6 py-4 text-slate-500">
                      {item.version ?? "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                          item.active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          title="View"
                          onClick={() =>
                            item.id &&
                            router.push(
                              `/workflow/definitions/${item.id}?mode=view`,
                            )
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-accent-blue"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          onClick={() =>
                            item.id && router.push(`/workflow/definitions/${item.id}`)
                          }
                          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-blue-200 hover:text-accent-blue"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => void handleDelete(item)}
                          className="erp-delete-icon-button"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs font-semibold text-slate-500">
          <span>{filteredData.length} RECORDS</span>
          {searchTerm.trim() && <span>FILTERED FROM {data.length}</span>}
        </div>
      </div>
    </div>
  );
}
