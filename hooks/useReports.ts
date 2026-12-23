import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchReportActions, fetchReports, postReportAction, type ReportsParams } from '@/lib/mock-data';
import { deleteReportSafebox, fetchReportSafebox, revokeReportSafebox, type ReportsScope } from '@/lib/api/reports';

/**
 * File de modération.
 *
 * Rafraîchie plus souvent que le reste du panneau : c'est le seul écran où
 * l'inaction a un coût pour quelqu'un d'autre.
 *
 * `keepPreviousData` parce que la recherche part à chaque frappe : sans lui, la
 * file clignoterait entre le squelette et les résultats à chaque caractère.
 */
export function useReports(params: ReportsParams = {}, scope: ReportsScope = 'all') {
  return useQuery({
    queryKey: ['admin-reports', params, scope],
    queryFn: () => fetchReports(params, scope),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

/**
 * La tête de la file ouverte, servie au dashboard.
 *
 * Même famille de clé que la file complète : une décision prise sur l'écran
 * dédié invalide le widget, et l'inverse. Le serveur renvoie aussi `open`,
 * le décompte total — plus fiable que `items.length`, plafonné au `limit`.
 */
export function useOpenReports(limit = 4, enabled = true, scope: ReportsScope = 'all') {
  return useQuery({
    queryKey: ['admin-reports', { state: 'open', page: 1, limit }, scope],
    queryFn: () => fetchReports({ state: 'open', page: 1, limit }, scope),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    // Le badge du menu ne doit pas interroger la file pour un compte qui n'a
    // pas `reports.read` : la requête répondrait 403 à chaque page.
    enabled,
  });
}

export function useReportActions(id: number | null, scope: ReportsScope = 'all') {
  return useQuery({
    queryKey: ['admin-report-actions', id, scope],
    queryFn: () => fetchReportActions(id as number, scope),
    enabled: id != null,
  });
}

export function useHandleReport(scope: ReportsScope = 'all') {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, note }: { id: number; action: string; note?: string }) =>
      postReportAction(id, action, note, scope),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      qc.invalidateQueries({ queryKey: ['admin-report-actions', id] });
      // Une décision de modération est aussi une action d'administration : elle
      // apparaît dans le journal, qui doit se rafraîchir avec.
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
    },
  });
}

/** Le fichier du coffre d'un signalement de type 11 (aperçu compris). */
export function useReportSafebox(id: number | null) {
  return useQuery({
    queryKey: ['admin-report-safebox', id],
    queryFn: () => fetchReportSafebox(id as number),
    enabled: id != null,
    retry: false,
  });
}

function useSafeboxDecision<T>(fn: (v: { id: number; note?: string }) => Promise<T>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_d, { id }) => {
      qc.invalidateQueries({ queryKey: ['admin-report-safebox', id] });
      qc.invalidateQueries({ queryKey: ['admin-reports'] });
      qc.invalidateQueries({ queryKey: ['admin-report-actions', id] });
      qc.invalidateQueries({ queryKey: ['admin-audit'] });
      qc.invalidateQueries({ queryKey: ['admin-safebox'] });
    },
  });
}

export const useRevokeReportSafebox = () => useSafeboxDecision(({ id, note }) => revokeReportSafebox(id, note));
export const useDeleteReportSafebox = () => useSafeboxDecision(({ id, note }) => deleteReportSafebox(id, note));
