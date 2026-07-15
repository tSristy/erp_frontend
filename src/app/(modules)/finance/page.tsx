"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, BookOpenCheck, CalendarDays, FileSpreadsheet, Landmark } from "lucide-react";

const financeCards = [
  {
    title: "Account",
    href: "/finance/account",
    icon: Landmark,
  },
  {
    title: "Account Balance",
    href: "/finance/accountbalance",
    icon: BarChart3,
  },
  {
    title: "Fiscal Year",
    href: "/finance/fiscalyear",
    icon: CalendarDays,
  },
  {
    title: "Journal Entry",
    href: "/finance/journalentry",
    icon: BookOpenCheck,
  },
  {
    title: "Statement Setup",
    href: "/finance/statementsetup",
    icon: FileSpreadsheet,
  },
];

export default function FinanceDashboardPage() {
  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Finance Management</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage chart of accounts, balances, fiscal periods, journal entries and statement setup.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {financeCards.map((card) => {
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
