import { describe, it, expect } from "vitest";
import { buildSidebar, firstAllowedHref, navItemAllowed, REPORTS_NAV } from "./nav";
import { ROLE_OPTIONS, adminRole } from "./admin-role";
import { ROLE_LABELS } from "./account-labels";

/** Les permissions des deux profils limités, telles que le serveur les rend (22/12/2026). */
const COFFRE = ["profile.password", "profile.read", "profile.update", "safebox.delete", "safebox.pin",
  "safebox.read", "safebox.reports", "users.read"];
const DIFFUSION = ["ai.editorial", "broadcasts.cancel", "broadcasts.read", "broadcasts.send", "official.read",
  "profile.password", "profile.read", "profile.update", "villes.read", "welcome.backfill", "welcome.draft",
  "welcome.publish", "welcome.read", "welcome.status"];
const canFrom = (perms: string[]) => (p: string) => perms.includes(p);

describe("profils limités (gestionnaire du coffre-fort, gestionnaire des diffusions)", () => {
  it("« Signalements » s'ouvre avec reports.read ou safebox.reports", () => {
    expect(navItemAllowed(REPORTS_NAV, canFrom(["reports.read"]))).toBe(true);
    expect(navItemAllowed(REPORTS_NAV, canFrom(["safebox.reports"]))).toBe(true);
    expect(navItemAllowed(REPORTS_NAV, canFrom(["users.read"]))).toBe(false);
    expect(navItemAllowed({ permission: "users.read" }, canFrom(["users.read"]))).toBe(true);
  });

  it("le menu du gestionnaire du coffre : Utilisateurs, Signalements, Coffre-fort", () => {
    const { pinned, groups } = buildSidebar({ pinnedHrefs: ["/dashboard", "/users", "/reports"], can: canFrom(COFFRE) });
    const hrefs = [...pinned, ...groups.flatMap((g) => g.items)].map((i) => i.href).sort();
    expect(hrefs).toEqual(["/reports", "/safebox", "/users"]);
  });

  it("le menu du gestionnaire des diffusions : Diffusions et Bienvenue", () => {
    const { pinned, groups } = buildSidebar({ pinnedHrefs: ["/dashboard", "/users", "/reports"], can: canFrom(DIFFUSION) });
    const hrefs = [...pinned, ...groups.flatMap((g) => g.items)].map((i) => i.href).sort();
    expect(hrefs).toEqual(["/broadcasts", "/welcome"]);
  });

  it("chacun arrive sur sa première page permise, pas sur le tableau de bord", () => {
    expect(firstAllowedHref(canFrom(COFFRE))).toBe("/users");
    expect(firstAllowedHref(canFrom(DIFFUSION))).toBe("/broadcasts");
    expect(firstAllowedHref(canFrom(["stats.read"]))).toBe("/dashboard");
    expect(firstAllowedHref(canFrom([]))).toBe("/profile");
  });

  it("la fenêtre « Changer le rôle » propose les cinq rôles, les deux nouveaux marqués", () => {
    expect(ROLE_OPTIONS.map((r) => r.value)).toEqual([0, 3, 4, 1, 2]);
    expect(ROLE_OPTIONS.filter((r) => r.isNew).map((r) => r.value)).toEqual([3, 4]);
    for (const r of ROLE_OPTIONS.filter((x) => x.isNew)) expect(r.menu).toBeTruthy();
    expect(adminRole(3).label).toBe("Gestionnaire du coffre-fort");
    expect(adminRole(4).label).toBe("Gestionnaire des diffusions");
    expect(ROLE_LABELS[3]).toBe("Gestionnaire du coffre-fort");
    expect(ROLE_LABELS[4]).toBe("Gestionnaire des diffusions");
  });
});
