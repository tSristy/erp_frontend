"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { createReportMaster, updateReportMaster } from "@/services/report-engine/report-master-service";
import { ReportMasterFormData, defaultReportMaster, defaultReportDetail } from "@/types/report-engine/report-master";
import { Save, ArrowLeft, Plus, Trash2, Settings, ListPlus } from "lucide-react";
import Link from "next/link";

interface ReportMasterFormProps {
  initialData?: ReportMasterFormData;
  id?: number | string;
}

export default function ReportMasterForm({ initialData, id }: ReportMasterFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<ReportMasterFormData>(
    initialData || defaultReportMaster
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"general" | "parameters">("general");

  const isEdit = !!id;

  const handleInputChange = (field: keyof ReportMasterFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleParamChange = (index: number, field: keyof typeof defaultReportDetail, value: any) => {
    const newParams = [...formData.parameters];
    newParams[index] = { ...newParams[index], [field]: value };
    setFormData(prev => ({ ...prev, parameters: newParams }));
  };

  const addParameter = () => {
    setFormData(prev => ({
      ...prev,
      parameters: [...prev.parameters, { ...defaultReportDetail, sortBy: prev.parameters.length + 1 }]
    }));
  };

  const removeParameter = (index: number) => {
    const newParams = [...formData.parameters];
    newParams.splice(index, 1);
    setFormData(prev => ({ ...prev, parameters: newParams }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEdit) {
        await updateReportMaster(id, formData);
      } else {
        await createReportMaster(formData);
      }
      router.push("/report-engine/report-master");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Failed to save report");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/report-engine/report-master"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-accent-blue border border-slate-200"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isEdit ? "Edit Report Definition" : "New Report Definition"}
            </h1>
            <p className="text-sm font-medium text-slate-500">Configure SQL queries and dynamic parameters.</p>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-accent-blue px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-accent-blue/20 hover:bg-blue-700 transition-all disabled:opacity-50"
        >
          <Save size={18} />
          {loading ? "Saving..." : "Save Report"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-slate-200/50 rounded-2xl w-fit">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === "general"
              ? "bg-white text-accent-blue shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
          }`}
        >
          <Settings size={18} /> General Setup
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("parameters")}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === "parameters"
              ? "bg-white text-accent-blue shadow-sm"
              : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
          }`}
        >
          <ListPlus size={18} /> Parameters ({formData.parameters.length})
        </button>
      </div>

      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        {activeTab === "general" && (
          <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="flex flex-col">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">Code *</label>
                <input
                  required
                  type="text"
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
                  value={formData.code}
                  onChange={(e) => handleInputChange("code", e.target.value.toUpperCase())}
                />
              </div>
              <div className="flex flex-col">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">Title *</label>
                <input
                  required
                  type="text"
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
                  value={formData.title}
                  onChange={(e) => handleInputChange("title", e.target.value)}
                />
              </div>
              <div className="flex flex-col">
                <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">Report Group *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Finance, Inventory"
                  className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-2.5 text-sm outline-none focus:border-slate-400"
                  value={formData.rptGroup}
                  onChange={(e) => handleInputChange("rptGroup", e.target.value)}
                />
              </div>
              <div className="flex flex-col justify-center">
                <label className="flex items-center gap-3 cursor-pointer mt-6">
                  <input
                    type="checkbox"
                    className="h-5 w-5 rounded text-accent-blue focus:ring-accent-blue"
                    checked={formData.isActive}
                    onChange={(e) => handleInputChange("isActive", e.target.checked)}
                  />
                  <span className="text-sm font-bold text-slate-700">Is Active</span>
                </label>
              </div>
            </div>
            
            <div className="flex flex-col">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">SQL Query *</label>
              <textarea
                required
                rows={10}
                className="font-mono rounded-xl border border-slate-200 bg-slate-900 text-slate-100 px-4 py-3 text-sm outline-none focus:border-accent-blue/50"
                value={formData.sqlQuery}
                onChange={(e) => handleInputChange("sqlQuery", e.target.value)}
                placeholder="SELECT * FROM my_table WHERE id = :paramName"
              />
            </div>
            <div className="flex flex-col">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">Remarks</label>
              <textarea
                rows={2}
                className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm outline-none focus:border-slate-400"
                value={formData.remarks || ""}
                onChange={(e) => handleInputChange("remarks", e.target.value)}
              />
            </div>
          </div>
        )}

        {activeTab === "parameters" && (
          <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addParameter}
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white shadow-md shadow-slate-900/10 hover:bg-slate-800 transition-colors"
              >
                <Plus size={16} /> Add Parameter
              </button>
            </div>
            
            {formData.parameters.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 py-12">
                <ListPlus size={48} className="mb-4 text-slate-200" />
                <p className="text-sm font-medium text-slate-500">No parameters defined yet.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {formData.parameters.map((param, index) => (
                  <div key={index} className="relative rounded-2xl border border-slate-200 bg-slate-50/30 p-5 pt-8">
                    <button
                      type="button"
                      onClick={() => removeParameter(index)}
                      className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                    <span className="absolute left-4 top-3 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Parameter #{index + 1}
                    </span>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      <div className="flex flex-col">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Param Name *</label>
                        <input
                          required
                          type="text"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                          value={param.paramName}
                          onChange={(e) => handleParamChange(index, "paramName", e.target.value)}
                        />
                      </div>
                      <div className="flex flex-col">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Title *</label>
                        <input
                          required
                          type="text"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                          value={param.title}
                          onChange={(e) => handleParamChange(index, "title", e.target.value)}
                        />
                      </div>
                      <div className="flex flex-col">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Type *</label>
                        <select
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                          value={param.paramType}
                          onChange={(e) => handleParamChange(index, "paramType", e.target.value)}
                        >
                          <option value="TEXT">Text</option>
                          <option value="NUMBER">Number</option>
                          <option value="DATE">Date</option>
                          <option value="SELECT">Select</option>
                          <option value="MULTISELECT">Multi-Select</option>
                          <option value="CHECKBOX">Checkbox</option>
                        </select>
                      </div>
                      <div className="flex flex-col">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Default Value</label>
                        <input
                          type="text"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                          value={param.defaultValue || ""}
                          onChange={(e) => handleParamChange(index, "defaultValue", e.target.value)}
                        />
                      </div>
                      
                      {(param.paramType === 'SELECT' || param.paramType === 'MULTISELECT') && (
                        <div className="flex flex-col md:col-span-3">
                          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Options Query (for dropdowns) *</label>
                          <textarea
                            required
                            rows={2}
                            className="font-mono rounded-lg border border-slate-200 bg-slate-800 text-slate-100 px-3 py-2 text-xs outline-none focus:border-accent-blue/50"
                            value={param.queryList || ""}
                            onChange={(e) => handleParamChange(index, "queryList", e.target.value)}
                            placeholder="SELECT id as code, name as title FROM my_table"
                          />
                        </div>
                      )}
                      
                      <div className="flex flex-col">
                        <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">Depends On (ParamName)</label>
                        <input
                          type="text"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-slate-400"
                          value={param.dependedElement || ""}
                          onChange={(e) => handleParamChange(index, "dependedElement", e.target.value)}
                        />
                      </div>

                      <div className="flex items-center gap-6 mt-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded text-accent-blue"
                            checked={param.isMandatory}
                            onChange={(e) => handleParamChange(index, "isMandatory", e.target.checked)}
                          />
                          <span className="text-xs font-bold text-slate-600">Mandatory</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            className="rounded text-accent-blue"
                            checked={param.isActive}
                            onChange={(e) => handleParamChange(index, "isActive", e.target.checked)}
                          />
                          <span className="text-xs font-bold text-slate-600">Active</span>
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </form>
  );
}
