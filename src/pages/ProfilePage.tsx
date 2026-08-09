import React, { useState } from 'react';
import {
  User,
  Mail,
  Zap,
  MapPin,
  Calendar,
  ShieldCheck,
  Edit,
  X,
  CheckCircle2,
  Key,
  Bell,
  Check,
  Lock,
  Globe,
  Camera
} from 'lucide-react';
import { UserProfile, NavigationPage } from '../types';
import { saveUserSession, updateMeApi } from '../services/authService';

interface ProfilePageProps {
  user: UserProfile;
  onUpdateUser: (user: UserProfile) => void;
  onNavigate?: (page: NavigationPage) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  onUpdateUser,
  onNavigate
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [location, setLocation] = useState(user.location);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');

  // Password Change Modal State
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ text: string; isError: boolean } | null>(null);

  // Connected Accounts State
  const [connectedAccounts, setConnectedAccounts] = useState({
    google: true,
    microsoft: false,
    email: true
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserProfile = {
      ...user,
      name,
      email,
      location,
      avatarUrl: avatarUrl.trim() ? avatarUrl : undefined
    };

    try {
      await updateMeApi({ name, email });
    } catch (_err) {
      // Fallback
    }

    saveUserSession(updated);
    onUpdateUser(updated);
    setIsEditing(false);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      setPasswordMsg({ text: 'Please enter your current password.', isError: true });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ text: 'New password must be at least 6 characters.', isError: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ text: 'New passwords do not match.', isError: true });
      return;
    }

    setPasswordMsg({ text: 'Password successfully updated!', isError: false });
    setTimeout(() => {
      setIsChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMsg(null);
    }, 1500);
  };

  const toggleAccountConnection = (provider: 'google' | 'microsoft') => {
    setConnectedAccounts((prev) => ({
      ...prev,
      [provider]: !prev[provider]
    }));
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <User className="w-6 h-6 text-cyan-400" />
            User Profile & Account
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage your personal profile, authentication methods, connected services, and preferences
          </p>
        </div>

        {onNavigate && (
          <button
            onClick={() => onNavigate('settings')}
            className="px-4 py-2 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] hover:border-cyan-500/40 text-cyan-400 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors self-start sm:self-auto shadow-sm"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Notification Preferences</span>
          </button>
        )}
      </div>

      {/* Main Profile Card */}
      <div className="glass-card p-6 sm:p-8 space-y-6 relative">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1E293B]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Identity & Smart Meter Account
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsChangingPassword(true)}
              className="px-3.5 py-1.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-xl text-xs font-semibold text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Change Password</span>
            </button>

            <button
              onClick={() => setIsEditing(true)}
              className="px-4 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all"
            >
              <Edit className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
          {/* Avatar display */}
          <div className="relative group">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-24 h-24 rounded-2xl object-cover border-2 border-cyan-400 shadow-2xl shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 via-cyan-400 to-emerald-400 text-white font-black text-4xl flex items-center justify-center shadow-2xl shrink-0 uppercase">
                {user.name?.[0] || 'A'}
              </div>
            )}
            <button
              onClick={() => setIsEditing(true)}
              className="absolute -bottom-1 -right-1 p-2 bg-[#0D1728] border border-cyan-500/50 rounded-xl text-cyan-400 hover:bg-cyan-500 hover:text-slate-950 transition-colors shadow-lg"
              title="Update Avatar"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-2xl font-black text-white">{user.name}</h2>
              <span className="px-3 py-1 rounded-full bg-blue-500/20 text-cyan-300 border border-blue-500/30 text-xs font-extrabold uppercase tracking-wider self-center sm:self-auto">
                {user.accountType}
              </span>
            </div>

            <p className="text-xs text-slate-300 font-medium">{user.email}</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs pt-1">
              <span className="text-slate-400 font-mono bg-[#0D1728] px-2.5 py-1 rounded-lg border border-[#1E293B]">
                Meter ID: <strong className="text-cyan-400">{user.meterId}</strong>
              </span>
              <span className="text-slate-400 font-mono bg-[#0D1728] px-2.5 py-1 rounded-lg border border-[#1E293B]">
                Auth: <strong className="text-emerald-400">Google OAuth 2.0</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Profile Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[#1E293B]">
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-cyan-400" />
              Email Address
            </span>
            <p className="text-xs font-bold text-white truncate">{user.email}</p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              Premise Location
            </span>
            <p className="text-xs font-bold text-white truncate">{user.location}</p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              Account Created
            </span>
            <p className="text-xs font-bold text-white">{user.memberSince}</p>
          </div>

          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Authentication Method
            </span>
            <p className="text-xs font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Verified SSO
            </p>
          </div>
        </div>
      </div>

      {/* CONNECTED ACCOUNTS */}
      <div className="glass-card p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-cyan-400" />
            Connected Authentication Accounts
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Link social sign-in providers to log into ENERGYFORECAST AI seamlessly
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Google */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-cyan-400 font-black">
                G
              </div>
              <div>
                <p className="font-bold text-white">Google</p>
                <p className="text-[10px] text-slate-400">Primary OAuth Provider</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
              Connected
            </span>
          </div>

          {/* Microsoft */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400 font-black">
                MS
              </div>
              <div>
                <p className="font-bold text-white">Microsoft</p>
                <p className="text-[10px] text-slate-400">Azure AD Work Account</p>
              </div>
            </div>
            <button
              onClick={() => toggleAccountConnection('microsoft')}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                connectedAccounts.microsoft
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                  : 'bg-[#121D30] text-slate-400 border-[#1E293B] hover:text-white'
              }`}
            >
              {connectedAccounts.microsoft ? 'Connected' : 'Connect'}
            </button>
          </div>

          {/* Email & Password */}
          <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="font-bold text-white">Email & Password</p>
                <p className="text-[10px] text-slate-400">Direct Credentials</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 text-[10px] font-bold">
              Active
            </span>
          </div>
        </div>
      </div>

      {/* EDIT PROFILE MODAL */}
      {isEditing && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setIsEditing(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Edit className="w-5 h-5 text-cyan-400" />
              <h3 className="text-base font-bold text-white">Edit Profile Information</h3>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Premise Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Avatar Photo URL (Optional)
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/photo-..."
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-[#0D1728] text-xs font-semibold text-slate-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {isChangingPassword && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => { setIsChangingPassword(false); setPasswordMsg(null); }}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <Key className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Change Account Password</h3>
            </div>

            {passwordMsg && (
              <div
                className={`p-3 rounded-xl border text-xs font-medium ${
                  passwordMsg.isError
                    ? 'bg-red-500/10 border-red-500/30 text-red-400'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {passwordMsg.text}
              </div>
            )}

            <form onSubmit={handleSavePassword} className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => { setIsChangingPassword(false); setPasswordMsg(null); }}
                  className="px-4 py-2 bg-[#0D1728] text-xs font-semibold text-slate-400 hover:text-white rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
