"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { useSecuritySettings, useUpdateSecuritySettings } from "@/hooks/useSecurity";
import type { SecuritySettingsPatch } from "@/types";
import { Clock, Loader2, Smartphone } from "lucide-react";

/** Niveau des versions publiées, pour aider à choisir (voir `kNiveauApp`). */
const NIVEAUX_CONNUS = "0 : versions d'avant ce réglage · 1 : version du chiffrement des groupes";

const LIEN_VALIDE = /^https:\/\/\S+$/i;

/**
 * Version minimale de l'application mobile.
 *
 * Relever le niveau coupe aussitôt les applications plus anciennes : plus de
 * connexion, plus de renouvellement de session, plus de temps réel — elles
 * affichent « Mettez à jour Alanya » avec le lien ci-dessous. D'où la
 * confirmation. Le redescendre les débloque : aucune raison de ralentir ce
 * geste. Le Coffre-fort de bureau n'est jamais concerné.
 */
export function AppVersionCard({ isSuper }: { isSuper: boolean }) {
  const { data, isLoading, isError } = useSecuritySettings();
  const update = useUpdateSecuritySettings();
  const { addToast } = useToast();

  const [niveau, setNiveau] = useState("0");
  const [lien, setLien] = useState("");
  const [confirmer, setConfirmer] = useState(false);

  useEffect(() => {
    if (!data) return;
    setNiveau(String(data.appNiveauMin ?? 0));
    setLien(data.appMajUrl ?? "");
  }, [data]);

  // Serveur sans la migration 127 : le réglage n'existe pas encore.
  const indisponible = isError || (!!data && data.appNiveauMin === undefined);
  const actuel = data?.appNiveauMin ?? 0;
  const lienActuel = data?.appMajUrl ?? "";
  const niveauLu = Number(niveau);
  const niveauValide = /^\d+$/.test(niveau.trim()) && niveauLu <= 100000;
  const lienPropre = lien.trim();
  const lienValide = lienPropre === "" || (LIEN_VALIDE.test(lienPropre) && lienPropre.length <= 255);
  const modifie = !!data && (niveauLu !== actuel || lienPropre !== lienActuel);
  const verrouille = !isSuper || indisponible || update.isPending;

  function enregistrer() {
    const patch: SecuritySettingsPatch = {};
    if (niveauLu !== actuel) patch.appNiveauMin = niveauLu;
    if (lienPropre !== lienActuel) patch.appMajUrl = lienPropre === "" ? null : lienPropre;
    update.mutate(patch, {
      onSuccess: () =>
        addToast({
          title: "Version minimale enregistrée",
          description: "Effet sous 30 secondes.",
          variant: "success",
        }),
      onError: (e: unknown) => {
        const statut = (e as { response?: { status?: number } } | null)?.response?.status;
        addToast({
          title: "Échec",
          description:
            statut === 403
              ? "Action réservée au super-admin"
              : "Le serveur n'a pas pu enregistrer le réglage.",
          variant: "error",
        });
      },
      onSettled: () => setConfirmer(false),
    });
  }

  function demander() {
    if (!niveauValide || !lienValide) return;
    if (niveauLu > actuel) setConfirmer(true);
    else enregistrer();
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5 text-indigo-600" />
          <CardTitle className="text-base">Version minimale de l&apos;application</CardTitle>
        </div>
        <CardDescription>
          Les applications plus anciennes affichent « Mettez à jour Alanya » et ne se connectent plus.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : indisponible ? (
          <p className="text-sm text-red-600 dark:text-red-400">
            Réglage indisponible : le serveur ne le connaît pas encore (migration 127) ou
            l&apos;état n&apos;a pas pu être chargé.
          </p>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="app-niveau-min">Niveau minimal</Label>
              <Input
                id="app-niveau-min"
                inputMode="numeric"
                value={niveau}
                onChange={(e) => setNiveau(e.target.value)}
                disabled={verrouille}
                className="w-40"
              />
              <p className="text-xs text-zinc-500">
                0 : aucun blocage. {NIVEAUX_CONNUS}.
              </p>
              {!niveauValide && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  Un nombre entier entre 0 et 100000.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="app-maj-url">Lien de téléchargement</Label>
              <Input
                id="app-maj-url"
                type="url"
                placeholder="https://github.com/Alanya2026/Alanya/releases/download/apk/alanya.apk"
                value={lien}
                onChange={(e) => setLien(e.target.value)}
                disabled={verrouille}
              />
              <p className="text-xs text-zinc-500">
                Vide : la dernière APK publiée sur GitHub.
              </p>
              {!lienValide && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  Un lien https de 255 caractères au plus.
                </p>
              )}
            </div>
            <div className="flex items-center justify-between gap-4">
              <p className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Un changement met jusqu&apos;à 30 secondes à se propager aux serveurs.
              </p>
              <Button
                onClick={demander}
                disabled={verrouille || !modifie || !niveauValide || !lienValide}
              >
                {update.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
            </div>
          </>
        )}
      </CardContent>
      <ConfirmDialog
        open={confirmer}
        onOpenChange={setConfirmer}
        title={`Exiger le niveau ${niveauLu} ?`}
        description={`Les applications de niveau inférieur à ${niveauLu} ne pourront plus se connecter ni recevoir de messages tant qu'elles ne seront pas mises à jour. Vérifiez que l'APK de ce niveau est bien publiée avant de confirmer.`}
        confirmLabel="Exiger cette version"
        variant="destructive"
        pending={update.isPending}
        onConfirm={enregistrer}
      />
    </Card>
  );
}
