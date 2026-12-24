"use client";

/**
 * Coffre-fort.
 *
 * Deux volumes à ne pas confondre. « Compté » est ce que les inscrits voient
 * dans leur espace : un fichier enregistré par trois destinataires y compte
 * trois fois. « Chez MEGA » est ce qui est réellement stocké, chaque fichier
 * une fois — c'est celui-là qui est facturé.
 *
 * L'espace accordé par Alanya Plus ne se règle pas ici mais sur chaque plan
 * (page Abonnement) : il se vend avec l'abonnement.
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Cloud, FileText, FileWarning, Film, HardDrive, Images, Loader2, Music, RefreshCw,
  Share2, ShieldAlert, Trash2, Upload, Vault,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatCardGridSkeleton } from "@/components/skeletons";
import { useToast } from "@/components/ui/toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useSafeboxAdmin, useUpdateSafeboxSettings } from "@/hooks/useSafebox";
import { cn } from "@/lib/utils";
import { aideDisponible, dateDouala, exempleFacteur, nomDuMois } from "@/lib/safebox-limits";
import type {
  SafeboxAdmin, SafeboxAdminSettings, SafeboxEgressMonth, SafeboxFamily, SafeboxPinHelpRequest, SafeboxSettingsPayload,
  SafeboxStorageMode,
} from "@/types";

const Mio = 1024 ** 2;
const Gio = 1024 ** 3;

const n = (v: number) => v.toLocaleString("fr-FR");

const octets = (v: number) => {
  if (!v) return "0 o";
  const u = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(v) / Math.log(1024)));
  return `${(v / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`;
};

const dateLongue = (s: string | null) =>
  s ? new Date(s).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "jamais";

const FAMILLES: Array<{ cle: SafeboxFamily; libelle: string; icon: typeof Images; couleur: string }> = [
  { cle: "photos", libelle: "Photos", icon: Images, couleur: "#ec4899" },
  { cle: "videos", libelle: "Vidéos", icon: Film, couleur: "#6366f1" },
  { cle: "audios", libelle: "Audios", icon: Music, couleur: "#f59e0b" },
  { cle: "documents", libelle: "Documents", icon: FileText, couleur: "#10b981" },
];

const serverError = (e: unknown) =>
  (e as { response?: { data?: { error?: string; message?: string } } })?.response?.data?.message
  || (e as { response?: { data?: { error?: string } } })?.response?.data?.error
  || (e instanceof Error ? e.message : undefined);

// ── Réglages ────────────────────────────────────────────────────────────────

interface Brouillon {
  baseGo: string;
  maxFichierMo: string;
  maxFichierPlusMo: string;
  profondeur: string;
  dossiers: string;
  sortieFacteur: string;
  sortiePlancherGo: string;
  sortieExpediteurGo: string;
  sortieExpediteurPlusGo: string;
  sortieCompte: string;
  /** Migration 123 ; vide si le serveur ne connaît pas encore ce réglage. */
  sortieMois: string;
  /** Migration 132 : sa propre musique offerte par mois, en Mo ; vide si inconnue du serveur. */
  musiqueMo: string;
  parPartage: string;
  extensions: Record<SafeboxFamily, string>;
}

const enGo = (v: number) => String(Math.round((v / Gio) * 100) / 100);

const depuisReglages = (s: SafeboxAdminSettings): Brouillon => ({
  baseGo: String(Math.round((s.baseQuotaBytes / Gio) * 100) / 100),
  maxFichierMo: String(Math.round(s.maxFileBytes / Mio)),
  maxFichierPlusMo: String(Math.round(s.maxFileBytesPlus / Mio)),
  profondeur: String(s.maxDepth),
  dossiers: String(s.maxFolders),
  sortieFacteur: String(s.egressFileFactor ?? 0),
  sortiePlancherGo: enGo(s.egressFileFloorBytes ?? 0),
  sortieExpediteurGo: enGo(s.egressSenderDailyBytes ?? 0),
  sortieExpediteurPlusGo: enGo(s.egressSenderDailyBytesPlus ?? 0),
  sortieCompte: String(s.egressPersonalQuotaFactor ?? 0),
  sortieMois: s.egressMonthlyFactor == null ? "" : String(s.egressMonthlyFactor),
  musiqueMo: s.egressMusicFreeBytes == null ? "" : String(Math.round(s.egressMusicFreeBytes / Mio)),
  parPartage: s.shareDownloadsPerDay == null ? "" : String(s.shareDownloadsPerDay),
  extensions: Object.fromEntries(
    FAMILLES.map((f) => [f.cle, (s.extensions?.[f.cle] ?? []).join(", ")]),
  ) as Record<SafeboxFamily, string>,
});

const listeExtensions = (texte: string) =>
  Array.from(new Set(texte.split(/[\s,;]+/).map((e) => e.trim().toLowerCase().replace(/^\./, "")).filter(Boolean)));

/** Seuls les champs modifiés partent : un autre admin a pu changer le reste. */
function differences(s: SafeboxAdminSettings, b: Brouillon): { payload: SafeboxSettingsPayload; erreurs: string[] } {
  const payload: SafeboxSettingsPayload = {};
  const erreurs: string[] = [];

  // Comparaison au texte affiché, pas aux octets : un réglage qui ne tombe pas
  // juste en Go ou en Mo ne doit pas partir tout seul à chaque enregistrement.
  const affiche = depuisReglages(s);

  if (b.baseGo.trim() !== affiche.baseGo) {
    const go = Number(b.baseGo.trim().replace(",", "."));
    if (!/^\d+([.,]\d+)?$/.test(b.baseGo.trim()) || !Number.isFinite(go)) erreurs.push("Espace gratuit : un nombre de Go");
    else payload.base_quota_bytes = Math.round(go * Gio);
  }

  // Budget de sortie : 0 = sans limite, donc 0 est permis ici.
  type Facteur = "sortieFacteur" | "sortieCompte" | "sortieMois" | "parPartage";
  type ChampFacteur = "egress_file_factor" | "egress_personal_quota_factor" | "egress_monthly_factor" | "share_downloads_per_day";
  const facteurs: Array<[Facteur, ChampFacteur, string, number]> = [
    ["sortieFacteur", "egress_file_factor", "Par fichier", 1000],
    ["sortieCompte", "egress_personal_quota_factor", "Par compte et par jour", 1000],
    ["sortieMois", "egress_monthly_factor", "Par compte et par mois", 100],
    ["parPartage", "share_downloads_per_day", "Par personne et par partage", 1000],
  ];
  for (const [cle, champ, libelle, max] of facteurs) {
    if (b[cle].trim() === affiche[cle]) continue;
    const v = /^\d+$/.test(b[cle].trim()) ? Number(b[cle].trim()) : NaN;
    if (!Number.isSafeInteger(v) || v > max) erreurs.push(`${libelle} : un entier de 0 à ${max}`);
    else payload[champ] = v;
  }
  const enGoDuBrouillon: Array<[keyof Brouillon, keyof SafeboxSettingsPayload, string]> = [
    ["sortiePlancherGo", "egress_file_floor_bytes", "Plancher par fichier"],
    ["sortieExpediteurGo", "egress_sender_daily_bytes", "Sortie par expéditeur"],
    ["sortieExpediteurPlusGo", "egress_sender_daily_bytes_plus", "Sortie par expéditeur avec Plus"],
  ];
  for (const [cle, champ, libelle] of enGoDuBrouillon) {
    const texte = (b[cle] as string).trim();
    if (texte === affiche[cle]) continue;
    const go = Number(texte.replace(",", "."));
    if (!/^\d+([.,]\d+)?$/.test(texte) || !Number.isFinite(go)) { erreurs.push(`${libelle} : un nombre de Go`); continue; }
    (payload as Record<string, number>)[champ] = Math.round(go * Gio);
  }
  // Musique offerte : des Mo, 0 = pas de franchise.
  if (b.musiqueMo.trim() !== affiche.musiqueMo) {
    const v = /^\d+$/.test(b.musiqueMo.trim()) ? Number(b.musiqueMo.trim()) : NaN;
    if (!Number.isSafeInteger(v) || v > 100 * 1024) erreurs.push("Musique offerte : un nombre entier de Mo");
    else payload.egress_music_free_bytes = v * Mio;
  }

  const gratuit = payload.egress_sender_daily_bytes ?? s.egressSenderDailyBytes;
  const avecPlus = payload.egress_sender_daily_bytes_plus ?? s.egressSenderDailyBytesPlus;
  if (gratuit > 0 && avecPlus > 0 && avecPlus < gratuit) erreurs.push("La sortie avec Plus ne peut pas être plus petite que sans abonnement");

  const champs: Array<[Exclude<keyof Brouillon, "extensions" | "baseGo" | "sortieFacteur" | "sortiePlancherGo" | "sortieExpediteurGo" | "sortieExpediteurPlusGo" | "sortieCompte" | "sortieMois" | "musiqueMo" | "parPartage">, keyof SafeboxSettingsPayload, string, number]> = [
    ["maxFichierMo", "max_file_bytes", "Taille maximale d'un fichier", Mio],
    ["maxFichierPlusMo", "max_file_bytes_plus", "Taille maximale avec Plus", Mio],
    ["profondeur", "max_depth", "Profondeur des dossiers", 1],
    ["dossiers", "max_folders", "Nombre de dossiers", 1],
  ];
  for (const [cle, champ, libelle, unite] of champs) {
    if (b[cle].trim() === affiche[cle]) continue;
    const v = /^\d+$/.test(b[cle].trim()) ? Number(b[cle].trim()) : NaN;
    if (!Number.isSafeInteger(v) || v < 1) { erreurs.push(`${libelle} : un entier positif`); continue; }
    (payload as Record<string, number>)[champ] = v * unite;
  }

  const exts = Object.fromEntries(FAMILLES.map((f) => [f.cle, listeExtensions(b.extensions[f.cle])])) as Record<SafeboxFamily, string[]>;
  for (const f of FAMILLES) {
    if (exts[f.cle].some((e) => !/^[a-z0-9]{1,10}$/.test(e))) erreurs.push(`${f.libelle} : extensions en lettres et chiffres`);
  }
  const extsModifiees = FAMILLES.some((f) => exts[f.cle].join(",") !== (s.extensions?.[f.cle] ?? []).join(","));
  if (extsModifiees) payload.extensions = exts;

  return { payload, erreurs };
}

function CarteReglages({ reglages, modifiable }: { reglages: SafeboxAdminSettings; modifiable: boolean }) {
  const { addToast } = useToast();
  const maj = useUpdateSafeboxSettings();
  const [brouillon, setBrouillon] = useState<Brouillon>(() => depuisReglages(reglages));
  const [base, setBase] = useState(reglages);
  // Les réglages ont changé côté serveur (rechargement, autre admin) : on repart d'eux.
  if (base !== reglages) {
    setBase(reglages);
    setBrouillon(depuisReglages(reglages));
  }
  const { payload, erreurs } = useMemo(() => differences(reglages, brouillon), [reglages, brouillon]);
  const modifie = Object.keys(payload).length > 0;
  const set = (cle: keyof Omit<Brouillon, "extensions">, v: string) => setBrouillon((b) => ({ ...b, [cle]: v }));

  const enregistrer = () => {
    if (erreurs.length || !modifie) return;
    maj.mutate(payload, {
      onSuccess: () => addToast({
        title: "Réglages enregistrés",
        description: "Les applications les reçoivent à leur prochaine ouverture du coffre.",
        variant: "success",
      }),
      onError: (e) => addToast({ title: "Enregistrement refusé", description: serverError(e), variant: "error" }),
    });
  };

  const champ = (libelle: string, cle: keyof Omit<Brouillon, "extensions">, suffixe: string, aide?: string | null) => (
    <label className="space-y-1.5">
      <span className="text-sm font-medium">{libelle}</span>
      <div className="relative">
        <Input
          inputMode="decimal"
          value={brouillon[cle]}
          disabled={!modifiable || maj.isPending}
          onChange={(e) => set(cle, e.target.value)}
          className="pr-12 tabular-nums"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">{suffixe}</span>
      </div>
      {aide && <p className="text-xs text-zinc-500 dark:text-zinc-400">{aide}</p>}
    </label>
  );

  return (
    <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Réglages</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          {champ("Espace gratuit", "baseGo", "Go", "L'espace avec Plus se règle sur chaque plan (Abonnement).")}
          {champ("Fichier max.", "maxFichierMo", "Mo", "Envoi et partage, sans abonnement.")}
          {champ("Fichier max. avec Plus", "maxFichierPlusMo", "Mo")}
          {champ("Profondeur des dossiers", "profondeur", "niv.")}
          {champ("Dossiers par coffre", "dossiers", "max.")}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Limites de téléchargement</legend>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Comptées chez celui qui télécharge, quand le serveur remet les adresses du fichier : un téléchargement
            annulé compte quand même. Les compteurs du jour et du mois se réinitialisent à minuit, heure de Douala. 0 = sans limite.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {brouillon.sortieMois !== "" || reglages.egressMonthlyFactor != null
              ? champ("Par compte et par mois", "sortieMois", "× espace",
                [exempleFacteur(brouillon.sortieMois, reglages.baseQuotaBytes, "mois"),
                  "Se réinitialise le 1er du mois. Ses propres fichiers comptent sans jamais être bloqués."].filter(Boolean).join(" "))
              : null}
            {brouillon.musiqueMo !== "" || reglages.egressMusicFreeBytes != null
              ? champ("Musique offerte par mois", "musiqueMo", "Mo",
                "Écouter sa propre musique (dossier Musique) ne compte nulle part jusqu'à ce total ; au-delà, comme le reste. 0 = pas de franchise.")
              : null}
            {champ("Par compte et par jour", "sortieCompte", "× espace",
              [exempleFacteur(brouillon.sortieCompte, reglages.baseQuotaBytes, "jour"),
                "Tout compris, ses propres fichiers aussi."].filter(Boolean).join(" "))}
            {brouillon.parPartage !== "" || reglages.shareDownloadsPerDay != null
              ? champ("Par personne et par partage", "parPartage", "/ jour",
                "Une reprise dans les 2 h ne compte pas. L'expéditeur n'est jamais limité.")
              : null}
            {champ("Par fichier", "sortieFacteur", "× taille", "Sur 24 h glissantes. Une vidéo de 1 Go à ×10 sort 10 fois par jour.")}
            {champ("Plancher par fichier", "sortiePlancherGo", "Go", "Les petits fichiers ne sont pas gênés.")}
          </div>
          {reglages.egressMonthlyFactor == null && (
            <p className="text-xs text-amber-600">
              Limite du mois et compteur par partage : le serveur n&apos;est pas encore à jour (migration 123).
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Ancienne limite par expéditeur (par 24 heures)</legend>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Éteinte depuis le 21/12/2026 (0) : on compte chez celui qui télécharge, sinon l&apos;expéditeur paierait une
            seconde fois. À rallumer seulement en cas d&apos;abus.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {champ("Par expéditeur", "sortieExpediteurGo", "Go", "Tous ses partages réunis. 0 = éteinte.")}
            {champ("Par expéditeur avec Plus", "sortieExpediteurPlusGo", "Go")}
          </div>
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Extensions par famille</legend>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Décide du dossier racine d&apos;un fichier. Une extension absente des quatre listes va dans Documents.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {FAMILLES.map((f) => (
              <label key={f.cle} className="space-y-1">
                <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  <f.icon className="h-3.5 w-3.5" style={{ color: f.couleur }} />
                  {f.libelle}
                </span>
                <Input
                  value={brouillon.extensions[f.cle]}
                  disabled={!modifiable || maj.isPending}
                  onChange={(e) => setBrouillon((b) => ({ ...b, extensions: { ...b.extensions, [f.cle]: e.target.value } }))}
                  className="font-mono text-xs"
                />
              </label>
            ))}
          </div>
        </fieldset>

        {erreurs.length > 0 && (
          <ul className="space-y-0.5 text-xs text-red-500">
            {erreurs.map((e) => <li key={e}>{e}</li>)}
          </ul>
        )}

        {modifiable && (
          <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Baisser l&apos;espace gratuit ne supprime rien : un coffre au-delà ne peut plus rien ajouter.
            </p>
            <span className="flex-1" />
            {modifie && (
              <Button variant="ghost" disabled={maj.isPending} onClick={() => setBrouillon(depuisReglages(reglages))}>
                Annuler
              </Button>
            )}
            <Button disabled={!modifie || erreurs.length > 0 || maj.isPending} onClick={enregistrer}>
              {maj.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}


// ── Stockage : MEGA ou Cloudflare (21/12/2026) ──────────────────────────────

const FOURNISSEURS: Array<{ cle: "mega" | "r2"; libelle: string; couleur: string }> = [
  { cle: "mega", libelle: "MEGA S4", couleur: "#c2410c" },
  { cle: "r2", libelle: "Cloudflare R2", couleur: "#1d4ed8" },
];

const MODES: Array<{ cle: SafeboxStorageMode; libelle: string; cloudflare: boolean }> = [
  { cle: "mega", libelle: "Tout chez MEGA", cloudflare: false },
  { cle: "r2", libelle: "Tout chez Cloudflare", cloudflare: true },
  { cle: "split", libelle: "Répartir", cloudflare: true },
];

const goTexte = (v: number) => String(Math.round((v / Gio) * 100) / 100);

function CarteStockage({ data, modifiable }: { data: SafeboxAdmin; modifiable: boolean }) {
  const { addToast } = useToast();
  const maj = useUpdateSafeboxSettings();
  const s = data.settings;
  const p = data.providers;
  const r2Pret = Boolean(p?.r2.configured);
  const initial = () => ({
    mode: s.storageMode ?? "mega",
    pct: String(s.storageR2Percent ?? 50),
    capMega: goTexte(s.storageMegaCapBytes ?? 0),
    capR2: goTexte(s.storageR2CapBytes ?? 0),
  });
  const [b, setB] = useState(initial);
  const [base, setBase] = useState(s);
  if (base !== s) {
    setBase(s);
    setB(initial());
  }

  const { payload, erreurs } = useMemo(() => {
    const out: SafeboxSettingsPayload = {};
    const errs: string[] = [];
    const i = initial();
    if (b.mode !== i.mode) out.storage_mode = b.mode;
    if (b.pct.trim() !== i.pct) {
      const v = /^\d+$/.test(b.pct.trim()) ? Number(b.pct.trim()) : NaN;
      if (!Number.isInteger(v) || v > 100) errs.push("Part de Cloudflare : un entier de 0 à 100");
      else out.storage_r2_percent = v;
    }
    for (const [cle, champ, libelle] of [
      ["capMega", "storage_mega_cap_bytes", "Plafond MEGA"],
      ["capR2", "storage_r2_cap_bytes", "Plafond Cloudflare"],
    ] as const) {
      const t = b[cle].trim();
      if (t === i[cle]) continue;
      const go = Number(t.replace(",", "."));
      if (!/^\d+([.,]\d+)?$/.test(t) || !Number.isFinite(go)) errs.push(`${libelle} : un nombre de Go`);
      else out[champ] = Math.round(go * Gio);
    }
    return { payload: out, erreurs: errs };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, s]);
  const modifie = Object.keys(payload).length > 0;

  const enregistrer = () => {
    if (erreurs.length || !modifie) return;
    maj.mutate(payload, {
      onSuccess: () => addToast({
        title: "Stockage enregistré",
        description: "Vaut pour les prochains fichiers envoyés ; ceux déjà déposés ne bougent pas.",
        variant: "success",
      }),
      onError: (e) => addToast({ title: "Enregistrement refusé", description: serverError(e), variant: "error" }),
    });
  };

  const champ = (libelle: string, cle: "pct" | "capMega" | "capR2", suffixe: string, aide?: string) => (
    <label className="space-y-1.5">
      <span className="text-sm font-medium">{libelle}</span>
      <div className="relative">
        <Input
          inputMode="decimal"
          value={b[cle]}
          disabled={!modifiable || maj.isPending}
          onChange={(e) => setB((x) => ({ ...x, [cle]: e.target.value }))}
          className="pr-12 tabular-nums"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-zinc-400">{suffixe}</span>
      </div>
      {aide && <p className="text-xs text-zinc-500 dark:text-zinc-400">{aide}</p>}
    </label>
  );

  return (
    <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Stockage des fichiers</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {FOURNISSEURS.map((f) => {
            const st = p?.[f.cle];
            const cap = f.cle === "r2" ? s.storageR2CapBytes : s.storageMegaCapBytes;
            return (
              <div key={f.cle} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: f.couleur }} />
                  <span className="font-medium">{f.libelle}</span>
                  <span className="flex-1" />
                  <span className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    st?.configured
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
                  )}>
                    {st?.configured ? "Configuré" : "Non configuré"}
                  </span>
                </div>
                <div className="mt-3 text-2xl font-semibold tabular-nums">{octets(st?.bytes ?? 0)}</div>
                <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                  {n(st?.blobs ?? 0)} fichier(s)
                  {st?.egressBytes30d != null && ` · ${octets(st.egressBytes30d)} téléchargés sur 30 j`}
                  {cap ? ` · plafond ${octets(cap)}` : ""}
                </div>
                {cap ? (
                  <div className="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-1.5 rounded-full" style={{ width: `${Math.min(100, ((st?.bytes ?? 0) / cap) * 100)}%`, background: f.couleur }} />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {!r2Pret && (p?.r2.blobs ?? 0) > 0 && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {n(p!.r2.blobs)} fichier(s) sont chez Cloudflare mais le serveur n&apos;en a plus les clés : ils ne s&apos;ouvrent plus.
            Remettre les clés SAFEBOX_R2_* sur le serveur.
          </p>
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Où vont les nouveaux fichiers</legend>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => {
              const bloque = m.cloudflare && !r2Pret;
              return (
                <Button
                  key={m.cle}
                  type="button"
                  variant={b.mode === m.cle ? "default" : "outline"}
                  disabled={!modifiable || maj.isPending || bloque}
                  aria-pressed={b.mode === m.cle}
                  title={bloque ? "Cloudflare n'est pas configuré pour le coffre" : undefined}
                  onClick={() => setB((x) => ({ ...x, mode: m.cle }))}
                >
                  {m.libelle}
                </Button>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {r2Pret
              ? "Les fichiers déjà déposés restent où ils sont. En « Répartir », chaque compte reste toujours chez le même fournisseur."
              : "Cloudflare se débloque quand les clés d'un espace Cloudflare réservé au coffre (SAFEBOX_R2_*) sont posées sur le serveur. D'ici là, tout va chez MEGA."}
          </p>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          {b.mode === "split" && champ("Part des comptes chez Cloudflare", "pct", "%")}
          {champ("Plafond chez MEGA", "capMega", "Go", "0 = sans plafond. Plein : les fichiers vont chez l'autre.")}
          {champ("Plafond chez Cloudflare", "capR2", "Go", "0 = sans plafond.")}
        </div>

        {erreurs.length > 0 && <p className="text-sm text-red-600">{erreurs.join(" · ")}</p>}

        {modifiable && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            {modifie && (
              <Button variant="ghost" disabled={maj.isPending} onClick={() => setB(initial())}>
                Annuler
              </Button>
            )}
            <Button disabled={!modifie || erreurs.length > 0 || maj.isPending} onClick={enregistrer}>
              {maj.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Demandes d'aide pour un code PIN oublié (21/12/2026, migration 125) ────

function CarteAidesPin({ demandes }: { demandes: SafeboxPinHelpRequest[] }) {
  return (
    <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900 ring-1 ring-amber-300/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Demandes d&apos;aide : code PIN oublié ({n(demandes.length)})</CardTitle>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Faites par les inscrits depuis leur application, sans accès à leur e-mail. Vérifiez l&apos;identité (appel au
          numéro du compte) avant de retirer le code depuis la fiche. Retrait possible 24 heures après la demande.
        </p>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Inscrit</TableHead>
              <TableHead>Message</TableHead>
              <TableHead className="text-right">Demandée le</TableHead>
              <TableHead className="text-right">Retrait possible</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {demandes.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <Link href={`/users/${d.alanyaID}`} className="font-medium hover:underline">
                    {d.name || `#${d.alanyaID}`}
                  </Link>
                  {d.phone && <span className="block text-xs text-zinc-500 tabular-nums">{d.phone}</span>}
                </TableCell>
                <TableCell className="max-w-[18rem] truncate text-sm">{d.message ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{dateDouala(d.createdAt)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {aideDisponible(d) ? <span className="font-medium text-emerald-600">maintenant</span> : dateDouala(d.availableAt)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ── Téléchargements du mois (21/12/2026, migration 123) ────────────────────

function CarteMois({ mois }: { mois: SafeboxEgressMonth }) {
  return (
    <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Téléchargements de {nomDuMois(mois.period)}</CardTitle>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Ce que les inscrits ont téléchargé ce mois-ci (leurs fichiers, les partages reçus, les copies gardées).
          Une estimation : le compteur réel est celui du fournisseur.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Total du mois</div>
            <div className="text-xl font-semibold tabular-nums">{octets(mois.bytes)}</div>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Comptes à 80 % de leur limite</div>
            <div className="text-xl font-semibold tabular-nums text-amber-600">{n(mois.accountsAt80)}</div>
          </div>
          <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="text-xs text-zinc-500">Comptes à 100 %</div>
            <div className="text-xl font-semibold tabular-nums text-red-600">{n(mois.accountsAt100)}</div>
          </div>
        </div>
        {mois.topDownloaders.length === 0 ? (
          <p className="text-sm text-zinc-500">Aucun téléchargement ce mois-ci.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plus gros téléchargeurs</TableHead>
                <TableHead className="text-right">Ses fichiers</TableHead>
                <TableHead className="text-right">Reçus</TableHead>
                <TableHead className="text-right">Copies gardées</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mois.topDownloaders.map((u) => (
                <TableRow key={u.alanyaID}>
                  <TableCell>
                    <Link href={`/users/${u.alanyaID}`} className="font-medium hover:underline">
                      {u.name || `#${u.alanyaID}`}
                    </Link>
                    {u.alertLevel > 0 && (
                      <span className={cn(
                        "ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                        u.alertLevel >= 100
                          ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
                      )}>
                        {u.alertLevel} %
                      </span>
                    )}
                    {u.phone && <span className="block text-xs text-zinc-500 tabular-nums">{u.phone}</span>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{octets(u.ownBytes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{octets(u.receivedBytes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{octets(u.keptBytes)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{octets(u.bytes)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export default function SafeboxPage() {
  const { can } = usePermissions();
  const superAdmin = can("safebox.settings");
  const { data, isLoading, isFetching, isError, error, refetch } = useSafeboxAdmin();
  const nonInstalle = (error as { response?: { status?: number } } | null)?.response?.status === 503;

  const totalFamilles = data
    ? Math.max(1, FAMILLES.reduce((acc, f) => acc + (data.byFamily[f.cle]?.bytes || 0), 0))
    : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Vault className="h-6 w-6 text-indigo-500" />
            Coffre-fort
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Fichiers chiffrés des inscrits chez MEGA, conservés sans limite de durée.
          </p>
        </div>
        <Button variant="outline" size="icon" onClick={() => refetch()} disabled={isFetching} className="shrink-0">
          <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
        </Button>
      </div>

      {!superAdmin && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
          Lecture seule : seul un super-administrateur peut modifier les réglages.
        </div>
      )}

      {isError && (
        <ErrorState
          onRetry={() => refetch()}
          title={nonInstalle ? "Coffre-fort non installé" : "Impossible de charger le coffre-fort"}
          message={nonInstalle ? "La migration 101 n'est pas appliquée sur ce serveur." : "Le serveur est-il à jour ?"}
        />
      )}

      {!isError && isLoading && <StatCardGridSkeleton count={4} />}

      {!isError && data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Coffres ouverts"
              value={data.totals.vaults}
              icon={Vault}
              color="#6366f1"
              subtitle={`${n(data.totals.files)} fichier(s)`}
            />
            <StatCard
              title="Stocké chez MEGA"
              value={octets(data.totals.megaBytes)}
              icon={HardDrive}
              color="#0ea5e9"
              subtitle={`compté dans les espaces : ${octets(data.totals.countedBytes)}`}
            />
            <StatCard
              title="Corbeilles"
              value={octets(data.totals.trashBytes)}
              icon={Trash2}
              color="#71717a"
              subtitle="vidées au bout de 30 jours"
            />
            <StatCard
              title="Partages (30 j)"
              value={data.totals.shares30d}
              icon={Share2}
              color="#10b981"
              subtitle={`${n(data.totals.shareDownloads30d)} téléchargement(s)`
                + (data.totals.egressBytes24h != null ? ` · ${octets(data.totals.egressBytes24h)} sortis sur 24 h` : "")}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900 lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Par famille</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {FAMILLES.map((f) => {
                  const v = data.byFamily[f.cle] ?? { files: 0, bytes: 0 };
                  return (
                    <div key={f.cle} className="space-y-1.5">
                      <div className="flex items-center gap-2 text-sm">
                        <f.icon className="h-4 w-4" style={{ color: f.couleur }} />
                        <span className="font-medium">{f.libelle}</span>
                        <span className="flex-1" />
                        <span className="tabular-nums text-zinc-500">{n(v.files)} · {octets(v.bytes)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className="h-1.5 rounded-full"
                          style={{ width: `${(v.bytes / totalFamilles) * 100}%`, backgroundColor: f.couleur }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  <span className="flex items-center gap-1">
                    <Upload className="h-3.5 w-3.5" /> {n(data.totals.pendingUploads)} envoi(s) en cours
                  </span>
                  <span className="flex items-center gap-1">
                    <Cloud className="h-3.5 w-3.5" /> rapprochement MEGA : {dateLongue(data.settings.lastReconcileAt)}
                    {data.totals.lostFiles === 0 ? " · aucun fichier perdu" : ""}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900 lg:col-span-3">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Plus gros coffres</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {data.topUsers.length === 0 ? (
                  <p className="px-6 pb-6 text-sm text-zinc-500">Aucun fichier pour l&apos;instant.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Inscrit</TableHead>
                        <TableHead className="text-right">Fichiers</TableHead>
                        <TableHead className="text-right">Espace</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.topUsers.map((u) => (
                        <TableRow key={u.alanyaID}>
                          <TableCell>
                            <Link href={`/users/${u.alanyaID}`} className="font-medium hover:underline">
                              {u.name || `#${u.alanyaID}`}
                            </Link>
                            {u.phone && <span className="block text-xs text-zinc-500 tabular-nums">{u.phone}</span>}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{n(u.files)}</TableCell>
                          <TableCell className="text-right tabular-nums">{octets(u.bytes)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Fichiers dont le contenu a disparu chez MEGA (rapprochement
              hebdomadaire, migration 106). Rien ne se récupère : la liste sert
              à prévenir leurs propriétaires, qui ont peut-être l'original. */}
          {data.totals.lostFiles != null && data.totals.lostFiles > 0 && (
            <Card className="border-0 shadow-sm bg-white dark:bg-zinc-900">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileWarning className="h-4 w-4 text-red-500" />
                  Fichiers perdus chez MEGA : {n(data.totals.lostFiles)}
                </CardTitle>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Leur contenu manquait au dernier rapprochement. L&apos;application les affiche « endommagés » ;
                  un contenu retrouvé la semaine suivante est démarqué tout seul.
                </p>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Fichier</TableHead>
                      <TableHead>Propriétaire</TableHead>
                      <TableHead className="text-right">Taille</TableHead>
                      <TableHead className="text-right">Constaté</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data.lost ?? []).map((l) => (
                      <TableRow key={l.fileId}>
                        <TableCell className="max-w-[16rem] truncate">{l.name}</TableCell>
                        <TableCell>
                          <Link href={`/users/${l.alanyaID}`} className="hover:underline">
                            {l.ownerName || `#${l.alanyaID}`}
                          </Link>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{octets(l.plainBytes)}</TableCell>
                        <TableCell className="text-right tabular-nums">{dateLongue(l.lostAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {data.pinHelp && data.pinHelp.length > 0 && <CarteAidesPin demandes={data.pinHelp} />}

          {data.egressMonth && <CarteMois mois={data.egressMonth} />}

          <CarteStockage data={data} modifiable={superAdmin} />

          <CarteReglages reglages={data.settings} modifiable={superAdmin} />
        </>
      )}
    </div>
  );
}
