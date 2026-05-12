"use client";

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Save, User, Lock, 
  Mail, Phone, ShieldCheck, AlertCircle,
  Undo2
} from 'lucide-react';

export default function UserFormPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "create";
  const id = searchParams.get("id");
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const title = isViewMode ? "View User" : isEditMode ? "Edit User" : "Create New User";
  
  // State matching your backend fields
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    mobile: '',
    active: true,
    locked: false,
    failedLoginAttempts: 0,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Your submission logic here (e.g., calling your user-service)
    console.log("Submitting to backend:", formData);
  };

  // Shared Styles to match your List Page Template
  const inputClasses = "w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 transition-all placeholder:text-slate-400 text-slate-900";
  const labelClasses = "block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1";

  return (
    <div className="px-10 pb-10 bg-white min-h-screen font-sans">
      
      {/* Header Section */}
      <div className="sticky bg-white top-0 left-0 right-0 z-10 mx-auto flex items-center justify-between py-10">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
            <p className="text-xs font-medium text-slate-500">Identity & Access Management</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold uppercase text-slate-500 hover:bg-slate-50 transition-all"
          >
            <Undo2 size={16} /> Discard
          </button>
          <button
            type="button" 
            className="flex items-center gap-2 bg-accent-blue text-white px-5 py-2 rounded-lg text-xs font-bold uppercase hover:bg-blue-700 transition-all shadow-sm shadow-accent-blue/10"          
            onClick={handleSubmit}
            >
            <Save size={16} /> {isEditMode ? "Update now" : "Save now"}
          </button>
        </div>
      </div>

      {/* Main Form Content */}
      <div className=" mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Primary Data (8 Cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-100 rounded-2xl p-8 shadow-sm shadow-slate-100/50">
            <div className="flex items-center gap-2 mb-8 pb-4 border-b border-slate-50">
              <div className="p-2 bg-blue-50 text-accent-blue rounded-lg">
                <User size={18} />
              </div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Account Credentials</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className={labelClasses}>Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text" 
                    className={inputClasses}
                    placeholder="Enter unique username"
                    value={formData.username}
                    onChange={(e) => setFormData({...formData, username: e.target.value})}
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className={labelClasses}>Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="password" 
                    className={inputClasses}
                    placeholder="••••••••••••"
                    value={formData.password}
                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="email" 
                    className={inputClasses}
                    placeholder="user@example.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label className={labelClasses}>Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text" 
                    className={inputClasses}
                    placeholder="+880 1XXX XXXXXX"
                    value={formData.mobile}
                    onChange={(e) => setFormData({...formData, mobile: e.target.value})}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Status & Metrics (4 Cols) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Status Card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm shadow-slate-100/50">
            <div className="flex items-center gap-2 mb-6">
              <ShieldCheck size={18} className="text-accent-blue" />
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Access Control</h3>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-xl cursor-pointer hover:bg-white transition-all group">
                <div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-tighter">Active</p>
                  <p className="text-[10px] text-slate-500">Allow user to log in</p>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 accent-accent-blue rounded-md border-slate-300"
                  checked={formData.active}
                  onChange={(e) => setFormData({...formData, active: e.target.checked})}
                />
              </label>

              <label className="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-xl cursor-pointer hover:bg-white transition-all group">
                <div>
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-tighter">Locked</p>
                  <p className="text-[10px] text-slate-500">Block all access</p>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 accent-red-500 rounded-md border-slate-300"
                  checked={formData.locked}
                  onChange={(e) => setFormData({...formData, locked: e.target.checked})}
                />
              </label>
            </div>
          </div>

          {/* Security Alert Card */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4 text-blue-700/70">
              <AlertCircle size={18} />
              <h3 className="text-[11px] font-black uppercase tracking-widest">Security Log</h3>
            </div>
            <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-blue-100">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Failed Logins</span>
              <span className="text-lg ">
                {formData.failedLoginAttempts}
              </span>
            </div>
            <p className="mt-3 text-[10px] text-blue-700/70 leading-relaxed italic">
              * This count will reset automatically upon a successful administrative password reset.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}