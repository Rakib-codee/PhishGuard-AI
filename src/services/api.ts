import axios from 'axios';
import type { HealthCheckResult, HealthResponse } from '../types/api';
import {
  buildHealthErrorResult,
  normalizeHealthResponse,
  resolveApiBaseUrl,
} from '../utils/healthStatus';

const baseURL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const apiClient = axios.create({
  baseURL,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
  },
});

export async function fetchHealthStatus(): Promise<HealthCheckResult> {
  const startedAt = performance.now();
  const checkedAt = new Date().toISOString();

  try {
    const response = await apiClient.get<HealthResponse>('/health');
    const latencyMs = Math.round(performance.now() - startedAt);
    return normalizeHealthResponse(response.data, latencyMs, checkedAt);
  } catch (error) {
    const latencyMs = Math.round(performance.now() - startedAt);
    if (axios.isAxiosError(error)) {
      const detail =
        typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : undefined;
      return buildHealthErrorResult(
        detail,
        error.response?.status,
        latencyMs,
        checkedAt
      );
    }
    return buildHealthErrorResult(undefined, undefined, latencyMs, checkedAt);
  }
}
