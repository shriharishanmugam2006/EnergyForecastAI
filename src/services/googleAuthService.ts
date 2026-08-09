/**
 * Google Authentication Service utilizing Google Identity Services (GIS)
 */

import { UserProfile } from '../types';
import { saveUserSession, setLoggedOutState } from './authService';

const GOOGLE_CLIENT_ID_KEY = 'energy_vite_google_client_id';

export function getGoogleClientId(): string {
  // Check localStorage first, then environment variable
  const stored = localStorage.getItem(GOOGLE_CLIENT_ID_KEY);
  if (stored && stored.trim().length > 0) {
    return stored.trim();
  }
  const envVal = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID;
  if (envVal && typeof envVal === 'string' && envVal.trim().length > 0) {
    return envVal.trim();
  }
  return '';
}

export function setGoogleClientId(clientId: string): void {
  localStorage.setItem(GOOGLE_CLIENT_ID_KEY, clientId.trim());
}

/**
 * Decode JWT token returned by Google One Tap / GIS
 */
export function parseGoogleJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (err) {
    console.error('Failed to parse Google JWT:', err);
    return null;
  }
}

/**
 * Dynamically loads the Google Identity Services script
 */
export function loadGoogleGsiScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && (window as any).google?.accounts?.id) {
      resolve(true);
      return;
    }

    const existingScript = document.getElementById('google-gsi-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(true));
      existingScript.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.id = 'google-gsi-script';
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

/**
 * Build a UserProfile from Google JWT payload
 */
export function buildUserProfileFromGoogle(payload: any): UserProfile {
  const name = payload?.name || payload?.given_name || 'Google User';
  const email = payload?.email || 'user@gmail.com';
  const picture = payload?.picture || '';

  return {
    name,
    email,
    avatarUrl: picture,
    accountType: 'Google Account',
    memberSince: 'August 2026',
    meterId: 'EB-' + Math.floor(10000 + Math.random() * 90000) + '-GGL',
    location: 'Verified Google Premise'
  };
}

/**
 * Perform login using Google token/payload
 */
export function loginWithGooglePayload(payload: any): UserProfile {
  const user = buildUserProfileFromGoogle(payload);
  setLoggedOutState(false);
  saveUserSession(user);
  return user;
}
