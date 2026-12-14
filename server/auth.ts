/**
 * Inloggningen – Entra ID (OpenID Connect, auktoriseringskod + PKCE).
 *
 * Bryggan (server/brygga.ts) är Arkitektens enda väg till innehållet, och
 * det är därför DÄR inloggningen sitter: webbläsaren får en sessionskaka, och
 * varje `/__ark/*`-anrop prövas mot reglerna i src/core/behorighet.ts. Appen
 * gömmer knappar efter samma regler, men det är servern som säger nej.
 *
 * Inga beroenden. Sessionen är en HMAC-signerad kaka (ingen sessionstabell som
 * töms när tjänsten startas om), och id-token hämtas direkt från Entras
 * token-slutpunkt över TLS med klienthemligheten – då räcker det enligt OIDC
 * Core 3.1.3.7 att pröva utfärdare, mottagare, giltighetstid och nonce; någon
 * signaturkontroll mot nyckelservern behövs inte för en token man själv hämtat.
 *
 * Konfigurationen läses ur miljön (server/installningar.ts). Se docs/inloggning.md för uppsättningen i Entra.
 */

import crypto from "node:crypto";
import {
  LOKAL_ANVÄNDARE,
  type Användare,
  type Inloggningsläge,
  type Roll,
} from "../src/core/behorighet";

export interface EntraKonfig {
  läge: "entra";
  tenantId: string;
  clientId: string;
  clientSecret: string;
  /** Appens publika adress, t.ex. https://arkitekten.example.org – redirect-URI:n byggs av den. */
  basUrl: string;
  /** Approllernas värden i Entra som ger admin. */
  adminRoller: string[];
  /** Entra-grupper (objekt-id) vars medlemmar är admin – kräver gruppanspråk i app-registreringen. */
  adminGrupper: string[];
  /**
   * Reserv: konton som alltid är admin (första uppsättningen, innan rollerna
   * tilldelats). Objekt-id (oid) REKOMMENDERAS – det byts aldrig och kan inte
   * tas av någon annan. E-post (preferred_username/email) matchar också, men
   * kan i vissa tenanter ändras av användaren eller återanvändas.
   */
  adminKonton: string[];
  /** Släpp in ALLA B2B-gäster (ENTRA_TILLAT_GASTER=1). Förval: nej. */
  tillåtGäster?: boolean;
  /**
   * Inbjudna gäster (ENTRA_GASTER): objekt-id eller e-post. För en
   * installation utan portal – med portalen kopplad är det portalens lista
   * (Användare → Bjud in externt konto) som gäller, se `ÄrInbjuden`.
   */
  gäster?: string[];
}

/**
 * Frågan om en gäst är inbjuden, ställd till den som håller listan
 * (portalen). Ett fel räknas som nej – en gäst släpps aldrig in på chans.
 */
export type ÄrInbjuden = (oid: string, epost: string[]) => Promise<boolean>;

export type AuthKonfig =
  | EntraKonfig
  | { läge: "lokal"; basUrl: string }
  | { läge: "dev"; basUrl?: string }
  | { läge: "öppen" };

export const SESSION_KAKA = "ark_session";
const OIDC_KAKA = "ark_oidc";
/**
 * En arbetsdag, inte mer. Entra loggar in tyst igen så länge kontots egen
 * session lever. Kakan är signerad men inte lagrad på servern, så en
 * Entra-session går inte att återkalla före utgången – utloggningen tar bort
 * kakan i webbläsaren, och ett spärrat Entra-konto släpps senast när kakan
 * gått ut. Därför hålls livslängden kort. (Ett LOKALT konto bär en
 * sessionsversion, `tv`, som servern jämför vid varje begäran – där gäller ett
 * byte av lösenord, en borttagning och "logga ut överallt" direkt.)
 * REGRESSION: livslängden var tio timmar.
 */
export const SESSION_SEKUNDER = 8 * 60 * 60;

const lista = (s: string | undefined) =>
  (s ?? "")
    .split(/[,;\s]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);

/**
 * Läget ur miljön. Entra kräver alla tre uppgifterna – saknas någon faller vi
 * INTE tyst tillbaka till öppen drift när ARK_AUTH=entra är satt, för då hade
 * en felskriven nyckel öppnat allt för alla. Då vägras inloggning i stället.
 */
export function authKonfigUrMiljö(env: NodeJS.ProcessEnv = process.env): AuthKonfig {
  const tenantId = env.ENTRA_TENANT_ID?.trim() ?? "";
  const clientId = env.ENTRA_CLIENT_ID?.trim() ?? "";
  const clientSecret = env.ENTRA_CLIENT_SECRET?.trim() ?? "";
  const begärt = env.ARK_AUTH?.trim().toLowerCase();
  if (begärt === "dev") return { läge: "dev", basUrl: basUrlUrMiljö(env) || undefined };
  // auto: Entra när alla uppgifterna finns, annars egna konton – aldrig öppen
  // drift. För installationer där Entra är valfritt (Render-blueprinten).
  const allaEntra = Boolean(tenantId && clientId && clientSecret);
  if (begärt === "auto" && !allaEntra) return { läge: "lokal", basUrl: basUrlUrMiljö(env) };
  if (begärt === "lokal") return { läge: "lokal", basUrl: basUrlUrMiljö(env) };
  if (begärt === "entra" || allaEntra) {
    return {
      läge: "entra",
      tenantId,
      clientId,
      clientSecret,
      // Ingen standard: adressen är installationens egen (redirect-URI:n byggs av den).
      basUrl: basUrlUrMiljö(env),
      adminRoller: lista(env.ENTRA_ADMIN_ROLLER || "Arkitekten.Admin,Admin"),
      adminGrupper: lista(env.ENTRA_ADMIN_GRUPPER),
      // Samma lista som portalen och plattformen duger, när ARK_ADMINS inte är satt.
      adminKonton: lista(env.ARK_ADMINS || env.BOOTSTRAP_ADMIN_EMAILS),
      // B2B-gäster (konton från en annan tenant) släpps bara in när det sagts uttryckligen.
      tillåtGäster: /^(1|true|ja|on)$/i.test(env.ENTRA_TILLAT_GASTER?.trim() ?? ""),
      gäster: lista(env.ENTRA_GASTER),
    };
  }
  return { läge: "öppen" };
}

/**
 * Appens publika adress: ARK_BAS_URL, annars den Render ger en webbtjänst
 * (RENDER_EXTERNAL_URL – onrender.com-adressen). Med en egen domän ska
 * ARK_BAS_URL sättas, annars blir inloggningens adresser fel.
 */
export const basUrlUrMiljö = (env: NodeJS.ProcessEnv = process.env) =>
  (env.ARK_BAS_URL?.trim() || env.RENDER_EXTERNAL_URL?.trim() || "").replace(/\/+$/, "");

/** Värdena ARK_AUTH får ha (tomt = Entra om uppgifterna finns, annars öppen). */
export const AUTH_LÄGEN = ["entra", "lokal", "auto", "dev", "oppen"] as const;

/** Driften: avbilden sätter NODE_ENV=production. */
export const iProduktion = (env: NodeJS.ProcessEnv = process.env) => env.NODE_ENV?.trim() === "production";

/**
 * Engångskoden för det första lokala kontot. I produktion krävs den – annars
 * blir den som först hittar en ny installation dess administratör. Samma
 * SETUP_CODE som portalen och Integrationsplattformen.
 */
export function förstaKontoKod(env: NodeJS.ProcessEnv = process.env): { krävs: boolean; kod: string } {
  const kod = env.SETUP_CODE?.trim() ?? "";
  return { krävs: iProduktion(env) || Boolean(kod), kod };
}

/** Tidskonstant jämförelse av en angiven kod mot den rätta. */
export function rättKod(angiven: unknown, rätt: string): boolean {
  if (!rätt) return false;
  const a = crypto.createHash("sha256").update(String(angiven ?? "").trim()).digest();
  const b = crypto.createHash("sha256").update(rätt).digest();
  return crypto.timingSafeEqual(a, b);
}

/** Saknade uppgifter för Entra – tom lista = komplett. */
export function saknasFörEntra(k: EntraKonfig): string[] {
  const ut: string[] = [];
  if (!k.tenantId) ut.push("ENTRA_TENANT_ID");
  if (!k.clientId) ut.push("ENTRA_CLIENT_ID");
  if (!k.clientSecret) ut.push("ENTRA_CLIENT_SECRET");
  if (!k.basUrl) ut.push("ARK_BAS_URL");
  return ut;
}

export function redirectUri(k: { basUrl: string }): string {
  return `${k.basUrl}/__ark/auth/callback`;
}

/* ------------------------------------------------------------------ */
/* Signerade kakor                                                      */
/* ------------------------------------------------------------------ */

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export function signera(data: unknown, hemlighet: string): string {
  const kropp = b64(JSON.stringify(data));
  const mac = crypto.createHmac("sha256", hemlighet).update(kropp).digest("base64url");
  return `${kropp}.${mac}`;
}

/** Innehållet om signaturen stämmer, annars null. Jämförelsen är tidskonstant. */
export function verifiera<T>(värde: string | undefined, hemlighet: string): T | null {
  if (!värde) return null;
  const [kropp, mac] = värde.split(".");
  if (!kropp || !mac) return null;
  const väntad = crypto.createHmac("sha256", hemlighet).update(kropp).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== väntad.length || !crypto.timingSafeEqual(given, väntad)) return null;
  try {
    return JSON.parse(Buffer.from(kropp, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function läsKakor(header: string | undefined): Record<string, string> {
  const ut: Record<string, string> = {};
  for (const del of (header ?? "").split(";")) {
    const i = del.indexOf("=");
    if (i > 0) ut[del.slice(0, i).trim()] = decodeURIComponent(del.slice(i + 1).trim());
  }
  return ut;
}

export function kaka(
  namn: string,
  värde: string,
  { maxÅlder, säker }: { maxÅlder: number; säker: boolean },
): string {
  return [
    `${namn}=${encodeURIComponent(värde)}`,
    "Path=/",
    "HttpOnly",
    // Lax: kakan måste följa med när Entra skickar tillbaka webbläsaren.
    "SameSite=Lax",
    `Max-Age=${maxÅlder}`,
    ...(säker ? ["Secure"] : []),
  ].join("; ");
}

export interface Session {
  användare: Användare;
  /** Utgång, sekunder sedan epoken. */
  exp: number;
  /**
   * Sessionsversionen (lokala konton): kontots `tokenVersion` när kakan
   * utfärdades. Saknas = 0, så kakor från före fältet gäller tills de går ut.
   */
  tv?: number;
}

export function skapaSession(u: Användare, hemlighet: string, nu = Date.now(), tv?: number): string {
  return signera(
    { användare: u, exp: Math.floor(nu / 1000) + SESSION_SEKUNDER, ...(tv ? { tv } : {}) } satisfies Session,
    hemlighet,
  );
}

/** Hela sessionen ur kakan (användaren och sessionsversionen), eller null. */
export function läsSessionen(kakhuvud: string | undefined, hemlighet: string, nu = Date.now()): Session | null {
  const s = verifiera<Session>(läsKakor(kakhuvud)[SESSION_KAKA], hemlighet);
  if (!s || typeof s.exp !== "number" || s.exp * 1000 < nu || !s.användare) return null;
  return s;
}

export function läsSession(kakhuvud: string | undefined, hemlighet: string, nu = Date.now()): Användare | null {
  return läsSessionen(kakhuvud, hemlighet, nu)?.användare ?? null;
}

/* ------------------------------------------------------------------ */
/* OIDC                                                                 */
/* ------------------------------------------------------------------ */

interface OidcFärd {
  state: string;
  nonce: string;
  verifier: string;
  /** Vart man ska tillbaka efter inloggningen (bara en lokal väg). */
  tillbaka: string;
  exp: number;
}

const slump = () => crypto.randomBytes(24).toString("base64url");

/**
 * Bara en väg inom appen – aldrig en annan värd (öppen omdirigering).
 *
 * Vägen tolkas som webbläsaren tolkar den, mot en fast bas, och måste stanna
 * på samma origin. Det som skickas vidare är den TOLKADE vägen.
 * REGRESSION: `/\ond.se` och `/<tab>/ond.se` klarade prefixkontrollen, men
 * webbläsaren läser `\` som `/` och stryker tabbar – båda blev `//ond.se`.
 */
export function säkerTillbaka(t: string | null | undefined): string {
  if (!t || !t.startsWith("/")) return "/";
  const bas = "http://arkitekten.invalid";
  try {
    const u = new URL(t, bas);
    if (u.origin !== bas) return "/";
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return "/";
  }
}

/** Påbörjar inloggningen: adressen till Entra och kakan som minns färden. */
export function påbörjaInloggning(
  k: EntraKonfig,
  hemlighet: string,
  tillbaka: string,
  nu = Date.now(),
): { url: string; kaka: string } {
  const färd: OidcFärd = {
    state: slump(),
    nonce: slump(),
    verifier: slump() + slump(),
    tillbaka: säkerTillbaka(tillbaka),
    exp: Math.floor(nu / 1000) + 10 * 60,
  };
  const challenge = crypto.createHash("sha256").update(färd.verifier).digest("base64url");
  const q = new URLSearchParams({
    client_id: k.clientId,
    response_type: "code",
    redirect_uri: redirectUri(k),
    response_mode: "query",
    scope: "openid profile email",
    state: färd.state,
    nonce: färd.nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return {
    url: `https://login.microsoftonline.com/${encodeURIComponent(k.tenantId)}/oauth2/v2.0/authorize?${q}`,
    kaka: kaka(OIDC_KAKA, signera(färd, hemlighet), {
      maxÅlder: 600,
      säker: k.basUrl.startsWith("https:"),
    }),
  };
}

/** Kakan som tar bort färden när den är använd. */
export function rensaOidcKaka(säker: boolean): string {
  return kaka(OIDC_KAKA, "", { maxÅlder: 0, säker });
}

export interface IdClaims {
  iss?: string;
  aud?: string;
  exp?: number;
  nbf?: number;
  nonce?: string;
  tid?: string;
  oid?: string;
  name?: string;
  preferred_username?: string;
  email?: string;
  roles?: string[];
  /** Gruppernas objekt-id – bara om app-registreringen skickar gruppanspråk. */
  groups?: string[];
  /** Identitetsleverantören – finns bara när kontot hör till en ANNAN tenant (gäster). */
  idp?: string;
  /** Valfritt anspråk: 0 = medlem, 1 = gäst. */
  acct?: number;
}

/**
 * Är kontot en B2B-gäst (ett konto ur en annan tenant, eller ett personligt
 * Microsoft-konto, inbjudet till installationens)? Prövas på FLERA anspråk,
 * eftersom inget av dem alltid finns:
 *
 * - `idp` sätts bara när kontot inte hör till utfärdarens tenant – för en
 *   medlem saknas det (eller är tenantens egen utfärdare);
 * - `acct` (valfritt anspråk) är 1 för en gäst;
 * - `tid` ska vara installationens tenant;
 * - en gästs användarnamn i tenanten bär `#EXT#`.
 */
export function ärGäst(k: Pick<EntraKonfig, "tenantId">, c: IdClaims): boolean {
  const tenant = k.tenantId.toLowerCase();
  const idp = c.idp?.trim().toLowerCase().replace(/\/+$/, "");
  const egnaUtfärdare = [`https://sts.windows.net/${tenant}`, `https://login.microsoftonline.com/${tenant}/v2.0`];
  if (idp && !egnaUtfärdare.includes(idp)) return true;
  if (Number(c.acct) === 1) return true;
  if (c.tid && c.tid.toLowerCase() !== tenant) return true;
  if (/#ext#/i.test(c.preferred_username ?? "")) return true;
  return false;
}

/**
 * Adresserna en gästs id-token ger för kontot, den mest talande först. Inget
 * anspråk finns alltid: `email` är adressen gästen bjöds in med, och
 * `preferred_username` inloggningsnamnet hemma. Gästens namn i den här
 * tenanten (`…#EXT#@…`) är ingen adress någon skriver in, och hoppas över.
 */
export function gästensEpost(c: IdClaims): string[] {
  const ut: string[] = [];
  for (const rå of [c.email, c.preferred_username]) {
    if (typeof rå !== "string") continue;
    const v = rå.trim().toLowerCase();
    if (!v.includes("@") || /#ext#/.test(v) || ut.includes(v)) continue;
    ut.push(v);
  }
  return ut;
}

/** Gästinloggningens besked – inloggningssidan känner igen det (koden `gast`). */
export const GÄST_INTE_INBJUDEN = "Gästkontot (B2B) är inte inbjudet till den här installationen.";

/** Läser nyttolasten ur en JWT utan att pröva signaturen (se modulkommentaren). */
export function jwtNyttolast(jwt: string): IdClaims {
  const del = jwt.split(".")[1];
  if (!del) throw new Error("Ogiltig id-token.");
  return JSON.parse(Buffer.from(del, "base64url").toString("utf8"));
}

/**
 * Prövar id-token och gör den till en användare. Kastar med ett begripligt
 * meddelande – det är det som visas om inloggningen misslyckas.
 */
export function användareUrIdToken(
  k: EntraKonfig,
  c: IdClaims,
  nonce: string,
  nu = Date.now(),
  /** Gästen är inbjuden (prövat av `avslutaInloggning`). */
  inbjuden = false,
): Användare {
  const sek = Math.floor(nu / 1000);
  const marginal = 300;
  if (c.iss !== `https://login.microsoftonline.com/${k.tenantId}/v2.0`)
    throw new Error("Id-token kommer från fel utfärdare (fel tenant?).");
  if (c.aud !== k.clientId) throw new Error("Id-token är utfärdad till en annan app.");
  if (typeof c.exp !== "number" || c.exp + marginal < sek) throw new Error("Id-token har gått ut.");
  if (typeof c.nbf === "number" && c.nbf - marginal > sek) throw new Error("Id-token gäller inte än.");
  if (!c.nonce || c.nonce !== nonce) throw new Error("Id-token hör inte till den här inloggningen.");
  if (!c.oid) throw new Error("Id-token saknar konto-id (oid).");
  // REGRESSION: en gäst ur en annan organisation loggades in som vilken
  // användare som helst. En gäst släpps bara in när just det kontot är
  // inbjudet (portalens lista eller ENTRA_GASTER) – eller alla gäster med
  // ENTRA_TILLAT_GASTER=1.
  if (!k.tillåtGäster && !inbjuden && ärGäst(k, c)) throw new Error(GÄST_INTE_INBJUDEN);
  const epost = (c.preferred_username || c.email || "").trim();
  return {
    id: c.oid,
    namn: c.name?.trim() || epost || "Okänd",
    epost: epost || undefined,
    roller: rollerFör(k, c.roles ?? [], [c.oid, epost], c.groups ?? []),
    // Alla grupper här – urvalet till sessionen görs av `gruppurval`, som
    // vet vilka grupper som ger något i installationen.
    ...entraGrupper(c.groups, Infinity),
  };
}

/**
 * Entra-grupperna (objekt-id) ur gruppanspråket – de ger skyddsklasser
 * (core/behorighet.ts, `medKlarering`). De följer med i sessionskakan, som
 * har en gräns: fler än MAX_GRUPPER skärs av, och en installation med många
 * grupper väljer "Groups assigned to the application" i app-registreringen.
 * Ändras medlemskapet i Entra gäller det från nästa inloggning.
 */
export const MAX_GRUPPER = 40;
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function entraGrupper(rå: unknown, max: number = MAX_GRUPPER): { grupper?: string[] } {
  if (!Array.isArray(rå)) return {};
  const grupper = [...new Set(rå.filter((g): g is string => typeof g === "string").map((g) => g.trim().toLowerCase()))]
    .filter((g) => GUID.test(g))
    .slice(0, max);
  return grupper.length ? { grupper } : {};
}

/**
 * Grupperna som får plats i sessionen: först de som GER något – skyddsklasser
 * och administratörsgrupper (`viktiga`) – sedan övriga, högst MAX_GRUPPER.
 * REGRESSION: en användare med fler än 40 grupper förlorade gruppen som gav
 * skyddsklassen när den låg efter plats 40 i token, och såg inte de klassade
 * skisserna trots att hen var med i rätt grupp.
 */
export function gruppurval<T extends { grupper?: string[] }>(u: T, viktiga: Iterable<string>): T {
  if (!u.grupper?.length) return u;
  const ger = new Set([...viktiga].map((g) => g.trim().toLowerCase()));
  const först = u.grupper.filter((g) => ger.has(g));
  const sedan = u.grupper.filter((g) => !ger.has(g));
  return { ...u, grupper: [...först, ...sedan].slice(0, MAX_GRUPPER) };
}

/**
 * Entras approller och grupper → Arkitektens roller. Alla inloggade är minst
 * "user". Vilka roller och grupper som ger admin är installationens val
 * (ENTRA_ADMIN_ROLLER, ENTRA_ADMIN_GRUPPER) – med en gemensam app för portal
 * och Arkitekten är det portalens egna approller som anges här.
 */
export function rollerFör(
  k: Pick<EntraKonfig, "adminRoller" | "adminKonton"> & Partial<Pick<EntraKonfig, "adminGrupper">>,
  entraRoller: string[],
  konto: string[],
  grupper: string[] = [],
): Roll[] {
  const roller = entraRoller.map((r) => r.toLowerCase());
  const admin =
    roller.some((r) => k.adminRoller.includes(r)) ||
    grupper.some((g) => (k.adminGrupper ?? []).includes(g.toLowerCase())) ||
    konto.some((x) => x && k.adminKonton.includes(x.toLowerCase()));
  return admin ? ["admin", "user"] : ["user"];
}

/**
 * Avslutar inloggningen: prövar state mot kakan, växlar koden mot en id-token
 * och ger användaren och vart hen ska tillbaka. `hämta` injiceras för test.
 */
export async function avslutaInloggning(
  k: EntraKonfig,
  hemlighet: string,
  kakhuvud: string | undefined,
  fråga: URLSearchParams,
  hämta: typeof fetch = fetch,
  nu = Date.now(),
  ärInbjuden?: ÄrInbjuden,
): Promise<{ användare: Användare; tillbaka: string }> {
  const fel = fråga.get("error");
  if (fel) throw new Error(`Entra svarade: ${fråga.get("error_description") || fel}`);
  const färd = verifiera<OidcFärd>(läsKakor(kakhuvud)[OIDC_KAKA], hemlighet);
  if (!färd || färd.exp * 1000 < nu) throw new Error("Inloggningen tog för lång tid – försök igen.");
  if (fråga.get("state") !== färd.state) throw new Error("Inloggningen hör inte till den här webbläsaren.");
  const kod = fråga.get("code");
  if (!kod) throw new Error("Entra skickade ingen kod.");

  const svar = await hämta(
    `https://login.microsoftonline.com/${encodeURIComponent(k.tenantId)}/oauth2/v2.0/token`,
    {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: k.clientId,
        client_secret: k.clientSecret,
        grant_type: "authorization_code",
        code: kod,
        redirect_uri: redirectUri(k),
        code_verifier: färd.verifier,
        scope: "openid profile email",
      }),
    },
  );
  const kropp = (await svar.json().catch(() => ({}))) as { id_token?: string; error_description?: string };
  if (!svar.ok || !kropp.id_token)
    throw new Error(`Kunde inte hämta token: ${kropp.error_description ?? svar.status}`);
  const anspråk = jwtNyttolast(kropp.id_token);
  try {
    return { användare: användareUrIdToken(k, anspråk, färd.nonce, nu), tillbaka: färd.tillbaka };
  } catch (fel) {
    // Gästprövningen är den sista: hit kommer bara en gäst vars token i
    // övrigt är godkänd. Först då ställs frågan om kontot är inbjudet.
    if (!(fel instanceof Error) || fel.message !== GÄST_INTE_INBJUDEN || !anspråk.oid) throw fel;
    const epost = gästensEpost(anspråk);
    const inbjuden =
      [anspråk.oid, ...epost].some((x) => (k.gäster ?? []).includes(x.toLowerCase())) ||
      (ärInbjuden ? await ärInbjuden(anspråk.oid, epost).catch(() => false) : false);
    if (!inbjuden) throw fel;
    return { användare: användareUrIdToken(k, anspråk, färd.nonce, nu, true), tillbaka: färd.tillbaka };
  }
}

/** Entras utloggning – avslutar också kontots session hos Microsoft. */
export function utloggningsUrl(k: EntraKonfig): string {
  const q = new URLSearchParams({ post_logout_redirect_uri: `${k.basUrl}/` });
  return `https://login.microsoftonline.com/${encodeURIComponent(k.tenantId)}/oauth2/v2.0/logout?${q}`;
}

/** Provinloggningens användare. Id:t härleds ur namnet så att samma namn äger samma processer. */
export function devAnvändare(namn: string, roll: string): Användare {
  const n = namn.trim() || "Testanvändare";
  const id = "dev-" + n.toLowerCase().replace(/[^a-z0-9åäö]+/g, "-").replace(/^-|-$/g, "");
  return { id, namn: n, roller: roll === "admin" ? ["admin", "user"] : ["user"] };
}

/** Användaren i öppen drift – samma som före inloggningen fanns. */
export function öppenAnvändare(): Användare {
  return LOKAL_ANVÄNDARE;
}

export type { Inloggningsläge };
