import { auth, getFirebaseIdToken } from '../firebase';
import { getStoredToken } from './authService';
import { getApiUrl } from '../utils/apiUrl';

export async function authenticatedFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers || {});
  
  let token: string | null = null;
  if (auth.currentUser) {
    try {
      token = await getFirebaseIdToken();
    } catch (_e) {
      // Fallback
    }
  }

  if (!token) {
    token = getStoredToken();
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(getApiUrl(url), {
    ...options,
    headers
  });
}
