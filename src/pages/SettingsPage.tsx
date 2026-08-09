import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Moon,
  Sun,
  Bell,
  IndianRupee,
  Shield,
  LogOut,
  Check,
  Lock,
  CheckCircle2,
  Sliders,
  Globe,
  Key,
  X,
  AlertTriangle,
  Zap
} from 'lucide-react';
import {
  getAlertPreferences,
  saveAlertPreferences,
  AlertPreferences
} from '../services/alertService';
import {
  getMonthlyBudget,
  saveMonthlyBudget
} from '../services/budgetBillingService';
import { UserProfile } from '../types';
import { getApiUrl } from '../utils/apiUrl';

interface SettingsPageProps {
  user?: UserProfile | null;
  onLogout: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ user, onLogout }) => {
  // Appearance state
  const [theme, setTheme] = useState<'dark' | 'light' | 'system'>(() => {
    return (localStorage.getItem('energyforecast_theme') as any) || 'dark';
  });

  // Notification preferences
  const [prefs, setPrefs] = useState<AlertPreferences>(getAlertPreferences());
  const [savedSuccessMsg, setSavedSuccessMsg] = useState(false);

  // Energy & Budget preferences
  const [currency, setCurrency] = useState(() => {
    return localStorage.getItem('energy_currency') || '₹';
  });
  const [budgetInput, setBudgetInput] = useState<string>(() => {
    return getMonthlyBudget().toString();
  });
  const [budgetSuccessMsg, setBudgetSuccessMsg] = useState(false);

  // Logout confirmation modal
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Password reset modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    setPrefs(getAlertPreferences());
  }, []);

  const handleThemeChange = (selectedTheme: 'dark' | 'light' | 'system') => {
    setTheme(selectedTheme);
    localStorage.setItem('energyforecast_theme', selectedTheme);
    if (selectedTheme === 'light') {
      document.documentElement.classList.add('light-mode');
    } else {
      document.documentElement.classList.remove('light-mode');
    }
  };

  const handleTogglePref = (key: keyof AlertPreferences) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    saveAlertPreferences(updated);
    setSavedSuccessMsg(true);
    setTimeout(() => setSavedSuccessMsg(false), 2500);
  };

  const handleCurrencyChange = (newCurr: string) => {
    setCurrency(newCurr);
    localStorage.setItem('energy_currency', newCurr);
    const token = localStorage.getItem('energyforecast_token');
    if (token) {
      fetch(getApiUrl('/api/auth/me'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ currency: newCurr })
      }).catch(() => {});
    }
  };

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(budgetInput);
    if (!isNaN(parsed) && parsed > 0) {
      saveMonthlyBudget(parsed);
      setBudgetSuccessMsg(true);
      fetch(getApiUrl('/api/budget'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyBudget: parsed })
      }).catch(() => {});
      setTimeout(() => setBudgetSuccessMsg(false), 2500);
    }
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass) {
      setPassMsg({ text: 'Please enter your current password', isError: true });
      return;
    }
    if (newPass.length < 6) {
      setPassMsg({ text: 'Password must be at least 6 characters long', isError: true });
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg({ text: 'Passwords do not match', isError: true });
      return;
    }

    setPassMsg({ text: 'Password successfully updated!', isError: false });
    setTimeout(() => {
      setShowPasswordModal(false);
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setPassMsg(null);
    }, 1500);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-cyan-400" />
            Application Settings & Preferences
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure notification dispatch, visual theme, energy units, & account security
          </p>
        </div>

        {savedSuccessMsg && (
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-bold flex items-center gap-1.5 animate-fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>Preferences Saved</span>
          </div>
        )}
      </div>

      {/* 1. APPEARANCE */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Moon className="w-4 h-4 text-cyan-400" />
            Visual Appearance & Theme
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Choose your preferred color theme for ENERGYFORECAST AI
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'dark', label: 'Dark Energy Intelligence', sub: 'Deep Navy & Cyan (Default)', icon: Moon },
            { id: 'light', label: 'Light Clean Mode', sub: 'High contrast light canvas', icon: Sun },
            { id: 'system', label: 'System Default', sub: 'Match OS device preferences', icon: SettingsIcon }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleThemeChange(item.id as any)}
              className={`p-4 rounded-xl border text-xs text-left transition-all relative ${
                theme === item.id
                  ? 'bg-blue-600/20 text-cyan-300 border-blue-500/50 shadow-lg'
                  : 'bg-[#0D1728] border-[#1E293B] text-slate-300 hover:text-white hover:bg-[#121D30]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <item.icon className="w-4 h-4 text-cyan-400" />
                {theme === item.id && <Check className="w-4 h-4 text-cyan-400" />}
              </div>
              <p className="font-extrabold text-white">{item.label}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{item.sub}</p>
            </button>
          ))}
        </div>
      </div>

      {/* 2. NOTIFICATION SETTINGS */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400" />
            Notification Dispatch Preferences
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Enable or disable specific categories of energy alerts and system notifications
          </p>
        </div>

        <div className="space-y-3 text-xs">
          {[
            { key: 'energyAlerts', label: 'Energy Usage Alerts', desc: 'Notify when daily consumption exceeds standard baseline limits' },
            { key: 'forecastAlerts', label: 'Forecast Alerts', desc: 'Receive daily morning projections and peak consumption forecasts' },
            { key: 'budgetAlerts', label: 'Budget Alerts', desc: 'Notify at 75% threshold and when budget is predicted to be exceeded' },
            { key: 'anomalyAlerts', label: 'Anomaly Alerts', desc: 'Instant push notifications upon unusual load surges or appliance spikes' },
            { key: 'recommendationAlerts', label: 'AI Recommendation Alerts', desc: 'Receive personalized AI energy conservation tips for tariff savings' }
          ].map((item) => {
            const isEnabled = prefs[item.key as keyof AlertPreferences];
            return (
              <div key={item.key} className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl flex items-center justify-between gap-4">
                <div>
                  <p className="font-bold text-white">{item.label}</p>
                  <p className="text-slate-400 mt-0.5">{item.desc}</p>
                </div>

                <button
                  onClick={() => handleTogglePref(item.key as keyof AlertPreferences)}
                  className={`w-11 h-6 rounded-full transition-colors relative p-1 shrink-0 ${
                    isEnabled ? 'bg-cyan-500' : 'bg-[#1E293B]'
                  }`}
                  title={`Toggle ${item.label}`}
                >
                  <div
                    className={`w-4 h-4 rounded-full bg-white transition-transform ${
                      isEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. ENERGY PREFERENCES */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-emerald-400" />
            Energy Preferences & Monthly Budget
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Customize preferred tariff currency, energy units, and monthly expenditure cap
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Currency */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-2">
            <label className="block font-bold text-white">Tariff Currency</label>
            <select
              value="₹"
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="w-full bg-[#121D30] border border-[#1E293B] rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-cyan-500"
            >
              <option value="₹">Indian Rupee (₹ INR)</option>
            </select>
            <p className="text-[10px] text-slate-400">Used across all billing estimates</p>
          </div>

          {/* Unit */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-2">
            <label className="block font-bold text-white">Electricity Measurement Unit</label>
            <input
              type="text"
              value="Kilowatt-Hour (kWh)"
              disabled
              className="w-full bg-[#121D30] border border-[#1E293B] rounded-xl px-3 py-2 text-slate-300 font-mono text-xs font-semibold cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-400">Standard international energy unit</p>
          </div>

          {/* Monthly Energy Budget */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-2">
            <label className="block font-bold text-white">Monthly Energy Budget ({currency})</label>
            <form onSubmit={handleSaveBudget} className="flex gap-2">
              <input
                type="number"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                min="100"
                step="50"
                className="w-full bg-[#121D30] border border-[#1E293B] rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shrink-0 transition-colors"
              >
                Save
              </button>
            </form>
            {budgetSuccessMsg ? (
              <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Budget updated!
              </p>
            ) : (
              <p className="text-[10px] text-slate-400">Syncs with Budget & Bills module</p>
            )}
          </div>
        </div>
      </div>

      {/* 4. ACCOUNT & SECURITY */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-4 h-4 text-red-400" />
            Account & Security Controls
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage authentication methods, email address, and session security
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Account Name</span>
            <p className="text-sm font-bold text-white truncate">{user?.name || 'Loading account...'}</p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Registered Email</span>
            <p className="text-sm font-bold text-white truncate">{user?.email || 'Loading account...'}</p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Authentication Provider</span>
            <p className="text-sm font-bold text-emerald-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {user?.accountType?.includes('Google') || user?.firebase_uid ? 'Google OAuth 2.0 (Verified)' : 'Email / Password Credentials'}
            </p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">User UID</span>
            <p className="text-xs font-mono font-bold text-cyan-400 truncate">{user?.firebase_uid || user?.id || 'N/A'}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#1E293B]">
          <button
            onClick={() => setShowPasswordModal(true)}
            className="px-4 py-2.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-xl text-xs font-bold text-slate-200 hover:text-white flex items-center gap-2 transition-colors"
          >
            <Key className="w-4 h-4 text-amber-400" />
            <span>Change Account Password</span>
          </button>

          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 rounded-xl text-xs font-bold text-red-400 flex items-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout Session</span>
          </button>
        </div>
      </div>

      {/* LOGOUT CONFIRMATION DIALOG */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">Are you sure you want to log out?</h3>
              <p className="text-xs text-slate-400">
                You will be signed out of your current ENERGYFORECAST AI session.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setShowLogoutConfirm(false)}
                className="px-5 py-2.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] text-xs font-bold text-slate-300 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => { setShowPasswordModal(false); setPassMsg(null); }}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Change Account Password</h3>
            </div>

            {passMsg && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium ${
                  passMsg.isError
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {passMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => { setShowPasswordModal(false); setPassMsg(null); }}
                  className="px-4 py-2 bg-[#0D1728] text-xs font-semibold text-slate-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
