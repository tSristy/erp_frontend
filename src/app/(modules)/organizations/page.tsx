import { Building2, Building, GitBranch, Map, Box, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function OrganizationsPage() {
  const stats = [
    { label: "Registered Companies", value: "3", icon: Building, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Active Branches", value: "12", icon: GitBranch, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Operating Locations", value: "45", icon: Map, color: "text-indigo-500", bg: "bg-indigo-500/10" },
    { label: "Warehouses", value: "8", icon: Box, color: "text-amber-500", bg: "bg-amber-500/10" },
  ];

  const quickLinks = [
    { title: "Manage Companies", desc: "View and edit core company profiles and tax IDs.", href: "/organizations/company", icon: Building },
    { title: "Branch Operations", desc: "Manage branches and regional offices.", href: "/organizations/branches", icon: GitBranch },
    { title: "Locations & Territories", desc: "Configure geographical operating areas.", href: "/organizations/location", icon: Map },
    { title: "Warehouse Setup", desc: "Define physical storage locations for inventory.", href: "/organizations/warehouse", icon: Box },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-text-primary">Organizations Dashboard</h1>
        <p className="text-sm text-text-secondary mt-1">
          Monitor and manage your corporate hierarchy, from companies down to individual warehouses.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => (
          <div key={i} className="rounded-2xl border border-border-dim bg-white p-6 shadow-sm flex items-center gap-4">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg} ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-text-secondary">{stat.label}</p>
              <h3 className="text-2xl font-bold text-text-primary">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Quick Navigation</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickLinks.map((link, i) => (
            <Link 
              href={link.href} 
              key={i}
              className="group flex flex-col justify-between rounded-2xl border border-border-dim bg-white p-5 shadow-sm transition-all hover:border-accent-blue/30 hover:shadow-md"
            >
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-bg-surface text-accent-blue group-hover:bg-accent-blue/10">
                  <link.icon size={20} />
                </div>
                <h3 className="font-semibold text-text-primary">{link.title}</h3>
              </div>
              <p className="text-sm text-text-secondary mb-4 flex-1">{link.desc}</p>
              <div className="flex items-center text-sm font-medium text-accent-blue">
                Manage <ArrowRight size={16} className="ml-1 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
