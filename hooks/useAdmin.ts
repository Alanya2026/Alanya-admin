import { useQuery } from '@tanstack/react-query';
import { fetchStats, fetchActivityFeed } from '@/lib/mock-data';

// `enabled` : faux pour un compte sans `stats.read` (gestionnaires, 22/12/2026),
// redirigé vers sa première page permise au lieu d'essuyer des 403.
export function useStats(from?: string, to?: string, enabled = true) {
  return useQuery({
    queryKey: ['admin-stats', from, to],
    queryFn: () => fetchStats(from, to),
    refetchInterval: 30_000,
    enabled,
  });
}

export function useActivityFeed(enabled = true) {
  return useQuery({
    queryKey: ['admin-activity'],
    queryFn: fetchActivityFeed,
    refetchInterval: 15_000,
    enabled,
  });
}
