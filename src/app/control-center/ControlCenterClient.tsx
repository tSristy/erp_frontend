"use client";

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  Package, ShoppingCart, CreditCard, BarChart3, 
  Settings, Search, LayoutGrid, LayoutDashboard, Sliders, ShieldCheck,
  Target, Headset, Factory, Store, Utensils, Users, HelpCircle, LogOut, Building2, Workflow, Landmark,
  GraduationCap, Stethoscope
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { logoutAction } from '@/app/actions';

interface Module {
  id: number;
  name: string;
  description: string;
  url: string;
  icon: string;
}

const IconMap: Record<string, React.ReactNode> = {
  Package: <Package size={24} />,
  ShoppingCart: <ShoppingCart size={24} />,
  CreditCard: <CreditCard size={24} />,
  BarChart3: <BarChart3 size={24} />,
  ShieldCheck: <ShieldCheck size={24} />,
  Settings: <Settings size={24} />,
  Target: <Target size={24} />,
  Headset: <Headset size={24} />,
  Factory: <Factory size={24} />,
  Store: <Store size={24} />,
  Utensils: <Utensils size={24} />,
  Users: <Users size={24} />,
  Building2: <Building2 size={24} />,
  Workflow: <Workflow size={24} />,
  Landmark: <Landmark size={24} />,
  GraduationCap: <GraduationCap size={24} />,
  Stethoscope: <Stethoscope size={24} />,
};

export default function ControlCenterClient({ initialModules }: { initialModules: Module[] }) {
  const [searchQuery, setSearchQuery] = useState('');

  const allModules = useMemo(() => {
    const list = [...initialModules];
    if (!list.some((m) => m.url === "asset-management" || m.url === "/asset-management")) {
      list.push({
        id: 999301,
        name: "Fixed Asset Management",
        description: "Track fixed assets, depreciation, transfers, and disposals.",
        url: "asset-management",
        icon: "Landmark",
      });
    }
    if (!list.some((m) => m.url === "warranty-management" || m.url === "/warranty-management")) {
      list.push({
        id: 999401,
        name: "Warranty Management",
        description: "Manage product warranties, Buffer Days, claim lifecycles, Advance Replacements, and GL expenses.",
        url: "warranty-management",
        icon: "ShieldCheck",
      });
    }
    return list;
  }, [initialModules]);

  const filteredModules = useMemo(() => {
    return allModules.filter(m => 
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery, allModules]);

  return (
    <div className="min-h-screen bg-bg-deep text-text-primary font-sans flex flex-col">
      {/* Header */}
      <header className="h-[72px] sticky top-0 z-50 bg-bg-surface border-b border-border-dim px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-accent-blue rounded-md flex items-center justify-center text-white shadow-lg shadow-accent-blue/20">
            <LayoutGrid size={18} />
          </div>
          <h1 className="text-xl font-bold font-extraBold text-text-secondary">NexERP</h1>
        </div>

        <div className="flex-1 max-w-md mx-12 hidden md:block">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" size={16} />
            <input 
              type="text" 
              placeholder="Search modules..."
              className="w-full bg-white/5 border border-border-dim rounded-lg py-2 pl-12 pr-4 text-sm outline-none focus:border-accent-blue transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium">Admin</p>
            <p className="text-[10px] text-text-secondary uppercase">Administrator</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-bg-card border border-border-dim flex items-center justify-center text-accent-blue font-bold">
            A
          </div>
          <button 
            onClick={() => logoutAction()} 
            className="p-2 text-text-secondary hover:text-red-500 transition-colors ml-2"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <main className="flex-1 max-w-7xl mx-auto px-10 py-16 w-full">
        <div className="mb-14 text-center">
          <h2 className="text-4xl font-light mb-3 flex items-center justify-center gap-3">
            <Sliders size={36} className="text-accent-blue" />
            Control Center
          </h2>
          <p className="text-text-secondary text-lg">Select a module to manage your business operations</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredModules.map((module) => (
              <Link key={module.id} href={`/${module.url}`}>
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ scale: 1.02, backgroundColor: '#f2f7ff' }}
                 className="bg-bg-card border border-border-dim rounded-2xl p-8 flex flex-col items-center text-center cursor-pointer shadow-sm hover:shadow-md hover:border-accent-blue transition-all"
>
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-5 text-accent-blue">
                    {IconMap[module.icon] || <HelpCircle size={24} />}
                  </div>
                  <h3 className="text-lg font-semibold">{module.name}</h3>
                  <p className="text-xs text-text-secondary mt-2 line-clamp-2">{module.description}</p>
                </motion.div>
              </Link>
            ))}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-10 px-10 border-t border-border-dim bg-bg-surface flex items-center justify-between text-xs text-text-secondary">
        <div className="flex items-center gap-2 uppercase">
          <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-[0_0_8px_#10b981]"></div>
          Powered by TechnoBangla ERP
        </div>
        <p>V2.4.0 • ENTERPRISE CLOUD</p>
      </footer>
    </div>
  );
}
