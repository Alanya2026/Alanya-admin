import { SafeboxAdmin, SafeboxSettingsPayload, UserSafebox } from '@/types';
import { api } from '@/lib/api';

/** Volume stocké, coffres, plus gros consommateurs, partages et réglages. */
export async function fetchSafeboxAdmin(): Promise<SafeboxAdmin> {
  const res = await api.get('/admin/safebox');
  return res.data as SafeboxAdmin;
}

/** Super-admin. Rend la page complète, réglages à jour. */
export async function updateSafeboxSettings(payload: SafeboxSettingsPayload): Promise<SafeboxAdmin> {
  const res = await api.put('/admin/safebox/settings', payload);
  return res.data as SafeboxAdmin;
}

/** Le coffre d'un inscrit : espace, téléchargements du jour et du mois. */
export async function fetchUserSafebox(userId: number): Promise<UserSafebox> {
  const res = await api.get(`/admin/users/${userId}/safebox`);
  return res.data as UserSafebox;
}

/** Super-admin : l'espace du coffre d'un compte admin (null : règle commune). */
export async function setUserSafeboxSpace(userId: number, bytes: number | null): Promise<UserSafebox> {
  const res = await api.put(`/admin/users/${userId}/safebox/space`, { bytes });
  return res.data as UserSafebox;
}

/** Super-admin : retirer le code PIN d'un inscrit qui n'a plus accès à son e-mail. */
export async function deleteUserSafeboxPin(userId: number): Promise<void> {
  await api.delete(`/admin/users/${userId}/safebox/pin`);
}
