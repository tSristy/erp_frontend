"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  GraduationCap,
  Save,
  Sliders,
  Sparkles,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import {
  INSTITUTION_PRESETS,
  type AttendanceMode,
  type EducationFeatureFlags,
  type GradingMode,
  type InstitutionProfileFormData,
  type InstitutionType,
  type TerminologyLabels,
} from "@/types/education/institution-profile";
import { fetchBranchOptions } from "@/services/organizations/branch-service";
import { fetchCostCenters } from "@/services/finance/cost-center-service";
import { fetchProfitCenters } from "@/services/finance/profit-center-service";

interface SelectItem {
  value: string;
  label: string;
}

const PRESET_LIST = Object.values(INSTITUTION_PRESETS);

export default function EducationSetupPage() {
  const { profile, source, updateProfile } = useEducationProfile();
  return (
    <EducationSetupForm
      key={`${profile.id}-${profile.updatedAt ?? "init"}`}
      profile={profile}
      source={source}
      updateProfile={updateProfile}
    />
  );
}

function EducationSetupForm({
  profile,
  source,
  updateProfile,
}: {
  profile: ReturnType<typeof useEducationProfile>["profile"];
  source: ReturnType<typeof useEducationProfile>["source"];
  updateProfile: ReturnType<typeof useEducationProfile>["updateProfile"];
}) {
  const [formData, setFormData] = useState<InstitutionProfileFormData>(() => ({
    code: profile.code,
    name: profile.name,
    institutionType: profile.institutionType,
    erpBranchId: profile.erpBranchId,
    erpCostCenterId: profile.erpCostCenterId,
    erpProfitCenterId: profile.erpProfitCenterId,
    gradingMode: profile.gradingMode,
    attendanceMode: profile.attendanceMode,
    attendanceMinPercent: profile.attendanceMinPercent,
    language: profile.language,
    labels: { ...profile.labels },
    features: { ...profile.features },
    active: profile.active,
  }));

  const [branches, setBranches] = useState<SelectItem[]>([]);
  const [costCenters, setCostCenters] = useState<SelectItem[]>([]);
  const [profitCenters, setProfitCenters] = useState<SelectItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadErpOptions() {
      const [branchRes, costRes, profitRes] = await Promise.allSettled([
        fetchBranchOptions(),
        fetchCostCenters({ page: 1, limit: 200 }),
        fetchProfitCenters({ page: 1, limit: 200 }),
      ]);

      if (cancelled) return;

      if (branchRes.status === "fulfilled") {
        setBranches(
          branchRes.value.map((b) => ({
            value: String(b.value),
            label: b.label,
          }))
        );
      }

      if (costRes.status === "fulfilled" && Array.isArray(costRes.value.data)) {
        setCostCenters(
          costRes.value.data.map((c: Record<string, unknown>) => ({
            value: String(c.id ?? ""),
            label: String(c.name ?? c.code ?? c.id ?? ""),
          }))
        );
      }

      if (profitRes.status === "fulfilled" && Array.isArray(profitRes.value.data)) {
        setProfitCenters(
          profitRes.value.data.map((p: Record<string, unknown>) => ({
            value: String(p.id ?? ""),
            label: String(p.name ?? p.code ?? p.id ?? ""),
          }))
        );
      }
    }

    void loadErpOptions();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleApplyPreset = (type: InstitutionType) => {
    const preset = INSTITUTION_PRESETS[type];
    setFormData((prev) => ({
      ...prev,
      institutionType: type,
      gradingMode: preset.gradingMode,
      attendanceMode: preset.attendanceMode,
      attendanceMinPercent: preset.attendanceMinPercent,
      labels: { ...preset.labels },
      features: { ...preset.features },
    }));
    setStatusMessage(`Applied ${preset.displayName} preset defaults. Save to persist.`);
    setErrorMessage(null);
  };

  const handleLabelChange = (key: keyof TerminologyLabels, value: string) => {
    setFormData((prev) => ({
      ...prev,
      labels: { ...prev.labels, [key]: value },
    }));
  };

  const handleFeatureToggle = (key: keyof EducationFeatureFlags) => {
    setFormData((prev) => ({
      ...prev,
      features: { ...prev.features, [key]: !prev.features[key] },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!formData.code.trim() || !formData.name.trim()) {
      setErrorMessage("Institution code and name are required.");
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfile(formData);
      setStatusMessage(
        result.source === "backend"
          ? "Institution profile saved to backend."
          : "Institution profile saved locally (will sync once /api/v1/education/profiles is deployed in Spring Boot)."
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/education"
            className="p-2 rounded-lg border border-border-dim bg-bg-card text-text-secondary hover:text-accent-blue transition-colors"
            title="Back to Education Dashboard"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-text-primary flex items-center gap-2">
              <GraduationCap size={24} className="text-accent-blue" />
              Institution Profile & Configuration
            </h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Generic Education Engine · Option 1 (Single ERP Company with Branch & Profit/Cost Center) · Source: {source}
            </p>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 size={16} />
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 1. Institution Type Presets */}
        <section className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles size={18} className="text-accent-blue" />
            <h2 className="text-base font-bold text-text-primary">
              1. Institution Type Preset
            </h2>
          </div>
          <p className="text-xs text-text-secondary">
            Selecting a preset auto-fills recommended academic terminology, grading mode, attendance mode, and feature flags. You can customize any setting below.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PRESET_LIST.map((preset) => {
              const selected = formData.institutionType === preset.type;
              return (
                <button
                  key={preset.type}
                  type="button"
                  onClick={() => handleApplyPreset(preset.type)}
                  className={`text-left p-4 rounded-xl border transition-all ${
                    selected
                      ? "border-accent-blue bg-accent-blue/5 ring-2 ring-accent-blue/15"
                      : "border-border-dim bg-bg-surface hover:border-border-bright"
                  }`}
                >
                  <div className="text-sm font-semibold text-text-primary">
                    {preset.displayName}
                  </div>
                  <p className="text-[11px] text-text-secondary mt-1 line-clamp-3">
                    {preset.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Identity & ERP Org Mapping (Option 1) */}
        <section className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 size={18} className="text-accent-blue" />
            <h2 className="text-base font-bold text-text-primary">
              2. Institution Identity & ERP Organization Mapping
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Institution Code *
              </label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData((prev) => ({ ...prev, code: e.target.value }))}
                placeholder="e.g. EDU-MC-01"
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Institution Display Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. National Medical College"
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                ERP Branch (Campus / Unit)
              </label>
              <select
                value={formData.erpBranchId}
                onChange={(e) => setFormData((prev) => ({ ...prev, erpBranchId: e.target.value }))}
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              >
                <option value="">-- Select ERP Branch --</option>
                {branches.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  ERP Cost Center
                </label>
                <select
                  value={formData.erpCostCenterId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, erpCostCenterId: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
                >
                  <option value="">-- Select Cost Center --</option>
                  {costCenters.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                  ERP Profit Center
                </label>
                <select
                  value={formData.erpProfitCenterId}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, erpProfitCenterId: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
                >
                  <option value="">-- Select Profit Center --</option>
                  {profitCenters.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Academic Rules & Terminology */}
        <section className="bg-bg-card border border-border-dim rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Sliders size={18} className="text-accent-blue" />
            <h2 className="text-base font-bold text-text-primary">
              3. Academic Rules, Terminology & Feature Flags
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Default Grading Mode
              </label>
              <select
                value={formData.gradingMode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    gradingMode: e.target.value as GradingMode,
                  }))
                }
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              >
                <option value="MEDICAL_PROF_EXAM">Medical Prof Exam (Written / Oral / OSPE)</option>
                <option value="GPA_4">GPA 4.00 Scale (University)</option>
                <option value="GPA_5">GPA 5.00 Scale (School / College)</option>
                <option value="PERCENTAGE">Percentage Marks</option>
                <option value="COMPETENCY_PASS_FAIL">Competency (Pass / Fail)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Attendance Capture Mode
              </label>
              <select
                value={formData.attendanceMode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    attendanceMode: e.target.value as AttendanceMode,
                  }))
                }
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              >
                <option value="SESSION">Per-Class / Lab / Ward Session</option>
                <option value="DAILY_HOMEROOM">Daily Homeroom (School)</option>
                <option value="HYBRID">Hybrid (Daily + Session)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-text-secondary mb-1.5">
                Minimum Attendance Threshold (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={formData.attendanceMinPercent}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    attendanceMinPercent: Number(e.target.value || 0),
                  }))
                }
                className="w-full rounded-lg border border-border-dim bg-bg-surface px-3 py-2 text-sm text-text-primary outline-none focus:border-accent-blue"
              />
            </div>
          </div>

          {/* Dynamic Terminology Labels */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">
              Custom UI & Print Labels (English Initially · i18n-Ready)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {(
                [
                  ["programLabel", "Program / Class"],
                  ["termLabel", "Term / Phase"],
                  ["cohortLabel", "Cohort / Batch"],
                  ["subjectLabel", "Subject / Course"],
                  ["instructorLabel", "Instructor"],
                  ["studentLabel", "Student"],
                  ["guardianLabel", "Guardian"],
                ] as Array<[keyof TerminologyLabels, string]>
              ).map(([key, caption]) => (
                <div key={key}>
                  <label className="block text-[11px] font-medium text-text-secondary mb-1">
                    {caption}
                  </label>
                  <input
                    type="text"
                    value={formData.labels[key]}
                    onChange={(e) => handleLabelChange(key, e.target.value)}
                    className="w-full rounded-lg border border-border-dim bg-bg-surface px-2.5 py-1.5 text-sm text-text-primary outline-none focus:border-accent-blue"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Feature Flags */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-3">
              Module Feature Flags
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(
                [
                  ["clinicalTrainingEnabled", "Clinical Rotations & Competency Pack", "Ward placements, internship logbook & supervisor sign-off (HMS-ready)"],
                  ["creditSystemEnabled", "Credit-Based GPA / CGPA", "Track subject credit hours and credit caps (University mode)"],
                  ["courseRegistrationEnabled", "Self / Advisor Course Registration", "Registration windows & prerequisite validation"],
                  ["guardianPortalEnabled", "Parent / Guardian Portal", "Link parents/guardians to student attendance, report cards & fees"],
                  ["libraryEnabled", "Library Management (Phase 1C)", "Catalogue, issue/return, and overdue fine posting to ERP Finance"],
                  ["onlinePaymentEnabled", "Online Payment Gateway", "Enable SSLCommerz / bKash / Nagad alongside ERP counter receipts"],
                  ["smsEmailNotificationsEnabled", "SMS & Email Notifications", "Send admission offers, attendance alerts, and targeted notices"],
                ] as Array<[keyof EducationFeatureFlags, string, string]>
              ).map(([key, title, desc]) => (
                <label
                  key={key}
                  className="flex items-start gap-3 p-3.5 rounded-xl border border-border-dim bg-bg-surface cursor-pointer hover:border-accent-blue transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={formData.features[key]}
                    onChange={() => handleFeatureToggle(key)}
                    className="mt-1 h-4 w-4 accent-blue-600 rounded"
                  />
                  <div>
                    <div className="text-sm font-semibold text-text-primary">{title}</div>
                    <div className="text-[11px] text-text-secondary mt-0.5">{desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <Link
            href="/education"
            className="px-5 py-2.5 rounded-xl border border-border-dim bg-bg-card text-sm font-medium text-text-secondary hover:bg-bg-hover transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            <Save size={16} />
            {saving ? "Saving..." : "Save Institution Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
