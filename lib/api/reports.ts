import { api } from '@/lib/api';

/* ── File de modération ─────────────────────────────────────────────────── */

type Wire<T> = { [K in keyof T]?: unknown };

function toContext(raw: unknown): import('@/types').ReportContextMessage[] | null {
  let liste = raw;
  if (typeof liste === 'string') {
    try {
      liste = JSON.parse(liste);
    } catch {
      return null;
    }
  }
  if (!Array.isArray(liste) || liste.length === 0) return null;
  const out = liste
    .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
    .map((m) => ({
      // `senderID` et non `senderId` : la clé est celle que le serveur écrit
      // dans la colonne JSON, et `transformResponse` ne descend pas dans les
      // valeurs JSON pour les passer en camelCase.
      senderID: m.senderID != null ? Number(m.senderID) : null,
      sendAt: m.sendAt != null ? String(m.sendAt) : null,
      text: String(m.text ?? ''),
    }))
    .filter((m) => m.text !== '');
  return out.length > 0 ? out : null;
}

function toReport(row: Wire<import('@/types').Report>): import('@/types').Report {
  // camelCase déjà appliqué par `transformResponse` — cf. toAuditEntry.
  return {
    id: Number(row.id),
    targetType: (row.targetType as 'message' | 'user') ?? 'user',
    targetMsgId: row.targetMsgId != null ? Number(row.targetMsgId) : null,
    targetUserId: row.targetUserId != null ? Number(row.targetUserId) : null,
    reason: String(row.reason ?? ''),
    note: (row.note as string) ?? null,
    state: (row.state as import('@/types').ReportState) ?? 'open',
    createdAt: String(row.createdAt ?? ''),
    reporterId: row.reporterId != null ? Number(row.reporterId) : null,
    reporterNom: (row.reporterNom as string) ?? null,
    targetNom: (row.targetNom as string) ?? null,
    targetExclus: Boolean(row.targetExclus),
    msgSenderId: row.msgSenderId != null ? Number(row.msgSenderId) : null,
    msgSenderNom: (row.msgSenderNom as string) ?? null,
    msgType: row.msgType != null ? Number(row.msgType) : null,
    msgContent: (row.msgContent as string) ?? null,
    msgContentFromReporter: Boolean(row.msgContentFromReporter),
    msgWasEncrypted: Boolean(row.msgWasEncrypted),
    // `context_excerpt` est une colonne JSON : mysql2 la rend déjà décodée,
    // mais une chaîne arrive encore des lignes écrites avant. On accepte les
    // deux plutôt que de perdre le contexte sur un détail de driver.
    msgContext: toContext(row.msgContext),
    msgDeleted: Boolean(row.msgDeleted),
    msgSentAt: (row.msgSentAt as string) ?? null,
    actions: Number(row.actions ?? 0),
  };
}

/**
 * `all` : toute la file (reports.read). `safebox` : seulement les fichiers du
 * coffre (safebox.reports, gestionnaire du coffre-fort, 22/12/2026), servis
 * par /admin/safebox/reports.
 */
export type ReportsScope = 'all' | 'safebox';

const base = (scope: ReportsScope) => (scope === 'safebox' ? '/admin/safebox/reports' : '/admin/reports');

export interface ReportsParams {
  state?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export async function fetchReports(
  params: ReportsParams = {},
  scope: ReportsScope = 'all',
): Promise<import('@/types').ReportsResponse> {
  const res = await api.get(base(scope), {
    params: {
      state: params.state || undefined,
      search: params.search?.trim() || undefined,
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    },
  });

  // Un serveur d'avant la pagination répond par un tableau nu. L'accepter
  // évite que l'écran s'affiche vide si le panneau est déployé avant le
  // backend — l'ordre de déploiement cesse d'être une condition.
  if (Array.isArray(res.data)) {
    const items = res.data.map(toReport);
    return {
      items,
      total: items.length,
      open: items.filter((r) => r.state === 'open').length,
      page: 1,
      limit: items.length || 20,
    };
  }

  const items = (Array.isArray(res.data?.items) ? res.data.items : []).map(toReport);
  return {
    items,
    total: Number(res.data?.total ?? items.length),
    open: Number(res.data?.open ?? 0),
    page: Number(res.data?.page ?? 1),
    limit: Number(res.data?.limit ?? 20),
  };
}

export async function fetchReportActions(
  id: number,
  scope: ReportsScope = 'all',
): Promise<import('@/types').ReportAction[]> {
  const res = await api.get(`${base(scope)}/${id}/actions`);
  return (Array.isArray(res.data) ? res.data : []).map((row: Wire<import('@/types').ReportAction>) => ({
    id: Number(row.id),
    action: String(row.action ?? ''),
    note: (row.note as string) ?? null,
    createdAt: String(row.createdAt ?? ''),
    adminId: row.adminId != null ? Number(row.adminId) : null,
    adminNom: (row.adminNom as string) ?? null,
  }));
}

export async function postReportAction(
  id: number,
  action: string,
  note?: string,
  scope: ReportsScope = 'all',
): Promise<void> {
  await api.post(`${base(scope)}/${id}/actions`, { action, note });
}

/** Le fichier du coffre d'un signalement (message de type 11) : état, étendue, aperçu. */
export async function fetchReportSafebox(id: number): Promise<import('@/types').ReportSafebox> {
  const res = await api.get(`/admin/reports/${id}/safebox`);
  return res.data as import('@/types').ReportSafebox;
}

/** Retire tous les partages du fichier signalé. La décision est tracée au signalement. */
export async function revokeReportSafebox(id: number, note?: string): Promise<{ revoked: number }> {
  const res = await api.post(`/admin/reports/${id}/safebox/revoke`, { note });
  return res.data as { revoked: number };
}

/** Supprime le fichier signalé partout, copies enregistrées comprises. Super-admin. */
export async function deleteReportSafebox(
  id: number,
  note?: string,
): Promise<{ revoked: number; files: number; vaults: number; megaDeleted: boolean }> {
  const res = await api.post(`/admin/reports/${id}/safebox/delete`, { note });
  return res.data as { revoked: number; files: number; vaults: number; megaDeleted: boolean };
}
