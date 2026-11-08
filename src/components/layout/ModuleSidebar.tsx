"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as LucideIcons from 'lucide-react';
import { 
  Package, ShoppingCart, CreditCard, ShieldCheck, //Settings, 
  Target, Headset, Factory, Store, Utensils, Users, ArrowLeft,
  Warehouse, BarChart2, LayoutDashboard, Menu as MenuIcon, LogOut, Building2, Workflow, Truck, Landmark
} from 'lucide-react';
import { fetchMenusAction, logoutAction } from '@/app/actions';

interface MenuDTO {
  id: number;
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  parentId: number | null;
  isReportMenu?: boolean;
}

const IconMap: Record<string, React.ReactNode> = {
  Package: <Package size={18} />,
  ShoppingCart: <ShoppingCart size={18} />,
  CreditCard: <CreditCard size={18} />,
  ShieldCheck: <ShieldCheck size={18} />,
  //Settings: <Settings size={18} />,
  Target: <Target size={18} />,
  Headset: <Headset size={18} />,
  Factory: <Factory size={18} />,
  Store: <Store size={18} />,
  Utensils: <Utensils size={18} />,
  Users: <Users size={18} />,
  Building2: <Building2 size={18} />,
  Workflow: <Workflow size={18} />,
  Warehouse: <Warehouse size={18} />,
  BarChart2: <BarChart2 size={18} />,
  LayoutDashboard: <LayoutDashboard size={18} />,
  Truck: <Truck size={18} />,
  Landmark: <Landmark size={18} />,
};

const HeaderIconMap: Record<string, React.ReactNode> = {
  Package: <Package size={24} className="text-accent-blue" />,
  ShoppingCart: <ShoppingCart size={24} className="text-accent-blue" />,
  CreditCard: <CreditCard size={24} className="text-accent-blue" />,
  ShieldCheck: <ShieldCheck size={24} className="text-accent-blue" />,
  //Settings: <Settings size={24} className="text-accent-blue" />,
  Target: <Target size={24} className="text-accent-blue" />,
  Headset: <Headset size={24} className="text-accent-blue" />,
  Factory: <Factory size={24} className="text-accent-blue" />,
  Store: <Store size={24} className="text-accent-blue" />,
  Utensils: <Utensils size={24} className="text-accent-blue" />,
  Users: <Users size={24} className="text-accent-blue" />,
  Building2: <Building2 size={24} className="text-accent-blue" />,
  Workflow: <Workflow size={24} className="text-accent-blue" />,
  Truck: <Truck size={24} className="text-accent-blue" />,
  Landmark: <Landmark size={24} className="text-accent-blue" />,
};

function renderMenuIcon(iconName?: string): React.ReactNode {
  const trimmed = iconName?.trim();
  if (!trimmed) return <MenuIcon size={18} />;
  if (IconMap[trimmed]) return IconMap[trimmed];

  const icons = LucideIcons as unknown as Record<string, React.ComponentType<{ size?: number }>>;
  const DynamicIcon =
    icons[trimmed] ||
    icons[trimmed.charAt(0).toUpperCase() + trimmed.slice(1)];

  if (DynamicIcon) {
    return <DynamicIcon size={18} />;
  }

  return <MenuIcon size={18} />;
}

interface ModuleSidebarProps {
  moduleRoute: string;
  title: string;
  headerIcon: string;
}

export default function ModuleSidebar({ moduleRoute, title, headerIcon }: ModuleSidebarProps) {
  const [menus, setMenus] = useState<MenuDTO[]>([]);
  const pathname = usePathname();

  useEffect(() => {
    fetchMenusAction(moduleRoute)
      .then(data => {
        // Hide report menus from the sidebar since they belong in the Reports Dashboard
        // We keep the main "Reports" dashboard link itself
        const sidebarMenus: MenuDTO[] = data.filter((m: MenuDTO) => {
          if (m.path === `${moduleRoute}/reports`) return true;
          return !m.isReportMenu;
        });

        if (
          moduleRoute === "service-crm" &&
          !sidebarMenus.some((m) => m.path.includes("technician-stock"))
        ) {
          sidebarMenus.push({
            id: 999201,
            code: "SERVICE_TECHNICIAN_STOCK",
            name: "Technician Stock",
            path: "/service-crm/technician-stock",
            icon: "Wrench",
            displayOrder: 95,
            parentId: null,
          });
        }

        if (
          moduleRoute === "manufacturing" &&
          !sidebarMenus.some((m) => m.path.includes("manufacturing/qc"))
        ) {
          sidebarMenus.push({
            id: 999202,
            code: "MANUFACTURING_QC",
            name: "Quality Control",
            path: "/manufacturing/qc",
            icon: "ShieldCheck",
            displayOrder: 7,
            parentId: null,
          });
        }

        if (moduleRoute === "asset-management" && sidebarMenus.length === 0) {
          sidebarMenus.push(
            {
              id: 999301,
              code: "ASSET_DASHBOARD",
              name: "Dashboard",
              path: "/asset-management",
              icon: "Landmark",
              displayOrder: 1,
              parentId: null,
            },
            {
              id: 999302,
              code: "ASSET_CATEGORIES",
              name: "Asset Categories",
              path: "/asset-management/categories",
              icon: "List",
              displayOrder: 2,
              parentId: null,
            },
            {
              id: 999303,
              code: "ASSET_REGISTER",
              name: "Fixed Assets",
              path: "/asset-management/assets",
              icon: "Box",
              displayOrder: 3,
              parentId: null,
            },
            {
              id: 999304,
              code: "ASSET_DEPRECIATION",
              name: "Depreciation",
              path: "/asset-management/depreciation",
              icon: "TrendingDown",
              displayOrder: 4,
              parentId: null,
            },
            {
              id: 999305,
              code: "ASSET_TRANSFERS",
              name: "Asset Transfers",
              path: "/asset-management/transfers",
              icon: "ArrowRightLeft",
              displayOrder: 5,
              parentId: null,
            },
            {
              id: 999306,
              code: "ASSET_DISPOSALS",
              name: "Asset Disposals",
              path: "/asset-management/disposals",
              icon: "Trash2",
              displayOrder: 6,
              parentId: null,
            },
            {
              id: 999307,
              code: "ASSET_REPORTS",
              name: "Reports",
              path: "/asset-management/reports",
              icon: "BarChart2",
              displayOrder: 7,
              parentId: null,
            },
          );
        }

        if (
          moduleRoute === "asset-management" &&
          !sidebarMenus.some((m) => m.path.includes("asset-management/reports"))
        ) {
          sidebarMenus.push({
            id: 999307,
            code: "ASSET_REPORTS",
            name: "Reports",
            path: "/asset-management/reports",
            icon: "BarChart2",
            displayOrder: 7,
            parentId: null,
          });
        }

        if (moduleRoute === "warranty-management" && sidebarMenus.length === 0) {
          sidebarMenus.push(
            {
              id: 999401,
              code: "WARRANTY_DASHBOARD",
              name: "Dashboard",
              path: "/warranty-management",
              icon: "ShieldCheck",
              displayOrder: 1,
              parentId: null,
            },
            {
              id: 999402,
              code: "WARRANTY_POLICIES",
              name: "Warranty Policies",
              path: "/warranty-management/policies",
              icon: "Sliders",
              displayOrder: 2,
              parentId: null,
            },
            {
              id: 999403,
              code: "WARRANTY_REGISTRATIONS",
              name: "Registrations",
              path: "/warranty-management/registrations",
              icon: "CalendarCheck2",
              displayOrder: 3,
              parentId: null,
            },
            {
              id: 999404,
              code: "WARRANTY_CLAIMS",
              name: "Warranty Claims",
              path: "/warranty-management/claims",
              icon: "ClipboardCheck",
              displayOrder: 4,
              parentId: null,
            },
            {
              id: 999405,
              code: "WARRANTY_REPLACEMENTS",
              name: "Replacements & RMA",
              path: "/warranty-management/replacements",
              icon: "ArrowRightLeft",
              displayOrder: 5,
              parentId: null,
            },
            {
              id: 999406,
              code: "WARRANTY_REPORTS",
              name: "Reports",
              path: "/warranty-management/reports",
              icon: "BarChart2",
              displayOrder: 6,
              parentId: null,
            },
          );
        }

        if (
          moduleRoute === "warranty-management" &&
          !sidebarMenus.some((m) => m.path.includes("warranty-management/reports"))
        ) {
          sidebarMenus.push({
            id: 999406,
            code: "WARRANTY_REPORTS",
            name: "Reports",
            path: "/warranty-management/reports",
            icon: "BarChart2",
            displayOrder: 6,
            parentId: null,
          });
        }

        if (
          moduleRoute === "restaurant-pos" &&
          !sidebarMenus.some((m) => m.path.includes("restaurant-pos/reports"))
        ) {
          sidebarMenus.push({
            id: 999501,
            code: "RESTAURANT_POS_REPORTS",
            name: "Reports",
            path: "/restaurant-pos/reports",
            icon: "BarChart2",
            displayOrder: 99,
            parentId: null,
          });
        }

        if (
          moduleRoute === "retail-pos" &&
          !sidebarMenus.some((m) => m.path.includes("retail-pos/reports"))
        ) {
          sidebarMenus.push({
            id: 999601,
            code: "RETAIL_POS_REPORTS",
            name: "Reports",
            path: "/retail-pos/reports",
            icon: "BarChart2",
            displayOrder: 99,
            parentId: null,
          });
        }

        setMenus(sidebarMenus);
      })
      .catch(err => console.error("Failed to load menus", err));
  }, [moduleRoute]);

  return (
    <aside className="w-64 border-r border-border-dim bg-white flex flex-col shrink-0">
      <div className="p-6 flex items-center justify-between border-b border-border-dim">
        <div className="flex items-center gap-2">
          {HeaderIconMap[headerIcon] || <LayoutDashboard size={24} className="text-accent-blue" />}
          <span className="font-bold text-text-primary">{title}</span>
        </div>
        <Link href="/control-center" title="Back to Launcher">
          <ArrowLeft size={18} className="text-text-secondary hover:text-accent-blue transition-colors" />
        </Link>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-auto">
        {menus.length === 0 ? (
          <div className="text-xs text-text-secondary px-4">Loading menus...</div>
        ) : (
          menus.map(menu => {
            // Note: Since route logic might differ, we assume path is absolute to the app root (e.g. "inventory/units") 
            // If it starts with /, use it directly, otherwise prepend /
            const href = menu.path.startsWith('/') ? menu.path : `/${menu.path}`;
            const isActive = pathname === href || (
              (moduleRoute === "asset-management" || moduleRoute === "warranty-management") &&
              href !== `/${moduleRoute}` &&
              pathname.startsWith(`${href}/`)
            );

            return (
              <Link 
                key={menu.id} 
                href={href} 
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition-all ${
                  isActive 
                    ? 'bg-accent-blue/10 text-accent-blue font-medium' 
                    : 'text-text-secondary hover:bg-bg-hover'
                }`}
              >
                {renderMenuIcon(menu.icon)}
                {menu.name}
              </Link>
            );
          })
        )}
      </nav>
      
      <div className="p-4 border-t border-border-dim space-y-1">
        {/* <Link href={`/${moduleRoute}/settings`} className="flex items-center gap-3 px-4 py-2.5 w-full text-sm text-text-secondary hover:bg-bg-hover rounded-lg transition-all">
          <Settings size={18} />
          Settings
        </Link> */}
        <button onClick={() => logoutAction()} className="flex items-center gap-3 px-4 py-2.5 w-full text-sm text-text-secondary hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all text-left">
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}
