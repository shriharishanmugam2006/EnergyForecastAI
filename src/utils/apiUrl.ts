export function getApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  
  // Detect Capacitor Native Android / Mobile Environment
  const isCapacitor =
    typeof window !== 'undefined' &&
    (window as any).Capacitor &&
    typeof (window as any).Capacitor.isNativePlatform === 'function' &&
    (window as any).Capacitor.isNativePlatform();

  if (isCapacitor) {
    const backendUrl = (import.meta as any).env?.VITE_BACKEND_URL || 'https://ais-dev-jbfm2b7jqkuma4yjehipv5-825077150033.asia-east1.run.app';
    return `${backendUrl.replace(/\/$/, '')}${cleanEndpoint}`;
  }

  return cleanEndpoint;
}
