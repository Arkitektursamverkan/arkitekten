import { describe, expect, it } from "vitest";
import {
  authKonfigUrMiljö,
  avslutaInloggning,
  användareUrIdToken,
  devAnvändare,
  läsSession,
  påbörjaInloggning,
  rollerFör,
  skapaSession,
  säkerTillbaka,
  verifiera,
  signera,
  SESSION_KAKA,
  type EntraKonfig,
  MAX_GRUPPER,
  entraGrupper,
  gruppurval,
  gästensEpost,
} from "./auth";
import { gästInbjuden } from "./installation";

const k: EntraKonfig = {
  läge: "entra",
  tenantId: "t1",
  clientId: "c1",
  clientSecret: "s",
  basUrl: "https://arkitekten.example.org",
  adminRoller: ["arkitekten.admin"],
  adminGrupper: ["9f1c0000-0000-0000-0000-000000000001"],
  adminKonton: ["admin@example.org"],
};
const HEMLIG = "hemlig";
const nu = Date.UTC(2026, 9, 14, 12);
const jwt = (c: object) => `x.${Buffer.from(JSON.stringify(c)).toString("base64url")}.y`;
const giltig = (extra: object = {}) => ({
  iss: "https://login.microsoftonline.com/t1/v2.0",
  aud: "c1",
  exp: nu / 1000 + 3600,
  nonce: "n",
  oid: "oid-1",
  name: "Test Testsson",
  preferred_username: "test@example.org",
  ...extra,
});

describe("konfigurationen", () => {
  it("utan Entra-uppgifter är driften öppen, som före inloggningen", () => {
    expect(authKonfigUrMiljö({}).läge).toBe("öppen");
  });
  it("med alla tre uppgifterna slås Entra på", () => {
    const c = authKonfigUrMiljö({ ENTRA_TENANT_ID: "t", ENTRA_CLIENT_ID: "c", ENTRA_CLIENT_SECRET: "s" });
    expect(c.läge).toBe("entra");
  });
  it("REGRESSION: på Render var adressen okänd vid första starten – RENDER_EXTERNAL_URL räcker när ARK_BAS_URL saknas", () => {
    expect(authKonfigUrMiljö({ ARK_AUTH: "auto", RENDER_EXTERNAL_URL: "https://arkitekten.onrender.com/" })).toEqual({
      läge: "lokal",
      basUrl: "https://arkitekten.onrender.com",
    });
    const egen = authKonfigUrMiljö({ ARK_AUTH: "lokal", ARK_BAS_URL: "https://ark.example.org", RENDER_EXTERNAL_URL: "https://x.onrender.com" });
    expect(egen).toEqual({ läge: "lokal", basUrl: "https://ark.example.org" });
  });
  it("ARK_AUTH=auto: Entra med alla uppgifterna, annars egna konton – aldrig öppen", () => {
    const entra = authKonfigUrMiljö({ ARK_AUTH: "auto", ENTRA_TENANT_ID: "t", ENTRA_CLIENT_ID: "c", ENTRA_CLIENT_SECRET: "s" });
    expect(entra.läge).toBe("entra");
    expect(authKonfigUrMiljö({ ARK_AUTH: "auto", ENTRA_TENANT_ID: "t", ENTRA_CLIENT_ID: "c" }).läge).toBe("lokal");
    expect(authKonfigUrMiljö({ ARK_AUTH: "auto", ARK_BAS_URL: "https://ark.example.org/" })).toEqual({ läge: "lokal", basUrl: "https://ark.example.org" });
  });
  it("administratörerna kan komma från BOOTSTRAP_ADMIN_EMAILS, som i portalen", () => {
    const c = authKonfigUrMiljö({ ENTRA_TENANT_ID: "t", ENTRA_CLIENT_ID: "c", ENTRA_CLIENT_SECRET: "s", BOOTSTRAP_ADMIN_EMAILS: "Anna@example.org" });
    expect(c.läge === "entra" && c.adminKonton).toEqual(["anna@example.org"]);
  });
  it("REGRESSION: ARK_AUTH=entra med en saknad uppgift får inte falla tillbaka till öppen drift", () => {
    expect(authKonfigUrMiljö({ ARK_AUTH: "entra", ENTRA_TENANT_ID: "t" }).läge).toBe("entra");
  });
});

describe("sessionen", () => {
  it("en signerad kaka läses tillbaka, en ändrad avvisas", () => {
    const s = signera({ a: 1 }, HEMLIG);
    expect(verifiera(s, HEMLIG)).toEqual({ a: 1 });
    expect(verifiera(s.replace(/^./, "A"), HEMLIG)).toBeNull();
    expect(verifiera(s, "annan")).toBeNull();
  });
  it("en utgången session gäller inte", () => {
    const u = devAnvändare("Test Testsson", "user");
    const kaka = `${SESSION_KAKA}=${encodeURIComponent(skapaSession(u, HEMLIG, nu))}`;
    expect(läsSession(kaka, HEMLIG, nu)?.namn).toBe("Test Testsson");
    expect(läsSession(kaka, HEMLIG, nu + 11 * 3600_000)).toBeNull();
  });
  it("tillbaka-adressen är alltid en lokal väg (ingen öppen omdirigering)", () => {
    expect(säkerTillbaka("/#/process/x")).toBe("/#/process/x");
    expect(säkerTillbaka("//ond.se")).toBe("/");
    expect(säkerTillbaka("https://ond.se")).toBe("/");
  });
});

describe("id-token", () => {
  it("ger användaren med oid som id", () => {
    const u = användareUrIdToken(k, giltig(), "n", nu);
    expect(u).toMatchObject({ id: "oid-1", namn: "Test Testsson", epost: "test@example.org", roller: ["user"] });
  });
  it("avvisar fel tenant, fel app, fel nonce och utgången token", () => {
    expect(() => användareUrIdToken(k, giltig({ iss: "https://login.microsoftonline.com/annan/v2.0" }), "n", nu)).toThrow(/utfärdare/);
    expect(() => användareUrIdToken(k, giltig({ aud: "annan" }), "n", nu)).toThrow(/annan app/);
    expect(() => användareUrIdToken(k, giltig(), "fel", nu)).toThrow(/inloggningen/);
    expect(() => användareUrIdToken(k, giltig({ exp: nu / 1000 - 3600 }), "n", nu)).toThrow(/gått ut/);
  });
  it("approllen eller ARK_ADMINS ger admin", () => {
    expect(rollerFör(k, ["Arkitekten.Admin"], ["x"])).toContain("admin");
    expect(rollerFör(k, [], ["oid", "Admin@example.org"])).toContain("admin");
    expect(rollerFör(k, ["Arkitekten.User"], ["x"])).toEqual(["user"]);
    // En grupp i Entra kan också ge admin (ENTRA_ADMIN_GRUPPER).
    expect(rollerFör(k, [], ["x"], ["9F1C0000-0000-0000-0000-000000000001"])).toContain("admin");
    expect(rollerFör(k, [], ["x"], ["en-annan-grupp"])).toEqual(["user"]);
  });
});

describe("hela kodflödet", () => {
  it("state och nonce från starten krävs för att avsluta", async () => {
    const start = påbörjaInloggning(k, HEMLIG, "/#/p", nu);
    const url = new URL(start.url);
    expect(url.searchParams.get("redirect_uri")).toBe("https://arkitekten.example.org/__ark/auth/callback");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    const kaka = start.kaka.split(";")[0];
    const state = url.searchParams.get("state")!;
    const nonce = url.searchParams.get("nonce")!;
    const hämta = (async (_: unknown, init: RequestInit) => {
      expect(String(init.body)).toContain("code_verifier=");
      return new Response(JSON.stringify({ id_token: jwt(giltig({ nonce })) }), { status: 200 });
    }) as unknown as typeof fetch;

    const ok = await avslutaInloggning(k, HEMLIG, kaka, new URLSearchParams({ state, code: "k" }), hämta, nu);
    expect(ok).toMatchObject({ tillbaka: "/#/p", användare: { id: "oid-1" } });

    await expect(
      avslutaInloggning(k, HEMLIG, kaka, new URLSearchParams({ state: "fel", code: "k" }), hämta, nu),
    ).rejects.toThrow(/webbläsaren/);
    await expect(
      avslutaInloggning(k, HEMLIG, undefined, new URLSearchParams({ state, code: "k" }), hämta, nu),
    ).rejects.toThrow(/för lång tid/);
  });
});

describe("inbjudna gäster (B2B)", () => {
  const GÄST = { idp: "https://sts.windows.net/annan-tenant/", oid: "gast-oid", email: "Konsult@Partner.se", preferred_username: "konsult@partner.se", name: "Extern Konsult" };

  /** Kör inloggningen till slut med de anspråken i id-token. */
  async function logga(konfig: EntraKonfig, anspråk: object, ärInbjuden?: (oid: string, epost: string[]) => Promise<boolean>) {
    const start = påbörjaInloggning(konfig, HEMLIG, "/", nu);
    const url = new URL(start.url);
    const hämta = (async () =>
      new Response(JSON.stringify({ id_token: jwt(giltig({ nonce: url.searchParams.get("nonce"), ...anspråk })) }), { status: 200 })) as unknown as typeof fetch;
    const fråga = new URLSearchParams({ state: url.searchParams.get("state")!, code: "k" });
    return avslutaInloggning(konfig, HEMLIG, start.kaka.split(";")[0], fråga, hämta, nu, ärInbjuden);
  }

  it("en gäst som inte är inbjuden avvisas – utan portal, när portalen säger nej och när den inte svarar", async () => {
    await expect(logga(k, GÄST)).rejects.toThrow(/inte inbjudet/);
    await expect(logga(k, GÄST, async () => false)).rejects.toThrow(/inte inbjudet/);
    await expect(logga(k, GÄST, async () => { throw new Error("portalen svarar inte"); })).rejects.toThrow(/inte inbjudet/);
  });

  it("en gäst som portalen har bjudit in loggas in som vanlig användare", async () => {
    const frågor: unknown[] = [];
    const ut = await logga(k, GÄST, async (oid, epost) => {
      frågor.push([oid, epost]);
      return true;
    });
    expect(ut.användare).toMatchObject({ id: "gast-oid", namn: "Extern Konsult", roller: ["user"] });
    // Portalen får kontots id och adresser – adressen gästen bjöds in med först.
    expect(frågor).toEqual([["gast-oid", ["konsult@partner.se"]]]);
  });

  it("portalen tillfrågas aldrig om en medlem, och inte förrän token är godkänd i övrigt", async () => {
    let frågad = 0;
    const fråga = async () => (frågad++, true);
    expect((await logga(k, {}, fråga)).användare.id).toBe("oid-1");
    await expect(logga(k, { ...GÄST, aud: "en-annan-app" }, fråga)).rejects.toThrow(/annan app/);
    await expect(logga(k, { ...GÄST, nonce: "fel" }, fråga)).rejects.toThrow(/hör inte till/);
    expect(frågad).toBe(0);
  });

  it("utan portal: ENTRA_GASTER pekar ut gästerna, med objekt-id eller e-post", async () => {
    const miljö = { ENTRA_TENANT_ID: "t1", ENTRA_CLIENT_ID: "c1", ENTRA_CLIENT_SECRET: "s", ARK_BAS_URL: "https://arkitekten.example.org" };
    const med = (lista: string) => authKonfigUrMiljö({ ...miljö, ENTRA_GASTER: lista }) as EntraKonfig;
    expect((await logga(med("Konsult@partner.se"), GÄST)).användare.id).toBe("gast-oid");
    expect((await logga(med("nagon@annan.se, GAST-OID"), GÄST)).användare.id).toBe("gast-oid");
    await expect(logga(med("nagon@annan.se"), GÄST)).rejects.toThrow(/inte inbjudet/);
    await expect(logga(med(""), GÄST)).rejects.toThrow(/inte inbjudet/);
  });

  it("gästens adresser: e-post först, aldrig #EXT#-namnet", () => {
    expect(gästensEpost({ email: "A@partner.se", preferred_username: "b@partner.se" })).toEqual(["a@partner.se", "b@partner.se"]);
    expect(gästensEpost({ preferred_username: "a_partner.se#EXT#@org.onmicrosoft.com" })).toEqual([]);
    expect(gästensEpost({})).toEqual([]);
  });

  it("frågan till portalen: nyckeln i huvudet, id och adresser i frågan, bara allowed:true är ja", async () => {
    const anrop: { url: string; nyckel: string | null }[] = [];
    const portal = (svar: unknown, status = 200) =>
      (async (url: string, init: RequestInit) => {
        anrop.push({ url, nyckel: new Headers(init.headers).get("x-api-key") });
        return new Response(JSON.stringify(svar), { status });
      }) as unknown as typeof fetch;
    const ea = (f: typeof fetch) => ({ url: "http://portal/api/v1", nyckel: "nyckel", fetch: f });
    expect(await gästInbjuden(ea(portal({ allowed: true })), "gast-oid", ["a@partner.se", "b@partner.se"])).toBe(true);
    expect(anrop[0]).toEqual({
      url: "http://portal/api/v1/installation/external-account?oid=gast-oid&email=a%40partner.se&email=b%40partner.se",
      nyckel: "nyckel",
    });
    expect(await gästInbjuden(ea(portal({ allowed: false })), "x", [])).toBe(false);
    expect(await gästInbjuden(ea(portal({ allowed: "true" })), "x", [])).toBe(false);
    // En äldre portal saknar vägen: det är ett fel, och inloggningen räknar det som nej.
    await expect(gästInbjuden(ea(portal({ detail: "Not Found" }, 404)), "x", [])).rejects.toThrow(/404/);
  });
});

describe("Entra-grupperna i sessionen", () => {
  it("bara giltiga objekt-id, med gemener, utan dubbletter och högst MAX_GRUPPER", () => {
    const g = "AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE";
    expect(entraGrupper([g, g.toLowerCase(), "inte-ett-id", 7])).toEqual({ grupper: [g.toLowerCase()] });
    expect(entraGrupper(undefined)).toEqual({});
    expect(entraGrupper([])).toEqual({});
    const många = Array.from({ length: 60 }, (_, i) => `aaaaaaaa-bbbb-cccc-dddd-${String(i).padStart(12, "0")}`);
    expect(entraGrupper(många).grupper).toHaveLength(MAX_GRUPPER);
  });

  it("gruppen som ger en skyddsklass följer med även när den ligger efter plats 40 i token", () => {
    const många = Array.from({ length: 60 }, (_, i) => `aaaaaaaa-bbbb-cccc-dddd-${String(i).padStart(12, "0")}`);
    const ger = många[55];
    const u = { id: "oid", namn: "T", roller: ["user" as const], ...entraGrupper(många, Infinity) };
    expect(u.grupper).toHaveLength(60);
    const ut = gruppurval(u, [ger.toUpperCase()]);
    expect(ut.grupper).toHaveLength(MAX_GRUPPER);
    expect(ut.grupper?.[0]).toBe(ger);
    // Utan något som ger: de första i tokenens ordning, som förut.
    expect(gruppurval(u, []).grupper).toEqual(många.slice(0, MAX_GRUPPER));
    const utanGrupper: { id: string; grupper?: string[] } = { id: "x" };
    expect(gruppurval(utanGrupper, [ger])).toEqual(utanGrupper);
  });
});
