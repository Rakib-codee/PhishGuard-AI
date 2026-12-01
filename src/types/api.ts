export type PageId =
  | 'dashboard'
  | 'scanner'
  | 'results'
  | 'history'
  | 'analytics'
  | 'model-info'
  | 'about';

export interface HealthResponse {
  status: 'healthy' | 'degraded';
  service: string;
  version: string;
  milestone: number;
  environment: string;
  database_status: string;
  ml_engine_status: string;
  timestamp: string;
}

export type HealthConnectionStatus =
  | 'checking'
  | 'connected'
  | 'unavailable'
  | 'degraded';

export interface HealthCheckResult {
  connectionStatus: HealthConnectionStatus;
  data: HealthResponse | null;
  errorMessage: string | null;
  latencyMs: number | null;
  checkedAt: string | null;
}

export interface MilestoneItem {
  week: number;
  title: string;
  summary: string;
  status: 'completed' | 'next' | 'planned';
}

export interface EnvironmentCapability {
  component: string;
  aiStudioStatus: string;
  localStatus: string;
  notes: string;
}
