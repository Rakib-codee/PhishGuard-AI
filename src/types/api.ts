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

/* ---------- Scan domain types (Milestones 5-6) ---------- */

export type RiskCategory = 'Low' | 'Medium' | 'High';
export type ScanClassification = 'legitimate' | 'suspicious' | 'phishing';
export type DomainIntelStatus =
  | 'completed'
  | 'unavailable'
  | 'blocked'
  | 'skipped';

export interface FeatureContribution {
  feature: string;
  value: number;
  importance: number;
  direction: 'raises_risk' | 'lowers_risk' | 'neutral';
  explanation: string;
}

export interface DomainIntelResult {
  status: DomainIntelStatus;
  hostname?: string | null;
  resolved_addresses?: string[];
  dns_mx_records?: number | null;
  tls_available?: boolean | null;
  tls_issuer?: string | null;
  tls_days_until_expiry?: number | null;
  tls_self_signed?: boolean | null;
  domain_age_days?: number | null;
  findings: string[];
  error?: string | null;
}

export interface ScanResult {
  id: number;
  url: string;
  domain: string;
  classification: ScanClassification;
  risk_score: number;
  risk_category: RiskCategory;
  phishing_probability: number;
  random_forest_probability: number;
  xgboost_probability: number;
  best_model: string;
  features: Record<string, number>;
  explanation: FeatureContribution[];
  guidance: string[];
  domain_intel: DomainIntelResult | null;
  created_at: string;
}

export interface BulkScanItemResult {
  url: string;
  success: boolean;
  scan: ScanResult | null;
  error: string | null;
}

export interface BulkScanResponse {
  total: number;
  succeeded: number;
  failed: number;
  results: BulkScanItemResult[];
}

export interface ScanListItem {
  id: number;
  url: string;
  domain: string;
  classification: ScanClassification;
  risk_score: number;
  risk_category: RiskCategory;
  created_at: string;
}

export interface ScanListResponse {
  total: number;
  page: number;
  page_size: number;
  items: ScanListItem[];
}

export interface DailyScanCount {
  date: string;
  total: number;
  phishing: number;
  suspicious: number;
  legitimate: number;
}

export interface AnalyticsResponse {
  total_scans: number;
  classification_counts: Record<string, number>;
  risk_category_counts: Record<string, number>;
  average_risk_score: number;
  daily_activity: DailyScanCount[];
  risk_distribution: { band: string; count: number }[];
}

export interface DashboardStats {
  total_scans: number;
  phishing_detected: number;
  suspicious_detected: number;
  legitimate_detected: number;
  average_risk_score: number;
  high_risk_share: number;
  recent_scans: ScanListItem[];
}

export interface ModelEvaluation {
  model: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  false_positive_rate: number;
  confusion_matrix: {
    true_negative: number;
    false_positive: number;
    false_negative: number;
    true_positive: number;
  };
}

export interface ModelInfo {
  ml_engine_status: string;
  best_model: string | null;
  models: Record<string, { artifact: string; algorithm: string }>;
  feature_count: number;
  feature_names: string[];
  trained_at: string | null;
  dataset: Record<string, number | string> | null;
}

export interface ModelMetrics {
  available: boolean;
  generated_at?: string | null;
  dataset?: Record<string, number | string> | null;
  evaluations: Record<string, ModelEvaluation>;
  top_feature_importances: Record<
    string,
    { feature: string; importance: number; percentage: number }[]
  >;
  best_model_by_roc_auc?: string | null;
}
