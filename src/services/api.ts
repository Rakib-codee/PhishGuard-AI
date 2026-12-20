import axios from 'axios';
import type {
  AnalyticsResponse,
  BulkScanResponse,
  DashboardStats,
  HealthCheckResult,
  HealthResponse,
  ModelInfo,
  ModelMetrics,
  ScanListResponse,
  ScanResult,
} from '../types/api';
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

/* ---------- Scan API (Milestones 5-6) ---------- */

export class ApiError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function extractErrorMessage(error: unknown, fallback: string): ApiError {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    const message =
      typeof detail === 'string' && detail.trim()
        ? detail
        : error.response?.status === 503
          ? 'FastAPI backend is offline. Start uvicorn locally on port 8001.'
          : fallback;
    return new ApiError(message, error.response?.status);
  }
  return new ApiError(fallback);
}

export async function scanUrl(
  url: string,
  includeDomainIntel: boolean
): Promise<ScanResult> {
  try {
    const response = await apiClient.post<ScanResult>('/scan', {
      url,
      include_domain_intel: includeDomainIntel,
    });
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'The URL scan could not be completed.');
  }
}

export async function scanBulkUrls(
  urls: string[],
  includeDomainIntel: boolean
): Promise<BulkScanResponse> {
  try {
    const response = await apiClient.post<BulkScanResponse>(
      '/scan/bulk',
      { urls, include_domain_intel: includeDomainIntel },
      // A 50-URL batch (especially with domain intel) needs longer
      // than the default 10s single-request timeout.
      { timeout: 120000 }
    );
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'The bulk scan could not be completed.');
  }
}

export interface ScanHistoryQuery {
  search?: string;
  classification?: string;
  page?: number;
  pageSize?: number;
  sort?: 'asc' | 'desc';
}

export async function fetchScans(
  query: ScanHistoryQuery
): Promise<ScanListResponse> {
  try {
    const response = await apiClient.get<ScanListResponse>('/scans', {
      params: {
        search: query.search?.trim() || undefined,
        classification: query.classification || undefined,
        page: query.page ?? 1,
        page_size: query.pageSize ?? 10,
        sort: query.sort ?? 'desc',
      },
    });
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Scan history could not be loaded.');
  }
}

export async function fetchScanDetail(scanId: number): Promise<ScanResult> {
  try {
    const response = await apiClient.get<ScanResult>(`/scans/${scanId}`);
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Scan details could not be loaded.');
  }
}

export async function deleteScan(scanId: number): Promise<void> {
  try {
    await apiClient.delete(`/scans/${scanId}`);
  } catch (error) {
    throw extractErrorMessage(error, 'The scan record could not be deleted.');
  }
}

export function csvExportUrl(
  search?: string,
  classification?: string
): string {
  const params = new URLSearchParams();
  if (search?.trim()) params.set('search', search.trim());
  if (classification) params.set('classification', classification);
  const query = params.toString();
  return `${apiClient.defaults.baseURL ?? '/api'}/export/csv${
    query ? `?${query}` : ''
  }`;
}

export async function fetchAnalytics(): Promise<AnalyticsResponse> {
  try {
    const response = await apiClient.get<AnalyticsResponse>('/analytics');
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Analytics could not be loaded.');
  }
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  try {
    const response = await apiClient.get<DashboardStats>('/dashboard/stats');
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Dashboard statistics could not be loaded.');
  }
}

export async function fetchModelInfo(): Promise<ModelInfo> {
  try {
    const response = await apiClient.get<ModelInfo>('/model/info');
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Model information could not be loaded.');
  }
}

export async function fetchModelMetrics(): Promise<ModelMetrics> {
  try {
    const response = await apiClient.get<ModelMetrics>('/model/metrics');
    return response.data;
  } catch (error) {
    throw extractErrorMessage(error, 'Model metrics could not be loaded.');
  }
}
