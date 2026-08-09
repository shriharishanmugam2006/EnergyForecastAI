/**
 * ENERGYFORECAST AI - AI-Powered Smart Energy Management Platform
 */

import React, { useState, useEffect } from 'react';
import { NavigationPage, UserProfile } from './types';
import { getStoredUser, isAuthenticated, setLoggedOutState, getMeApi, logoutApi } from './services/authService';
import { getDailyEnergyRecord, getISODateStr } from './services/energyDataService';
import { calculateBudgetSummary } from './services/budgetBillingService';
import {
  generateSystemAlerts,
  getUnreadAlertCount
} from './services/alertService';

import { AuthPage } from './components/auth/AuthPage';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { ForecastPage } from './pages/ForecastPage';
import { AppliancesPage } from './pages/AppliancesPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AIInsightsPage } from './pages/AIInsightsPage';
import { BudgetBillsPage } from './pages/BudgetBillsPage';
import { AlertsPage } from './pages/AlertsPage';
import { EBOfficesPage } from './pages/EBOfficesPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { HelpSupportPage } from './pages/HelpSupportPage';

import { signOutFirebase, onAuthStateChangedListener } from './firebase';
import { SplashScreen } from '@capacitor/splash-screen';

export default function App() {
  // Hide native splash screen as soon as React mounts
  useEffect(() => {
    SplashScreen.hide().catch(() => {});
  }, []);
  // Auth state
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authed, setAuthed] = useState<boolean>(isAuthenticated());
  const [user, setUser] = useState<UserProfile | null>(getStoredUser());

  // Navigation state
  const [activePage, setActivePage] = useState<NavigationPage>('dashboard');

  // Date selection state (Defaults to today)
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return getISODateStr(new Date());
  });

  // Daily energy record derived from selected date string
  const dailyRecord = getDailyEnergyRecord(selectedDateStr);

  // Check backend session validity & sync Firebase Auth state on mount
  useEffect(() => {
    const unsubscribe = onAuthStateChangedListener(async (firebaseUser) => {
      if (firebaseUser) {
        const idToken = await firebaseUser.getIdToken();
        const profile: UserProfile = {
          id: firebaseUser.uid,
          firebase_uid: firebaseUser.uid,
          name: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Google User'),
          email: firebaseUser.email || '',
          avatarUrl: firebaseUser.photoURL || undefined,
          accountType: 'Google Account',
          memberSince: 'August 2026',
          meterId: `EB-${firebaseUser.uid.substring(0, 5).toUpperCase()}-MTR`,
          location: 'Urban District, Zone 1'
        };
        setUser(profile);
        setAuthed(true);
        setAuthLoading(false);
      } else {
        const stored = getStoredUser();
        if (stored) {
          setUser(stored);
          setAuthed(true);
        } else {
          setUser(null);
          setAuthed(false);
        }
        setAuthLoading(false);
      }
    });

    getMeApi().then((remoteUser) => {
      if (remoteUser && !user) {
        setUser(remoteUser);
        setAuthed(true);
      }
    }).catch(() => {});

    return () => unsubscribe();
  }, []);

  // Generate data-driven system alerts dynamically
  useEffect(() => {
    const budgetSummary = calculateBudgetSummary(dailyRecord);
    generateSystemAlerts(dailyRecord, budgetSummary);
  }, [selectedDateStr]);

  // Unread alerts count
  const [unreadAlertCount, setUnreadAlertCount] = useState<number>(() => {
    return getUnreadAlertCount();
  });

  // Keep unread alert count updated whenever page changes
  useEffect(() => {
    setUnreadAlertCount(getUnreadAlertCount());
  }, [activePage, selectedDateStr]);

  // Sidebar states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Scroll to top on page navigation
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activePage]);

  const handleLoginSuccess = (loggedInUser: UserProfile) => {
    setUser(loggedInUser);
    setAuthed(true);
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    signOutFirebase().catch(() => {});
    logoutApi();
    setUser(null);
    setAuthed(false);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#08111F] text-white flex flex-col items-center justify-center p-4">
        <div className="flex items-center gap-3 p-4 bg-[#121D30] border border-[#1E293B] rounded-2xl shadow-xl">
          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-bold text-slate-200">Loading account...</span>
        </div>
      </div>
    );
  }

  if (!authed || !user) {
    return <AuthPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-[#08111F] text-white flex flex-col font-sans">
      {/* Navbar Header */}
      <Navbar
        user={user}
        activePage={activePage}
        onNavigate={setActivePage}
        selectedDateStr={selectedDateStr}
        onDateChange={setSelectedDateStr}
        unreadAlertCount={unreadAlertCount}
        onToggleMobileSidebar={() => setMobileSidebarOpen(!mobileSidebarOpen)}
        onLogout={handleLogout}
      />

      {/* Body Layout: Sidebar + Main Workspace */}
      <div className="flex flex-1 relative">
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          unreadAlertCount={unreadAlertCount}
          onLogout={handleLogout}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          {activePage === 'dashboard' && (
            <DashboardPage
              data={dailyRecord}
              userName={user.name.split(' ')[0]}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'forecast' && (
            <ForecastPage data={dailyRecord} onNavigate={setActivePage} />
          )}

          {activePage === 'appliances' && (
            <AppliancesPage dateStr={selectedDateStr} />
          )}

          {activePage === 'analytics' && (
            <AnalyticsPage data={dailyRecord} />
          )}

          {activePage === 'ai-insights' && (
            <AIInsightsPage data={dailyRecord} />
          )}

          {activePage === 'budget' && (
            <BudgetBillsPage data={dailyRecord} />
          )}

          {activePage === 'alerts' && (
            <AlertsPage
              onNotificationCountChange={setUnreadAlertCount}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'eb-offices' && (
            <EBOfficesPage />
          )}

          {activePage === 'profile' && (
            <ProfilePage user={user} onUpdateUser={setUser} onNavigate={setActivePage} />
          )}

          {activePage === 'settings' && (
            <SettingsPage user={user} onLogout={handleLogout} />
          )}

          {activePage === 'help' && (
            <HelpSupportPage user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
