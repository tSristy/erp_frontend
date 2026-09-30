"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { BriefcaseBusiness, ChevronDown, GraduationCap, Plus, Save, Trash2, Undo2, UserRound, WalletCards } from "lucide-react";
import type { EmployeeEducationFormData, EmployeeExperienceFormData, EmployeeFormData, EmployeeSalaryFormData } from "@/types/hr/employee";
import type { HrFormMode, HrSelectOption } from "@/types/hr/hr";
import { buildEmployeePayload, createEmployee, createEmployeeEducationRow, createEmployeeExperienceRow, createEmployeeSalaryRow, emptyEmployeeFormData, getEmployeeById, updateEmployee } from "@/services/hr/employee-service";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchDepartmentOptions } from "@/services/hr/department-service";
import { fetchDesignationOptions } from "@/services/hr/designation-service";
import { fetchShiftOptions } from "@/services/hr/shift-service";
import { hrSelectOptions } from "@/services/hr/hr-service";

type EmployeeFormProps = {
  mode?: HrFormMode;
  id?: string | null;
};

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const labelClasses =
  "mb-1.5 ml-1 block text-xs font-bold uppercase tracking-wider text-slate-500";

function createInitialEmployeeFormData(): EmployeeFormData {
  return {
    ...emptyEmployeeFormData,
    education: [],
    experience: [],
    salary: [],
  };
}

export default function EmployeeForm({ mode = "create", id = null }: EmployeeFormProps) {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";

  const pageTitle = useMemo(() => {
    if (isViewMode) return "View Employee";
    if (isEditMode) return "Edit Employee";
    return "Create New Employee";
  }, [isEditMode, isViewMode]);

  return (
    <EmployeeManageForm
      key={`${mode}:${id ?? "new"}`}
      id={id}
      mode={mode}
      pageTitle={pageTitle}
      isViewMode={isViewMode}
      isEditMode={isEditMode}
    />
  );
}

function EmployeeManageForm({
  id,
  mode,
  pageTitle,
  isViewMode,
  isEditMode,
}: {
  id: string | null;
  mode: HrFormMode;
  pageTitle: string;
  isViewMode: boolean;
  isEditMode: boolean;
}) {
  const router = useRouter();
  const [formData, setFormData] = useState<EmployeeFormData>(createInitialEmployeeFormData);
  const [branchOptions, setBranchOptions] = useState<HrSelectOption[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<HrSelectOption[]>([]);
  const [designationOptions, setDesignationOptions] = useState<HrSelectOption[]>([]);
  const [shiftOptions, setShiftOptions] = useState<HrSelectOption[]>([]);
  const [loading, setLoading] = useState(mode !== "create");
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadForm() {
      setErrorMessage("");
      setLookupMessage("");
      setLoading(mode !== "create");

      try {
        if (mode === "create") {
          setFormData(createInitialEmployeeFormData());
        } else {
          if (!id) throw new Error("Employee ID is required.");
          const employee = await getEmployeeById(id);
          if (!cancelled) setFormData(employee);
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load employee.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      const lookups = await Promise.allSettled([
        fetchBranchOptions(),
        fetchDepartmentOptions(),
        fetchDesignationOptions(),
        fetchShiftOptions(),
      ]);

      if (cancelled) return;

      const [branches, departments, designations, shifts] = lookups;
      const failures: string[] = [];

      if (branches.status === "fulfilled") {
        setBranchOptions(branches.value);
      } else {
        setBranchOptions([]);
        failures.push("branches");
      }

      if (departments.status === "fulfilled") {
        setDepartmentOptions(departments.value);
      } else {
        setDepartmentOptions([]);
        failures.push("departments");
      }

      if (designations.status === "fulfilled") {
        setDesignationOptions(designations.value);
      } else {
        setDesignationOptions([]);
        failures.push("designations");
      }

      if (shifts.status === "fulfilled") {
        setShiftOptions(shifts.value);
      } else {
        setShiftOptions([]);
        failures.push("shifts");
      }

      if (failures.length) {
        setLookupMessage(`Failed to load ${failures.join(", ")} lookup data.`);
      }
    }

    void loadForm();

    return () => {
      cancelled = true;
    };
  }, [id, mode]);

  const resolvedShiftOptions = useMemo(() => {
    if (!formData.defaultShift) return shiftOptions;
    if (shiftOptions.some((option) => option.value === formData.defaultShift)) {
      return shiftOptions;
    }

    return [
      {
        value: formData.defaultShift,
        label: `Shift #${formData.defaultShift}`,
        meta: "Saved backend relation",
      },
      ...shiftOptions,
    ];
  }, [formData.defaultShift, shiftOptions]);

  const updateForm = <K extends keyof EmployeeFormData>(key: K, value: EmployeeFormData[K]) => {
    setFormData((previous) => ({ ...previous, [key]: value }));
  };

  const updateName = (key: "firstName" | "lastName", value: string) => {
    setFormData((previous) => {
      const next = { ...previous, [key]: value };
      const fullName = `${next.firstName} ${next.lastName}`.trim();
      return { ...next, fullName: fullName || next.fullName };
    });
  };

  const updateEducation = <K extends keyof EmployeeEducationFormData>(
    index: number,
    key: K,
    value: EmployeeEducationFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      education: previous.education.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const updateExperience = <K extends keyof EmployeeExperienceFormData>(
    index: number,
    key: K,
    value: EmployeeExperienceFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      experience: previous.experience.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const updateSalary = <K extends keyof EmployeeSalaryFormData>(
    index: number,
    key: K,
    value: EmployeeSalaryFormData[K],
  ) => {
    setFormData((previous) => ({
      ...previous,
      salary: previous.salary.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: value } : row,
      ),
    }));
  };

  const addEducationRow = () => {
    setFormData((previous) => ({
      ...previous,
      education: [...previous.education, createEmployeeEducationRow(previous.education.length + 1)],
    }));
  };

  const addExperienceRow = () => {
    setFormData((previous) => ({
      ...previous,
      experience: [...previous.experience, createEmployeeExperienceRow(previous.experience.length + 1)],
    }));
  };

  const addSalaryRow = () => {
    setFormData((previous) => ({
      ...previous,
      salary: [...previous.salary, createEmployeeSalaryRow(previous.salary.length + 1)],
    }));
  };

  const removeEducationRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      education: previous.education.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const removeExperienceRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      experience: previous.experience.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const removeSalaryRow = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      salary: previous.salary.filter((_, rowIndex) => rowIndex !== index),
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isViewMode) {
      router.back();
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      const payload = buildEmployeePayload(formData);

      if (isEditMode) {
        if (!id) throw new Error("Employee ID is required.");
        await updateEmployee(id, payload);
      } else {
        await createEmployee(payload);
      }

      router.push("/hr/employee");
      router.refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to save employee.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-white px-10 pb-36 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{pageTitle}</h1>
          <p className="text-xs font-medium text-slate-500">HR Management · Employee</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50 hover:cursor-pointer"
          >
            <Undo2 size={16} />
            {isViewMode ? "Back" : "Discard"}
          </button>

          {!isViewMode && (
            <button
              type="submit"
              disabled={loading || saving}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 hover:cursor-pointer"
            >
              <Save size={16} />
              {saving ? "Saving..." : isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      {loading && (
        <div className="mx-auto mb-6 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
          Loading employee from server...
        </div>
      )}

      {errorMessage && (
        <div className="mx-auto mb-6 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
          {errorMessage}
        </div>
      )}

      {lookupMessage && (
        <div className="mx-auto mb-6 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
          {lookupMessage}
        </div>
      )}

      <div className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <UserRound size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Employee Information</h3>
                <p className="text-xs text-slate-500">Set employee code, name, personal information and contact details.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Employee Code *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="EMP-001"
                  value={formData.employeeCode}
                  onChange={(event) => updateForm("employeeCode", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Full Name *</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  placeholder="Ayesha Rahman"
                  value={formData.fullName}
                  onChange={(event) => updateForm("fullName", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>First Name</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.firstName}
                  onChange={(event) => updateName("firstName", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Last Name</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.lastName}
                  onChange={(event) => updateName("lastName", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Gender</label>
                <SelectField
                  disabled={isViewMode}
                  value={formData.gender}
                  onChange={(value) => updateForm("gender", value)}
                  options={hrSelectOptions.genders}
                  placeholder="Select Gender"
                />
              </div>

              <div>
                <label className={labelClasses}>Marital Status</label>
                <SelectField
                  disabled={isViewMode}
                  value={formData.maritalStatus}
                  onChange={(value) => updateForm("maritalStatus", value)}
                  options={hrSelectOptions.maritalStatuses}
                  placeholder="Select Marital Status"
                />
              </div>

              <div>
                <label className={labelClasses}>Date of Birth</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.dateOfBirth}
                  onChange={(event) => updateForm("dateOfBirth", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Joining Date *</label>
                <input
                  type="date"
                  disabled={isViewMode}
                  required
                  className={inputClasses}
                  value={formData.joiningDate}
                  onChange={(event) => updateForm("joiningDate", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Mobile</label>
                <input
                  type="text"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.mobile}
                  onChange={(event) => updateForm("mobile", event.target.value)}
                />
              </div>

              <div>
                <label className={labelClasses}>Email</label>
                <input
                  type="email"
                  disabled={isViewMode}
                  className={inputClasses}
                  value={formData.email}
                  onChange={(event) => updateForm("email", event.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Present Address</label>
                <textarea
                  disabled={isViewMode}
                  rows={3}
                  className={`${inputClasses} resize-none`}
                  value={formData.presentAddress}
                  onChange={(event) => updateForm("presentAddress", event.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Permanent Address</label>
                <textarea
                  disabled={isViewMode}
                  rows={3}
                  className={`${inputClasses} resize-none`}
                  value={formData.permanentAddress}
                  onChange={(event) => updateForm("permanentAddress", event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <BriefcaseBusiness size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Job Assignment</h3>
                <p className="text-xs text-slate-500">Set branch, department, designation and default shift.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClasses}>Branch *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.branch}
                  onChange={(value) => updateForm("branch", value)}
                  searchable
                  options={branchOptions}
                  placeholder="Select Branch"
                />
              </div>

              <div>
                <label className={labelClasses}>Department *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.department}
                  onChange={(value) => updateForm("department", value)}
                  searchable
                  options={departmentOptions}
                  placeholder="Select Department"
                />
              </div>

              <div>
                <label className={labelClasses}>Designation *</label>
                <SelectField
                  disabled={isViewMode}
                  required
                  value={formData.designation}
                  onChange={(value) => updateForm("designation", value)}
                  searchable
                  options={designationOptions}
                  placeholder="Select Designation"
                />
              </div>

              <div>
                <label className={labelClasses}>Default Shift</label>
                <SelectField
                  disabled={isViewMode}
                  value={formData.defaultShift}
                  onChange={(value) => updateForm("defaultShift", value)}
                  searchable
                  options={resolvedShiftOptions}
                  placeholder="Select Shift"
                />
              </div>
            </div>
          </div>

          <ChildSection
            icon={<GraduationCap size={18} />}
            title="Education Details"
            description="Set employee education rows."
            addLabel="Add Education"
            disabled={isViewMode}
            onAdd={addEducationRow}
          >
            <div className="space-y-3">
              {formData.education.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <label className={labelClasses}>Degree Name</label>
                    <input
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.degreeName}
                      onChange={(event) => updateEducation(index, "degreeName", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-5">
                    <label className={labelClasses}>Institute</label>
                    <input
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.institute}
                      onChange={(event) => updateEducation(index, "institute", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClasses}>Passing Year</label>
                    <input
                      type="number"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.passingYear}
                      onChange={(event) => updateEducation(index, "passingYear", event.target.value)}
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => removeEducationRow(index)}
                        className="erp-delete-icon-button"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ChildSection>

          <ChildSection
            icon={<BriefcaseBusiness size={18} />}
            title="Experience Details"
            description="Set employee previous work experience rows."
            addLabel="Add Experience"
            disabled={isViewMode}
            onAdd={addExperienceRow}
          >
            <div className="space-y-3">
              {formData.experience.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-3">
                    <label className={labelClasses}>Company Name</label>
                    <input
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.companyName}
                      onChange={(event) => updateExperience(index, "companyName", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className={labelClasses}>Designation</label>
                    <input
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.designation}
                      onChange={(event) => updateExperience(index, "designation", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClasses}>From Date</label>
                    <input
                      type="date"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.fromDate}
                      onChange={(event) => updateExperience(index, "fromDate", event.target.value)}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className={labelClasses}>To Date</label>
                    <input
                      type="date"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.toDate}
                      onChange={(event) => updateExperience(index, "toDate", event.target.value)}
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => removeExperienceRow(index)}
                        className="erp-delete-icon-button"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ChildSection>

          <ChildSection
            icon={<WalletCards size={18} />}
            title="Salary Details"
            description="Set employee gross salary rows."
            addLabel="Add Salary"
            disabled={isViewMode}
            onAdd={addSalaryRow}
          >
            <div className="space-y-3">
              {formData.salary.map((row, index) => (
                <div key={row.id} className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 bg-slate-50/40 p-4 md:grid-cols-12">
                  <div className="md:col-span-5">
                    <label className={labelClasses}>Gross Salary</label>
                    <input
                      type="number"
                      disabled={isViewMode}
                      className={inputClasses}
                      value={row.grossSalary}
                      onChange={(event) => updateSalary(index, "grossSalary", event.target.value)}
                    />
                  </div>
                  <div className="flex items-end md:col-span-1">
                    {!isViewMode && (
                      <button
                        type="button"
                        onClick={() => removeSalaryRow(index)}
                        className="erp-delete-icon-button"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ChildSection>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <UserRound size={18} className="text-accent-blue" />
              <div>
                <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Employee Status</h3>
                <p className="text-xs text-slate-500">Set whether this employee is active.</p>
              </div>
            </div>

            <label className="group flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
              <span className="text-xs font-bold uppercase tracking-tighter text-slate-700">Active</span>
              <input
                type="checkbox"
                disabled={isViewMode}
                checked={formData.active}
                onChange={(event) => updateForm("active", event.target.checked)}
                className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue disabled:cursor-not-allowed"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-3 flex items-center gap-2">
              <BriefcaseBusiness size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">Employee Setup</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Employee profile connects HR attendance, leave, roster, transfer, loan and payroll records.
            </p>
          </div>
        </div>
      </div>
    </form>
  );
}

function SelectField({
  disabled,
  required,
  value,
  onChange,
  options,
  placeholder,

  searchable,
}: {
  disabled?: boolean;
  required?: boolean;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string; meta?: string; }>;
  placeholder: string;
  searchable?: boolean;
}) {
  return (
    <div className="relative">
      {searchable ? (
        <SearchableSelect
          disabled={disabled}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClasses} appearance-none pr-10`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}{option.meta ? ` — ${option.meta}` : ""}
            </option>
          ))}
        </SearchableSelect>
      ) : (
        <select
          disabled={disabled}
          required={required}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${inputClasses} appearance-none pr-10`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}{option.meta ? ` — ${option.meta}` : ""}
            </option>
          ))}
        </select>
      )}
      <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    </div>
  );
}

function ChildSection({
  icon,
  title,
  description,
  addLabel,
  disabled,
  onAdd,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  addLabel: string;
  disabled: boolean;
  onAdd: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
      <div className="mb-8 flex items-center justify-between gap-4 border-b border-slate-50 pb-4">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">{icon}</div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">{title}</h3>
            <p className="text-xs text-slate-500">{description}</p>
          </div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold uppercase text-slate-600 transition-all hover:bg-slate-50"
          >
            <Plus size={15} />
            {addLabel}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
