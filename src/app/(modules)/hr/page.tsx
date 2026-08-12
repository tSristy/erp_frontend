"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  ClipboardCheck,
  Fingerprint,
  FileText,
  ReceiptText,
  Landmark,
  MapPinned,
  Clock,
  Percent,
  Smartphone,
  TrendingUp,
  UserCheck,
  UserRound,
} from "lucide-react";

const hrCards = [
  {
    title: "Attendance",
    href: "/hr/attendance",
    icon: CalendarCheck,
  },
  {
    title: "Mobile Attendance",
    href: "/hr/mobileattendance",
    icon: Smartphone,
  },
  {
    title: "Department",
    href: "/hr/department",
    icon: Landmark,
  },
  {
    title: "Designation",
    href: "/hr/designation",
    icon: MapPinned,
  },
  {
    title: "Biometric Device",
    href: "/hr/biometricdevice",
    icon: Fingerprint,
  },
  {
    title: "Biometric Raw Logs",
    href: "/hr/biometricrawlog",
    icon: Fingerprint,
  },
  {
    title: "Employee",
    href: "/hr/employee",
    icon: UserRound,
  },
  {
    title: "Employee Salary",
    href: "/hr/employeesalary",
    icon: Banknote,
  },
  {
    title: "Employee Confirmation",
    href: "/hr/employeeconfirmation",
    icon: UserCheck,
  },
  {
    title: "Employee Increment",
    href: "/hr/employeeincrement",
    icon: TrendingUp,
  },
  {
    title: "Employee Promotion",
    href: "/hr/employeepromotion",
    icon: BadgeCheck,
  },
  {
    title: "Employee Roster",
    href: "/hr/employeeroster",
    icon: CalendarDays,
  },
  {
    title: "Employee Transfer",
    href: "/hr/employeetransfer",
    icon: ArrowLeftRight,
  },
  {
    title: "Employee Loan",
    href: "/hr/employeeloan",
    icon: Banknote,
  },
  {
    title: "Loan Installment",
    href: "/hr/loaninstallment",
    icon: Banknote,
  },

  {
    title: "Holiday",
    href: "/hr/holiday",
    icon: CalendarOff,
  },
  {
    title: "Weekend",
    href: "/hr/weekend",
    icon: CalendarDays,
  },
  {
    title: "Leave Application",
    href: "/hr/leaveapplication",
    icon: ClipboardCheck,
  },
  {
    title: "Leave Balance",
    href: "/hr/leavebalance",
    icon: CalendarCheck,
  },
  {
    title: "Leave Type",
    href: "/hr/leavetype",
    icon: FileText,
  },

  {
    title: "Salary Component",
    href: "/hr/salarycomponent",
    icon: Banknote,
  },
  {
    title: "Provident Fund",
    href: "/hr/providentfund",
    icon: Banknote,
  },
  {
    title: "Payslip",
    href: "/hr/payslip",
    icon: ReceiptText,
  },
  {
    title: "Payslip Component",
    href: "/hr/payslipcomponent",
    icon: ReceiptText,
  },
  {
    title: "Payroll Process",
    href: "/hr/payrollprocess",
    icon: ReceiptText,
  },
  {
    title: "Shift",
    href: "/hr/shift",
    icon: Clock,
  },
  {
    title: "Tax Slab",
    href: "/hr/taxslab",
    icon: Percent,
  },
];

export default function HrDashboardPage() {
  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">HR Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage attendance, employee profile, leave, loan, payroll, shift and tax operations.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {hrCards.map((card) => {
          const Icon = card.icon;

          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50 transition-all hover:border-blue-100 hover:bg-blue-50/30"
            >
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-accent-blue">
                <Icon size={20} />
              </div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-tight text-slate-800">{card.title}</h2>
                </div>
                <ArrowRight size={18} className="mt-0.5 text-slate-300 transition-all group-hover:translate-x-1 group-hover:text-accent-blue" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
