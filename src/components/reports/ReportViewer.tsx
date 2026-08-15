"use client";

import React, { useState, useEffect } from "react";
import { 
  getReportParameters, 
  generateReport, 
  downloadReportFile, 
  getDropdownData,
  ReportParameterDto 
} from "@/services/report-engine/report-engine";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { BarChart2, Download, FileText, Filter, TableProperties, FileDown } from "lucide-react";

interface ReportViewerProps {
  reportCode: string;
  reportName?: string;
}

export default function ReportViewer({ reportCode, reportName }: ReportViewerProps) {
  const [parameters, setParameters] = useState<ReportParameterDto[]>([]);
  const [paramValues, setParamValues] = useState<Record<string, any>>({});
  const [dropdownOptions, setDropdownOptions] = useState<Record<string, any[]>>({});
  
  const [data, setData] = useState<any[]>([]);
  const [columns, setColumns] = useState<Column<any>[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    if (reportCode) {
      loadParameters();
    }
  }, [reportCode]);

  // Load cascading dropdown options whenever dependent values change
  useEffect(() => {
    parameters.forEach(param => {
      if (param.paramType === 'SELECT' || param.paramType === 'MULTISELECT') {
        const hasDependency = !!param.dependedElement;
        const depValue = hasDependency ? paramValues[param.dependedElement!] : null;
        
        // Fetch if no dependency, or if dependency is met
        if (!hasDependency || depValue) {
          fetchDropdownData(param.paramName);
        } else {
          // Clear options if dependency is missing
          setDropdownOptions(prev => ({ ...prev, [param.paramName]: [] }));
        }
      }
    });
  }, [paramValues, parameters]);

  const loadParameters = async () => {
    setLoadingConfig(true);
    setError(null);
    try {
      const params = await getReportParameters(reportCode);
      setParameters(params);
      
      // Initialize default values
      const initialValues: Record<string, any> = {};
      params.forEach(p => {
        if (p.defaultValue) {
          initialValues[p.paramName] = p.defaultValue;
        }
      });
      setParamValues(initialValues);
    } catch (err: any) {
      setError(err.message || "Failed to load report parameters");
    } finally {
      setLoadingConfig(false);
    }
  };

  const fetchDropdownData = async (paramName: string) => {
    try {
      const options = await getDropdownData(reportCode, paramName, paramValues);
      setDropdownOptions(prev => ({ ...prev, [paramName]: options }));
    } catch (err) {
      console.error(`Failed to load options for ${paramName}`, err);
    }
  };

  const handleParamChange = (paramName: string, value: any) => {
    setParamValues(prev => ({ ...prev, [paramName]: value }));
  };

  const handleGenerate = async () => {
    // Validate mandatory fields
    const missing = parameters.filter(p => p.mandatory && !paramValues[p.paramName]);
    if (missing.length > 0) {
      alert(`Please fill in mandatory fields: ${missing.map(m => m.title).join(", ")}`);
      return;
    }

    setLoadingData(true);
    setError(null);
    try {
      const result = await generateReport(reportCode, 'HTML', paramValues);
      
      if (result && result.length > 0) {
        const firstRow = result[0];
        const dynamicColumns = Object.keys(firstRow).map(key => ({
          header: key.replace(/([A-Z])/g, ' $1').trim().replace(/^[a-z]/, (m) => m.toUpperCase()),
          key: key,
          render: (row: any) => {
            const val = row[key];
            if (typeof val === 'number') {
              return <span className="font-medium text-slate-800">{val.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</span>;
            }
            if (typeof val === 'boolean') {
              return <span>{val ? 'Yes' : 'No'}</span>;
            }
            return <span className="text-slate-700">{val ?? '-'}</span>;
          }
        }));
        setColumns(dynamicColumns);
      } else {
        setColumns([]);
      }
      
      setData(result || []);
      setCurrentPage(1);
    } catch (err: any) {
      setError(err.message || "Failed to generate report");
    } finally {
      setLoadingData(false);
    }
  };

  const handleExport = async (format: 'XLSX' | 'PDF') => {
    try {
      const ext = format === 'XLSX' ? 'xlsx' : 'pdf';
      const fileName = `${reportCode || 'report'}_${new Date().getTime()}.${ext}`;
      await downloadReportFile(reportCode, format, paramValues, fileName);
    } catch (err: any) {
      alert(err.message || `Failed to export as ${format}`);
    }
  };

  const renderInput = (param: ReportParameterDto) => {
    const val = paramValues[param.paramName] || "";
    const baseClass = "w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-slate-400 bg-slate-50/50";
    
    switch (param.paramType) {
      case 'SELECT':
        const options = dropdownOptions[param.paramName] || [];
        return (
          <select 
            className={baseClass}
            value={val}
            onChange={(e) => handleParamChange(param.paramName, e.target.value)}
          >
            <option value="">{param.placeholder || `Select ${param.title}`}</option>
            {options.map((opt, i) => {
              // Options might be strings or objects { id, name } or { value, label }
              const optVal = typeof opt === 'object' ? (opt.id || opt.value || opt.code) : opt;
              const optLabel = typeof opt === 'object' ? (opt.name || opt.label || opt.title) : opt;
              return <option key={i} value={optVal}>{optLabel}</option>
            })}
          </select>
        );
      case 'DATE':
        return (
          <input 
            type="date"
            className={baseClass}
            value={val}
            onChange={(e) => handleParamChange(param.paramName, e.target.value)}
          />
        );
      case 'NUMBER':
        return (
          <input 
            type="number"
            placeholder={param.placeholder || ""}
            className={baseClass}
            value={val}
            onChange={(e) => handleParamChange(param.paramName, e.target.value)}
          />
        );
      case 'CHECKBOX':
        return (
          <div className="flex items-center h-10 px-2">
            <input 
              type="checkbox"
              className="w-5 h-5 rounded text-accent-blue focus:ring-accent-blue"
              checked={!!val}
              onChange={(e) => handleParamChange(param.paramName, e.target.checked)}
            />
            <span className="ml-2 text-sm text-slate-700 font-medium">Enable</span>
          </div>
        );
      default:
        return (
          <input 
            type="text"
            placeholder={param.placeholder || ""}
            className={baseClass}
            value={val}
            onChange={(e) => handleParamChange(param.paramName, e.target.value)}
          />
        );
    }
  };

  const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));

  if (loadingConfig) {
    return (
      <div className="animate-pulse flex flex-col gap-6">
        <div className="h-32 bg-white rounded-2xl border border-slate-100 shadow-sm"></div>
        <div className="h-96 bg-white rounded-2xl border border-slate-100 shadow-sm"></div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 font-sans">
      
      {/* Filters Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-t-2xl"></div>
        
        <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Filter size={20} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{reportName || "Report Parameters"}</h2>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-widest mt-0.5">Filter Data</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 text-sm font-medium rounded-xl border border-red-100">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {parameters.map(param => (
            <div key={param.paramName} className="flex flex-col">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
                {param.title} {param.mandatory && <span className="text-red-500 ml-1">*</span>}
              </label>
              {renderInput(param)}
            </div>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button 
            onClick={() => setParamValues({})}
            className="px-6 py-2.5 text-slate-600 font-bold text-sm hover:bg-slate-100 rounded-xl transition-colors"
          >
            Reset
          </button>
          <button 
            onClick={handleGenerate}
            disabled={loadingData}
            className="flex items-center gap-2 px-8 py-2.5 bg-slate-900 text-white font-bold text-sm rounded-xl hover:bg-slate-800 transition-all shadow-md shadow-slate-900/10 disabled:opacity-50"
          >
            {loadingData ? (
               <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
               <TableProperties size={18} />
            )}
            {loadingData ? "Generating..." : "Generate HTML"}
          </button>
        </div>
      </div>

      {/* Data Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 bg-white flex flex-wrap gap-4 justify-between items-center">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 size={20} className="text-slate-400" />
            Report Output
            <span className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded-full ml-2">
              {data.length} records
            </span>
          </h2>

          <div className="flex gap-2">
            <button 
              onClick={() => handleExport('XLSX')}
              disabled={data.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 font-bold text-sm rounded-xl hover:bg-emerald-100 transition-colors disabled:opacity-50 border border-emerald-100"
            >
              <FileDown size={16} /> Excel
            </button>
            <button 
              onClick={() => handleExport('PDF')}
              disabled={data.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 font-bold text-sm rounded-xl hover:bg-rose-100 transition-colors disabled:opacity-50 border border-rose-100"
            >
              <FileText size={16} /> PDF
            </button>
          </div>
        </div>
        
        {loadingData ? (
          <div className="flex justify-center items-center h-64 text-slate-400 text-sm font-medium">
            <div className="animate-pulse flex items-center gap-3">
              <div className="w-5 h-5 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin"></div>
              Processing large dataset...
            </div>
          </div>
        ) : data.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-80 text-slate-400 bg-slate-50/50">
            <TableProperties size={48} className="mb-4 text-slate-200" strokeWidth={1} />
            <h3 className="text-sm font-bold text-slate-600">No Data Available</h3>
            <p className="text-xs font-medium text-slate-400 mt-1">Adjust filters and click generate to view data.</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={paginatedData}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={data.length}
            itemsPerPage={itemsPerPage}
          />
        )}
      </div>

    </div>
  );
}
