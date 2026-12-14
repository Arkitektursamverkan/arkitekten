# Inloggning, roller och ytor

Den som installerar väljer inloggningen: **Entra ID** (OpenID Connect,
auktoriseringskod + PKCE) med en egen app-registrering eller samma som
portalen, eller **lokala konton** med användarnamn och lösenord. Inloggningen sitter i bryggan (`server/brygga.ts` →
`server/auth.ts`), och det är bryggan som prövar varje läsning och skrivning
(`server/atkomst.ts`). Appen döljer bara de knappar man inte har rätt till.
Reglerna finns på ett enda ställe, `src/core/behorighet.ts`.

## Lägena

| Läge | När | Vem är man |
|---|---|---|
| `entra` | `ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID` och `ENTRA_CLIENT_SECRET` är satta (eller `ARK_AUTH=entra`) | Kontot i Entra. Rollen kommer ur approller eller grupper. |
| `entra` eller `lokal` | `ARK_AUTH=auto` – Entra när alla tre uppgifterna är satta, annars egna konton (aldrig öppen drift) | Som raderna ovan och nedan. |
| `lokal` | `ARK_AUTH=lokal` | Ett konto i installationens kontofil (`ARK_KONTON`). Det första besöket skapar administratören. |
| `öppen` | Inget av ovan | Alla är samma lokala administratör. **Bara för utveckling** – servern varnar vid start. |
| `dev` | `ARK_AUTH=dev` | Man skriver namn och väljer roll själv. **Bara för prov** – slå aldrig på det i en riktig installation. |

I avbilden (`NODE_ENV=production`) startar appen inte i öppen drift eller
provläget – sätt `ARK_AUTH=auto`, `entra` eller `lokal`. Är öppen drift
verkligen meningen (t.ex. bakom ett eget skyddat nät): `ARK_TILLAT_OPPEN=1`.
Ett okänt värde på `ARK_AUTH` är ett fel. Med lokala konton kräver det första
kontot engångskoden `SETUP_CODE` (samma som portalens och plattformens).

Står `ARK_AUTH=entra` men en uppgift saknas vägras inloggningen. Appen faller
alltså inte tyst tillbaka till öppen drift. Både `entra` och `lokal` kräver
`ARK_SESSION_SECRET` (minst 32 tecken) – annars startar servern inte.

### Entra ur portalen

Med `ARK_AUTH=auto` och portalen kopplad (`EA_API_KEY`, `EA_API_URL`) behöver
Entra-uppgifterna bara stå på ETT ställe: portalens API (`ENTRA_TENANT_ID`,
`ENTRA_CLIENT_ID`, `ENTRA_CLIENT_SECRET`, `BOOTSTRAP_ADMIN_EMAILS`). Saknas
någon av de tre i Arkitektens miljö hämtas de ur portalen
(`GET /installation`, `server/installation.ts`) innan inloggningen läses –
starten väntar högst två minuter. Egna värden i miljön vinner alltid, fält för
fält. Senaste svaret sparas i `ARK_DIR/installation.json` (läge 0600) och
används om portalen inte svarar; finns ingen fil blir det egna konton, med en
varning i loggen. Har portalen inget Entra blir det egna konton.

Uppgifterna läses bara vid start: **byts Entra i portalen måste Arkitekten
startas om.** Arkitekten anmäler också sin adress (`ARK_BAS_URL`, annars
`RENDER_EXTERNAL_URL`) i portalen, och utan `EA_WEBB_URL` länkar
publiceringen till den adress portalen uppger.

Rollerna är två: **administratör** och **användare**.

## Ytor

| Yta | Vad | Läsa | Ändra / fastslå | Ta bort |
|---|---|---|---|---|
| **Gemensam katalog** | Allt utan ägare. Alla befintliga flöden hamnar här. | alla | admin | admin |
| **Mina processer** | Flöden med `ägare`. Varje användare har sin egen, med egna kategorier. | ägaren + admin | ägaren + admin | ägaren + admin |
| **Visualisering** | Ramserierna. Alla skapar nya. | som processen serien visar | skaparen + admin | skaparen + admin |
| **Systemskiss** | Skisser över systemmiljöer ([systemskiss.md](systemskiss.md)). Alla skapar nya. | alla – en **dold** bara admin | skaparen + admin | skaparen + admin |

- Med inloggning börjar en **ny process** i *Mina processer*.
- **Kategorier** skapas med *＋ Ny kategori* i Processkatalogen, också innan
  någon process ligger i dem: en administratör i den gemensamma katalogen, var
  och en i *Mina processer*. Den som inte är administratör **föreslår** en
  kategori i den gemensamma katalogen; administratörerna ser en flagga (⚑) i
  katalogens huvud och vid sitt namn i menyn, och godkänner eller avslår. Den
  som flyttar sin process till den gemensamma katalogen väljer bland
  kategorierna som finns där. Registret ligger i `kategorier.json` i
  `STILAR_DIR` och skrivs bara av bryggan.
- **Flytta → Gemensam katalog** (i katalogen eller i processens huvud) är
  ägarens väg att dela en färdig process. Precis som en vanlig flytt blir det
  ingen ny version, och historiken står still. Tillbaka ur den gemensamma
  katalogen flyttar bara en admin.
- Bara admin **publicerar i EA-portalen**. Det publicerade ligger alltid i
  den gemensamma katalogen: publiceras en process från en egen katalog flyttas
  den dit i samma steg.
- En admin ser också *Andra användares processer*. Utan det kan ingen ta hand
  om processer som tillhör någon som har slutat.
- Sparar två personer samma process samtidigt får den som sparar sist svaret
  409 ("ladda om") och skriver alltså inte över den andras version
  (invariant 11).
- **Historiken byggs bara på.** En sparning får bara lägga till versioner
  sist; ändras, tas bort eller kastas en tidigare version om svarar servern
  403 – på alla ytor. Signaturen på en ny version (`savedBy`) är
  alltid den inloggades, vad begäran än säger (i öppen drift: det användaren
  skrev).
- En process i någon annans egen katalog **syns inte**: en GET svarar 404,
  som för en process som inte finns. En visualisering över en sådan process
  syns inte heller – seriens läsbarhet följer processen.

## Lokala konton

För en installation utan Entra ID, som portalens och plattformens egna konton:

```sh
ARK_AUTH=lokal
ARK_BAS_URL=https://arkitekten.example.org   # https – lösenorden går över nätet (krävs i drift)
ARK_SESSION_SECRET=<openssl rand -hex 32>
ARK_KONTON=/data/konton.json                 # i avbilden redan satt
```

- **Första besöket** visar "Skapa administratören". Det kontot lägger sedan upp
  fler under **Inställningar → Konton**: användarnamn (oftast e-post), namn,
  roll och ett första lösenord. Där sätts också nya lösenord, roller byts och
  konton tas bort. Den som är inloggad byter sitt eget lösenord under
  **Byt lösenord** i kontoraden.
- Lösenorden lagras som saltade scrypt-hashar, aldrig i klartext, och kräver
  minst 10 tecken. Efter fem felaktiga försök på samma namn från samma
  adress spärras den kombinationen en stund, sedan längre för varje nytt fel;
  namnet ensamt spärras först efter 50 fel (mot den som byter adress). En
  gissare kan alltså inte låsa ute någon annan – inte heller administratören.
  Prövningen (scrypt) körs utan att låsa servern.
- **Bakom en proxy** (Render, en omvänd proxy) är socketens adress proxyns,
  och alla hade delat samma spärr. Sätt då `ARK_BETRODD_PROXY` till ANTALET
  proxyer framför appen (oftast `1`; de gamla värdena `true`/`ja` betyder 1).
  Klientens adress tas ur `X-Forwarded-For`, led nummer n räknat från höger –
  varje proxy lägger till adressen den fick begäran från, så de n sista leden
  är proxyernas, och det som står till vänster kan klienten ha skrivit själv.
  Står t.ex. en lastbalanserare framför en omvänd proxy: `2`. Sätt den BARA
  när appen inte kan nås förbi proxyerna.
- Spärren minns högst 10 000 namn/adresser (den äldsta glöms först), och en
  post utan spärr glöms efter en timme utan nya fel.
- **Sessionskakan** får `Secure` när `ARK_BAS_URL` är https, eller när proxyn
  säger att begäran kom över https (`X-Forwarded-Proto: https`). I drift
  (`NODE_ENV=production`) startar lokala konton inte utan `ARK_BAS_URL`.
- Ett borttaget konto är utloggat direkt, och en ändrad roll gäller från nästa
  begäran. Kontot har en **sessionsversion** (`tokenVersion`) som bäddas in i
  sessionskakan och jämförs vid varje begäran: ett nytt lösenord (eget eller
  satt av administratören) och **logga ut överallt** (`POST
  /__ark/auth/logout` med `{ "överallt": true }`) höjer den, så att alla
  tidigare kakor slutar gälla. Den som byter sitt eget lösenord får en ny kaka
  och stannar inloggad. Kakor från före fältet läses som version 0.
- **Byt lösenord** delar spärren med inloggningen: fel nuvarande lösenord
  räknas som ett misslyckat försök på namnet + adressen. Ett konto kan inte ta bort sig självt eller sin egen
  administratörsroll, och den sista administratören går inte att ta bort.
- Processerna ett borttaget konto äger finns kvar under *Andra användares
  processer* för administratörerna.

## Sätta upp appen i Entra ID

Två vägar:

- **Egen app-registrering** för Arkitekten – stegen nedan.
- **Samma app som portalen.** Lägg till Arkitektens redirect-URI
  (`https://<arkitekten>/__ark/auth/callback`) på portalens app-registrering,
  använd samma `ENTRA_TENANT_ID`/`ENTRA_CLIENT_ID`/`ENTRA_CLIENT_SECRET`, och
  ange portalens approller som ger administratör i `ENTRA_ADMIN_ROLLER`. Den
  som redan är inloggad i portalen loggas då in utan ny fråga. Varje produkt
  har ändå sin egen session.

1. **App registrations → New registration**
   - Namn: `Arkitekten`
   - Supported account types: *Single tenant*
   - Redirect URI, plattform **Web**: `https://arkitekten.example.org/__ark/auth/callback`
2. **Certificates & secrets → New client secret.** Kopiera *värdet*, inte id:t.
3. **App roles → Create app role**, två stycken, *Allowed member types: Users/Groups*:
   - Display name `Administratör`, Value **`Arkitekten.Admin`**
   - Display name `Användare`, Value **`Arkitekten.User`**
4. **Token configuration**: lägg till de valfria claims `email` och
   `preferred_username` i ID-token (namnet följer med `profile`).
5. **Enterprise applications → Arkitekten → Properties → Assignment required = Yes**,
   och tilldela sedan användare eller grupper rollerna under *Users and groups*.
   Utan *Assignment required* kan alla i tenanten logga in, och de blir då
   vanliga användare.
6. Lägg in uppgifterna i installationens miljö (`.env`, se `.env.example`):

   ```sh
   ENTRA_TENANT_ID=<Directory (tenant) ID>
   ENTRA_CLIENT_ID=<Application (client) ID>
   ENTRA_CLIENT_SECRET=<hemlighetens värde>
   ARK_BAS_URL=https://arkitekten.example.org
   # Signerar sessionskakan – utan den loggas alla ut vid omstart.
   ARK_SESSION_SECRET=<openssl rand -hex 32>
   # Reserv tills rollerna är tilldelade: konton som alltid är admin.
   # Objekt-id (oid) REKOMMENDERAS – det byts aldrig och kan inte tas av någon
   # annan. E-post (preferred_username/email) matchar också.
   # Utan ARK_ADMINS används BOOTSTRAP_ADMIN_EMAILS (samma lista som portalen).
   ARK_ADMINS=<objekt-id>
   # Valfritt: gäster (B2B, konton ur andra tenanter). Förval: bara de som är
   # inbjudna i portalen. Utan portal pekas de ut här (objekt-id eller e-post):
   # ENTRA_GASTER=11111111-2222-3333-4444-555555555555,konsult@partner.se
   # Eller släpp in alla gäster i tenanten:
   # ENTRA_TILLAT_GASTER=1
   # Valfritt: andra rollvärden som ger admin (förval Arkitekten.Admin,Admin).
   # ENTRA_ADMIN_ROLLER=Arkitekten.Admin
   # Valfritt: grupper (objekt-id) vars medlemmar är admin. Kräver att
   # app-registreringen skickar gruppanspråk (Token configuration → groups claim).
   # ENTRA_ADMIN_GRUPPER=<grupp-id>,<grupp-id>
   ```

7. Starta om Arkitekten. Loggen säger
   `Inloggning: Entra ID (https://arkitekten.example.org).`

**Sessionen och gästerna i Entra-läget.**

- Sessionskakan gäller i **8 timmar**. Den är signerad men lagras inte på
  servern, så en Entra-session går inte att återkalla innan den gått ut:
  utloggningen tar bort kakan i webbläsaren (och avslutar sessionen hos
  Microsoft), och ett konto som spärras i Entra släpps senast när kakan gått
  ut. Därför hålls livslängden kort. (Lokala konton har sessionsversionen
  ovan.)
- **B2B-gäster släpps bara in när kontot är inbjudet.** Ett konto räknas som
  gäst när id-token har ett `idp` som inte är tenantens egen utfärdare,
  `acct` = 1 (valfritt anspråk), ett `tid` som inte är `ENTRA_TENANT_ID` eller
  ett användarnamn med `#EXT#`. Flera anspråk prövas, eftersom inget av dem
  alltid finns. En gäst kommer in på ett av tre sätt:
  - **Portalen är kopplad** (`EA_API_KEY`): kontot är inbjudet i portalen
    under *Användare → Bjud in externt konto*. Arkitekten frågar portalen vid
    varje gästinloggning, så samma lista gäller i hela installationen. Svarar
    portalen inte avvisas gästen. Kräver en portal med vägen
    `/installation/external-account`.
  - **Utan portal:** `ENTRA_GASTER` – en lista med gästernas objekt-id
    (rekommenderas) eller e-postadresser, åtskilda med komma.
  - **Alla gäster i tenanten:** `ENTRA_TILLAT_GASTER=1`.

  En gäst som avvisas får beskedet *Gästkontot är inte inbjudet* på
  inloggningssidan, och loggen säger
  `Inloggningen misslyckades: Gästkontot (B2B) är inte inbjudet …`.

**Viktigt:** när inloggningen är påslagen kräver varje `/__ark/*`-anrop
inloggning, och appen måste då nås på `ARK_BAS_URL`, eftersom kakan och
redirect-URI:n hör till den adressen. En direkt adress till servern visar
inloggningsrutan men kan inte slutföra inloggningen.

## Det som inte omfattas

- **Flödestjänsten** (`:8200`, `server/flodestjanst.mts`) har ingen inloggning –
  den är integrationsplattformens. Den lämnar aldrig ut processer i någons
  egen katalog, och med `ARK_FLODESTJANST_NYCKEL` kräver den en delad nyckel
  (`docs/gransnitt.md`). Tjänsten bör ändå inte nås utanför maskinen.
- **Skripten** i `scripts/` skriver direkt på disk och går förbi bryggan. De
  skapar processer i den gemensamma katalogen, som förut.
- En visualisering över en process i någons egen katalog syns bara för den
  som får läsa processen (ägaren och administratörerna).

## Gemensam inloggning

Portalen, Arkitekten och installationens övriga appar loggar in mot samma
app-registrering i Entra. Med **gemensam inloggning** påslagen skickas en
utloggad besökare direkt vidare till Microsoft i stället för att få knappen
*Logga in med Microsoft*. Finns redan en Microsoft-session i webbläsaren –
från portalen, eller från en annan app – kommer man tillbaka inloggad utan att
klicka.

- Slås på i portalen: *Administration → Organisation → Gemensam inloggning*.
  Arkitekten läser den därifrån (`shared_login` i portalens
  `GET /installation`, högst var femte minut). Utan portal, eller för att
  bestämma själv: `ARK_GEMENSAM_INLOGGNING=1` (eller `0`), som vinner.
- Av som förval – varje app har då sin egen inloggningsknapp.
- Efter *Logga ut* sker ingen automatisk inloggning i fliken, och ett
  misslyckat automatiskt försök visar inloggningsrutan med felet (högst ett
  försök per minut).
- Gäller bara Microsoft-inloggning (`ARK_AUTH=entra`); lokala konton loggar
  in som förut.
