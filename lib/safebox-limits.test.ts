import { describe, expect, it } from "vitest";
import { aideDisponible, dateDouala, etatDuPin, exempleFacteur, niveau, nomDuMois, octets, pourcentage } from "./safebox-limits";

const Gio = 1024 ** 3;
const Mio = 1024 ** 2;

describe("octets", () => {
  it("comme l'application, virgule décimale", () => {
    expect(octets(0)).toBe("0 o");
    expect(octets(350 * Mio)).toBe("350 Mo");
    expect(octets(2.4 * Gio)).toBe("2,4 Go");
    expect(octets(3 * Gio)).toBe("3 Go");
  });
});

describe("exempleFacteur", () => {
  it("par mois : offert et Plus", () => {
    expect(exempleFacteur("3", Gio, "mois")).toBe("1 Go offert → 3 Go par mois · 25 Go avec Plus → 75 Go.");
  });
  it("par jour", () => {
    expect(exempleFacteur("3", Gio, "jour")).toBe("1 Go offert → 3 Go par jour · 25 Go avec Plus → 75 Go.");
  });
  it("0 = sans limite ; saisie fausse = rien", () => {
    expect(exempleFacteur("0", Gio, "mois")).toBe("Sans limite.");
    expect(exempleFacteur("2,5", Gio, "mois")).toBeNull();
    expect(exempleFacteur("", Gio, "mois")).toBeNull();
  });
  it("espace offert non entier ; Plus pas plus grand : pas de seconde partie", () => {
    expect(exempleFacteur("2", 1.5 * Gio, "mois")).toBe("1,5 Go offert → 3 Go par mois · 25 Go avec Plus → 50 Go.");
    expect(exempleFacteur("2", 30 * Gio, "mois")).toBe("30 Go offert → 60 Go par mois.");
  });
});

describe("pourcentage et niveau", () => {
  it("sans limite : null et ok", () => {
    expect(pourcentage(5 * Gio, null)).toBeNull();
    expect(niveau(5 * Gio, null)).toBe("ok");
  });
  it("paliers 80 % et 100 %, au-delà possible (ses propres fichiers)", () => {
    expect(pourcentage(2.4 * Gio, 3 * Gio)).toBe(80);
    expect(niveau(2.39 * Gio, 3 * Gio)).toBe("ok");
    expect(niveau(2.4 * Gio, 3 * Gio)).toBe("alerte");
    expect(niveau(3 * Gio, 3 * Gio)).toBe("atteint");
    expect(pourcentage(4 * Gio, 3 * Gio)).toBe(133);
  });
});

describe("nomDuMois", () => {
  it("en français", () => {
    expect(nomDuMois("2026-12")).toBe("décembre 2026");
    expect(nomDuMois("2027-01")).toBe("janvier 2027");
    expect(nomDuMois("2026-13")).toBe("2026-13");
  });
});

describe("etatDuPin", () => {
  const t = new Date("2026-12-21T10:00:00Z");
  it("ancien serveur, désactivé, activé", () => {
    expect(etatDuPin(null, t)).toBeNull();
    expect(etatDuPin({ enabled: false, lockedUntil: null, emailOnly: false, failedCount: 0 }, t)).toBe("Désactivé");
    expect(etatDuPin({ enabled: true, lockedUntil: null, emailOnly: false, failedCount: 0 }, t)).toBe("Activé");
    expect(etatDuPin({ enabled: true, lockedUntil: null, emailOnly: false, failedCount: 2 }, t)).toBe("Activé · 2 essai(s) raté(s)");
  });
  it("attente à l'heure de Douala, ou e-mail seulement", () => {
    expect(etatDuPin({ enabled: true, lockedUntil: "2026-12-21T10:15:00Z", emailOnly: false, failedCount: 5 }, t))
      .toBe("Activé · en attente jusqu'à 11:15 (trop d'essais)");
    expect(etatDuPin({ enabled: true, lockedUntil: null, emailOnly: true, failedCount: 10 }, t))
      .toBe("Bloqué : trop d'essais, déblocage par e-mail seulement");
  });
});

describe("demande d'aide", () => {
  it("retrait possible 24 h après, heure de Douala", () => {
    const aide = { availableAt: "2026-12-22T09:05:00Z" };
    expect(aideDisponible(aide, new Date("2026-12-22T09:04:59Z"))).toBe(false);
    expect(aideDisponible(aide, new Date("2026-12-22T09:05:00Z"))).toBe(true);
    expect(aideDisponible(null)).toBe(false);
    expect(dateDouala("2026-12-22T09:05:00Z")).toContain("10:05");
  });
});
