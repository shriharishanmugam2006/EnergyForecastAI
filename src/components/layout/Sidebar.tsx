import React from 'react';
import {
  LayoutDashboard,
  TrendingUp,
  Tv,
  BarChart2,
  Sparkles,
  Wallet,
  Bell,
  MapPin,
  User,
  Settings as SettingsIcon,
  HelpCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Zap
} from 'lucide-react';
import { NavigationPage } from '../../types';

interface SidebarProps {
  activePage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadAlertCount: number;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadAlertCount,
  onLogout
}) => {
  const primaryNavItems: { id: NavigationPage; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'forecast', label: 'Energy Forecast', icon: TrendingUp },
    { id: 'appliances', label: 'Appliances', icon: Tv },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    { id: 'ai-insights', label: 'AI Insights', icon: Sparkles },
    { id: 'budget', label: 'Budget & Bills', icon: Wallet },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: unreadAlertCount },
    { id: 'eb-offices', label: 'Nearby EB Offices', icon: MapPin },
  ];

  const secondaryNavItems: { id: NavigationPage; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
    { id: 'help', label: 'Help & Support', icon: HelpCircle },
  ];

  const handleNavClick = (page: NavigationPage) => {
    onNavigate(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0D1728] border-r border-[#1E293B] text-slate-300">
      {/* Sidebar Header / Brand */}
      <div className="p-4 flex items-center justify-between border-b border-[#1E293B]">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="p-2 bg-[#121D30] border border-[#1E293B] rounded-xl text-yellow-400 shrink-0">
            <Zap className="w-5 h-5 fill-yellow-400/20" />
          </div>
          {!collapsed && (
            <div className="truncate">
              <span className="font-extrabold text-sm text-white tracking-tight">ENERGYFORECAST</span>
              <span className="text-cyan-400 font-bold ml-1 text-xs">AI</span>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] text-slate-400 hover:text-white transition-colors"
          title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Navigation Links */}
      <div className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all relative group ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/20 to-cyan-500/10 text-cyan-300 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-[#121D30]'
              }`}
              title={collapsed ? item.label : undefined}
            >
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-cyan-400 rounded-r-full" />
              )}
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
              
              {!collapsed && (
                <span className="truncate flex-1 text-left">{item.label}</span>
              )}

              {item.badge !== undefined && item.badge > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  collapsed ? 'absolute top-1 right-1' : ''
                } bg-red-500 text-white`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        <div className="my-4 border-t border-[#1E293B]/60" />

        {secondaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all relative group ${
                isActive
                  ? 'bg-blue-600/20 text-cyan-300 border border-blue-500/30'
                  : 'text-slate-400 hover:text-white hover:bg-[#121D30]'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
              {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Logout button at bottom */}
      <div className="p-3 border-t border-[#1E293B]">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors"
          title={collapsed ? "Logout" : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0 text-red-400" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:block sticky top-[57px] h-[calc(100vh-57px)] transition-all duration-300 z-20 shrink-0 ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        {navContent}
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden"
          onClick={onCloseMobile}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 w-72 z-50 md:hidden transition-transform duration-300 transform ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {navContent}
      </aside>
    </>
  );
};
