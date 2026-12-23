"use client";

/**
 * Fenêtre « Changer le rôle » (maquette du 22/12/2026) : les cinq rôles,
 * « Rôle actuel » sur celui du compte, « Nouveau » sur les deux profils
 * limités et le menu qu'ils verront. Remplace Promouvoir / Rétrograder, qui
 * ne marchaient qu'en échelle (0 → 1 → 2) : un gestionnaire du coffre n'est ni
 * au-dessus ni en dessous d'un gestionnaire des diffusions.
 */

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ROLE_OPTIONS } from "@/lib/admin-role";
import { cn } from "@/lib/utils";

interface RoleDialogProps {
  /** Le compte dont on change le rôle ; null ferme la fenêtre. */
  target: { id: number; name: string; role: number } | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: (id: number, role: number) => void;
}

export function RoleDialog({ target, pending, onClose, onConfirm }: RoleDialogProps) {
  const [choix, setChoix] = useState<number>(target?.role ?? 0);
  useEffect(() => {
    if (target) setChoix(target.role);
  }, [target]);

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Changer le rôle{target?.name ? ` de ${target.name}` : ""}</DialogTitle>
          <DialogDescription>Choisissez ce que ce compte peut faire dans l&apos;administration.</DialogDescription>
        </DialogHeader>
        <fieldset className="mt-2 space-y-2">
          <legend className="sr-only">Rôle</legend>
          {ROLE_OPTIONS.map((r) => {
            const coche = choix === r.value;
            return (
              <label
                key={r.value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3",
                  coche
                    ? "border-2 border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/40"
                    : "border-zinc-200 dark:border-zinc-800",
                )}
              >
                <input
                  type="radio"
                  name="role"
                  value={r.value}
                  checked={coche}
                  onChange={() => setChoix(r.value)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-indigo-600"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{r.label}</span>
                    {r.isNew && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        Nouveau
                      </span>
                    )}
                    {target?.role === r.value && (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Rôle actuel
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-zinc-600 dark:text-zinc-400">{r.description}</span>
                  {r.menu && (
                    <span className="mt-1 block text-[13px] text-indigo-700 dark:text-indigo-300">Menu : {r.menu}</span>
                  )}
                </span>
              </label>
            );
          })}
        </fieldset>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Annuler</Button>
          </DialogClose>
          <Button
            disabled={!target || pending || choix === target.role}
            onClick={() => { if (target) onConfirm(target.id, choix); }}
          >
            {pending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
            Enregistrer le rôle
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
