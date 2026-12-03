"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  GraduationCap,
  Library,
  Settings,
  Stethoscope,
  UserPlus,
  Users,
} from "lucide-react";
import { useEducationProfile } from "@/context/EducationProfileContext";
import { INSTITUTION_PRESETS } from "@/types/education/institution-profile";

export default function EducationDashboardPage() {
  const { profile, labels, features, source, loading } = useEducationProfile();
  const preset = INSTITUTION_PRESETS[profile.institutionType];

  const capabilityCards = [
    {
      title: "Institution Setup & Presets",
      description: `Configure ${preset.displayName} labels, ERP Branch/Cost Center mapping, grading mode, and feature toggles.`,
      href: "/education/setup",
      phase: "Phase 1A · Active",
      icon: <Settings size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Admissions & Enrollment",
      description: `Manage admission cycles, online applications, merit lists, duplicate checks, and ${labels.studentLabel.toLowerCase()} enrollment.`,
      href: "/education/admissions",
      phase: "Phase 1A · Active",
      icon: <UserPlus size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: `${labels.programLabel} & ${labels.subjectLabel}s`,
      description: `Structure ${labels.programLabel.toLowerCase()}s, ${labels.termLabel.toLowerCase()}s, ${labels.cohortLabel.toLowerCase()}s, and curriculum mappings.`,
      href: "/education/academics",
      phase: "Phase 1A · Active",
      icon: <BookOpen size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: `${labels.studentLabel} & ${labels.guardianLabel} Directory`,
      description: `Manage ${labels.studentLabel.toLowerCase()} records, duplicate review queue, ${labels.guardianLabel.toLowerCase()} contacts, and enrollments.`,
      href: "/education/students",
      phase: "Phase 1A · Active",
      icon: <Users size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: `${labels.instructorLabel} & Academic Staff`,
      description: `Link ERP HR employees as ${labels.instructorLabel.toLowerCase()} with ranks, qualifications, BMDC/reg no., and clinical supervision.`,
      href: "/education/faculty",
      phase: "Phase 1A · Active",
      icon: <Users size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: `${labels.subjectLabel} Offerings & Registrations`,
      description: `Create offerings, bulk auto-enroll ${labels.cohortLabel.toLowerCase()}s, and validate prerequisites & credit caps.`,
      href: "/education/registrations",
      phase: "Phase 1B · Active",
      icon: <ClipboardCheck size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Timetable & Clash Detector",
      description: `Schedule weekly classes with 3-way clash detection across Room, ${labels.instructorLabel}, and ${labels.cohortLabel}.`,
      href: "/education/timetable",
      phase: "Phase 1B · Active",
      icon: <CalendarClock size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Attendance & Shortage Alerts",
      description: `Capture ${profile.attendanceMode === "DAILY_HOMEROOM" ? "daily homeroom" : "per-session"} attendance with ${profile.attendanceMinPercent}% threshold shortage flags.`,
      href: "/education/attendance",
      phase: "Phase 1B · Active",
      icon: <CheckCircle2 size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Examinations & Immutable Results",
      description: `Marks entry, ${profile.gradingMode.replaceAll("_", " ")} grading, workflow-approved result corrections, and printable transcripts.`,
      href: "/education/examinations",
      phase: "Phase 1B · Active",
      icon: <Award size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Academic Fees & ERP Finance Sync",
      description: `GL-mapped fee schedules, scholarships/waivers, counter receipts${features.onlinePaymentEnabled ? " & online payment gateway" : ""}, reconciled to ERP Finance.`,
      href: "/education/fees",
      phase: "Phase 1B · Active",
      icon: <CreditCard size={20} className="text-accent-blue" />,
      ready: true,
    },
    {
      title: "Transcripts & Academic Credentials",
      description:
        "Preview and print official transcripts, marksheets, and report cards with verification codes.",
      href: "/education/credentials",
      phase: "Phase 1B · Active",
      icon: <FileCheck2 size={20} className="text-accent-blue" />,
      ready: true,
    },
    ...(features.clinicalTrainingEnabled
      ? [
          {
            title: "Clinical Rotations & Competency Logbook",
            description:
              "Track clinical placements, supervisors, attendance, and internship competency sign-off (strictly zero-PHI, HMS-ready).",
            href: "/education/clinical-training",
            phase: "Phase 1C · Active",
            icon: <Stethoscope size={20} className="text-emerald-600" />,
            ready: true,
          },
        ]
      : []),
    {
      title: "Targeted Notices & Notifications",
      description:
        "Broadcast academic notices by group with SMS, Email, and In-App delivery tracking.",
      href: "/education/notices",
      phase: "Phase 1C · Active",
      icon: <ClipboardCheck size={20} className="text-accent-blue" />,
      ready: true,
    },
    ...(features.libraryEnabled
      ? [
          {
            title: "Library Management",
            description:
              "Lightweight catalogue, copy tracking, issue/return, and overdue fine posting to ERP Finance.",
            href: "/education/library",
            phase: "Phase 1C · Active",
            icon: <Library size={20} className="text-indigo-600" />,
            ready: true,
          },
        ]
      : []),
    {
      title: "Academic Reports & Portals",
      description:
        "Admission funnel, attendance shortages, exam outcomes, ERP reconciliation & self-service portals.",
      href: "/education/reports",
      phase: "Phase 1C · Active",
      icon: <Building2 size={20} className="text-accent-blue" />,
      ready: true,
    },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-bg-card border border-border-dim rounded-2xl p-6 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-accent-blue/10 text-accent-blue flex items-center justify-center shrink-0">
            <GraduationCap size={26} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-text-primary">
                {profile.name}
              </h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-accent-blue/10 text-accent-blue">
                {preset.displayName}
              </span>
              <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {source === "backend" ? "Backend Synced" : "Local Preview Mode"}
              </span>
            </div>
            <p className="text-sm text-text-secondary mt-1">
              {preset.tagline}
            </p>
          </div>
        </div>

        <Link
          href="/education/setup"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700 transition-colors shrink-0"
        >
          <Settings size={16} />
          Configure Institution Profile
        </Link>
      </div>

      {/* Active Configuration Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary uppercase">
            <span>Org Model (Option 1)</span>
            <Building2 size={16} className="text-accent-blue" />
          </div>
          <p className="text-base font-bold text-text-primary mt-2">
            {profile.erpBranchId ? `Branch #${profile.erpBranchId}` : "Not Linked Yet"}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Cost Center: {profile.erpCostCenterId || "Unset"} · Profit Center: {profile.erpProfitCenterId || "Unset"}
          </p>
        </div>

        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary uppercase">
            <span>Hierarchy Labels</span>
            <FileCheck2 size={16} className="text-accent-blue" />
          </div>
          <p className="text-base font-bold text-text-primary mt-2">
            {labels.programLabel} → {labels.termLabel} → {labels.cohortLabel}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            {labels.subjectLabel} · {labels.instructorLabel} · {labels.studentLabel}
          </p>
        </div>

        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary uppercase">
            <span>Academic Rules</span>
            <ClipboardCheck size={16} className="text-accent-blue" />
          </div>
          <p className="text-base font-bold text-text-primary mt-2">
            {profile.gradingMode.replaceAll("_", " ")}
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Min Attendance: {profile.attendanceMinPercent}% · Mode: {profile.attendanceMode.replaceAll("_", " ")}
          </p>
        </div>

        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-text-secondary uppercase">
            <span>Enabled Capabilities</span>
            <CheckCircle2 size={16} className="text-emerald-600" />
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {features.clinicalTrainingEnabled && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                Clinical Pack
              </span>
            )}
            {features.creditSystemEnabled && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-blue-50 text-blue-700 border border-blue-200">
                Credits
              </span>
            )}
            {features.guardianPortalEnabled && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-purple-50 text-purple-700 border border-purple-200">
                Guardian Portal
              </span>
            )}
            {features.onlinePaymentEnabled && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-amber-50 text-amber-700 border border-amber-200">
                Online Gateway
              </span>
            )}
            {features.libraryEnabled && (
              <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                Library
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Capability Workbenches */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-text-primary">
            Module Workbenches
          </h2>
          {loading && (
            <span className="text-xs text-text-secondary">Loading active profile...</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {capabilityCards.map((card) => (
            <Link
              key={card.title}
              href={card.href}
              className="group bg-bg-card border border-border-dim hover:border-accent-blue rounded-2xl p-5 flex flex-col justify-between transition-all shadow-sm hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="w-10 h-10 rounded-xl bg-bg-surface border border-border-dim flex items-center justify-center">
                    {card.icon}
                  </div>
                  <span
                    className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${
                      card.ready
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-bg-surface text-text-secondary border border-border-dim"
                    }`}
                  >
                    {card.phase}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-text-primary group-hover:text-accent-blue transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  {card.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Self-Service Portals Strip */}
      <div className="bg-bg-card border border-border-dim rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-text-primary">Self-Service Portals</h3>
          <p className="text-xs text-text-secondary">
            Direct role-scoped portals for applicants, {labels.studentLabel.toLowerCase()}s, {labels.instructorLabel.toLowerCase()}, and {labels.guardianLabel.toLowerCase()}s
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admissions" target="_blank" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue">
            Public Admissions (/admissions)
          </Link>
          <Link href="/student" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue">
            {labels.studentLabel} Portal (/student)
          </Link>
          <Link href="/faculty" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue">
            {labels.instructorLabel} Portal (/faculty)
          </Link>
          {features.guardianPortalEnabled && (
            <Link href="/guardian" className="px-3.5 py-2 rounded-xl border border-border-dim text-xs font-semibold hover:border-accent-blue hover:text-accent-blue">
              {labels.guardianLabel} Portal (/guardian)
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
