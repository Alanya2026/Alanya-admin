"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Flag,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldQuestion,
  UserX,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { FeedListSkeleton } from "@/components/skeletons";
import { ErrorState } from "@/components/ui/error-state";
import { SafeboxReportBlock } from "@/components/reports/SafeboxReportBlock";
import { useHandleReport, useReportActions, useReports } from "@/hooks/useReports";
import { reportReasonLabel } from "@/lib/report-labels";
import { usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/utils";
import type { Report, ReportState } from "@/types";

const STATES: { value: ReportState | ""; label: string }[] = [
  { value: "open", label: "À traiter" },
  { value: "reviewing", label: "En cours" },
  { value: "actioned", label: "Sanctionnés" },
  { value: "dismissed", label: "Classés" },
  { value: "", label: "Tous" },
];

const STATE_STYLE: Record<ReportState, string> = {
  open: "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400",
  reviewing: "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
  actioned: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  dismissed: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-500",
};

/**
 * Taille de page.
 *
 * Plus petite qu'ailleurs dans le panneau : une carte de signalement porte le
 * message en clair et son historique, elle occupe dix fois la hauteur d'une
 * ligne de tableau. Vingt cartes feraient une page qu'on ne descend pas.
 */
const PAGE_SIZE = 10;

const STATE_LABEL: Record<ReportState, string> = {
  open: "À traiter",
  reviewing: "En cours",
  actioned: "Sanctionné",
  dismissed: "Classé",
};

function age(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const h = Math.floor(ms / 3_600_000);
  if (h < 1) return "il y a moins d'une heure";
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} j`;
}

export default function ReportsPage() {
  const router = useRouter();
  const { can } = usePermissions();
  const { addToast } = useToast();

  const [state, setState] = useState<ReportState | "">("open");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<{ report: Report; action: string } | null>(null);
  const [note, setNote] = useState("");

  // Le champ suit la frappe, la requête attend 300 ms. Sans ce délai, chaque
  // caractère envoie une recherche dont les huit `LIKE '%…%'` ne peuvent
  // s'appuyer sur aucun index. Même délai que partout ailleurs dans le panneau.
  // Le retour en page 1 est fait ici, dans le même geste que la recherche :
  // séparé, il partirait un render plus tôt et lancerait une requête pour la
  // page 3 de la nouvelle recherche, jetée aussitôt.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Le gestionnaire du coffre-fort (safebox.reports sans reports.read) ne voit
  // que les signalements de fichiers du coffre (22/12/2026).
  const scope = can("reports.read") ? "all" : "safebox";
  const { data, isLoading, isFetching, isError, refetch } = useReports({
    state: state || undefined,
    search: debouncedSearch,
    page,
    limit: PAGE_SIZE,
  }, scope);
  const handle = useHandleReport(scope);

  // Classer un signalement : reports.handle, ou, dans la file du coffre,
  // safebox.reports. Retirer les partages du fichier : safebox.reports.
  const canHandle = scope === "all" ? can("reports.handle") : can("safebox.reports");
  const canRevokeSafebox = can("safebox.reports");
  const canDeleteSafebox = can("safebox.delete");

  /**
   * Changer de filtre ou de recherche ramène à la première page.
   *
   * Rester en page 4 sur un résultat qui en compte deux affiche une file vide
   * alors qu'il y a des lignes : l'écran semble dire « rien ne correspond »
   * quand il dit en fait « pas ici ».
   */
  function setStateAndReset(next: ReportState | "") {
    setState(next);
    setPage(1);
  }

  // La recherche, elle, ramène en page 1 depuis l'effet de debounce ci-dessus.
  // Sauf l'effacement, qui court-circuite le délai : attendre 300 ms après un
  // clic sur une croix se voit, là où attendre après une frappe ne se voit pas.
  function clearSearch() {
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  }

  function decide() {
    if (!decision) return;
    handle.mutate(
      { id: decision.report.id, action: decision.action, note: note.trim() || undefined },
      {
        onSuccess: () => {
          addToast({ title: "Décision enregistrée", variant: "success" });
          setDecision(null);
          setNote("");
        },
        onError: (e: Error) =>
          addToast({ title: "Échec", description: e.message, variant: "error" }),
      },
    );
  }

  const rows = data?.items ?? [];
  const open = data?.open ?? 0;
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Trancher le dernier signalement d'une page peut la faire disparaître —
  // c'est même le cas nominal quand on filtre sur « À traiter » et qu'on vide
  // la file. Sans ce recalage, l'écran annoncerait « aucun signalement » alors
  // qu'il en reste, une page plus haut.
  useEffect(() => {
    if (data && page > pageCount) setPage(pageCount);
  }, [data, page, pageCount]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Flag className="h-7 w-7 text-indigo-600" />
            {scope === "safebox" ? "Signalements du coffre-fort" : "Signalements"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Les plus anciens d&apos;abord — une file se vide par le bas
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-wrap gap-1">
            {STATES.map((s) => (
              <button
                key={s.value || "tous"}
                type="button"
                onClick={() => setStateAndReset(s.value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  state === s.value
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            className="shrink-0"
            aria-label="Actualiser"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* La recherche balaie les trois comptes en présence — l'auteur du
          signalement, le compte visé, l'auteur du message — la précision du
          plaignant et le message signalé lui-même. */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un nom, une précision, un message signalé…"
          className="pl-9 pr-9"
          aria-label="Rechercher dans les signalements"
        />
        {search && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Effacer la recherche"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-600 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Le décompte vient du serveur : il ignore l'onglet affiché mais suit la
          recherche. Déduit de la page, il aurait plafonné à PAGE_SIZE. */}
      {open > 0 && state !== "open" && (
        <button
          type="button"
          onClick={() => setStateAndReset("open")}
          className="w-full rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-left text-sm text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400"
        >
          <strong>{open}</strong> signalement{open > 1 ? "s" : ""} en attente de traitement
          {debouncedSearch ? " parmi les résultats" : ""}
        </button>
      )}

      {isLoading && <FeedListSkeleton count={4} />}

      {!isLoading && !isFetching && isError && <ErrorState onRetry={() => refetch()} />}

      {!isLoading && !isFetching && !isError && rows.length === 0 && (
        <Card className="border-0 shadow-sm">
          <CardContent className="py-16 text-center">
            <ShieldQuestion className="mx-auto h-8 w-8 text-zinc-300 dark:text-zinc-700" />
            <p className="mt-3 text-sm font-medium text-zinc-600 dark:text-zinc-300">
              Aucun signalement
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              {/* Une recherche infructueuse n'est pas une file vide : dire
                  « rien n'attend de décision » ferait croire que le travail
                  est fait. On lit la recherche debouncée, la seule qui décrive
                  ce qui est affiché : la frappe en cours, elle, annoncerait le
                  vide 300 ms avant que la requête ne parte. */}
              {debouncedSearch
                ? "Aucun résultat pour cette recherche."
                : state === "open"
                  ? "Rien n'attend de décision."
                  : "Aucun signalement dans cet état."}
            </p>
            {debouncedSearch && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={clearSearch}
              >
                Effacer la recherche
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {rows.map((r) => (
          <Card key={r.id} className="border-0 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <CardTitle className="flex items-center gap-2 text-base">
                    {r.targetType === "message" ? (
                      <MessageSquare className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <UserX className="h-4 w-4 text-zinc-400" />
                    )}
                    {reportReasonLabel(r.reason)}
                  </CardTitle>
                  <CardDescription>
                    Signalé par {r.reporterNom ?? "un compte supprimé"} · {age(r.createdAt)}
                    {r.actions > 0 ? ` · ${r.actions} décision${r.actions > 1 ? "s" : ""}` : ""}
                  </CardDescription>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                    STATE_STYLE[r.state],
                  )}
                >
                  {STATE_LABEL[r.state]}
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-3">
              {r.note && (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  <span className="text-zinc-400">Précision :</span> {r.note}
                </p>
              )}

              {/* Le message signalé, servi ici et nulle part ailleurs dans le
                  panneau : signaler, c'est demander qu'il soit lu. La
                  conversation autour n'est jamais montrée. */}
              {r.targetType === "message" && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900">
                  {r.targetMsgId == null ? (
                    <p className="text-sm italic text-zinc-400">
                      Message supprimé depuis — le signalement lui survit.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs text-zinc-500">
                        {r.msgSenderNom ?? "auteur inconnu"}
                        {r.msgSentAt
                          ? ` · ${new Date(r.msgSentAt).toLocaleString("fr-FR")}`
                          : ""}
                        {r.msgDeleted ? " · supprimé par son auteur" : ""}
                      </p>
                      {/* Fichier du coffre (type 11) : le contenu est un JSON
                          technique ; on montre le fichier lui-même, et les
                          gestes de modération qui vont avec. */}
                      {r.msgType === 11 ? (
                        <div className="mt-2">
                          <SafeboxReportBlock report={r} canHandle={canRevokeSafebox} canDelete={canDeleteSafebox} />
                        </div>
                      ) : (
                        <>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">
                        {r.msgContent || (
                          <span className="italic text-zinc-400">
                            {r.msgWasEncrypted
                              ? "message chiffré, et aucun extrait joint"
                              : r.msgType === 0
                                ? "message vide"
                                : "contenu non textuel"}
                          </span>
                        )}
                      </p>

                      {/*
                        La provenance du texte, affichée avant toute décision.
                        Un message chiffré de bout en bout n'est lisible par
                        personne d'autre que ses correspondants : ce qui remonte
                        est ce que l'auteur du signalement AFFIRME avoir lu, et
                        qu'il a choisi de montrer. Le présenter comme un relevé
                        de base serait donner à une affirmation un poids qu'elle
                        n'a pas, juste avant d'exclure un compte.
                      */}
                      {r.msgContentFromReporter && (
                        <p className="mt-2 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
                          Extrait fourni par l&apos;auteur du signalement
                          {r.msgWasEncrypted
                            ? " : le message est chiffré de bout en bout, le serveur ne peut pas le relire."
                            : "."}
                        </p>
                      )}

                      {r.msgContext && r.msgContext.length > 0 && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs text-zinc-500">
                            {r.msgContext.length} message
                            {r.msgContext.length > 1 ? "s" : ""} de contexte
                          </summary>
                          <ul className="mt-1 space-y-1 border-l-2 border-zinc-200 pl-2 dark:border-zinc-700">
                            {r.msgContext.map((m, i) => (
                              <li key={i} className="text-xs text-zinc-600 dark:text-zinc-400">
                                <span className="font-medium">
                                  {m.senderID === r.msgSenderId
                                    ? r.msgSenderNom ?? "auteur du message"
                                    : m.senderID === r.reporterId
                                      ? r.reporterNom ?? "auteur du signalement"
                                      : "autre participant"}
                                </span>
                                {m.sendAt
                                  ? ` · ${new Date(m.sendAt).toLocaleString("fr-FR")}`
                                  : ""}
                                <span className="block whitespace-pre-wrap break-words">
                                  {m.text}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                        </>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                {(r.targetUserId ?? r.msgSenderId) != null && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/users/${r.targetUserId ?? r.msgSenderId}`)}
                  >
                    Voir le compte visé
                    {r.targetExclus ? " (banni)" : ""}
                  </Button>
                )}

                {canHandle && r.state !== "actioned" && r.state !== "dismissed" && (
                  <>
                    {r.state === "open" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDecision({ report: r, action: "reviewing" })}
                      >
                        Prendre en charge
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setDecision({ report: r, action: "actioned" })}
                    >
                      Sanction appliquée
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDecision({ report: r, action: "dismissed" })}
                    >
                      Classer sans suite
                    </Button>
                  </>
                )}

                <ActionHistory reportId={r.id} count={r.actions} scope={scope} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Page {page} sur {pageCount} ({total} signalement{total > 1 ? "s" : ""})
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Précédent
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pageCount || isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Bannir ne se fait pas ici : le bouton vit sur la fiche du compte, où le
          garde `users.ban` s'applique et où l'action est déjà journalisée. Un
          second chemin se serait désynchronisé du premier. */}
      <ConfirmDialog
        open={decision != null}
        onOpenChange={(o) => {
          if (!o) {
            setDecision(null);
            setNote("");
          }
        }}
        title={
          decision?.action === "dismissed"
            ? "Classer sans suite ?"
            : decision?.action === "reviewing"
              ? "Prendre en charge ?"
              : "Enregistrer la sanction ?"
        }
        description="La décision est enregistrée avec votre nom et reste consultable dans l'historique du signalement."
        confirmLabel="Enregistrer"
        pending={handle.isPending}
        onConfirm={decide}
      >
        <Input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (facultative) — ce que vous avez constaté"
          maxLength={500}
        />
      </ConfirmDialog>
    </div>
  );
}

/** Historique des décisions, replié tant qu'on ne le demande pas. */
function ActionHistory({ reportId, count, scope }: { reportId: number; count: number; scope: "all" | "safebox" }) {
  const [open, setOpen] = useState(false);
  const { data } = useReportActions(open ? reportId : null, scope);

  if (count === 0) return null;

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
      >
        {open ? "Masquer l'historique" : `Historique (${count})`}
      </button>
      {open && data && (
        <div className="mt-2 space-y-1.5">
          {data.map((a) => (
            <p key={a.id} className="text-xs text-zinc-500">
              <span className="font-mono">{a.action}</span> · {a.adminNom ?? "compte supprimé"} ·{" "}
              {new Date(a.createdAt).toLocaleString("fr-FR")}
              {a.note ? ` — ${a.note}` : ""}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
