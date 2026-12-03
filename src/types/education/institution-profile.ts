export type InstitutionType =
  | "MEDICAL_COLLEGE"
  | "UNIVERSITY"
  | "COLLEGE"
  | "SCHOOL"
  | "INSTITUTE";

export type GradingMode =
  | "MEDICAL_PROF_EXAM"
  | "GPA_4"
  | "GPA_5"
  | "PERCENTAGE"
  | "COMPETENCY_PASS_FAIL";

export type AttendanceMode = "SESSION" | "DAILY_HOMEROOM" | "HYBRID";

export interface TerminologyLabels {
  programLabel: string;
  termLabel: string;
  cohortLabel: string;
  subjectLabel: string;
  instructorLabel: string;
  studentLabel: string;
  guardianLabel: string;
}

export interface EducationFeatureFlags {
  creditSystemEnabled: boolean;
  courseRegistrationEnabled: boolean;
  guardianPortalEnabled: boolean;
  clinicalTrainingEnabled: boolean;
  libraryEnabled: boolean;
  onlinePaymentEnabled: boolean;
  smsEmailNotificationsEnabled: boolean;
}

export interface InstitutionProfileRecord {
  id: string;
  code: string;
  name: string;
  institutionType: InstitutionType;
  erpBranchId: string;
  erpBranchName?: string;
  erpCostCenterId: string;
  erpCostCenterName?: string;
  erpProfitCenterId: string;
  erpProfitCenterName?: string;
  gradingMode: GradingMode;
  attendanceMode: AttendanceMode;
  attendanceMinPercent: number;
  language: "en";
  labels: TerminologyLabels;
  features: EducationFeatureFlags;
  active: boolean;
  updatedAt?: string;
}

export type InstitutionProfileFormData = Omit<
  InstitutionProfileRecord,
  "id" | "updatedAt" | "erpBranchName" | "erpCostCenterName" | "erpProfitCenterName"
>;

export interface InstitutionPresetDefinition {
  type: InstitutionType;
  displayName: string;
  tagline: string;
  gradingMode: GradingMode;
  attendanceMode: AttendanceMode;
  attendanceMinPercent: number;
  labels: TerminologyLabels;
  features: EducationFeatureFlags;
}

export const INSTITUTION_PRESETS: Record<InstitutionType, InstitutionPresetDefinition> = {
  MEDICAL_COLLEGE: {
    type: "MEDICAL_COLLEGE",
    displayName: "Medical / Nursing College",
    tagline: "Phase/Year curriculum, Prof exams (Written/Oral/OSPE), Clinical rotations & competency logbook",
    gradingMode: "MEDICAL_PROF_EXAM",
    attendanceMode: "SESSION",
    attendanceMinPercent: 75,
    labels: {
      programLabel: "Programme",
      termLabel: "Phase / Year",
      cohortLabel: "Batch",
      subjectLabel: "Subject",
      instructorLabel: "Faculty",
      studentLabel: "Student",
      guardianLabel: "Guardian",
    },
    features: {
      creditSystemEnabled: false,
      courseRegistrationEnabled: false,
      guardianPortalEnabled: false,
      clinicalTrainingEnabled: true,
      libraryEnabled: true,
      onlinePaymentEnabled: true,
      smsEmailNotificationsEnabled: true,
    },
  },
  UNIVERSITY: {
    type: "UNIVERSITY",
    displayName: "University",
    tagline: "Faculties & Departments, Semester/Trimester credits, Course registration with prerequisites & CGPA",
    gradingMode: "GPA_4",
    attendanceMode: "SESSION",
    attendanceMinPercent: 75,
    labels: {
      programLabel: "Programme",
      termLabel: "Semester",
      cohortLabel: "Batch",
      subjectLabel: "Course",
      instructorLabel: "Faculty",
      studentLabel: "Student",
      guardianLabel: "Emergency Contact",
    },
    features: {
      creditSystemEnabled: true,
      courseRegistrationEnabled: true,
      guardianPortalEnabled: false,
      clinicalTrainingEnabled: false,
      libraryEnabled: true,
      onlinePaymentEnabled: true,
      smsEmailNotificationsEnabled: true,
    },
  },
  COLLEGE: {
    type: "COLLEGE",
    displayName: "College (HSC / Degree)",
    tagline: "Streams/Groups, Academic years, Theory & Practical assessments, GPA-5 & Guardian tracking",
    gradingMode: "GPA_5",
    attendanceMode: "SESSION",
    attendanceMinPercent: 75,
    labels: {
      programLabel: "Group / Stream",
      termLabel: "Academic Year",
      cohortLabel: "Section",
      subjectLabel: "Subject",
      instructorLabel: "Lecturer",
      studentLabel: "Student",
      guardianLabel: "Guardian",
    },
    features: {
      creditSystemEnabled: false,
      courseRegistrationEnabled: false,
      guardianPortalEnabled: true,
      clinicalTrainingEnabled: false,
      libraryEnabled: true,
      onlinePaymentEnabled: true,
      smsEmailNotificationsEnabled: true,
    },
  },
  SCHOOL: {
    type: "SCHOOL",
    displayName: "School (K–12)",
    tagline: "Classes & Sections, Daily homeroom attendance, Term report cards, Monthly tuition & Parent portal",
    gradingMode: "GPA_5",
    attendanceMode: "DAILY_HOMEROOM",
    attendanceMinPercent: 80,
    labels: {
      programLabel: "Class / Grade",
      termLabel: "Term",
      cohortLabel: "Section",
      subjectLabel: "Subject",
      instructorLabel: "Teacher",
      studentLabel: "Student",
      guardianLabel: "Parent / Guardian",
    },
    features: {
      creditSystemEnabled: false,
      courseRegistrationEnabled: false,
      guardianPortalEnabled: true,
      clinicalTrainingEnabled: false,
      libraryEnabled: true,
      onlinePaymentEnabled: true,
      smsEmailNotificationsEnabled: true,
    },
  },
  INSTITUTE: {
    type: "INSTITUTE",
    displayName: "Training Institute / Polytechnic",
    tagline: "Short courses & Vocational tracks, Batch modules, Competency checklists & Completion certificates",
    gradingMode: "COMPETENCY_PASS_FAIL",
    attendanceMode: "SESSION",
    attendanceMinPercent: 80,
    labels: {
      programLabel: "Course / Track",
      termLabel: "Module",
      cohortLabel: "Batch",
      subjectLabel: "Unit",
      instructorLabel: "Trainer",
      studentLabel: "Trainee",
      guardianLabel: "Guardian",
    },
    features: {
      creditSystemEnabled: false,
      courseRegistrationEnabled: false,
      guardianPortalEnabled: false,
      clinicalTrainingEnabled: true,
      libraryEnabled: false,
      onlinePaymentEnabled: true,
      smsEmailNotificationsEnabled: true,
    },
  },
};

export function createDefaultProfile(
  type: InstitutionType = "MEDICAL_COLLEGE"
): InstitutionProfileRecord {
  const preset = INSTITUTION_PRESETS[type];
  return {
    id: "default-pilot-profile",
    code: type === "MEDICAL_COLLEGE" ? "EDU-MC-01" : `EDU-${type.slice(0, 4)}-01`,
    name:
      type === "MEDICAL_COLLEGE"
        ? "Medical College (Primary Pilot)"
        : preset.displayName,
    institutionType: type,
    erpBranchId: "",
    erpCostCenterId: "",
    erpProfitCenterId: "",
    gradingMode: preset.gradingMode,
    attendanceMode: preset.attendanceMode,
    attendanceMinPercent: preset.attendanceMinPercent,
    language: "en",
    labels: { ...preset.labels },
    features: { ...preset.features },
    active: true,
  };
}
