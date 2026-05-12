"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Undo2,
  User,
} from "lucide-react";

const inputClasses =
  "w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5";
const labelClasses =
  "mb-1.5 ml-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500";

function ManageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "create";
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const title = isViewMode ? "View User" : isEditMode ? "Edit User" : "Create New User";

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    mobile: "",
    active: true,
    locked: false,
    failedLoginAttempts: 0,
  });

  const saveRecord = () => {
    if (isViewMode) {
      return;
    }
    console.log("Submitting User to backend:", formData);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    saveRecord();
  };

  return (
    <div className="min-h-screen bg-white px-10 pb-10 font-sans">
      <div className="sticky left-0 right-0 top-0 z-10 mx-auto flex items-center justify-between bg-white py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {title}
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Identity & Access Management
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 rounded-lg px-5 py-2 text-xs font-bold uppercase text-slate-500 transition-all hover:bg-slate-50"
          >
            <Undo2 size={16} /> Discard
          </button>
          {!isViewMode && (
            <button
              type="button"
              onClick={saveRecord}
              className="flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2 text-xs font-bold uppercase text-white shadow-sm shadow-accent-blue/10 transition-all hover:bg-blue-700"
            >
              <Save size={16} /> {isEditMode ? "Update now" : "Save now"}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm shadow-slate-100/50">
            <div className="mb-8 flex items-center gap-2 border-b border-slate-50 pb-4">
              <div className="rounded-lg bg-blue-50 p-2 text-accent-blue">
                <User size={18} />
              </div>
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Account Credentials
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className={labelClasses}>Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="Enter unique username"
                    value={formData.username}
                    onChange={(event) => setFormData({ ...formData, username: event.target.value })}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="password"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="............"
                    value={formData.password}
                    onChange={(event) => setFormData({ ...formData, password: event.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="email"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="user@example.com"
                    value={formData.email}
                    onChange={(event) => setFormData({ ...formData, email: event.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    disabled={isViewMode}
                    className={inputClasses}
                    placeholder="+880 1XXX XXXXXX"
                    value={formData.mobile}
                    onChange={(event) => setFormData({ ...formData, mobile: event.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm shadow-slate-100/50">
            <div className="mb-6 flex items-center gap-2">
              <ShieldCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold uppercase tracking-tight text-slate-800">
                Access Control
              </h3>
            </div>

            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Active
                  </p>
                  <p className="text-[10px] text-slate-500">Allow user to log in</p>
                </div>
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  className="h-5 w-5 rounded-md border-slate-300 accent-accent-blue"
                  checked={formData.active}
                  onChange={(event) => setFormData({ ...formData, active: event.target.checked })}
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/50 p-4 transition-all hover:bg-white">
                <div>
                  <p className="text-xs font-bold uppercase tracking-tighter text-slate-700">
                    Locked
                  </p>
                  <p className="text-[10px] text-slate-500">Block all access</p>
                </div>
                <input
                  type="checkbox"
                  disabled={isViewMode}
                  className="h-5 w-5 rounded-md border-slate-300 accent-red-500"
                  checked={formData.locked}
                  onChange={(event) => setFormData({ ...formData, locked: event.target.checked })}
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
            <div className="mb-4 flex items-center gap-2 text-blue-700/70">
              <AlertCircle size={18} />
              <h3 className="text-[11px] font-black uppercase tracking-widest">
                Security Log
              </h3>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-white p-3">
              <span className="text-[10px] font-bold uppercase text-slate-500">
                Failed Logins
              </span>
              <span className="text-lg">{formData.failedLoginAttempts}</span>
            </div>
            <p className="mt-3 text-[10px] italic leading-relaxed text-blue-700/70">
              This count resets after an administrative password reset.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function UserFormPage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-slate-400">Loading form...</div>}>
      <ManageContent />
    </Suspense>
  );
}
