const DEFAULT_API_URL = 'https://13.49.51.63/api';

/**
 * Uses the configured API for Expo Go, simulators, and IPA builds.
 * Release builds call the API by IP over HTTPS, so a domain outage cannot block them.
 */
export function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;
}
