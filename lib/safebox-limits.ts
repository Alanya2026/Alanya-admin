/**
 * Limites de téléchargement du coffre-fort (21/12/2026), pour l'admin :
 * exemples calculés sous les réglages, et lecture d'une consommation face à
 * sa limite. Fonctions pures, testées dans safebox-limits.test.ts.
 */

const Gio = 1024 ** 3;

/** « 0 o », « 350 Mo », « 2,4 Go » : comme l'application (1 Go = 1 024³ octets). */
export function octets(v: number): string {
  if (!v || v < 0) return "0 o";
  const u = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(v) / Math.log(1024)));
  const x = v / 1024 ** i;
  const texte = i === 0 || x >= 100 ? String(Math.round(x)) : String(Math.round(x * 10) / 10);
  return `${texte.replace(".", ",")} ${u[i]}`;
}

/** « 3 Go » pour un nombre entier de Go, sinon comme `octets`. */
const go = (v: number) => (v % Gio === 0 ? `${v / Gio} Go` : octets(v));

/** Espace d'exemple d'un coffre Alanya Plus, quand l'admin n'en connaît pas d'autre. */
export const PLUS_EXEMPLE_BYTES = 25 * Gio;

/**
 * L'exemple sous un facteur « × espace » : « 1 Go offert → 3 Go par mois ·
 * 25 Go (Plus) → 75 Go ». `facteur` est le texte saisi ; null s'il n'est pas
 * un entier.
 */
export function exempleFacteur(
  facteurTexte: string,
  baseQuotaBytes: number,
  periode: "jour" | "mois",
  plusBytes: number = PLUS_EXEMPLE_BYTES,
): string | null {
  const t = facteurTexte.trim();
  if (!/^\d+$/.test(t)) return null;
  const f = Number(t);
  if (f === 0) return "Sans limite.";
  const par = periode === "jour" ? "par jour" : "par mois";
  const gratuit = `${go(baseQuotaBytes)} offert → ${go(f * baseQuotaBytes)} ${par}`;
  if (plusBytes <= baseQuotaBytes) return `${gratuit}.`;
  return `${gratuit} · ${go(plusBytes)} avec Plus → ${go(f * plusBytes)}.`;
}

/** Part utilisée, de 0 à 100 (arrondie, peut dépasser 100) ; null sans limite. */
export function pourcentage(usedBytes: number, limitBytes: number | null): number | null {
  if (limitBytes == null || limitBytes <= 0) return null;
  return Math.round((usedBytes / limitBytes) * 100);
}

/** Comme les alertes du serveur : « ok » sous 80 %, « alerte » dès 80 %, « atteint » à 100 %. */
export function niveau(usedBytes: number, limitBytes: number | null): "ok" | "alerte" | "atteint" {
  if (limitBytes == null || limitBytes <= 0) return "ok";
  // Même calcul que le serveur (egress.js, alertLevel) : sans division.
  if (usedBytes >= limitBytes) return "atteint";
  if (usedBytes * 5 >= limitBytes * 4) return "alerte";
  return "ok";
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** « décembre 2026 » pour « 2026-12 » ; le texte tel quel sinon. */
export function nomDuMois(period: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(period);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return period;
  return `${MOIS[Number(m[2]) - 1]} ${m[1]}`;
}

/** L'état du code PIN d'un inscrit, en mots simples, pour sa fiche. */
export function etatDuPin(
  pin: { enabled: boolean; lockedUntil: string | null; emailOnly: boolean; failedCount: number } | null | undefined,
  maintenant: Date = new Date(),
): string | null {
  if (pin == null) return null;
  if (!pin.enabled) return "Désactivé";
  if (pin.emailOnly) return "Bloqué : trop d'essais, déblocage par e-mail seulement";
  if (pin.lockedUntil && new Date(pin.lockedUntil) > maintenant) {
    const heure = new Date(pin.lockedUntil).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" });
    return `Activé · en attente jusqu'à ${heure} (trop d'essais)`;
  }
  if (pin.failedCount > 0) return `Activé · ${pin.failedCount} essai(s) raté(s)`;
  return "Activé";
}

/** « 22 déc. 2026, 10:05 », heure de Douala. */
export function dateDouala(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Douala" });
}

/** Le retrait du code PIN est-il déjà possible (24 h après la demande) ? */
export function aideDisponible(help: { availableAt: string } | null | undefined, maintenant: Date = new Date()): boolean {
  return Boolean(help) && new Date(help!.availableAt) <= maintenant;
}
