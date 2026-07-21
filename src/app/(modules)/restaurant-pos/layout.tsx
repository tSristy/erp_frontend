"use client";
import React from 'react';
import ModuleSidebar from '@/components/layout/ModuleSidebar';

export default function RestaurantPosLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-bg-surface">
      <ModuleSidebar moduleRoute="restaurant-pos" title="Restaurant POS" headerIcon="Utensils" />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
