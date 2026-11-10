import { api } from "@/utils/api.service";

export interface WorkflowRuleFormData {
  id?: number | string;
  stepId?: number | string;
  fieldName: string;
  operator: string;
  value1: string;
  value2?: string;
  priority: number;
}

export interface WorkflowStepFormData {
  id?: number | string;
  stepNo: number;
  name: string;
  approvalType: string;
  roleId?: number | string | null;
  roleName?: string | null;
  userId?: number | string | null;
  userName?: string | null;
  mandatory: boolean;
  parallelApproval: boolean;
  escalationHours?: number;
  finalStep: boolean;
}

export interface WorkflowDefinitionFormData {
  id?: number | string;
  code: string;
  name: string;
  module: string;
  entityName: string;
  active: boolean;
  version: number;
  parallelAllowed: boolean;
  autoApprove: boolean;
  allowReject: boolean;
  allowSendBack: boolean;
  steps: WorkflowStepFormData[];
  rules: WorkflowRuleFormData[];
}

export interface WorkflowTaskData {
  id: number;
  instanceId: number;
  documentNo: string;
  entityName: string;
  startedAt: string;
  stepName: string;
  stepNo: number;
  status: string;
  remarks: string;
  actionAt: string;
}

const CONFIG_BASE_PATH = "/api/v1/workflow/definitions";
const EXEC_BASE_PATH = "/api/v1/workflow/actions";

// Config APIs
export const fetchWorkflowDefinitions = async (): Promise<WorkflowDefinitionFormData[]> => {
  const result = await api.get(CONFIG_BASE_PATH);
  if (!result.success) throw new Error(result.message || "Failed to fetch workflow definitions");
  return result.data || [];
};

export const fetchWorkflowDefinition = async (id: string | number): Promise<WorkflowDefinitionFormData> => {
  const result = await api.get(`${CONFIG_BASE_PATH}/${id}`);
  if (!result.success) throw new Error(result.message || "Failed to fetch workflow definition");
  return result.data;
};

export const createWorkflowDefinition = async (data: WorkflowDefinitionFormData): Promise<WorkflowDefinitionFormData> => {
  const result = await api.post(CONFIG_BASE_PATH, data);
  if (!result.success) throw new Error(result.message || "Failed to create workflow definition");
  return result.data;
};

export const updateWorkflowDefinition = async (id: string | number, data: WorkflowDefinitionFormData): Promise<WorkflowDefinitionFormData> => {
  const result = await api.put(`${CONFIG_BASE_PATH}/${id}`, data);
  if (!result.success) throw new Error(result.message || "Failed to update workflow definition");
  return result.data;
};

export const deleteWorkflowDefinition = async (id: string | number): Promise<void> => {
  const result = await api.delete(`${CONFIG_BASE_PATH}/${id}`);
  if (!result.success) throw new Error(result.message || "Failed to delete workflow definition");
};

// Execution APIs
export const fetchMyTasks = async (): Promise<WorkflowTaskData[]> => {
  const result = await api.get(`${EXEC_BASE_PATH}/my-tasks`);
  if (!result.success) throw new Error(result.message || "Failed to fetch tasks");
  return result.data || [];
};

export const approveTask = async (taskId: number | string, remarks: string): Promise<void> => {
  const result = await api.post(`${EXEC_BASE_PATH}/approve`, { taskId, remarks });
  if (!result.success) throw new Error(result.message || "Failed to approve task");
};

export const rejectTask = async (taskId: number | string, remarks: string): Promise<void> => {
  const result = await api.post(`${EXEC_BASE_PATH}/reject`, { taskId, remarks });
  if (!result.success) throw new Error(result.message || "Failed to reject task");
};
