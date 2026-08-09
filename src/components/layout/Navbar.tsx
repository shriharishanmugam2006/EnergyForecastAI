import React, { useState } from 'react';
import {
  Zap,
  TrendingUp,
  Cpu,
  Bell,
  Menu,
  Calendar,
  User,
  ChevronDown,
  LogOut,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertTriangle
} from 'lucide-react';
import { NavigationPage, UserProfile } from '../../types';
import { getActiveAlerts, markAllAlertsAsRead, SystemAlert } from '../../services/alertService';

interface NavbarProps {
  user: UserProfile | null;
  activePage: NavigationPage;
  onNavigate: (page: NavigationPage) => void;
  selectedDateStr: string;
  onDateChange: (newDateStr: string) => void;
  unreadAlertCount: number;
  onToggleMobileSidebar: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  activePage,
  onNavigate,
  selectedDateStr,
  onDateChange,
  unreadAlertCount,
  onToggleMobileSidebar,
  onLogout
}) => {
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifPanelOpen, setNotifPanelOpen] = useState(false);

  const activeAlerts = getActiveAlerts();
  const recentAlerts = activeAlerts.slice(0, 4);

  const handleMarkAllReadLocal = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAllAlertsAsRead();
    setNotifPanelOpen(false);
    onNavigate(activePage); // force refresh parent if needed
  };

  return (
    <header className="sticky top-0 z-30 bg-[#0D1728]/90 backdrop-blur-md border-b border-[#1E293B] px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left: Mobile Hamburger & Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#121D30] transition-colors"
            aria-label="Toggle Navigation Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Logo Brand */}
          <div
            onClick={() => onNavigate('dashboard')}
            className="flex items-center gap-2.5 cursor-pointer group"
          >
            <div className="p-2 bg-[#121D30] border border-[#1E293B] rounded-xl flex items-center justify-center text-cyan-400 group-hover:border-blue-500/50 transition-colors">
              <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400/20" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-black text-base sm:text-lg tracking-tight text-white leading-none">
                <span>ENERGY</span>
                <span className="text-cyan-400">FORECAST</span>
                <span className="text-xs px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold ml-0.5">
                  AI
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide hidden sm:block mt-0.5">
                AI-Powered Smart Energy Management
              </p>
            </div>
          </div>
        </div>

        {/* Right: Date selector, EB Office shortcut, Notifications & Profile */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Dynamic Date Picker Control */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-[#121D30] border border-[#1E293B] rounded-xl text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-400 text-[11px] font-medium hidden md:inline">Date:</span>
            <input
              type="date"
              value={selectedDateStr}
              onChange={(e) => e.target.value && onDateChange(e.target.value)}
              className="bg-transparent text-white font-medium focus:outline-none cursor-pointer [color-scheme:dark]"
            />
          </div>

          {/* Quick EB Office shortcut pill */}
          <button
            onClick={() => onNavigate('eb-offices')}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] hover:border-cyan-500/30 rounded-xl text-xs text-cyan-400 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span className="font-semibold">EB Offices</span>
          </button>

          {/* Notification Alert Bell Button & Popup Dropdown */}
          <div className="relative">
            <button
              onClick={() => setNotifPanelOpen(!notifPanelOpen)}
              className={`relative p-2 rounded-xl border transition-colors ${
                activePage === 'alerts' || notifPanelOpen
                  ? 'bg-blue-500/20 border-blue-500/40 text-cyan-400'
                  : 'bg-[#121D30] border-[#1E293B] text-slate-300 hover:text-white hover:bg-[#17263F]'
              }`}
              title="View Alerts & Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadAlertCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                  {unreadAlertCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Panel */}
            {notifPanelOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifPanelOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#121D30] border border-[#1E293B] rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-[#1E293B]">
                  {/* Panel Header */}
                  <div className="p-3.5 bg-[#0D1728] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-cyan-400" />
                      <h3 className="text-xs font-bold text-white">Notifications</h3>
                      {unreadAlertCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 text-[10px] font-mono font-bold">
                          {unreadAlertCount} new
                        </span>
                      )}
                    </div>
                    {unreadAlertCount > 0 && (
                      <button
                        onClick={handleMarkAllReadLocal}
                        className="text-[10px] text-cyan-400 hover:underline font-semibold"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notification List */}
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#1E293B]/50">
                    {recentAlerts.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No notifications present.
                      </div>
                    ) : (
                      recentAlerts.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => {
                            setNotifPanelOpen(false);
                            onNavigate('alerts');
                          }}
                          className={`p-3 text-left hover:bg-[#17263F]/60 transition-colors cursor-pointer space-y-1 ${
                            !item.read ? 'bg-blue-500/5' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate max-w-[200px]">
                              {item.title}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono shrink-0">
                              {item.timestamp}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 line-clamp-2 leading-tight">
                            {item.description}
                          </p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Panel Footer */}
                  <div className="p-2.5 bg-[#0D1728] text-center">
                    <button
                      onClick={() => {
                        setNotifPanelOpen(false);
                        onNavigate('alerts');
                      }}
                      className="w-full py-2 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] text-cyan-400 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>View All Alerts</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* User Profile Menu */}
          <div className="relative">
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 p-1.5 pl-2 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] rounded-xl transition-colors text-left"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-7 h-7 rounded-lg object-cover border border-cyan-500/40"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-400 text-white font-bold text-xs flex items-center justify-center uppercase">
                  {user?.name?.[0] || 'A'}
                </div>
              )}
              <div className="hidden md:block text-left pr-1">
                <p className="text-xs font-semibold text-white leading-tight truncate max-w-[100px]">
                  {user?.name || 'User'}
                </p>
                <p className="text-[10px] text-slate-400 leading-none">Smart Meter</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
            </button>

            {/* User Dropdown */}
            {userDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 bg-[#121D30] border border-[#1E293B] rounded-2xl shadow-2xl z-50 p-2 space-y-1">
                  <div className="px-3 py-2 border-b border-[#1E293B]">
                    <p className="text-xs font-bold text-white">{user?.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                    <p className="text-[10px] text-cyan-400 font-mono mt-1">
                      ID: {user?.meterId || 'EB-90421-BLR'}
                    </p>
                  </div>

                  <button
                    onClick={() => { onNavigate('profile'); setUserDropdownOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-[#17263F] rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <User className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Profile</span>
                  </button>

                  <button
                    onClick={() => { onNavigate('settings'); setUserDropdownOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-[#17263F] rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <span className="w-3.5 h-3.5 text-cyan-400 font-mono text-center">⚙</span>
                    <span>Settings</span>
                  </button>

                  <button
                    onClick={() => { onNavigate('help'); setUserDropdownOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-[#17263F] rounded-xl flex items-center gap-2 transition-colors"
                  >
                    <span className="w-3.5 h-3.5 text-cyan-400 font-bold text-center">?</span>
                    <span>Help & Support</span>
                  </button>

                  <div className="border-t border-[#1E293B] pt-1 mt-1">
                    <button
                      onClick={() => { setUserDropdownOpen(false); onLogout(); }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 rounded-xl flex items-center gap-2 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
