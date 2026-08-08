"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit, Trash2, Loader2, Workflow } from "lucide-react";
import { fetchWorkflowDefinitions, deleteWorkflowDefinition, WorkflowDefinitionFormData } from "@/services/workflow/workflow-service";

export default function WorkflowdefinitionsPage() {
  const router = useRouter();
  const [data, setData] = useState<WorkflowDefinitionFormData[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    fetchWorkflowDefinitions()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id: string | number) => {
    if (confirm("Are you sure you want to delete this workflow?")) {
      try {
        await deleteWorkflowDefinition(id);
        loadData();
      } catch (err) {
        console.error(err);
        alert("Failed to delete workflow");
      }
    }
  };

  return (
    <div className="p-8 font-sans bg-slate-50 min-h-screen">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
              <Workflow className="text-indigo-600" />
              Workflow Definitions
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Configure dynamic approval workflows for your organization.
            </p>
          </div>
          <button
            onClick={() => router.push("/workflow/definitions/new")}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white transition-all hover:bg-indigo-700 shadow-md shadow-indigo-600/10"
          >
            <Plus size={16} /> Create Workflow
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="animate-spin text-indigo-600" size={32} />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Code</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Name</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Module</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Entity</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs">Status</th>
                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-xs text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                        No workflows defined. Click "Create Workflow" to get started.
                      </td>
                    </tr>
                  ) : (
                    data.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-semibold text-slate-900">{item.code}</td>
                        <td className="px-6 py-4 font-medium text-slate-700">{item.name}</td>
                        <td className="px-6 py-4 text-slate-500">{item.module}</td>
                        <td className="px-6 py-4 text-slate-500">{item.entityName}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${item.active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'}`}>
                            {item.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => router.push(`/workflow/definitions/${item.id}`)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 transition-all"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => item.id && handleDelete(item.id)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 transition-all"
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
          )}
        </div>
      </div>
    </div>
  );
}
