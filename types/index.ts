import type { ContentLocale, Translations } from "@/lib/content-locales";
export interface AdminStats {
  totalUsers: number;
  onlineUsers: number;
  bannedUsers: number;
  messagesPeriod: number;
  callsPeriod: number;
  statusesPeriod: number;
  registrations: { date: string; count: number }[];
  activity: { date: string; count: number }[];
  topCountries: { pays: string; users: number }[];
  topUsers: TopUser[];
}

export interface TopUser {
  alanyaID: number;
  nom: string;
  pseudo: string;
  avatarUrl: string;
  messagesSent: number;
  callsMade: number;
  callsReceived: number;
}

export type AccountType = 0 | 1 | 2;
export type VerificationStatus = 0 | 1 | 2 | 3 | 4 | 5;

export interface User {
  alanyaID: number;
  nom: string;
  pseudo: string;
  alanyaPhone: string;
  email: string;
  idPays: number;
  avatarUrl: string;
  typeCompte: number;
  accountType: AccountType;
  verificationStatus: VerificationStatus;
  verifiedUntil: string | null;
  isOnline: boolean;
  lastSeen: string;
  exclus: boolean;
  excludeAt: string | null;
  excludeReason: string | null;
  createdAt: string | null;
  paysLibelle: string | null;

  /** Dernière sauvegarde déclarée par l'appareil. `null` = jamais sauvegardé. */
  backupLastAt: string | null;
  backupBytes: number | null;
  backupMessageCount: number | null;
}

/** État des sauvegardes du parc. Lecture seule : le serveur ne détient aucune
 *  archive — elles sont sur le Drive de l'inscrit ou dans son téléphone. */
export interface BackupOverview {
  /** Au-delà, une sauvegarde est dite périmée. Vient du serveur pour que la
   *  règle ne puisse pas diverger entre les deux côtés. */
  staleDays: number;
  comptes: number;
  avecSauvegarde: number;
  recentes: number;
  perimees: number;
  jamais: number;
  octetsTotal: number;
  derniere: string | null;
  /** Part du parc réellement protégée, en pourcentage. */
  couverture: number;
}

/**
 * Une version de clé de sauvegarde.
 *
 * Le secret n'y figure pas, et ne figurera jamais : il est engendré côté
 * serveur et n'a aucune raison de voyager.
 */
export interface BackupKeyVersion {
  kid: number;
  createdAt: string;
  /** Renseigné = sortie du service pour les NOUVELLES sauvegardes. Elle reste
   *  lisible : les archives qui la portent se restaurent toujours. */
  retiredAt: string | null;
  active: boolean;
  /** Le secret vaut encore son marqueur de déploiement : le serveur refuse de
   *  servir la clé, donc aucune sauvegarde ne peut être écrite. */
  placeholder: boolean;
  comptes: number;
}

export interface BackupKeyState {
  versions: BackupKeyVersion[];
  /** Version qui chiffrera la prochaine sauvegarde. */
  courante: number | null;
  /** Faux = plus aucune sauvegarde n'est possible sur tout le parc. */
  utilisable: boolean;
}

/** Combien de comptes portent chaque version de clé. Après une rotation, dit
 *  combien de sauvegardes deviendraient illisibles si l'on retirait la version
 *  précédente trop tôt. */
export interface BackupKeyUsage {
  kid: number;
  comptes: number;
  derniere: string | null;
}

export interface UserDetail extends User {
  fcmToken: string;
  deviceID: string;
  paysPrefix: string;
  backupKid: number | null;
  /** Adresse Google masquée du compte de dépôt, telle que le serveur la garde. */
  backupAccountHint: string | null;
}

export interface UserActivity {
  messagesSent: number;
  conversations: number;
  callsMade: number;
  callsReceived: number;
  statusesPublished: number;
}

/** GET /api/admin/users/:id/logins — les colonnes de `userAccess`, brutes. */
export interface LoginEntry {
  idLogin: number;
  dateLogin: string;
  os_system: string;
  device: string;
  ipAdress: string;
  /** Migration 085 ; absent des réponses d'un serveur plus ancien. */
  origine?: "login" | "inscription" | "qr" | "recovery" | "refus";
}

export interface UsersResponse {
  items: User[];
  total: number;
  page: number;
  limit: number;
}

export interface Pays {
  idPays: number;
  libelle: string;
  prefix: string;
  timeZone?: string;
  decalageHoraire?: string;
}

export interface CreateUserPayload {
  nom: string;
  pseudo: string;
  password: string;
  email?: string;
  alanyaPhone?: string;
  generateLength?: 3 | 4 | 8;
  idPays?: number;
  avatarGender?: 'male' | 'female';
  type_compte?: number;
  /** Genre de compte : 0 personnel, 1 business, 2 officiel. */
  account_type?: number;
}

/**
 * Socle de compte — le genre seul. La vérification ne se saisit plus : elle
 * suit le dossier d'identité et l'abonnement (le serveur refuse ces champs).
 */
export interface SetUserSoclePayload {
  account_type?: number;
}

export interface ReservedAlanyaPhone {
  id: number;
  phoneCanonical: string;
  label: string;
  createdBy: number | null;
  createdAt: string;
  createdByNom?: string | null;
  isUsed: boolean;
  usedByAlanyaId?: number | null;
  usedByNom?: string | null;
  usedByPseudo?: string | null;
}

export interface PatternSuggestion {
  phoneCanonical: string;
  label: string;
  source: 'pattern';
  isUsed: boolean;
  assignable: boolean;
}

export interface PaginatedReservedAlanyaPhones {
  items: ReservedAlanyaPhone[];
  total: number;
  page: number;
  limit: number;
  patternSuggestion?: PatternSuggestion | null;
}

export interface AssignablePhoneCheck {
  phoneCanonical: string;
  tier: number;
  isPatternReserved: boolean;
  inReservedTable: boolean;
  isTaken: boolean;
  /** Un utilisateur est en train d'acheter ce numéro : l'attribution est refusée. */
  isHeld?: boolean;
  /** Numéro quitté récemment : l'attribution reste possible, l'écran avertit. */
  quarantineUntil?: string | null;
  assignable: boolean;
  reason: string | null;
  source: 'pattern' | 'table' | 'standard';
  hint: string | null;
}

export interface ReservedAlanyaPhonesParams {
  page?: number;
  limit?: number;
  q?: string;
  available?: '0' | '1' | '';
}

export interface ActivityEntry {
  id: string;
  type: 'user_joined' | 'message' | 'call' | 'meeting' | 'status';
  user: string;
  detail: string;
  time: string;
}

// ── Analytics avancées (GET /api/admin/analytics) ──

export interface LabeledCount {
  type: number;
  label: string;
  count: number;
}

export interface CallStats {
  total: number;
  audio: number;
  video: number;
  answered: number;
  missed: number;
  rejected: number;
  /** Renvoyés au répondeur SANS avoir sonné — créneau de silence ou ligne
   *  occupée. Seul seau exclu du dénominateur de `successRate` : ces appels
   *  n'avaient aucune chance d'aboutir. */
  voicemail: number;
  /** A sonné, puis répondeur — délai sans réponse écoulé, ou refus explicite.
   *  Reste au dénominateur de `successRate` : l'appel était joignable et
   *  personne ne l'a pris. */
  voicemailAfterRing: number;
  avgDuration: number;
  totalDuration: number;
  successRate: number;
  relay: number;
  p2p: number;
  modeUnknown: number;
  relayRate: number;
  p2pRate: number;
}

export interface StoryStats {
  total: number;
  totalViews: number;
  totalLikes: number;
  avgViews: number;
  engagementRate: number;
  byType: LabeledCount[];
}

export interface MeetingStats {
  total: number;
  ended: number;
  /** Durée PLANIFIÉE, en minutes (`meeting.duree`, saisie à la création). */
  avgPlannedMinutes: number;
  /** Durée réellement vécue, en secondes (reconstituée depuis `participant.duree`). */
  avgRealDuration: number;
  participants: number;
  /** Participants réellement connectés au moins une fois. */
  attendees: number;
  /** Participants hors organisateur — les seuls à avoir eu une invitation à laquelle répondre. */
  invitations: number;
  /** Ont rejoint au moins une fois (hors organisateur). */
  joined: number;
  /** Invités, jamais rejoint. */
  invitedNeverJoined: number;
  /** attendees / participants — présence réelle, à la seconde près. */
  attendanceRate: number;
  /** joined / invitations. */
  joinRate: number;
}

export interface UserAnalytics {
  byRole: { role: number; label: string; count: number }[];
  newUsers: number;
  bannedUsers: number;
  totalUsers: number;
}

export interface ConversationStats {
  total: number;
  groups: number;
  oneToOne: number;
  avgGroupSize: number;
}

export interface Analytics {
  messagesByType: LabeledCount[];
  messagesByDay: { date: string; count: number }[];
  calls: CallStats;
  callsByDay: { date: string; audio: number; video: number }[];
  stories: StoryStats;
  meetings: MeetingStats;
  users: UserAnalytics;
  /** Authentifications de la période, refus exclus — un flux, pas un parc. */
  devices: { os: string; count: number }[];
  /** Appareils enrôlés et non révoqués qui se sont manifestés sur la période. */
  activeDevices: { os: string; count: number }[];
  conversations: ConversationStats;
  heatmap: { dow: number; hour: number; count: number }[];
  comparison: { messages: number; calls: number; statuses: number; registrations: number };
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };
}

/** Compteurs agrégés trajets — GET /api/admin/trips. Aucune identité. */
export interface TripKindCount {
  kind: "taxi" | "walk" | "sos";
  count: number;
}

export interface TripCloseReasonCount {
  reason: string;
  count: number;
}

export interface TripStats {
  openNow: number;
  started: number;
  startedPrevious: number;
  startedByDay: { date: string; count: number }[];
  confirmed: number;
  confirmedRate: number;
  alerted: number;
  alertedRate: number;
  sos: number;
  closed: number;
  durationMedianSec: number;
  durationP90Sec: number;
  avgExtensions: number;
  alertsClosed: number;
  alertsResolved: number;
  alertsResolvedMedianSec: number;
  byKind: TripKindCount[];
  byCloseReason: TripCloseReasonCount[];
  period: { from: string; to: string };
  previousPeriod: { from: string; to: string };
}

/** Rétention des traces GPS. Des volumes, jamais un trajet nommé. */
export interface TripRetention {
  policy: {
    pointsHours: number;
    pointsIncidentDays: number;
    tripMonths: number;
  };
  /** Tout ce qui dort en base, trajets en cours compris. */
  stored: { points: number; trips: number; oldestPointAt: string | null };
  /** Ce que le prochain balayage nocturne effacera. */
  expired: { points: number; trips: number };
  /** Ce qu'une purge manuelle immédiate effacerait : tous les trajets clos. */
  closed: { points: number; trips: number };
  purgedTrips: number;
  runs: TripPurgeRun[];
  lastRun?: TripPurgeRun;
}

export interface TripPurgeRun {
  at: string;
  scope: "retention" | "all";
  by: string | null;
  points: number;
  trips: number;
}

export interface Group {
  conversID: number;
  groupName: string;
  groupPhoto: string;
  /*
   * `lastMessage` a été retiré de ce type, volontairement.
   *
   * Le serveur l'envoie toujours, mais sous chiffrement de bout en bout il
   * ne porte plus de texte — le serveur ne sait pas ouvrir le corps. Et
   * pour une conversation en clair, c'était un extrait de conversation
   * privée exposé dans un écran d'administration.
   *
   * Retiré du TYPE et pas seulement de l'affichage : tant que le champ
   * existe, il se réaffiche au premier écran qui le trouve pratique.
   * L'activité se lit sur `lastMessageAt`, le contenu d'un message ne
   * remonte que par un signalement.
   */
  lastMessageAt: string;
  members: number;
  createdAt: string;
}

export interface GroupMember {
  alanyaID: number;
  nom: string;
  pseudo: string;
  avatarUrl: string | null;
  alanyaPhone: string;
  isOnline: boolean;
  lastSeen: string | null;
  typeCompte: number;
  joinedAt: string | null;
}

export interface GroupDetail {
  conversID: number;
  groupName: string;
  groupPhoto: string | null;
  /*
   * `lastMessage` a été retiré de ce type, volontairement.
   *
   * Le serveur l'envoie toujours, mais sous chiffrement de bout en bout il
   * ne porte plus de texte — le serveur ne sait pas ouvrir le corps. Et
   * pour une conversation en clair, c'était un extrait de conversation
   * privée exposé dans un écran d'administration.
   *
   * Retiré du TYPE et pas seulement de l'affichage : tant que le champ
   * existe, il se réaffiche au premier écran qui le trouve pratique.
   * L'activité se lit sur `lastMessageAt`, le contenu d'un message ne
   * remonte que par un signalement.
   */
  lastMessageAt: string | null;
  memberCount: number;
  messageCount: number;
  createdAt: string | null;
  members: GroupMember[];
}

export interface Meeting {
  idMeeting: number;
  idOrganiser: number;
  organiserNom: string;
  organiserPseudo: string;
  organiserAvatar: string;
  objet: string;
  room: string;
  startTime: string;
  duree: number;
  isEnd: number;
  typeMedia: number;
  participants: number;
  createdAt: string;
}

export interface AppSettings {
  maintenance: boolean;
  appName: string;
  apiUrl: string;
}

export interface MediaItem {
  id: number;
  senderID: number;
  senderNom: string;
  senderPseudo: string;
  senderAvatar: string;
  conversationID: number;
  conversationName: string;
  type: number;
  mediaUrl: string;
  mediaName: string;
  sendAt: string;
}

// ── Broadcast / Diffusion ──

export type BroadcastCriteriaField =
  | 'idPays'
  | 'idVille'
  | 'genre'
  | 'age'
  | 'account_type'
  | 'verification_status'
  | 'created_at'
  | 'last_seen'
  | 'verified_until'
  | 'alanyaID';

export type BroadcastCriteriaOp =
  | 'eq'
  | 'in'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'between'
  | 'before'
  | 'after';

export interface BroadcastCondition {
  field: BroadcastCriteriaField;
  op: BroadcastCriteriaOp;
  value: unknown;
}

export interface BroadcastCriteria {
  v?: number;
  /**
   * Seul `and` est supporté : `criteriaResolver.js` rejette `or` par un 400
   * (« Seul op=and est supporté »).
   */
  op: 'and';
  conditions: BroadcastCondition[];
  resolvedAt?: string | null;
}

export type BroadcastPushStatus =
  | 'preparing'
  | 'queued'
  | 'running'
  | 'completed'
  | 'partial_failed';

export interface Broadcast {
  id: number;
  senderId: number;
  senderName?: string;
  createdBy: number;
  kind?: number;
  content: string;
  contentEn?: string | null;
  type: number;
  mediaUrl: string | null;
  /** Statut uniquement — `#RRGGBB` ; null = indigo de marque. */
  backgroundColor: string | null;
  criteria: BroadcastCriteria;
  estimate: number;
  clientId: string;
  status: BroadcastPushStatus | string;
  pushJobsTotal: number;
  pushJobsDone: number;
  pushFailedJobs: number;
  pushProgress: number;
  pushCompletedAt: string | null;
  deliveredCount: number;
  deliveredCountRefreshedAt: string | null;
  openRate: number;
  sentAt: string;
}

export interface BroadcastEstimateResult {
  count: number;
  /** Critères après gel des dates relatives (`resolveRelativeDates`). */
  criteria: BroadcastCriteria;
}

export interface ScheduledBroadcast {
  jobId: number;
  scheduledAt: string;
  payload: Record<string, unknown>;
}

export interface BroadcastFormData {
  senderId: number;
  /** @deprecated Dérivé de `translations.fr` ; conservé le temps que le backend garde ses colonnes héritées. */
  content: string;
  /** @deprecated Dérivé de `translations.en` — voir `content`. */
  contentEn?: string | null;
  /** Contenu par locale — forme de référence depuis la migration 053. */
  translations?: Translations;
  type: number;
  mediaUrl?: string;
  /** Statut uniquement — `#RRGGBB` ; vide = indigo de marque. */
  backgroundColor?: string;
  criteria: BroadcastCriteria;
  clientId: string;
  kind?: number;
  isStatus?: boolean;
  scheduledAt?: string;
  /** Estimation affichée à l'admin, stockée avec la diffusion. */
  estimate?: number;
  /** Estimation confirmée — comparée au recomptage serveur au moment de l'envoi. */
  confirmedEstimate?: number;
}

export interface BroadcastsResponse {
  items: Broadcast[];
  scheduled?: ScheduledBroadcast[];
  total: number;
  page: number;
  limit: number;
}

export type WelcomeBlockType = 'text' | 'image' | 'video' | 'cta';

export interface WelcomeCtaButton {
  /** @deprecated Dérivé de `translations.fr` — voir `WelcomeBlock.ctaTranslations`. */
  labelFr: string;
  /** @deprecated Dérivé de `translations.en`. */
  labelEn: string;
  action: 'route' | 'url';
  target: string;
}

export interface WelcomeBlock {
  id?: number;
  sortOrder: number;
  blockType: WelcomeBlockType;
  /** @deprecated Dérivé de `translations.fr` le temps de la double écriture. */
  contentFr?: string;
  /** @deprecated Dérivé de `translations.en`. */
  contentEn?: string;
  /** Corps du bloc par locale — forme de référence depuis la migration 053. */
  translations?: Translations;
  /** Libellés des boutons, un enregistrement par bouton, dans l'ordre du tableau. */
  ctaTranslations?: Translations[];
  mediaUrl?: string;
  ctaJson?: { buttons: WelcomeCtaButton[] };
}

export interface WelcomeConfig {
  id: number;
  version: number;
  isActive: boolean;
  isDraft: boolean;
  publishedAt: string | null;
  publishedBy: number | null;
  blocks: WelcomeBlock[];
}

export interface WelcomeAdminState {
  active: WelcomeConfig | null;
  draft: WelcomeConfig | null;
  pendingBackfill: number;
}

/**
 * Un élément du statut de bienvenue : il devient un statut 24 h distinct.
 *
 * Même principe que les blocs du message — plusieurs éléments sont publiés
 * d'un coup, dans l'ordre, à la fin de l'onboarding.
 */
export interface WelcomeStatusBlock {
  /** Absent tant que l'élément n'a jamais été enregistré. */
  id?: number;
  sortOrder: number;
  /** 0 texte · 1 image · 2 vidéo */
  type: number;
  /** Texte (ou légende) par locale. */
  translations: Translations;
  mediaUrl: string;
  /** `#RRGGBB` ; vide → indigo de marque `#3F51B5`. Statuts texte seulement. */
  backgroundColor: string;
}

/**
 * Statut de bienvenue — réglage **global et non versionné**, contrairement au
 * message : l'interrupteur prend effet sans passer par « Publier ».
 * Ses statuts 24 h sont créés pour chaque nouvel inscrit, visibles de lui seul.
 */
export interface WelcomeStatusConfig {
  enabled: boolean;
  blocks: WelcomeStatusBlock[];
  updatedAt: string | null;
  updatedBy: number | null;
  /**
   * Le serveur connaît-il les éléments multiples ?
   *
   * Faux tant qu'il répond dans la forme d'avant la migration 071 : il
   * n'enregistrerait alors que le premier élément, et l'éditeur doit le dire
   * plutôt que de laisser disparaître les suivants. Transitoire — à retirer
   * une fois la 071 déployée partout.
   */
  supportsMultiple: boolean;
}

/** `statut.text` est un TINYTEXT — mêmes bornes que `STATUS_TEXT_MAX` côté serveur. */
export const WELCOME_STATUS_TEXT_MAX = 200;

export interface Ville {
  idVille: number;
  libelle: string;
  idPays: number;
}

// ── Admin Profile ──

export interface AdminProfile {
  alanyaID: number;
  nom: string;
  pseudo: string;
  email: string | null;
  alanyaPhone: string;
  avatarUrl: string;
  typeCompte: number;
  /**
   * Permissions effectives, calculées par le serveur.
   *
   * Le panneau ne recopie pas la table des rôles : elle divergerait au premier
   * oubli, et un rôle qui change ne demanderait alors aucun redéploiement ici.
   */
  permissions: string[];
  paysLibelle: string | null;
  createdAt: string;
  lastSeen: string;
}

export interface UpdateProfilePayload {
  nom?: string;
  pseudo?: string;
  email?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

// ── Purges de rétention (espace super-admin) ──

export interface PurgeKnob {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  defaut: number;
  valeur: number;
}

/**
 * Une exécution de purge.
 *
 * Clés en camelCase : le client axios (lib/api.ts) normalise toute réponse
 * via `snakeToCamel`. Les colonnes SQL `ran_at`, `trigger_source`,
 * `by_admin`, `duration_ms` arrivent donc déjà converties côté page.
 */
export interface PurgeRun {
  id: number;
  name: string;
  ranAt: string;
  triggerSource: 'auto' | 'manual';
  byAdmin: string | null;
  ok: 0 | 1;
  result: unknown;
  error: string | null;
  durationMs: number | null;
}

export interface PurgeSetting {
  name: string;
  label: string;
  description: string;
  enabled: boolean;
  options: Record<string, number>;
  defauts: Record<string, number>;
  surcharges: Record<string, number>;
  knobs: PurgeKnob[];
  /** Volumétrie qui serait supprimée maintenant. Forme variable selon la purge. */
  stats: Record<string, unknown> | null;
  statsErreur: string | null;
  runs: PurgeRun[];
  updatedAt: string | null;
  updatedBy: string | null;
}

/**
 * Une action d'administration enregistrée.
 *
 * `action` est un verbe métier (`users.ban`), `route` la méthode et le chemin.
 * Les deux coexistent : sur une route cartographiée ils disent la même chose,
 * mais une ligne `unmapped` n'aurait aucun sens sans le second.
 */
export interface AuditEntry {
  id: number;
  action: string;
  route: string;
  targetType: string | null;
  targetId: string | null;
  reason: string | null;
  ip: string | null;
  statusCode: number;
  createdAt: string;
  adminId: number | null;
  adminNom: string | null;
  adminEmail: string | null;
}

/**
 * Une délivrance de clé de sauvegarde, ou son refus.
 *
 * Journal séparé de `AuditEntry` parce que les deux n'ont pas la même nature :
 * l'audit recense des gestes rares et délibérés d'administrateur, celui-ci une
 * opération de routine que chaque inscrit déclenche à chaque sauvegarde. Les
 * mêler noierait le premier sous le second.
 */
export interface BackupKeyAccess {
  id: number;
  alanyaId: number;
  /** Version de clé demandée. `null` = version courante, donc une sauvegarde ;
   *  renseignée = une restauration. */
  kid: number | null;
  outcome: 'servie' | 'refusee';
  reason: string | null;
  ip: string | null;
  deviceId: string | null;
  userAgent: string | null;
  createdAt: string;
  compteNom: string | null;
  comptePhone: string | null;
}

/** Vue d'ensemble sur une fenêtre : ce qui répond à « rien d'anormal ? ». */
export interface BackupKeyAccessSummary {
  days: number;
  total: number;
  refus: number;
  comptes: number;
  adresses: number;
  derniere: string | null;
}

/** Vocabulaire réellement présent dans le journal, pour alimenter les filtres. */
export interface AuditActionCount {
  action: string;
  n: number;
  derniere: string | null;
}

/* ── Modération ─────────────────────────────────────────────────────────── */

/** État d'un signalement. La file se vide de `open` vers les deux issues. */
export type ReportState = "open" | "reviewing" | "actioned" | "dismissed";

export interface Report {
  id: number;
  targetType: "message" | "user";
  targetMsgId: number | null;
  targetUserId: number | null;
  reason: string;
  /** Précision libre laissée par l'auteur du signalement. */
  note: string | null;
  state: ReportState;
  createdAt: string;
  reporterId: number | null;
  reporterNom: string | null;
  /** Compte visé, quand le signalement porte sur un compte. */
  targetNom: string | null;
  targetExclus: boolean;
  /**
   * Le message signalé. Servi ici et nulle part ailleurs dans le panneau :
   * signaler un message, c'est demander qu'il soit lu par l'équipe.
   * `null` si le message a été supprimé depuis — le signalement lui survit.
   */
  msgSenderId: number | null;
  msgSenderNom: string | null;
  msgType: number | null;
  msgContent: string | null;
  /**
   * `true` quand `msgContent` est l'extrait joint par la personne qui
   * signale, et non le contenu lu en base.
   *
   * La distinction n'est pas cosmétique : un message chiffré de bout en bout
   * n'est lisible par personne d'autre que ses correspondants, serveur
   * compris. Ce qui remonte alors, c'est ce que l'auteur du signalement
   * **affirme** avoir lu — et il l'a choisi. Afficher les deux de la même
   * façon donnerait à une affirmation le poids d'un relevé, au moment précis
   * où quelqu'un s'apprête à restreindre ou exclure un compte.
   */
  msgContentFromReporter: boolean;
  /** `true` quand le message signalé était chiffré : rien à lire en base. */
  msgWasEncrypted: boolean;
  /**
   * Les messages qui précèdent, joints par la personne qui signale.
   *
   * Un message seul se prête à tous les malentendus : « d'accord, je le
   * fais » n'a pas le même sens après une plaisanterie qu'après une menace.
   */
  msgContext: ReportContextMessage[] | null;
  msgDeleted: boolean;
  msgSentAt: string | null;
  /** Nombre de décisions déjà prises. */
  actions: number;
}

/** Un message de contexte joint à un signalement. */
export interface ReportContextMessage {
  /** `null` quand le client ne l'a pas fourni — à ne pas confondre avec 0. */
  senderID: number | null;
  sendAt: string | null;
  text: string;
}

export interface ReportsResponse {
  items: Report[];
  total: number;
  /**
   * Signalements ouverts, filtre d'état ignoré mais recherche appliquée.
   *
   * C'est ce qu'annonce le bandeau « n en attente ». Il vient du serveur et
   * non d'un décompte sur la page : depuis la pagination, une page ne contient
   * qu'une tranche, et compter dessus plafonnerait le bandeau à `limit`.
   */
  open: number;
  page: number;
  limit: number;
}

export interface ReportAction {
  id: number;
  action: string;
  note: string | null;
  createdAt: string;
  adminId: number | null;
  adminNom: string | null;
}

/* ── Assistance éditoriale ───────────────────────────────────────────── */

/**
 * Nature du contenu soumis à l'assistance.
 *
 * Miroir de `KINDS` (Alanya-Backend/src/services/ai/editorialAssist.js) : le
 * ton et la longueur attendus en dépendent, et le serveur refuse une nature
 * qu'il ne connaît pas.
 */
export type AiContentKind = "welcome" | "broadcast" | "status" | "cta";

/** Disponibilité de l'assistance — sans clé configurée, aucun bouton. */
export interface AiStatus {
  enabled: boolean;
  model: string | null;
}

export interface AiTranslateResult {
  /** Traductions produites, par locale. Une langue peut manquer. */
  translations: Translations;
  /**
   * Langues demandées que le modèle n'a pas rendues.
   *
   * Elles ressortent ici plutôt que remplies d'une valeur bancale : l'éditeur
   * les signale déjà comme il signale une traduction non saisie.
   */
  missing: ContentLocale[];
  /** Remarques du modèle à l'intention du relecteur. Souvent vide. */
  notes: string[];
  model: string;
}

export interface AiFinding {
  locale: ContentLocale;
  severity: "bloquant" | "attention" | "suggestion";
  message: string;
}

export interface AiReviewResult {
  findings: AiFinding[];
  model: string;
}

// ── Santé du service ───────────────────────────────────────────────────
//
// Ce que la supervision externe ne peut pas voir : un job de fond en échec
// silencieux, une purge qui ne tourne plus, un pool de connexions saturé.
// Le serveur, lui, répond parfaitement dans ces trois cas.

export interface JobEnEchec {
  id: number;
  kind: string;
  tentatives: number;
  tentativesMax: number;
  echoueLe: string;
  erreur: string | null;
}

export interface FileDeJobs {
  enAttente: number;
  verrouilles: number;
  enEchec: number;
  workerActif: boolean;
  derniersEchecs: JobEnEchec[];
}

export interface PurgeDernierPassage {
  name: string;
  /** `null` = cette purge n'a jamais tourné. C'est le cas qu'il faut voir. */
  dernierPassage: string | null;
  ok: boolean | null;
  erreur: string | null;
  dureeMs: number | null;
  declencheur: string | null;
}

export interface EtatPoolMysql {
  taille: number;
  /** `false` si mysql2 a changé la forme de ses compteurs internes. */
  mesurable: boolean;
  ouvertes?: number;
  libres?: number;
  occupees?: number;
  /** Non nul = le pool sature et des requêtes patientent. */
  enAttente?: number;
}

export interface ServiceHealth {
  jobs: FileDeJobs;
  purges: PurgeDernierPassage[];
  redis: { configure: boolean; connecte: boolean };
  mysql: EtatPoolMysql;
  timestamp: string;
}

// ── Abonnement (Alanya Plus) ──
//
// Réponses de /admin/billing/*, déjà converties en camelCase par lib/api.ts.
// Les clés de langue des objets i18n (fr, en, zh) n'ont pas de `_` : elles
// traversent la conversion intactes.

export type BillingPhase = 'free' | 'grace' | 'paid';

/** Régime en vigueur : 1 = Alanya Plus, 2 = essai de 3 mois puis réception seule. */
export type BillingModel = 1 | 2;

export interface BillingSettingsRow {
  id: number;
  paidEnabled: 0 | 1;
  /** Absent d'un serveur antérieur à la migration 090 : c'était alors Alanya Plus. */
  model?: BillingModel;
  activatedAt: string | null;
  graceUntil: string | null;
  deactivatedAt: string | null;
  defaultGraceDays: number;
  trialDays: number;
  retentionDays: number;
  /** Site de paiement (https). Nul : le bouton de l'application est grisé. */
  payUrl?: string | null;
  /** Codes d'activation remis pour un paiement (absent avant la migration 096 : 3). */
  codesPerPayment?: number;
  updatedBy: number | null;
  updatedAt: string | null;
}

export interface BillingSettingsResponse {
  settings: BillingSettingsRow;
  phase: BillingPhase;
  /** Régime en vigueur (absent d'un serveur antérieur : Alanya Plus). */
  model?: BillingModel;
  /** Fournisseur de paiement actif (variable PAYMENT_PROVIDER du serveur). */
  provider: string;
  /**
   * Code qui empêche l'activation, ou null : BILLING_PROVIDER_SIMULATED (régime 1)
   * ou BILLING_CODE_SECRET_MISSING (régime 2).
   */
  activationBlockedBy: string | null;
  /** Ce que l'activation déclencherait aujourd'hui. */
  preview: { accounts: number; verifiedBadges: number };
}

/** Corps de PUT /admin/billing/settings — snake_case, comme le lit le serveur. */
export interface BillingSettingsPatch {
  default_grace_days?: number;
  trial_days?: number;
  retention_days?: number;
  /** Adresse https du site de paiement ; null ou vide l'efface. */
  pay_url?: string | null;
  /** Codes remis pour un paiement, de 1 à 10. */
  codes_per_payment?: number;
}

export interface BillingFeature {
  code: string;
  nameI18n: Translations;
  descriptionI18n: Translations | null;
  isPaid: number;
  /** Livrée par le code : ne se règle pas depuis le panneau. */
  isAvailable: number;
  sortOrder: number;
}

export interface BillingFeaturePatch {
  is_paid?: boolean;
  name_i18n?: Translations;
  description_i18n?: Translations | null;
  sort_order?: number;
}

export interface BillingPlan {
  id: number;
  code: string;
  nameI18n: Translations;
  durationMonths: number;
  priceAmount: number;
  currency: string;
  reminderDays: number;
  isActive: number;
  isFeatured: number;
  sortOrder: number;
  storeProductIos: string | null;
  storeProductAndroid: string | null;
  features: string[];
  /**
   * Espace du coffre-fort accordé par ce plan, en octets (migration 103).
   * Null : l'espace gratuit. Absent d'un serveur antérieur au coffre.
   */
  safeboxBytes?: number | string | null;
  updatedAt?: string;
}

/** Corps de POST / PUT /admin/billing/plans — snake_case. */
export interface BillingPlanPayload {
  code: string;
  name_i18n: Translations;
  duration_months: number;
  price_amount: number;
  currency?: string;
  reminder_days: number;
  is_active?: boolean;
  is_featured?: boolean;
  sort_order?: number;
  store_product_ios?: string | null;
  store_product_android?: string | null;
  features?: string[];
  safebox_bytes?: number | null;
}

export type BillingPaymentStatus = 'created' | 'pending' | 'succeeded' | 'failed' | 'expired' | 'refunded';

/** Ce qu'un paiement achète : un abonnement, ou un numéro Alanya choisi (sans plan). */
export type BillingPaymentProduct = 'plus' | 'phone';

/** Ligne de GET /admin/billing/payments. Le numéro arrive déjà masqué. */
export interface BillingPaymentRow {
  id: number;
  alanyaId: number;
  userName: string | null;
  /** Absent d'un serveur antérieur au numéro choisi : c'était alors toujours un abonnement. */
  product?: BillingPaymentProduct;
  /** Null pour un achat de numéro. */
  plan: string | null;
  provider: string;
  channel: string | null;
  msisdn: string | null;
  amount: number;
  currency: string;
  status: BillingPaymentStatus;
  providerRef: string | null;
  /** INSUFFICIENT_FUNDS, USER_DECLINED, TIMEOUT… */
  failureCode: string | null;
  createdAt: string;
  confirmedAt: string | null;
}

export type BillingSubscriberFilter = 'active' | 'expiring' | 'expired' | 'all';

export interface BillingSubscriberRow {
  alanyaId: number;
  userName: string | null;
  alanyaPhone: string | null;
  plan: string | null;
  currentEnd: string;
  autoRenew: boolean;
  renewChannel: string | null;
  purgeAfter: string | null;
}

/** 0 paiement, 1 essai, 2 offert, 3 compensation, 4 code d'activation. */
export type BillingPeriodSource = 0 | 1 | 2 | 3 | 4;

export interface BillingPeriodRow {
  id: number;
  plan: string;
  startsAt: string;
  endsAt: string;
  source: BillingPeriodSource;
  /** false = période offerte sans la coche. */
  grantsBadge?: boolean;
  paymentId: number | null;
  reason: string | null;
  grantedByName: string | null;
}

export interface BillingEntitlementPeriod {
  plan: string | null;
  startsAt: string;
  endsAt: string;
  source: number;
  autoRenew: boolean;
}

/**
 * Droits d'un compte, tels que l'application les reçoit — mais convertis en
 * camelCase, clés de `features` comprises (`verified_badge` → `verifiedBadge`).
 */
export interface BillingEntitlements {
  phase: BillingPhase;
  /** Absent d'un serveur antérieur à la migration 090 : Alanya Plus. */
  model?: BillingModel;
  /** Essai du compte (régime 2) : sa fin, et s'il court encore. Nul hors régime 2. */
  trial?: { endsAt: string; active: boolean } | null;
  graceUntil: string | null;
  period: BillingEntitlementPeriod | null;
  upcoming: BillingEntitlementPeriod | null;
  exempt: boolean;
  features: Record<string, boolean>;
  validUntil: string | null;
  lapsedAt?: string | null;
  /** Compte de BILLING_TEST_USERS : voit la phase payante interrupteur éteint. */
  tester?: boolean;
}

// ── Codes d'activation (régime essai) ──

export type BillingCodeStatus = 'available' | 'redeemed' | 'revoked' | 'expired';

/** Le code en clair n'existe jamais ici : seulement ses quatre derniers symboles. */
export interface BillingCodeRow {
  id: number;
  hint: string;
  status: BillingCodeStatus;
  label: string | null;
  source: 'web' | 'admin';
  planCode: string;
  durationMonths: number;
  amountPaid: number;
  currency: string;
  orderRef: string | null;
  buyerContact: string | null;
  createdAt: string;
  expiresAt: string;
  redeemedBy: number | null;
  redeemedByName: string | null;
  redeemedAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
}

export interface BillingCodesResponse {
  total: number;
  rows: BillingCodeRow[];
}

export interface BillingCodeFilter {
  status?: BillingCodeStatus;
  search?: string;
  limit?: number;
  offset?: number;
}

/** Corps de POST /admin/billing/codes — snake_case. */
export interface BillingCodesPayload {
  count: number;
  label?: string;
  validity_days?: number;
  amount_paid?: number;
  /** L'offre des codes (24/12/2026) ; absent : celle mise en avant. */
  plan_id?: number;
}

/** Réponse de la génération : les codes en clair, une seule fois. */
export interface BillingCodesGenerated {
  codes: { id: number; code: string; hint: string }[];
  plan: { code: string; durationMonths: number; price: number; currency: string } | null;
  expiresAt: string;
}

// ── Vérification d'identité ──

export type VerificationQueue = 'pending' | 'documents' | 'renamed' | 'decided' | 'all';

export type VerificationRequestStatus =
  | 'pending' | 'document_requested' | 'approved' | 'refused' | 'cancelled' | 'revoked';

/** Ligne de GET /admin/verifications et de l'historique d'un compte. */
export interface VerificationRow {
  id: number;
  alanyaId: number;
  userName: string | null;
  pseudo: string | null;
  avatarUrl: string | null;
  accountType: number;
  targetType: number;
  claimedName: string;
  nameAtApproval: string | null;
  /** Approuvé, mais le nom affiché a changé depuis : à réexaminer. */
  nameChanged: boolean;
  status: VerificationRequestStatus;
  reason: string | null;
  revokeReason: string | null;
  reviewerName: string | null;
  documents: number;
  createdAt: string;
  decidedAt: string | null;
  revokedAt: string | null;
}

export interface VerificationDocument {
  id: number;
  /** 1 pièce d'identité, 4 selfie avec la pièce. */
  docType: number;
  mime: string;
  size: number;
  uploadedAt: string;
  purgeAfter: string | null;
  purged: boolean;
  /** Nombre d'ouvertures déjà journalisées. */
  views: number;
}

export interface VerificationDetail {
  request: VerificationRow;
  user: {
    alanyaId: number;
    nom: string;
    pseudo: string;
    avatarUrl: string | null;
    alanyaPhone: string | null;
    accountType: number;
    verificationStatus: number;
    verifiedUntil: string | null;
    createdAt: string | null;
  } | null;
  documents: VerificationDocument[];
  history: VerificationRow[];
}

export interface VerificationCount {
  pending: number;
  documents: number;
  renamed: number;
}

// ── Sécurité ──
//
// GET / PUT /admin/security-settings. Deux bascules : la connexion par mot de
// passe réservée aux téléphones déjà enrôlés, et l'adresse e-mail obligatoire
// à l'inscription (migration 117 ; false tant qu'elle n'est pas jouée).

export interface SecuritySettings {
  deviceBindingEnabled: boolean;
  signupEmailRequired: boolean;
  /**
   * Niveau minimal de l'application (`kNiveauApp` côté Flutter). En dessous,
   * l'application affiche « Mettez à jour Alanya ». 0 : aucun blocage.
   * Absent tant que le serveur n'a pas la migration 127.
   */
  appNiveauMin?: number;
  /** Lien de l'écran de mise à jour (https) ; null : la release « apk » du dépôt. */
  appMajUrl?: string | null;
  updatedAt: string;
}

/** Corps du PUT : seuls les réglages présents sont écrits. */
export type SecuritySettingsPatch = Partial<
  Pick<
    SecuritySettings,
    "deviceBindingEnabled" | "signupEmailRequired" | "appNiveauMin" | "appMajUrl"
  >
>;

/** GET /admin/users/:id/billing — la carte « Abonnement et coche ». */
/** Un changement de numéro Alanya, acheté ou fait par l'administration. */
export interface PhoneHistoryEntry {
  id: number;
  oldPhone: string;
  newPhone: string;
  source: 'purchase' | 'admin';
  changedAt: string;
  changedByName: string | null;
  /** Montant payé, pour un achat. */
  amount: number | null;
  currency: string | null;
}

/** GET /admin/users/:id/phone-history */
export interface UserPhoneHistoryResponse {
  quarantineDays: number;
  /** Changement payé dont le numéro a été pris entre-temps : l'utilisateur doit en choisir un autre. */
  pendingCredit: { orderId: number; createdAt: string } | null;
  history: PhoneHistoryEntry[];
}

export interface UserBillingResponse {
  entitlements: BillingEntitlements;
  subscriber: {
    currentEnd: string | null;
    autoRenew: boolean;
    renewChannel: string | null;
    purgeAfter: string | null;
  } | null;
  badgeRevocation: {
    revokedAt: string;
    reason: string;
    revokedByName: string | null;
  } | null;
  periods: BillingPeriodRow[];
  payments: BillingPaymentRow[];
}

// ── Stickers (type de message 10) ──
//
// Réponses de /admin/sticker-*, déjà converties en camelCase par lib/api.ts.
// Les clés de langue (fr, en, zh) n'ont pas de `_` : elles traversent la
// conversion intactes. Les corps envoyés partent en snake_case explicite, comme
// le serveur les lit (cf. CONTRAT-STICKERS.md §7).

/** `sticker_pack.status` : 0 brouillon, 1 publié, 2 archivé. */
export type StickerPackStatus = 0 | 1 | 2;

/** `sticker_pack.visibility` : 0 officiel, 1 privé, 2 lien. */
export type StickerPackVisibility = 0 | 1 | 2;

/** `sticker_asset.status` : 0 actif, 1 retiré. */
export type StickerAssetStatus = 0 | 1;

export interface StickerPackRow {
  id: number;
  code: string;
  nameI18n: Translations;
  descriptionI18n: Translations | null;
  author: string | null;
  /** Sticker choisi comme vignette ; null tant qu'aucun n'est désigné. */
  coverStickerId: number | null;
  /** Vignette déjà résolue par le serveur, ou null. */
  coverUrl: string | null;
  isPremium: 0 | 1;
  visibility: StickerPackVisibility;
  status: StickerPackStatus;
  shareToken: string | null;
  sortOrder: number;
  version: number;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  stickerCount: number;
  /** Poids cumulé des fichiers actifs, en octets. */
  totalBytes?: number;
  /** Nombre de stickers animés du pack ; optionnel (ignoré s'il est absent). */
  animatedCount?: number;
}

export interface StickerPackSticker {
  id: number;
  position: number;
  emoji: string;
  nameI18n: Translations;
  assetId: number;
  assetStatus: StickerAssetStatus;
  url: string;
  thumbUrl: string | null;
  width: number | null;
  height: number | null;
  bytes: number | null;
  /** 1 = WebP animé (`sticker_asset.animated`). Absent chez un ancien serveur : statique. */
  animated?: 0 | 1 | boolean;
  /** Nombre d'images ; optionnel, fourni seulement si le serveur le connaît. */
  frames?: number | null;
  /** Durée d'un tour, en millisecondes ; optionnelle, comme `frames`. */
  durationMs?: number | null;
}

export interface StickerPackDetail {
  pack: StickerPackRow;
  stickers: StickerPackSticker[];
}

/** Corps de POST /admin/sticker-packs — snake_case, comme le lit le serveur. */
export interface StickerPackCreatePayload {
  /** Laisser vide : le serveur en dérive un depuis le nom. */
  code?: string;
  name_i18n: Translations;
  description_i18n?: Translations | null;
  author?: string | null;
  is_premium?: boolean;
  sort_order?: number;
}

/** Corps de PATCH /admin/sticker-packs/:id. */
export interface StickerPackPatchPayload {
  name_i18n?: Translations;
  description_i18n?: Translations | null;
  author?: string | null;
  is_premium?: boolean;
  sort_order?: number;
  cover_sticker_id?: number | null;
}

/** Corps de PATCH /admin/stickers/:id. */
export interface StickerPatchPayload {
  emoji?: string;
  position?: number;
  name_i18n?: Translations;
}

/** Un sticker créé par un envoi multiple — POST /admin/sticker-packs/:id/stickers. */
export interface StickerUploaded {
  id: number;
  position: number;
  bytes: number;
  /** true si le fichier existait déjà (déduplication par propriétaire). */
  reutilise: boolean;
  /** Le fichier déposé est un WebP animé ; optionnel. */
  animated?: 0 | 1 | boolean;
  frames?: number | null;
  durationMs?: number | null;
}

/** Réglages de lancement — GET /admin/sticker-settings. */
export interface StickerSettings {
  id: number;
  enabled: 0 | 1;
  creationEnabled: 0 | 1;
  animatedEnabled: 0 | 1;
  minAppVersion: string | null;
  updatedBy: number | null;
  updatedAt: string | null;
}

/** Corps de PUT /admin/sticker-settings — sous-ensemble, en snake_case. */
export interface StickerSettingsPatch {
  enabled?: boolean;
  creation_enabled?: boolean;
  animated_enabled?: boolean;
  min_app_version?: string | null;
}

/** Un signalement de sticker perso — GET /admin/sticker-reports. */
export interface StickerReportRow {
  id: number;
  assetId: number;
  reporterId: number;
  /** Motif TINYINT côté base ; à défaut une chaîne, affichée telle quelle. */
  reason: number | string;
  status: number;
  createdAt: string | null;
  assetStatus: StickerAssetStatus;
  url: string;
  thumbUrl: string | null;
  reporterNom: string | null;
  reporterPseudo: string | null;
}

/** Corps d'un 422 STICKER_PACK_INCOMPLETE à la publication. */
export interface StickerPackIncomplete {
  error: string;
  code: "STICKER_PACK_INCOMPLETE";
  missing: string[];
}

// ── Documents sensibles : enquête par empreinte (super-admin) ─────────────

export type GesteSensible = "CONSULTATION" | "TELECHARGEMENT" | "PARTAGE" | "TRANSFERT";
export type CompteStatut = "actif" | "banni" | "suppression_programmee" | "supprime";

export interface EmpreintePersonne {
  id: number;
  nom: string | null;
  pseudo: string | null;
  numero: string | null;
  avatarUrl: string | null;
  typeCompte: number | null;
  statut: CompteStatut;
  suppressionPrevueLe: string | null;
}

export interface EmpreinteSession {
  appareilId: string;
  /** false : session d'avant la migration 026, ou effacée avec le compte. */
  connue: boolean;
  nom?: string | null;
  plateforme?: string | null;
  ip?: string | null;
  connexion?: "password" | "register" | "qr" | null;
  ouverteLe?: string | null;
  derniereActivite?: string | null;
  revoqueeLe?: string | null;
  autresComptes?: { id: number; nom: string | null; numero: string | null }[];
}

export interface EmpreinteEvenement {
  id: number;
  geste: GesteSensible;
  date: string;
  empreinte: string | null;
  appareil: string | null;
  cetteCopie: boolean;
  personne: { id: number; nom: string | null; numero: string | null; supprime: boolean };
}

export interface EmpreinteFiche {
  empreinte: string;
  geste: GesteSensible;
  date: string;
  appareil: string | null;
  auteur: EmpreintePersonne;
  expediteur: EmpreintePersonne;
  session: EmpreinteSession | null;
  document: {
    msgID: number;
    nom: string | null;
    type: number | null;
    taille: number | null;
    envoyeLe: string | null;
    etat: "present" | "supprime" | "purge";
  };
  conversation: { id: number; existe: boolean; groupe: boolean | null; nom: string | null; membres: number };
  historique: { tronque: boolean; evenements: EmpreinteEvenement[] };
  sortiesAuteur: {
    total: number;
    dernieres: { empreinte: string; geste: GesteSensible; date: string; document: { msgID: number; nom: string | null } }[];
  };
  verifications: { date: string; motif: string | null; trouvee: boolean; admin: { id: number; nom: string | null } | null }[];
}

export interface DocumentsSensiblesResume {
  consultations: number;
  copies: number;
  derniereCopie: string | null;
  copiesDeSesEnvois: number;
}

// ── Coffre-fort (GET /admin/safebox) ────────────────────────────────────────

export type SafeboxFamily = 'photos' | 'videos' | 'audios' | 'documents';

export type SafeboxStorageMode = 'mega' | 'r2' | 'split';

export interface SafeboxProviderStats {
  /** Le serveur a les clés de ce fournisseur (pour Cloudflare : SAFEBOX_R2_*). */
  configured: boolean;
  bytes: number;
  blobs: number;
  /** Octets téléchargés depuis ce fournisseur sur 30 jours ; null sans la migration 118. */
  egressBytes30d: number | null;
}

export interface SafeboxAdminSettings {
  baseQuotaBytes: number;
  maxFileBytes: number;
  maxFileBytesPlus: number;
  maxDepth: number;
  maxFolders: number;
  /** Budget de sortie sur 24 h (migration 118) : un fichier sort au plus ce facteur × sa taille ; 0 = sans limite. */
  egressFileFactor: number;
  /** … jamais moins que ce plancher, pour ne pas gêner les petits fichiers. */
  egressFileFloorBytes: number;
  /** Ce que les partages d'un expéditeur font sortir par 24 h ; 0 = sans limite. */
  egressSenderDailyBytes: number;
  egressSenderDailyBytesPlus: number;
  /** Tout ce qu'un compte télécharge par jour (ses fichiers compris), en fois l'espace de son coffre ; repart à minuit (Douala) depuis le 21/12/2026 ; 0 = sans limite (migration 119). */
  egressPersonalQuotaFactor: number;
  /** Téléchargements d'un compte par mois calendaire, en fois l'espace offert ; 0 = sans limite (migration 123). Absent d'un ancien serveur. */
  egressMonthlyFactor?: number;
  /** Migration 132 : sa propre musique offerte par mois, en octets. */
  egressMusicFreeBytes?: number;
  /** Téléchargements permis par personne et par jour pour un même partage ; 0 = sans limite. Absent d'un ancien serveur. */
  shareDownloadsPerDay?: number;
  /** Où vont les nouveaux fichiers (migration 121) : tout MEGA, tout Cloudflare, ou répartis par compte. */
  storageMode: SafeboxStorageMode;
  /** Mode « répartir » : part des comptes chez Cloudflare (0 à 100). */
  storageR2Percent: number;
  /** Plafonds de ce que le coffre stocke chez chacun ; 0 = sans plafond. */
  storageMegaCapBytes: number;
  storageR2CapBytes: number;
  extensions: Record<SafeboxFamily, string[]>;
  lastReconcileAt: string | null;
}

export interface SafeboxAdmin {
  totals: {
    vaults: number;
    files: number;
    /** Ce qui compte dans les espaces des inscrits (corbeille comprise). */
    countedBytes: number;
    trashBytes: number;
    /** Ce que MEGA stocke réellement, chaque fichier une fois : ce qui est facturé. */
    megaBytes: number;
    pendingUploads: number;
    shares30d: number;
    shareDownloads30d: number;
    /** Fichiers dont le contenu manquait chez MEGA au dernier rapprochement ; null sans la migration 106. */
    lostFiles: number | null;
    /** Octets remis aux téléchargements (estimation, migration 118) ; null sans la migration. */
    egressBytes24h: number | null;
    egressBytes30d: number | null;
  };
  /** Les 50 plus récents de ces fichiers, pour prévenir leurs propriétaires. */
  lost: Array<{
    fileId: number; name: string; family: SafeboxFamily; alanyaID: number;
    ownerName: string | null; plainBytes: number; lostAt: string;
  }> | null;
  byFamily: Record<SafeboxFamily, { files: number; bytes: number }>;
  topUsers: Array<{ alanyaID: number; name: string | null; phone: string | null; files: number; bytes: number }>;
  settings: SafeboxAdminSettings;
  providers?: Record<'mega' | 'r2', SafeboxProviderStats>;
  /** Le mois en cours (migration 123) ; null sans la migration, absent d'un ancien serveur. */
  egressMonth?: SafeboxEgressMonth | null;
  /** Demandes d'aide ouvertes pour un code PIN oublié (migration 125) ; null sans la migration. */
  pinHelp?: SafeboxPinHelpRequest[] | null;
}

export interface SafeboxTopDownloader {
  alanyaID: number;
  name: string | null;
  phone: string | null;
  ownBytes: number;
  receivedBytes: number;
  keptBytes: number;
  bytes: number;
  /** Dernière alerte reçue ce mois-ci : 0, 80 ou 100. */
  alertLevel: number;
}

export interface SafeboxEgressMonth {
  /** AAAA-MM, heure de Douala. */
  period: string;
  bytes: number;
  accountsAt80: number;
  accountsAt100: number;
  topDownloaders: SafeboxTopDownloader[];
}

/** Téléchargements face à une limite ; limitBytes null = sans limite. */
export interface SafeboxEgressWindow {
  usedBytes: number;
  limitBytes: number | null;
  resetsAt: string;
}

/** GET /admin/users/:id/safebox — le coffre d'un inscrit. */
export interface UserSafebox {
  /** false : l'inscrit n'a jamais ouvert son coffre. */
  vault: boolean;
  quotaBytes: number;
  plus: boolean;
  usedBytes: number;
  trashBytes: number;
  originalBytes: number;
  egress: { day: SafeboxEgressWindow | null; month: SafeboxEgressWindow | null };
  /** Code PIN : null tant que l'inscrit n'a pas demandé d'aide (décision du 21/12/2026). */
  pin?: UserSafeboxPin | null;
  /** Compte qui ouvre l'administration : peut recevoir un espace choisi (lot 5). */
  staff?: boolean;
  /** Espace donné par le super-admin ; null : la règle commune. */
  overrideBytes?: number | null;
  /** Le coffre dépasse son espace : le surplus part à cette date (60 jours). */
  surplusPurgeAt?: string | null;
}

export interface UserSafeboxPin {
  enabled: boolean;
  /** Essais ratés d'affilée. */
  failedCount: number;
  /** Attente en cours après trop d'essais ; null sinon. */
  lockedUntil: string | null;
  /** 10 essais ratés : seul le code reçu par e-mail débloque. */
  emailOnly: boolean;
  /** La demande d'aide de l'inscrit : sans elle, le serveur ne rend rien du code PIN. */
  help: SafeboxPinHelp;
}

/** Une demande d'aide pour un code PIN oublié (migration 125). */
export interface SafeboxPinHelp {
  id: number;
  createdAt: string;
  /** Retrait possible à partir de (demande + 24 h). */
  availableAt: string;
  expiresAt: string;
  message: string | null;
}

export interface SafeboxPinHelpRequest extends SafeboxPinHelp {
  alanyaID: number;
  name: string | null;
  phone: string | null;
}

/** Corps de PUT /admin/safebox/settings — snake_case, champs facultatifs. */
export interface SafeboxSettingsPayload {
  base_quota_bytes?: number;
  max_file_bytes?: number;
  max_file_bytes_plus?: number;
  max_depth?: number;
  max_folders?: number;
  egress_file_factor?: number;
  egress_file_floor_bytes?: number;
  egress_sender_daily_bytes?: number;
  egress_sender_daily_bytes_plus?: number;
  egress_personal_quota_factor?: number;
  egress_monthly_factor?: number;
  egress_music_free_bytes?: number;
  share_downloads_per_day?: number;
  storage_mode?: SafeboxStorageMode;
  storage_r2_percent?: number;
  storage_mega_cap_bytes?: number;
  storage_r2_cap_bytes?: number;
  extensions?: Record<SafeboxFamily, string[]> | null;
}

/** GET /admin/reports/:id/safebox — le fichier du coffre d'un signalement. */
export interface ReportSafebox {
  id: number;
  conversationId: number;
  senderId: number;
  name: string;
  mime: string | null;
  family: SafeboxFamily;
  plainBytes: number;
  createdAt: string;
  /** Partage retiré par la modération. */
  revokedAt: string | null;
  /** Plus aucun fichier en base (supprimé par l'expéditeur, ou partout par la modération). */
  fileDeleted: boolean;
  trashed: boolean;
  /** Coffres qui le contiennent (expéditeur et copies enregistrées). */
  vaults: number;
  /** Partages encore actifs de ce contenu, tous expéditeurs confondus. */
  activeShares: number;
  /** Destinataires qui l'ont reçu ; null sans la migration 104. */
  recipients: number | null;
  /** Aperçu déchiffré par le serveur (data:image/…), ou null. */
  preview: string | null;
  previewError: boolean;
}
