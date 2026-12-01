import { useCallback, useEffect, useState } from 'react';
import { fetchHealthStatus } from '../services/api';
import type { HealthCheckResult } from '../types/api';

const INITIAL_STATE: HealthCheckResult = {
  connectionStatus: 'checking',
  data: null,
  errorMessage: null,
  latencyMs: null,
  checkedAt: null,
};

export function useBackendHealth() {
  const [health, setHealth] = useState<HealthCheckResult>(INITIAL_STATE);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const checkHealth = useCallback(async () => {
    setIsRefreshing(true);
    setHealth((prev) => ({
      ...prev,
      connectionStatus: prev.data ? prev.connectionStatus : 'checking',
    }));

    const result = await fetchHealthStatus();
    setHealth(result);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  return {
    health,
    isRefreshing,
    checkHealth,
  };
}
