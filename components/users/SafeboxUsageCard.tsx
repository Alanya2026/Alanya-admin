"use client";

/**
 * Encart « Coffre-fort » de la fiche d'un compte (21/12/2026) : espace offert
 * et occupé, téléchargements du jour et du mois face aux limites, et l'état
 * du code PIN. Le super-admin peut retirer le PIN d'un inscrit qui n'a plus
 * accès à son e-mail (journalisé, l'inscrit est prévenu par e-mail).
 */

import { useState } from "react";
import { Loader2, Vault } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { usePermissions } from "@/hooks/usePermissions";
import { useDeleteUserSafeboxPin, useUserSafebox } from "@/hooks/useSafebox";
import { etatDuPin, niveau, octets, pourcentage } from "@/lib/safebox-limits";
import { cn } from "@/lib/utils";
import type { SafeboxEgressWindow } from "@/types";

const reprise = (iso: string, mois: boolean) =>
  new Date(iso).toLocaleString("fr-FR", mois
    ? { day: "numeric", month: "long", timeZone: "Africa/Douala" }
    : { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Douala" });

function Jauge({ titre, f, mois }: { titre: string; f: SafeboxEgressWindow; mois: boolean }) {
  const p = pourcentage(f.usedBytes, f.limitBytes);
  const n = niveau(f.usedBytes, f.limitBytes);
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-zinc-500">{titre}</span>
        <span className="font-medium tabular-nums">
          {octets(f.usedBytes)}
          {f.limitBytes != null ? ` sur ${octets(f.limitBytes)}` : " · sans limite"}
        </span>
      </div>
      {p != null && (
        <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
          <div
            className={cn("h-1.5 rounded-full", n === "atteint" ? "bg-red-500" : n === "alerte" ? "bg-amber-500" : "bg-indigo-500")}
            style={{ width: `${Math.min(100, p)}%` }}
          />
        </div>
      )}
      <p className="text-xs text-zinc-500">
        {p != null ? `${p} % · ` : ""}repart {mois ? `le ${reprise(f.resetsAt, true)}` : `à ${reprise(f.resetsAt, false)}`}
      </p>
    </div>
  );
}

export function SafeboxUsageCard({ userId }: { userId: number }) {
  const { data, isLoading, isError } = useUserSafebox(userId);
  const { can } = usePermissions();
  const { addToast } = useToast();
  const retirer = useDeleteUserSafeboxPin(userId);
  const [confirmer, setConfirmer] = useState(false);
  const etatPin = etatDuPin(data?.pin);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Vault className="h-4 w-4 text-indigo-600" /> Coffre-fort
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : isError || !data ? (
          <p className="text-sm text-zinc-500">Indisponible.</p>
        ) : (
          <>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-zinc-500">Espace {data.plus ? "(Alanya Plus)" : "offert"}</span>
              <span className="font-medium tabular-nums">
                {data.vault ? `${octets(data.usedBytes)} sur ${octets(data.quotaBytes)}` : `${octets(data.quotaBytes)} · coffre jamais ouvert`}
              </span>
            </div>
            {data.vault && data.trashBytes > 0 && (
              <p className="text-xs text-zinc-500">dont {octets(data.trashBytes)} dans la corbeille</p>
            )}
            {data.egress.month && <Jauge titre="Téléchargements du mois" f={data.egress.month} mois />}
            {data.egress.day && <Jauge titre="Téléchargements du jour" f={data.egress.day} mois={false} />}
            {!data.egress.month && (
              <p className="text-xs text-zinc-500">Limite du mois : le serveur n&apos;est pas encore à jour (migration 123).</p>
            )}
            {etatPin && (
              <div className="space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-zinc-500">Code PIN</span>
                  <span className="text-right font-medium">{etatPin}</span>
                </div>
                {data.pin?.enabled && can("safebox.settings") && (
                  <Button variant="outline" size="sm" className="w-full" onClick={() => setConfirmer(true)}>
                    Retirer le code PIN
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>

      <Dialog open={confirmer} onOpenChange={setConfirmer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Retirer le code PIN du coffre ?</DialogTitle>
            <DialogDescription>
              À faire seulement pour un inscrit qui a oublié son code et n&apos;a plus accès à son adresse e-mail,
              après avoir vérifié son identité. Son coffre s&apos;ouvrira de nouveau sans code. L&apos;action est
              notée dans le journal et l&apos;inscrit est prévenu par e-mail s&apos;il en a un.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Annuler</Button></DialogClose>
            <Button
              variant="destructive"
              disabled={retirer.isPending}
              onClick={() => retirer.mutate(undefined, {
                onSuccess: () => {
                  addToast({ title: "Code PIN retiré", description: "L'inscrit a été prévenu.", variant: "success" });
                  setConfirmer(false);
                },
                onError: () => addToast({ title: "Impossible de retirer le code PIN", variant: "error" }),
              })}
            >
              {retirer.isPending && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
              Retirer le code PIN
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
