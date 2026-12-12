import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Database,
  LayoutDashboard,
  MapPin,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { NAV_ITEMS } from '../../data/demoData';
import { NavPageId } from '../../types/market';
import { AgriPulseLogo, RollingFieldIllustration } from '../common/BrandAssets';

interface SidebarProps {
  activePage: NavPageId;
  onSelectPage: (page: NavPageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const NAV_ICONS: Record<NavPageId, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  'data-management': Database,
  'price-forecasting': TrendingUp,
  'supply-demand': BarChart3,
  'market-recommendation': MapPin,
  'what-if': SlidersHorizontal,
};

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 border-r border-[#192C22]/8 bg-white transition-[width] duration-250 ease-out ${
        collapsed ? 'lg:w-20' : 'lg:w-64'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#192C22]/6 px-4 py-4">
        <AgriPulseLogo collapsed={collapsed} />
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#192C22]/10 bg-[#F7F9F5] text-[#192C22] hover:bg-[#FFF8ED] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174D35]"
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              aria-current={isActive ? 'page' : undefined}
              title={collapsed ? item.label : undefined}
              className={`group relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174D35] ${
                isActive
                  ? 'text-white'
                  : 'text-[#192C22]/85 hover:bg-[#FFF8ED]/80 hover:text-[#192C22]'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebarActivePill"
                  transition={
                    prefersReduced
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 380, damping: 32 }
                  }
                  className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#174D35] to-[#103D29] shadow-sm"
                  aria-hidden="true"
                />
              )}

              <motion.span
                whileHover={prefersReduced ? undefined : { scale: 1.12 }}
                className="relative z-10 flex shrink-0 items-center justify-center"
              >
                <Icon
                  className={`h-4.5 w-4.5 ${
                    isActive
                      ? 'text-[#FFE2AD]'
                      : 'text-[#65756B] group-hover:text-[#B87520]'
                  }`}
                  strokeWidth={1.9}
                />
              </motion.span>

              {!collapsed && (
                <span className="relative z-10 leading-snug">{item.label}</span>
              )}

              {collapsed && (
                <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-xl bg-[#192C22] px-3 py-1.5 text-xs font-medium text-white shadow-lg group-hover:block group-focus-visible:block">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="p-3 pt-1">
          <RollingFieldIllustration />
        </div>
      )}
    </aside>
  );
};
