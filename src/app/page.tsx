"use client";

import React, { useActionState } from 'react';
import { loginAction, buildContextAction } from './actions';
import { LayoutGrid, Lock, User, ShieldCheck, Building } from 'lucide-react';

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [contextState, contextAction, isContextPending] = useActionState(buildContextAction, null);

  const currentStep = state?.step === 2 ? 2 : 1;
  const activeState = currentStep === 1 ? state : contextState;
  const isAnyPending = isPending || isContextPending;

  return (
    <main className="min-h-screen bg-bg-surface flex items-center justify-center p-6">
      <div className="w-full max-w-[440px]">
        {/* Login Card */}
        <div className="bg-bg-card border border-border-dim rounded-[24px] p-10 shadow-xl shadow-black/5">
          <div className="mb-8 flex flex-col items-center justify-center text-center">
            {currentStep === 1 ? (
              <div className="h-16 w-16 bg-accent-blue/10 text-accent-blue rounded-full flex items-center justify-center mb-2">
                <ShieldCheck size={32} />
              </div>
            ) : (
              <h2 className="text-xl mb-3 font-semibold text-text-muted">
                Select Company
              </h2>
            )}
          </div>

          {currentStep === 1 ? (
            <form action={formAction} className="space-y-5">
              {/* Username Input */}
              <div className="space-y-2">
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent-blue transition-colors" size={18} />
                  <input 
                    name="username"
                    type="text" 
                    required
                    placeholder="Enter your username"
                    className="w-full bg-bg-surface border border-border-dim rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 transition-all text-text-primary"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent-blue transition-colors" size={18} />
                  <input 
                    name="password"
                    type="password" 
                    required
                    placeholder="••••••••"
                    className="w-full bg-bg-surface border border-border-dim rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 transition-all text-text-primary"
                  />
                </div>
              </div>

              {/* Error Message */}
              {activeState?.error && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-xs p-3 rounded-lg flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                  {activeState.error}
                </div>
              )}

              <button 
                type="submit"
                disabled={isAnyPending}
                className="w-full bg-accent-blue hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg shadow-accent-blue/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
              >
                {isPending ? "Verifying..." : "LOGIN"}
              </button>

              <div className="mt-4 text-center">
                <p className="text-xs text-text-secondary">Don't have an account? <a href="#" className="text-accent-blue hover:underline">Sign up</a></p>
              </div>
            </form>
          ) : (
            <form action={contextAction} className="space-y-5">
              <input type="hidden" name="preAuthToken" value={state?.preAuthToken} />
              <input type="hidden" name="username" value={state?.username || ""} />
              
              <div className="space-y-2">
                <div className="relative group">
                  <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent-blue transition-colors" size={18} />
                  <select 
                    name="companyCode"
                    required
                    defaultValue=""
                    className="w-full bg-bg-surface border border-border-dim rounded-xl py-3 pl-12 pr-4 text-sm outline-none focus:border-accent-blue focus:ring-4 focus:ring-accent-blue/5 transition-all text-text-primary appearance-none"
                  >
                    <option value="" disabled>Select a company...</option>
                    {state?.companyCodes?.map(code => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Error Message */}
              {activeState?.error && (
                <div className="bg-red-50 border border-red-100 text-red-600 text-xs p-3 rounded-lg flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
                  {activeState.error}
                </div>
              )}

              <button 
                type="submit"
                disabled={isAnyPending}
                className="w-full bg-accent-blue hover:bg-blue-700 text-white py-3.5 rounded-xl font-bold text-sm shadow-lg shadow-accent-blue/20 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
              >
                {isContextPending ? "Loading..." : "CONTINUE"}
              </button>
            </form>
          )}
        </div>

        {/* Security Footer */}
        <div className="mt-8 flex items-center justify-center gap-2 text-text-muted">
          <ShieldCheck size={16} />
          <span className="text-[11px] font-bold uppercase tracking-widest">Secure Enterprise Encrypted</span>
        </div>
      </div>
    </main>
  );
}