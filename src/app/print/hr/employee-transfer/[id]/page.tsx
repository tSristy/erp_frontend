"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import PrintLayout from "@/components/ui/PrintLayout";
import { getEmployeeTransferById } from "@/services/hr/employee-transfer-service";
import { fetchEmployeeOptions } from "@/services/hr/employee-service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import type { EmployeeTransferFormData } from "@/types/hr/employee-transfer";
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

export default function EmployeeTransferPrintPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<EmployeeTransferFormData | null>(null);
  const [employees, setEmployees] = useState<HrSelectOption[]>([]);
  const [branches, setBranches] = useState<HrSelectOption[]>([]);
  const [departments, setDepartments] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    Promise.allSettled([
      getEmployeeTransferById(id),
      fetchEmployeeOptions(),
      fetchBranchOptions(),
      fetchDepartmentOptions(),
    ]).then(([recordRes, empRes, branchRes, deptRes]) => {
      if (cancelled) return;
      if (recordRes.status === "fulfilled") {
        setData(recordRes.value);
      }
      if (empRes.status === "fulfilled") {
        setEmployees(empRes.value);
      }
      if (branchRes.status === "fulfilled") {
        setBranches(branchRes.value);
      }
      if (deptRes.status === "fulfilled") {
        setDepartments(deptRes.value);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const resolveLabel = (options: HrSelectOption[], value?: string, prefix = "Item") => {
    if (!value) return "N/A";
    const found = options.find((o) => String(o.value) === String(value));
    return found ? found.label : `${prefix} #${value}`;
  };

  const employeeName = useMemo(() => resolveLabel(employees, data?.employeeId, "Employee"), [employees, data?.employeeId]);
  const previousBranchName = useMemo(() => resolveLabel(branches, data?.previousBranchId, "Branch"), [branches, data?.previousBranchId]);
  const newBranchName = useMemo(() => resolveLabel(branches, data?.newBranchId, "Branch"), [branches, data?.newBranchId]);
  const previousDepartmentName = useMemo(() => resolveLabel(departments, data?.previousDepartmentId, "Department"), [departments, data?.previousDepartmentId]);
  const newDepartmentName = useMemo(() => resolveLabel(departments, data?.newDepartmentId, "Department"), [departments, data?.newDepartmentId]);

  if (loading) {
    return <div className="p-10 text-center">Loading document...</div>;
  }

  if (!data) {
    return <div className="p-10 text-center text-red-500">Document not found.</div>;
  }

  return (
    <PrintLayout title="Employee Transfer" documentNo={`TRF-${id}`}>
      <div className="flex justify-between mb-8">
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Employee</h3>
          <p className="font-bold text-slate-800 text-lg">{employeeName}</p>
        </div>
        <div className="text-right">
          <div className="mb-2">
            <span className="text-sm font-bold text-slate-400 uppercase tracking-wider mr-4">Transfer Date</span>
            <span className="font-medium text-slate-800">{formatDate(data.transferDate)}</span>
          </div>
        </div>
      </div>

      <table className="w-full text-left border-collapse mt-8">
        <thead>
          <tr className="border-b-2 border-slate-900">
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Assignment</th>
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">Previous</th>
            <th className="py-3 text-sm font-bold text-slate-500 uppercase tracking-wider">New</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          <tr>
            <td className="py-4 font-semibold text-slate-600">Branch</td>
            <td className="py-4 font-medium text-slate-700">{previousBranchName}</td>
            <td className="py-4 font-bold text-slate-900">{newBranchName}</td>
          </tr>
          <tr>
            <td className="py-4 font-semibold text-slate-600">Department</td>
            <td className="py-4 font-medium text-slate-700">{previousDepartmentName}</td>
            <td className="py-4 font-bold text-slate-900">{newDepartmentName}</td>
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
