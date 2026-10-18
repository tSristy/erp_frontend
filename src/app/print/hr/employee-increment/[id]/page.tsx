"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import PrintLayout from "@/components/ui/PrintLayout";
import { getEmployeeIncrementById } from "@/services/hr/employee-increment-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import type { EmployeeIncrementFormData } from "@/types/hr/employee-increment";
import type { HrSelectOption } from "@/types/hr/hr";

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "N/A";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

export default function EmployeeIncrementPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<EmployeeIncrementFormData | null>(null);
  const [employees, setEmployees] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    Promise.allSettled([
      getEmployeeIncrementById(id),
      fetchEmployeeOptions(),
    ]).then(([recordRes, empRes]) => {
      if (cancelled) return;
      if (recordRes.status === "fulfilled") {
        setData(recordRes.value);
      }
      if (empRes.status === "fulfilled") {
        setEmployees(empRes.value);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const employeeName = useMemo(() => {
    if (!data?.employeeId) return "N/A";
    const found = employees.find((o) => String(o.value) === String(data.employeeId));
    return found ? found.label : `Employee #${data.employeeId}`;
  }, [data?.employeeId, employees]);

  if (loading) {
    return <div className="p-10 text-center">Loading document...</div>;
  }

  if (!data) {
    return <div className="p-10 text-center text-red-500">Document not found.</div>;
  }

  const prevSalary = Number(data.previousSalary || 0);
  const newSalary = Number(data.newSalary || 0);
  const incrementAmount = newSalary - prevSalary;

  return (
    <PrintLayout title="Employee Salary Increment" documentNo={`INC-${id}`}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Employee</h3>
          <p className="font-bold text-slate-800 text-lg">{employeeName}</p>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Increment Date</span>
            <span className="font-medium text-slate-800">{formatDate(data.incrementDate)}</span>
          </div>
        </div>
      </div>

      <table className="w-full text-left border-collapse mt-8">
        <thead>
          <tr className="border-b-2 border-slate-900">
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Description</th>
            <th className="py-3 text-right text-sm font-bold text-slate-500 uppercase tracking-wider">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          <tr>
            <td className="py-4 font-semibold text-slate-600">Previous Salary</td>
            <td className="py-4 text-right font-mono text-slate-800">
              {prevSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </td>
          </tr>
          <tr>
            <td className="py-4 font-semibold text-slate-600">Increment Amount</td>
            <td className="py-4 text-right font-mono font-semibold text-slate-800">
              {incrementAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </td>
          </tr>
          <tr>
            <td className="py-4 font-bold text-slate-900">New Salary</td>
            <td className="py-4 text-right font-mono font-black text-slate-900">
              {newSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-8">
        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Remarks</h3>
        <p className="text-slate-700 whitespace-pre-wrap">{data.remarks || "No remarks provided."}</p>
      </div>

      <div className="mt-32 flex justify-between px-8">
        <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">Prepared By</div>
        <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">HR Manager</div>
        <div className="border-t border-slate-400 pt-2 w-48 text-center text-sm font-bold text-slate-600">Authorized Signatory</div>
      </div>
    </PrintLayout>
  );
}
