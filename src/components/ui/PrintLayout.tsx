"use client";

import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';

export default function PrintLayout({ 
  children, 
  title, 
  documentNo 
}: { 
  children: React.ReactNode; 
  title: string; 
  documentNo?: string;
}) {

  // Optional: Auto-trigger print when loaded
  // useEffect(() => {
  //   setTimeout(() => window.print(), 500);
  // }, []);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white flex justify-center py-10 print:py-0 font-sans text-slate-900">
      
      {/* Floating Action Buttons (Hidden in Print) */}
      <div className="fixed top-6 right-6 flex flex-col gap-3 print:hidden z-50">
        <button 
          onClick={() => window.print()}
          className="bg-slate-900 hover:bg-slate-800 text-white p-3 rounded-full shadow-lg transition-transform hover:scale-110 flex items-center justify-center"
          title="Print Document"
        >
          <Printer size={20} />
        </button>
        <button 
          onClick={() => window.close()}
          className="bg-white hover:bg-slate-50 text-slate-700 p-3 rounded-full shadow-lg border border-slate-200 transition-transform hover:scale-110 flex items-center justify-center"
          title="Close Window"
        >
          <X size={20} />
        </button>
      </div>

      {/* A4 Document Container */}
      <div className="w-[210mm] min-h-[297mm] bg-white shadow-xl print:shadow-none p-12 print:p-0 relative flex flex-col">
        
        {/* Header */}
        <header className="flex justify-between items-start border-b-2 border-slate-900 pb-8 mb-8">
          <div>
            <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tight">{title}</h1>
            {documentNo && <p className="text-slate-500 font-medium mt-2 text-lg">No. {documentNo}</p>}
          </div>
          <div className="text-right">
            <h2 className="text-xl font-bold text-slate-900 uppercase tracking-wider">Enterprise ERP</h2>
            <p className="text-sm text-slate-500 mt-2">123 Corporate Tower, Level 4</p>
            <p className="text-sm text-slate-500">Business District, City 10001</p>
            <p className="text-sm text-slate-500 mt-1 font-medium">contact@enterprise-erp.com</p>
            <p className="text-sm text-slate-500">+1 (555) 123-4567</p>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1">
          {children}
        </main>

        {/* Footer */}
        <footer className="mt-16 pt-8 border-t border-slate-200 text-center text-xs text-slate-400 font-medium uppercase tracking-wider">
          <p>This is a computer-generated document. No signature is required.</p>
        </footer>
      </div>
    </div>
  );
}
