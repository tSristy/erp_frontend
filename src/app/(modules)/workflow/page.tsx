import React from "react";
import { Workflow, Settings, Clock, Activity } from "lucide-react";
import Link from "next/link";

export default function WorkflowDashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-3">
            <Workflow className="text-indigo-600" />
            Workflow Dashboard
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Overview of pending tasks and configured approval engines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Link href="/workflow/my-tasks" className="block rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all group">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-slate-500 group-hover:text-indigo-600 transition-colors">Pending Tasks</p>
                <h3 className="mt-2 text-3xl font-black text-slate-900">Inbox</h3>
              </div>
              <div className="rounded-xl bg-orange-100 p-3 text-orange-600">
                <Clock size={24} />
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-500">Review and approve your assigned workflow tasks.</p>
          </Link>

          <Link href="/workflow/definitions" className="block rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all group">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-slate-500 group-hover:text-indigo-600 transition-colors">Configuration</p>
                <h3 className="mt-2 text-3xl font-black text-slate-900">Definitions</h3>
              </div>
              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                <Settings size={24} />
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-500">Manage rules, steps, and dynamic hierarchies.</p>
          </Link>
          
          <div className="block rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-bold uppercase tracking-wider text-slate-500">System Health</p>
                <h3 className="mt-2 text-3xl font-black text-slate-900">Active</h3>
              </div>
              <div className="rounded-xl bg-green-100 p-3 text-green-600">
                <Activity size={24} />
              </div>
            </div>
            <p className="mt-4 text-sm text-slate-500">Workflow engine is online and processing events.</p>
          </div>
        </div>

      </div>
    </div>
  );
}
