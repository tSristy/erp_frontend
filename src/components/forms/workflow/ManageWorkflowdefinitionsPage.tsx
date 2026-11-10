"use client";
import SearchableSelect from "@/components/ui/SearchableSelect";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, Loader2, Plus, Trash2 } from "lucide-react";
import { createWorkflowDefinition, updateWorkflowDefinition, fetchWorkflowDefinition, WorkflowDefinitionFormData, WorkflowStepFormData, WorkflowRuleFormData } from "@/services/workflow/workflow-service";
import { fetchUsers, fetchRoles } from "@/services/identity-access/iam-service";

export default function ManageWorkflowdefinitionsPage(props: { mode?: string, id?: string | null; }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchMode = searchParams.get("mode");
  const mode = searchMode || props.mode || "create";

  const effectiveId = (props.id === "manage" || props.id === "new") ? null : props.id;
  const isViewMode = mode === "view";

  const [formData, setFormData] = useState<WorkflowDefinitionFormData>({
    code: "",
    name: "",
    module: "",
    entityName: "",
    active: true,
    version: 1,
    parallelAllowed: false,
    autoApprove: false,
    allowReject: true,
    allowSendBack: true,
    steps: [],
    rules: []
  });

  const [loading, setLoading] = useState(mode === "edit" || mode === "view");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"general" | "steps" | "rules">("general");
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);

  useEffect(() => {
    Promise.allSettled([
      fetchUsers({ page: 1, limit: 100 }),
      fetchRoles({ page: 1, limit: 100 })
    ]).then(([usersResult, rolesResult]) => {
      if (usersResult.status === "fulfilled") {
        setUsers(usersResult.value.data || []);
      } else {
        console.error("Failed to fetch users for workflow definition:", usersResult.reason);
      }

      if (rolesResult.status === "fulfilled") {
        setRoles(rolesResult.value.data || []);
      } else {
        console.error("Failed to fetch roles for workflow definition:", rolesResult.reason);
      }
    });

    if ((mode === "edit" || mode === "view") && effectiveId) {
      fetchWorkflowDefinition(effectiveId)
        .then(data => {
          const normalizedSteps = (data.steps || []).map((step: any) => ({
            ...step,
            approvalType: String(step.approvalType || "ROLE").trim().toUpperCase(),
            roleId: step.roleId ?? step.role?.id ?? null,
            roleName: step.roleName ?? step.role?.name ?? step.role?.code ?? null,
            userId: step.userId ?? step.user?.id ?? null,
            userName: step.userName ?? step.user?.username ?? step.user?.name ?? null,
          }));
          setFormData({
            ...data,
            steps: normalizedSteps,
            rules: data.rules || [],
          });
        })
        .catch(err => {
          console.error(err);
          setError("Failed to load workflow definition");
        })
        .finally(() => setLoading(false));
    }
  }, [mode, effectiveId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      setFormData({ ...formData, [name]: (e.target as HTMLInputElement).checked });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  // --- STEPS MANAGEMENT ---
  const handleAddStep = () => {
    const newStepNo = formData.steps.length > 0
      ? Math.max(...formData.steps.map(s => s.stepNo)) + 1
      : 1;

    setFormData({
      ...formData,
      steps: [
        ...formData.steps,
        {
          stepNo: newStepNo,
          name: `Step ${newStepNo}`,
          approvalType: "ROLE",
          mandatory: true,
          parallelApproval: false,
          finalStep: false
        }
      ]
    });
  };

  const handleRemoveStep = (index: number) => {
    const newSteps = [...formData.steps];
    newSteps.splice(index, 1);
    setFormData({ ...formData, steps: newSteps });
  };

  const handleStepChange = (index: number, field: keyof WorkflowStepFormData, value: any) => {
    const newSteps = [...formData.steps];
    const step: any = { ...newSteps[index], [field]: value };
    if (field === "approvalType") {
      const normalizedType = String(value || "ROLE").toUpperCase();
      step.approvalType = normalizedType;
      if (normalizedType === "ROLE") {
        step.userId = null;
        step.userName = null;
      } else if (normalizedType === "USER") {
        step.roleId = null;
        step.roleName = null;
      } else {
        step.roleId = null;
        step.roleName = null;
        step.userId = null;
        step.userName = null;
      }
    }
    newSteps[index] = step;
    setFormData({ ...formData, steps: newSteps });
  };

  // --- RULES MANAGEMENT ---
  const handleAddRule = () => {
    setFormData({
      ...formData,
      rules: [
        ...formData.rules,
        {
          fieldName: "amount",
          operator: ">",
          value1: "0",
          priority: 1
        }
      ]
    });
  };

  const handleRemoveRule = (index: number) => {
    const newRules = [...formData.rules];
    newRules.splice(index, 1);
    setFormData({ ...formData, rules: newRules });
  };

  const handleRuleChange = (index: number, field: keyof WorkflowRuleFormData, value: any) => {
    const newRules = [...formData.rules];
    const rule: any = { ...newRules[index], [field]: value };
    newRules[index] = rule;
    setFormData({ ...formData, rules: newRules });
  };

  // --- SAVE ---
  const handleSave = async () => {
    if (isViewMode) return;

    if (!formData.code || !formData.name) {
      setError("Code and Name are required");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      if (mode === "edit" && effectiveId) {
        await updateWorkflowDefinition(effectiveId, formData);
      } else {
        await createWorkflowDefinition(formData);
      }

      router.back();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to save. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-white"><Loader2 className="animate-spin text-accent-blue" size={32} /></div>;
  }

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="mx-auto max-w-6xl">
        <div className="sticky top-0 z-10 mb-8 flex items-center justify-between bg-white py-10">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="rounded-full p-2 hover:bg-slate-100 text-slate-500 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                {mode === "create" ? "Create Workflow Definition" : isViewMode ? "View Workflow Definition" : "Edit Workflow Definition"}
              </h1>
              <p className="mt-1 text-xs font-medium text-slate-500">Workflow Management · Definition Setup</p>
            </div>
          </div>
          {!isViewMode && (
            <button
              onClick={handleSave}
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
              {isSubmitting ? "Saving..." : "Save now"}
            </button>
          )}
        </div>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-600 border border-red-100">
            {error}
          </div>
        )}

        <div className="mb-8 border-b border-slate-200">
          <nav className="-mb-px flex space-x-8">
            {["general", "steps", "rules"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium ${activeTab === tab
                  ? "border-accent-blue text-accent-blue"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
                  }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>
        </div>

        {activeTab === "general" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Code</label>
              <input
                type="text"
                disabled={isViewMode}
                name="code"
                value={formData.code || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
                placeholder="e.g. PO_APPROVAL"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Name</label>
              <input
                type="text"
                disabled={isViewMode}
                name="name"
                value={formData.name || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
                placeholder="e.g. Purchase Order Approval"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Module</label>
              <input
                type="text"
                disabled={isViewMode}
                name="module"
                value={formData.module || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
                placeholder="e.g. Procurement"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Entity Name</label>
              <input
                type="text"
                disabled={isViewMode}
                name="entityName"
                value={formData.entityName || ''}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5"
                placeholder="e.g. PurchaseOrder"
              />
            </div>

            <div className="col-span-1 md:col-span-2 lg:col-span-3 grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors">
                <input type="checkbox" disabled={isViewMode} name="active" checked={formData.active} onChange={handleChange} className="w-5 h-5 rounded text-accent-blue focus:ring-accent-blue" />
                <span className="text-sm font-semibold text-slate-700">Active</span>
              </label>
              <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors">
                <input type="checkbox" disabled={isViewMode} name="autoApprove" checked={formData.autoApprove} onChange={handleChange} className="w-5 h-5 rounded text-accent-blue focus:ring-accent-blue" />
                <span className="text-sm font-semibold text-slate-700">Auto Approve</span>
              </label>
              <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors">
                <input type="checkbox" disabled={isViewMode} name="allowReject" checked={formData.allowReject} onChange={handleChange} className="w-5 h-5 rounded text-accent-blue focus:ring-accent-blue" />
                <span className="text-sm font-semibold text-slate-700">Allow Reject</span>
              </label>
              <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 cursor-pointer hover:bg-slate-50 transition-colors">
                <input type="checkbox" disabled={isViewMode} name="allowSendBack" checked={formData.allowSendBack} onChange={handleChange} className="w-5 h-5 rounded text-accent-blue focus:ring-accent-blue" />
                <span className="text-sm font-semibold text-slate-700">Allow Send Back</span>
              </label>
            </div>
          </div>
        )}

        {activeTab === "steps" && (
          <div>
            {!isViewMode && (
              <div className="mb-4 flex justify-end">
              <button type="button" onClick={handleAddStep} className="flex items-center gap-2 text-sm font-bold text-accent-blue hover:text-blue-700 transition-colors">
                <Plus size={16} /> Add Step
              </button>
              </div>
            )}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Step No</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Name</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Type</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Role/User ID</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs text-center">Final</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {formData.steps.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">No steps defined. Click "Add Step".</td>
                    </tr>
                  ) : formData.steps.map((row, idx) => {
                    const approvalType = String(row.approvalType || "ROLE").trim().toUpperCase();
                    const hasRoleInList = row.roleId != null && roles.some(r => String(r.id) === String(row.roleId));
                    const hasUserInList = row.userId != null && users.some(u => String(u.id) === String(row.userId));

                    return (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <input disabled={isViewMode} type="number" value={row.stepNo || ''} onChange={(e) => handleStepChange(idx, 'stepNo', e.target.value ? parseInt(e.target.value, 10) : 1)} className="w-16 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <input disabled={isViewMode} type="text" value={row.name || ''} onChange={(e) => handleStepChange(idx, 'name', e.target.value)} className="w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <select disabled={isViewMode} value={approvalType} onChange={(e) => handleStepChange(idx, 'approvalType', e.target.value)} className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue">
                          <option value="ROLE">Role</option>
                          <option value="USER">User</option>
                          <option value="DYNAMIC">Dynamic</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {approvalType === 'ROLE' && (
                          <select
                            disabled={isViewMode}
                            value={row.roleId != null ? String(row.roleId) : ''}
                            onChange={(e) => handleStepChange(idx, 'roleId', e.target.value ? parseInt(e.target.value, 10) : null)}
                            className="w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50"
                          >
                            <option value="">Select Role</option>
                            {!hasRoleInList && row.roleId != null && (
                              <option value={String(row.roleId)}>
                                {row.roleName || `Role #${row.roleId}`}
                              </option>
                            )}
                            {roles.map(r => {
                              const label =
                                r.name && r.code && r.name !== r.code
                                  ? `${r.name} (${r.code})`
                                  : r.name || r.code || r.roleName || `Role #${r.id}`;
                              return (
                                <option key={r.id} value={String(r.id)}>
                                  {label}
                                </option>
                              );
                            })}
                          </select>
                        )}
                        {approvalType === 'USER' && (
                          <select
                            disabled={isViewMode}
                            value={row.userId != null ? String(row.userId) : ''}
                            onChange={(e) => handleStepChange(idx, 'userId', e.target.value ? parseInt(e.target.value, 10) : null)}
                            className="w-48 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent-blue disabled:bg-slate-50"
                          >
                            <option value="">Select User</option>
                            {!hasUserInList && row.userId != null && (
                              <option value={String(row.userId)}>
                                {row.userName || `User #${row.userId}`}
                              </option>
                            )}
                            {users.map(u => {
                              const label =
                                u.name && u.username && u.name !== u.username
                                  ? `${u.name} (${u.username})`
                                  : u.name || u.username || u.email || `User #${u.id}`;
                              return (
                                <option key={u.id} value={String(u.id)}>
                                  {label}
                                </option>
                              );
                            })}
                          </select>
                        )}
                        {approvalType === 'DYNAMIC' && <span className="text-slate-400 italic">Determined at runtime</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input disabled={isViewMode} type="checkbox" checked={Boolean(row.finalStep)} onChange={(e) => handleStepChange(idx, 'finalStep', e.target.checked)} className="w-4 h-4 rounded text-accent-blue focus:ring-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" disabled={isViewMode} onClick={() => handleRemoveStep(idx)} className="erp-delete-icon-button disabled:hidden"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "rules" && (
          <div>
            {!isViewMode && (
              <div className="mb-4 flex justify-end">
              <button type="button" onClick={handleAddRule} className="flex items-center gap-2 text-sm font-bold text-accent-blue hover:text-blue-700 transition-colors">
                <Plus size={16} /> Add Rule
              </button>
              </div>
            )}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Priority</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Step No Target</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Field</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Operator</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs">Value</th>
                    <th className="px-4 py-3 font-bold uppercase tracking-wider text-xs"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {formData.rules.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">No rules defined. Workflow will execute sequentially.</td>
                    </tr>
                  ) : formData.rules.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <input disabled={isViewMode} type="number" value={row.priority} onChange={(e) => handleRuleChange(idx, 'priority', parseInt(e.target.value))} className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <select disabled={isViewMode} value={row.stepId || ""} onChange={(e) => handleRuleChange(idx, 'stepId', parseInt(e.target.value))} className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue">
                          <option value="">Select Step...</option>
                          {formData.steps.map(s => (
                            <option key={s.stepNo} value={s.stepNo}>Step {s.stepNo} - {s.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input disabled={isViewMode} type="text" value={row.fieldName} onChange={(e) => handleRuleChange(idx, 'fieldName', e.target.value)} placeholder="e.g. amount" className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <select disabled={isViewMode} value={row.operator} onChange={(e) => handleRuleChange(idx, 'operator', e.target.value)} className="w-24 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue">
                          <option value=">">&gt;</option>
                          <option value="<">&lt;</option>
                          <option value=">=">&gt;=</option>
                          <option value="<=">&lt;=</option>
                          <option value="==">==</option>
                          <option value="!=">!=</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input disabled={isViewMode} type="text" value={row.value1} onChange={(e) => handleRuleChange(idx, 'value1', e.target.value)} placeholder="e.g. 50000" className="w-32 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-accent-blue" />
                      </td>
                      <td className="px-4 py-3">
                        <button type="button" disabled={isViewMode} onClick={() => handleRemoveRule(idx)} className="erp-delete-icon-button disabled:hidden"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
