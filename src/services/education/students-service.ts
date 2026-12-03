import { api } from "@/utils/api.service";
import type {
  StudentEnrollmentPayload,
  StudentEnrollmentRecord,
  StudentGuardianPayload,
  StudentGuardianRecord,
  StudentPayload,
  StudentRecord,
} from "@/types/education/students";

const BASE = "/api/v1/education";

function ensureList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const rec = data as Record<string, unknown>;
    if (Array.isArray(rec.content)) return rec.content as T[];
    if (Array.isArray(rec.data)) return rec.data as T[];
  }
  return [];
}

export async function fetchStudents(duplicatesOnly = false): Promise<StudentRecord[]> {
  const res = await api.get(`${BASE}/students`, {
    params: duplicatesOnly ? { duplicatesOnly: true } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load students");
  return ensureList<StudentRecord>(res.data);
}

export async function checkStudentDuplicates(payload: {
  nationalId?: string;
  birthRegNo?: string;
  phone?: string;
  fullName?: string;
  dateOfBirth?: string;
}): Promise<StudentRecord[]> {
  const res = await api.post(`${BASE}/students/check-duplicates`, payload, { silent: true });
  if (!res.success) return [];
  return ensureList<StudentRecord>(res.data);
}

export async function createStudent(payload: StudentPayload): Promise<StudentRecord> {
  const res = await api.post(`${BASE}/students`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create student");
  return res.data as StudentRecord;
}

export async function resolveStudentDuplicate(id: number, notes: string): Promise<StudentRecord> {
  const res = await api.post(`${BASE}/students/${id}/resolve-duplicate`, { notes });
  if (!res.success) throw new Error(res.message || "Failed to resolve duplicate flag");
  return res.data as StudentRecord;
}

export async function deleteStudent(id: number): Promise<void> {
  const res = await api.delete(`${BASE}/students/${id}`);
  if (!res.success) throw new Error(res.message || "Failed to delete student");
}

// --- Guardians ---
export async function fetchStudentGuardians(studentId: number): Promise<StudentGuardianRecord[]> {
  const res = await api.get(`${BASE}/students/${studentId}/guardians`, { silent: true });
  if (!res.success) throw new Error(res.message || "Failed to load guardians");
  return ensureList<StudentGuardianRecord>(res.data);
}

export async function addStudentGuardian(
  studentId: number,
  payload: StudentGuardianPayload
): Promise<StudentGuardianRecord> {
  const res = await api.post(`${BASE}/students/${studentId}/guardians`, payload);
  if (!res.success) throw new Error(res.message || "Failed to add guardian");
  return res.data as StudentGuardianRecord;
}

export async function deleteStudentGuardian(guardianId: number): Promise<void> {
  const res = await api.delete(`${BASE}/guardians/${guardianId}`);
  if (!res.success) throw new Error(res.message || "Failed to delete guardian");
}

// --- Enrollments ---
export async function fetchStudentEnrollments(studentId?: number): Promise<StudentEnrollmentRecord[]> {
  const res = await api.get(`${BASE}/enrollments`, {
    params: studentId ? { studentId } : {},
    silent: true,
  });
  if (!res.success) throw new Error(res.message || "Failed to load enrollments");
  return ensureList<StudentEnrollmentRecord>(res.data);
}

export async function createStudentEnrollment(
  payload: StudentEnrollmentPayload
): Promise<StudentEnrollmentRecord> {
  const res = await api.post(`${BASE}/enrollments`, payload);
  if (!res.success) throw new Error(res.message || "Failed to create enrollment");
  return res.data as StudentEnrollmentRecord;
}
