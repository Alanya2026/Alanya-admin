/**
 * Libellés des rôles d'administration.
 *
 * `type_compte` vient du serveur : 0 utilisateur, 1 admin, 2 super-admin,
 * 3 gestionnaire du coffre-fort, 4 gestionnaire des diffusions (22/12/2026).
 * Numérotés après le super-admin, les deux gestionnaires ne sont pas « au-dessus »
 * de lui : rien ne doit comparer `type_compte` avec `>=` pour dire super-admin.
 * Le panneau ne décide de rien ici, il traduit seulement le nombre pour
 * l'afficher. Un type inconnu garde un libellé neutre plutôt que de faire
 * apparaître « undefined » dans le bandeau.
 */
export interface AdminRoleMeta {
  label: string;
  description: string;
}

const ROLES: Record<number, AdminRoleMeta> = {
  0: {
    label: "Utilisateur",
    description: "Compte sans accès à l'administration.",
  },
  1: {
    label: "Administrateur",
    description: "Accès au quotidien : modération, comptes et diffusions.",
  },
  2: {
    label: "Super-administrateur",
    description: "Accès complet, y compris les actions sensibles.",
  },
  3: {
    label: "Gestionnaire du coffre-fort",
    description:
      "Page Coffre-fort, demandes d'aide pour le code PIN, fiches des inscrits en lecture seule, suppression des fichiers signalés.",
  },
  4: {
    label: "Gestionnaire des diffusions",
    description: "Diffusions (préparer, envoyer, annuler), messages de bienvenue, aide à la rédaction.",
  },
};

export interface RoleOption extends AdminRoleMeta {
  value: number;
  /** Les deux profils ajoutés le 22/12/2026 : marqués « Nouveau ». */
  isNew: boolean;
  /** Le menu que voit ce profil, quand il est limité. */
  menu: string | null;
}

/**
 * Les cinq rôles, dans l'ordre de la fenêtre « Changer le rôle » : du moins au
 * plus étendu, les deux profils limités avant l'administrateur.
 */
export const ROLE_OPTIONS: RoleOption[] = [
  { value: 0, ...ROLES[0], isNew: false, menu: null },
  { value: 3, ...ROLES[3], isNew: true, menu: "Coffre-fort, Signalements du coffre, Utilisateurs, Mon profil" },
  { value: 4, ...ROLES[4], isNew: true, menu: "Diffusions, Bienvenue, Mon profil" },
  { value: 1, ...ROLES[1], isNew: false, menu: null },
  { value: 2, ...ROLES[2], isNew: false, menu: null },
];

export function adminRole(typeCompte: number): AdminRoleMeta {
  return (
    ROLES[typeCompte] ?? {
      label: "Rôle inconnu",
      description: "Ce type de compte n'a pas de libellé connu.",
    }
  );
}
