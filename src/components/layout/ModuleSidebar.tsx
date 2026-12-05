"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as LucideIcons from 'lucide-react';
import { 
  Package, ShoppingCart, CreditCard, ShieldCheck, //Settings, 
  Target, Headset, Factory, Store, Utensils, Users, ArrowLeft,
  Warehouse, BarChart2, LayoutDashboard, Menu as MenuIcon, LogOut, Building2, Workflow, Truck, Landmark,
  GraduationCap, Stethoscope
} from 'lucide-react';
import { logoutAction } from '@/app/actions';
import { api } from '@/utils/api.service';

interface MenuDTO {
  id: number;
  code: string;
  name: string;
  path: string;
  icon: string;
  displayOrder: number;
  parentId: number | null;
  isReportMenu?: boolean;
  visible?: boolean | number | string;
  isVisible?: boolean | number | string;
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
  GraduationCap: <GraduationCap size={18} />,
  Stethoscope: <Stethoscope size={18} />,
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
  GraduationCap: <GraduationCap size={24} className="text-accent-blue" />,
  Stethoscope: <Stethoscope size={24} className="text-accent-blue" />,
};

function isExplicitlyHidden(value: boolean | number | string | undefined): boolean {
  if (value === false || value === 0) return true;
  if (typeof value === "string") {
    return ["false", "0", "no", "n", "hidden"].includes(value.trim().toLowerCase());
  }
  return false;
}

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
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;

    async function loadMenus() {
      try {
        setLoading(true);
        setErrorMessage(null);
        const normalizedRoute = moduleRoute.replace(/^\/+|\/+$/g, '');
        const response = await api.get(
          `/api/v1/security/modules/${encodeURIComponent(normalizedRoute)}/menus`,
        );

        if (cancelled) return;

        if (!response.success) {
          setMenus([]);
          setErrorMessage(response.message || 'Failed to load menus');
          return;
        }

        const rawList = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.content)
            ? response.data.content
            : [];

        // Hide report menus from the sidebar since they belong in the Reports Dashboard
        // We keep the main "Reports" dashboard link itself
        const sidebarMenus: MenuDTO[] = rawList.filter((m: MenuDTO) => {
          // Respect the menu visibility flag when the module-menu API exposes it.
          // The backend must also filter hidden menus if this flag is omitted.
          if (isExplicitlyHidden(m.visible) || isExplicitlyHidden(m.isVisible)) return false;
          if (m.path === `${normalizedRoute}/reports` || m.path === `/${normalizedRoute}/reports`) return true;
          return !m.isReportMenu;
        });

        setMenus(sidebarMenus);
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load menus", err);
          setMenus([]);
          setErrorMessage("Failed to load menus");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadMenus();

    return () => {
      cancelled = true;
    };
  }, [moduleRoute, reloadKey]);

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
        {loading ? (
          <div className="text-xs text-text-secondary px-4">Loading menus...</div>
        ) : errorMessage ? (
          <div className="px-4 py-2 space-y-2">
            <div className="text-xs text-red-500">{errorMessage}</div>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="text-xs font-semibold text-accent-blue hover:underline hover:cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : menus.length === 0 ? (
          <div className="text-xs text-text-secondary px-4">No menus available</div>
        ) : (
          menus.map(menu => {
            // Note: Since route logic might differ, we assume path is absolute to the app root (e.g. "inventory/units") 
            // If it starts with /, use it directly, otherwise prepend /
            const href = menu.path.startsWith('/') ? menu.path : `/${menu.path}`;
            const isActive = pathname === href || (
              (moduleRoute === "asset-management" ||
                moduleRoute === "warranty-management" ||
                moduleRoute === "education" ||
                moduleRoute === "hospital") &&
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
