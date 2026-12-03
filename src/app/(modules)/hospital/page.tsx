"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BarChart2,
  BedDouble,
  Calendar,
  CalendarClock,
  CreditCard,
  FileText,
  FlaskConical,
  HeartPulse,
  Pill,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  Users,
} from "lucide-react";
import {
  fetchAppointments,
  fetchClinicalAuditLogs,
  fetchClinicians,
  fetchHospitalOperationalOverview,
  fetchPatients,
} from "@/services/hospital/hospital-service";

export default function HospitalDashboardPage() {
  const [counts, setCounts] = useState({
    patients: 0,
    clinicians: 0,
    todayAppointments: 0,
    pendingBreakGlass: 0,
    bedOccupancyPercent: 0,
    activeAdmissions: 0,
    labPending: 0,
    pharmacyAlerts: 0,
  });

  useEffect(() => {
    let cancelled = false;
    const today = new Date().toISOString().slice(0, 10);
    Promise.allSettled([
      fetchPatients(false),
      fetchClinicians(),
      fetchAppointments({ date: today }),
      fetchClinicalAuditLogs(true),
      fetchHospitalOperationalOverview(),
    ]).then(([p, c, a, bg, ov]) => {
      if (cancelled) return;
      const overview = ov.status === "fulfilled" ? ov.value : null;
      setCounts({
        patients: p.status === "fulfilled" ? p.value.length : overview?.totalPatients ?? 0,
        clinicians: c.status === "fulfilled" ? c.value.length : 0,
        todayAppointments: a.status === "fulfilled" ? a.value.length : overview?.todayAppointments ?? 0,
        pendingBreakGlass:
          bg.status === "fulfilled"
            ? bg.value.filter((item) => item.reviewStatus === "PENDING_REVIEW").length
            : 0,
        bedOccupancyPercent: overview?.bedOccupancyPercent ?? 0,
        activeAdmissions: overview?.activeAdmissions ?? 0,
        labPending: (overview?.labPendingCount ?? 0) + (overview?.radiologyPendingCount ?? 0),
        pharmacyAlerts:
          (overview?.pharmacyAlerts?.expiredCount ?? 0) +
          (overview?.pharmacyAlerts?.nearExpiryCount ?? 0) +
          (overview?.pharmacyAlerts?.lowStockCount ?? 0),
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [
    {
      title: "Patient Administration",
      description: "Register patients with unique IDs, duplicate detection review queue, allergies & consent.",
      href: "/hospital/patients",
      phase: "Active",
      icon: <Users size={20} className="text-accent-blue" />,
    },
    {
      title: "Clinicians & Appointments",
      description: "ERP HR-linked clinicians, concurrency-safe slot booking (zero double-booking) & OPD tokens.",
      href: "/hospital/appointments",
      phase: "Active",
      icon: <Calendar size={20} className="text-accent-blue" />,
    },
    {
      title: "OPD Consultation Workbench",
      description: "Vitals, consultation notes, diagnosis, allergy-checked prescribing, sign/lock & post-sign addenda.",
      href: "/hospital/opd",
      phase: "Active",
      icon: <Activity size={20} className="text-accent-blue" />,
    },
    {
      title: "Chronological Patient EMR",
      description: "Audited clinical history timeline, allergies, prescriptions, documents & emergency break-glass gate.",
      href: "/hospital/emr",
      phase: "Active",
      icon: <FileText size={20} className="text-emerald-600" />,
    },
    {
      title: "IPD, Wards & Beds",
      description: "Ward/bed setup, atomic bed occupancy locking, transfers, housekeeping turnover & discharge summaries.",
      href: "/hospital/ipd",
      phase: "Active",
      icon: <BedDouble size={20} className="text-indigo-600" />,
    },
    {
      title: "Laboratory LIS",
      description: "Lab test orders, sample barcoding, result entry, abnormal flags & clinician validation/release.",
      href: "/hospital/laboratory",
      phase: "Active",
      icon: <FlaskConical size={20} className="text-cyan-600" />,
    },
    {
      title: "Radiology & Imaging",
      description: "X-Ray/CT/MRI/USG orders, radiologist findings, secure scan attachment uploads & portal release.",
      href: "/hospital/radiology",
      phase: "Active",
      icon: <ScanLine size={20} className="text-purple-600" />,
    },
    {
      title: "Pharmacy & ERP Stock Sync",
      description: "Clinical formulary, FEFO batch dispensing, expired-batch blocking & single-post ERP Inventory sync.",
      href: "/hospital/pharmacy",
      phase: "Active",
      icon: <Pill size={20} className="text-rose-600" />,
    },
    {
      title: "Hospital Billing & ERP GL",
      description: "Service catalog, OPD/IPD bills, deposits, refunds, online gateways & live ERP Finance GL reconciliation.",
      href: "/hospital/billing",
      phase: "Active",
      icon: <CreditCard size={20} className="text-emerald-600" />,
    },
    {
      title: "Clinical Duty Rosters",
      description: "Doctor & nurse ward shifts linked to ERP HR employees with automatic approved-leave conflict flags.",
      href: "/hospital/rosters",
      phase: "Active",
      icon: <CalendarClock size={20} className="text-sky-600" />,
    },
    {
      title: "Clinical Audit & Break-Glass",
      description: "Review every sensitive EMR view, clinical mutation & mandatory emergency break-glass justification.",
      href: "/hospital/break-glass-audit",
      phase: "Active",
      icon: <ShieldAlert size={20} className="text-amber-600" />,
    },
    {
      title: "Operational Reports",
      description: "Scoped hospital KPIs: bed utilization, diagnostic turnaround, pharmacy alerts & GL reconciliation.",
      href: "/hospital/reports",
      phase: "Active",
      icon: <BarChart2 size={20} className="text-indigo-600" />,
    },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      <div className="bg-bg-card border border-border-dim rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Stethoscope size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">Hospital Management System (Track 2)</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              Option 1 Hospital Branch · Strict clinical isolation (`hms_*`) · Direct ERP Finance GL, ERP Inventory FEFO & ERP HR integration
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/hospital/patients" className="px-4 py-2 rounded-xl bg-accent-blue text-white text-sm font-semibold hover:bg-blue-700">
            Register Patient
          </Link>
          <Link href="/hospital/appointments" className="px-4 py-2 rounded-xl border border-border-dim text-sm font-semibold hover:border-accent-blue">
            Book Appointment
          </Link>
          <Link href="/patient" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-sm font-semibold hover:bg-rose-100">
            <HeartPulse size={15} /> Patient Portal
          </Link>
        </div>
      </div>

      {/* Live Operational KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="text-xs uppercase text-text-secondary">Patients / Today&apos;s Appts</div>
          <div className="text-2xl font-bold text-text-primary mt-1">
            {counts.patients} <span className="text-sm font-semibold text-accent-blue">/ {counts.todayAppointments}</span>
          </div>
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="text-xs uppercase text-text-secondary">IPD Occupancy / Active</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1">
            {counts.bedOccupancyPercent}% <span className="text-sm font-semibold text-text-secondary">({counts.activeAdmissions} IPD)</span>
          </div>
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="text-xs uppercase text-text-secondary">Pending Diagnostics / Rx Alerts</div>
          <div className="text-2xl font-bold text-text-primary mt-1">
            {counts.labPending} <span className="text-sm font-semibold text-rose-600">/ {counts.pharmacyAlerts} alerts</span>
          </div>
        </div>
        <div className="bg-bg-card border border-border-dim rounded-xl p-5">
          <div className="text-xs uppercase text-text-secondary">Break-Glass Pending Review</div>
          <div className={`text-2xl font-bold mt-1 ${counts.pendingBreakGlass > 0 ? "text-amber-600" : "text-emerald-700"}`}>
            {counts.pendingBreakGlass}
          </div>
        </div>
      </div>

      {/* All 12 Active Hospital Workbenches */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => (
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
                <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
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
  );
}
