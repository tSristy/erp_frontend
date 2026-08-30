import React from 'react';
import Link from 'next/link';
import { 
  Settings, 
  ShieldCheck, 
  Globe, 
  Bell, 
  Database,
  Users,
  Activity,
  FileText
} from 'lucide-react';

export default function SettingsDashboard() {
  return (
    <div className="min-h-screen bg-white p-10 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
      
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
             <h1 className="text-xl tracking-wide font-bold text-slate-900 uppercase">System Settings</h1>
            <p className="text-xs font-medium text-slate-500">Configure application preferences and global configurations.</p>
          </div>
        </div>

        {/* Configuration KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <Users size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Users size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Active Users</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary mt-2">142</p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
             <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <Database size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Database size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">System Health</h3>
            </div>
            <p className="text-4xl font-bold text-right text-emerald-600 mt-2">100%</p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <ShieldCheck size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ShieldCheck size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Active Roles</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary mt-2">18</p>
          </div>

          <div className="bg-slate-50 rounded-2xl p-6 shadow-xs relative overflow-hidden group hover:shadow-md transition-shadow">
            <div className="absolute top-0 right-0 p-4 opacity-2 group-hover:opacity-5 transition-opacity">
              <Globe size={80} />
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Globe size={24} strokeWidth={2} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Active Regions</h3>
            </div>
            <p className="text-4xl font-bold text-right text-text-secondary mt-2">4</p>
          </div>
        </div>

        {/* Quick Settings Configuration */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><Settings size={20} className="text-slate-400"/> Configuration Modules</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/settings/statementsetup" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <FileText size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400 text-center">Statement Setup</span>
            </Link>
            
            <Link href="/organizations/company" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <Globe size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400 text-center">Company Profile</span>
            </Link>

            <Link href="/identity-access/user" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <Users size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400 text-center">User Management</span>
            </Link>

            <Link href="#" className="bg-white hover:bg-blue-50 border border-slate-200 hover:border-none hover:shadow-lg hover:shadow-blue-500/10 rounded-2xl p-4 flex flex-col items-center justify-center gap-3 transition-all group">
              <div className="w-12 h-12 rounded-full bg-slate-50 group-hover:bg-blue-300 text-slate-500 group-hover:text-white flex items-center justify-center transition-colors">
                <Bell size={22} />
              </div>
              <span className="text-sm font-semibold tracking-wider text-slate-600 group-hover:text-blue-400 text-center">Notifications</span>
            </Link>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Audit Logs / Activity */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Recent Audit Logs</h1>
              <Link href="/identity-access/loginaudit" className="text-xs font-bold text-blue-600 hover:text-blue-700">View All</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {[
                { action: 'Financial Statement Setup Updated', user: 'admin@acme.com', time: '10 mins ago', icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
                { action: 'New User Role Created (Sales Manager)', user: 'superadmin@default', time: '1 hour ago', icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
                { action: 'Company Profile Updated', user: 'admin@acme.com', time: '3 hours ago', icon: Globe, color: 'text-amber-600', bg: 'bg-amber-50' },
                { action: 'System Backup Completed', user: 'System', time: '12 hours ago', icon: Database, color: 'text-slate-600', bg: 'bg-slate-100' },
              ].map((log, idx) => {
                const Icon = log.icon;
                return (
                  <div key={idx} className="p-4 px-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full ${log.bg} ${log.color} flex items-center justify-center`}>
                        <Icon size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{log.action}</p>
                        <p className="text-xs font-medium text-slate-500 mt-0.5">By {log.user}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium text-slate-400 mt-0.5">{log.time}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* System Status */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Activity size={18} className="text-emerald-500" /> System Status
              </h2>
            </div>
            <div className="p-6 space-y-4">
              {[
                { title: 'Database Connectivity', status: 'Operational', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                { title: 'API Services', status: 'Operational', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                { title: 'Background Jobs', status: 'Running', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-100' }
              ].map((service, idx) => (
                <div key={idx} className={`${service.bg} border ${service.border} rounded-xl p-4`}>
                  <h4 className={`text-sm font-bold ${service.color}`}>{service.title}</h4>
                  <p className={`text-xs font-medium ${service.color} opacity-80 mt-1 flex items-center gap-1`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    {service.status}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}