import { UserProfile } from '../types';
import { getApiUrl } from '../utils/apiUrl';

const AUTH_KEY = 'energyforecast_user_session';
const TOKEN_KEY = 'energyforecast_token';
const LOGOUT_KEY = 'energyforecast_is_logged_out';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveStoredToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function getStoredUser(): UserProfile | null {
  const saved = localStorage.getItem(AUTH_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch (e) {
    return null;
  }
}

export function saveUserSession(user: UserProfile) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

export function clearUserSession() {
  localStorage.removeItem(AUTH_KEY);
  clearStoredToken();
}

export function isAuthenticated(): boolean {
  if (localStorage.getItem(LOGOUT_KEY) === 'true') return false;
  return !!getStoredToken() || !!localStorage.getItem(AUTH_KEY);
}

export function setLoggedOutState(loggedOut: boolean) {
  if (loggedOut) {
    localStorage.setItem(LOGOUT_KEY, 'true');
    clearUserSession();
  } else {
    localStorage.removeItem(LOGOUT_KEY);
  }
}

export async function loginApi(email: string, password: string): Promise<{ user: UserProfile; token: string }> {
  const response = await fetch(getApiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || 'Invalid email or password.');
  }

  const data = await response.json();
  const token = data.token || data.access_token;
  if (token) saveStoredToken(token);

  const u = data.user || {};
  const userProfile: UserProfile = {
    name: u.name || (email.split('@')[0] ? email.split('@')[0].replace('.', ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'User'),
    email: u.email || email,
    accountType: u.accountType || 'Pro Residential',
    memberSince: u.memberSince || 'August 2026',
    meterId: u.meterId || 'EB-10042-MTR',
    location: u.location || 'Urban District, Zone 1'
  };

  saveUserSession(userProfile);
  setLoggedOutState(false);
  return { user: userProfile, token };
}

export async function registerApi(name: string, email: string, password: string): Promise<{ user: UserProfile; token: string }> {
  const response = await fetch(getApiUrl('/api/auth/register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.detail || 'Failed to register account.');
  }

  const data = await response.json();
  const token = data.token || data.access_token;
  if (token) saveStoredToken(token);

  const u = data.user || {};
  const userProfile: UserProfile = {
    name: u.name || name,
    email: u.email || email,
    accountType: u.accountType || 'Pro Residential',
    memberSince: u.memberSince || 'August 2026',
    meterId: u.meterId || 'EB-10042-MTR',
    location: u.location || 'Urban District, Zone 1'
  };

  saveUserSession(userProfile);
  setLoggedOutState(false);
  return { user: userProfile, token };
}

export async function getMeApi(): Promise<UserProfile | null> {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const response = await fetch(getApiUrl('/api/auth/me'), {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        setLoggedOutState(true);
      }
      return null;
    }

    const data = await response.json();
    const u = data.user || data;
    const userProfile: UserProfile = {
      name: u.name || 'User',
      email: u.email || '',
      accountType: u.accountType || 'Pro Residential',
      memberSince: u.memberSince || 'August 2026',
      meterId: u.meterId || 'EB-10042-MTR',
      location: u.location || 'Urban District, Zone 1'
    };
    saveUserSession(userProfile);
    return userProfile;
  } catch (_e) {
    return getStoredUser();
  }
}

export async function updateMeApi(payload: { name?: string; email?: string; monthly_budget?: number; currency?: string; notification_preferences?: any }): Promise<UserProfile> {
  const token = getStoredToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(getApiUrl('/api/auth/profile'), {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || errData.detail || 'Failed to update profile.');
  }

  const data = await response.json();
  const u = data.user || {};
  const existingUser = getStoredUser() || {
    name: 'User',
    email: '',
    accountType: 'Pro Residential',
    memberSince: 'August 2026',
    meterId: 'EB-10042-MTR',
    location: 'Urban District, Zone 1'
  };
  const updatedProfile: UserProfile = {
    ...existingUser,
    name: u.name || payload.name || existingUser.name,
    email: u.email || payload.email || existingUser.email
  };
  saveUserSession(updatedProfile);
  return updatedProfile;
}

export async function logoutApi(): Promise<void> {
  const token = getStoredToken();
  if (token) {
    fetch(getApiUrl('/api/auth/logout'), {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    }).catch(() => {});
  }
  setLoggedOutState(true);
}
