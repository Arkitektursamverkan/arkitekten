# Ändringslogg

Ändringarna i Arkitekten (processritaren), nyast först. Versionerna följer
[semantisk versionering](https://semver.org/lang/sv/): en ny huvudversion
när något tas bort eller byter betydelse, en ny mindre version för nya
funktioner, en ny korrigering för rättelser.

## Ej släppt

## 0.30.0 – 2026-12-14

- **Inbjudna gäster kan logga in.** En gäst (B2B) i Entra ID släpps in när kontot är inbjudet i portalen under *Användare → Bjud in externt konto* – samma lista gäller då i portalen och i Arkitekten. Kräver en portal som har den funktionen. Utan portal pekas gästerna ut med den nya inställningen `ENTRA_GASTER` (objekt-id eller e-post). Övriga gäster avvisas som förut, och `ENTRA_TILLAT_GASTER=1` släpper fortfarande in alla. En gäst som avvisas får nu veta varför på inloggningssidan.

## 0.29.0 – 2026-12-02

- **Systemskiss: det som flyttas tillsammans behåller sina inbördes lägen.** När en zon med innehåll, eller flera markerade rutor, drogs fäste varje del för sig mot rutnätet. Rutor som stod utanför rutnätet för att en koppling skulle bli rak gled då några pixlar isär, och kopplingarna fick knäckar. Nu fäster det man tog tag i mot rutnätet, och resten följer med exakt lika långt.
- **Systemskiss: Skift + drag rätar upp kopplingen.** Håll Skift nedtryckt medan du drar en ruta (eller en zon med sitt innehåll): rutan släpper rutnätet och fäster i det läge där närmaste koppling till något som står still blir rak – i höjdled för en vågrät koppling, i sidled för en lodrät. Utan Skift fäster rutan mot rutnätet som förut, och där hamnade portarna sällan mitt för varandra, eftersom en rutas höjd växer med texten och flera kopplingar delar på sidan.

## 0.28.0 – 2026-11-26

- **Mallen för BMT-exporten laddas upp under Inställningar.** En administratör laddar upp mallen – en export av en enda modell, gärna tom, ur verktyget som ska läsa in filerna – och knappen *BMT (.bmt)* under Export → Som fil finns sedan för alla, utan omstart. Förut krävdes att den som installerar lade filen på servern och pekade ut den med `ARK_BMT_MALL`; det gick inte där man inte når serverns filer. Servern prövar filen med exportens egen läsare innan den sparas, så en fil som inte är en modellexport avvisas med ett besked. `ARK_BMT_MALL` fungerar som förut och vinner när den pekar på en läsbar mall. Den uppladdade mallen sparas som `bmt-mall.bmt` i `STILAR_DIR`; ta med filen i säkerhetskopian.

## 0.27.0 – 2026-11-25

- **Skapa och föreslå kategorier i Processkatalogen.** Knappen *＋ Ny kategori* skapar en kategori innan någon process ligger i den: en administratör i den gemensamma katalogen, var och en i *Mina processer*. Tomma kategorier syns i katalogen och går att välja i *Ny process* och *Flytta*. Den som inte är administratör kan **föreslå** en kategori i den gemensamma katalogen, med en motivering; administratörerna ser en flagga (⚑) med antalet förslag i katalogens huvud och vid sitt namn i menyn, och godkänner eller avslår. Den som föreslagit ser sitt förslag och kan dra tillbaka det.
- **Nya kategorier i den gemensamma katalogen är administratörens sak.** Den som flyttar sin egen process dit väljer bland kategorierna som finns (eller ingen) – förut kunde en ny kategori skrivas in i flyttrutan. Registret sparas i `kategorier.json` i `STILAR_DIR`; ta med filen i säkerhetskopian.

## 0.26.0 – 2026-11-25

- **Ytan Demo är borttagen.** Övningsytan där alla inloggade fick ändra finns inte längre: menyn och katalogen har *Gemensam katalog* och *Mina processer* (för administratören också *Andra användares processer*). En ny process börjar alltid i *Mina processer*, och *Flytta* erbjuder inte Demo. **Att göra vid uppgradering:** processer som ligger kvar i kategorin `Demo` utan ägare räknas nu till den gemensamma katalogen – de syns för alla som förut, men ändras bara av administratörer. Flytta dem till rätt kategori eller till någons egen katalog, eller ta bort dem.

## 0.25.0 – 2026-11-25

- **Demo står sist i menyn och katalogen.** Övningsytan stod mellan den gemensamma katalogen och *Mina processer*; nu kommer den efter de egna katalogerna, så att det som gäller står först. Reglerna är oförändrade: alla inloggade läser och ändrar i Demo.
- **Kategorin *Presentation* heter nu *Förenklade processer*.** Det är där *✦ Förenkla och presentera* lägger sina processer. Processer som redan ligger i *Presentation* fungerar som förut (öppnas i det avskalade utseendet); döp om grenen i katalogen för att samla allt under det nya namnet.
- **Grenen *Gemensamt* i menyn heter nu *Övrigt*.** Den samlar processer som inte hör till någon ärendetyp och står i varje yta – under *Mina processer* såg den ut att betyda den gemensamma katalogen.
- **Publicering flyttar processen till den gemensamma katalogen.** En administratör kan publicera i EA-portalen direkt från Demo eller från en egen katalog; processen flyttas då till den gemensamma katalogen i samma steg (som knappen *Flytta*: ingen ny version). Från Demo hamnar den utan kategori och läggs sedan där den hör hemma. Publiceringsrutan säger det innan man publicerar. Det portalen visar ligger alltså fortfarande alltid i den gemensamma katalogen.

## 0.24.0 – 2026-11-25

- **Flera lager framme läggs intill varandra.** Väljer man två eller fler lager i en systemskiss stod de kvar där de står i skissen, ofta långt ifrån varandra med tomrum emellan. Nu samlas de: det som hör ihop (samma lager, samma zon, ihopkopplat) står kvar i förhållande till varandra, stora tomma band tas bort och delarna ställs i lagrens ordning, rad för rad. Bara bilden ändras – skissen rörs inte, och ritytan är låst så länge vyn är samlad. *Samla lagren* i lagerraden slår av det. Kopiera bild, PNG, SVG och utskriften av det som visas följer med. Ett lager i taget, *Alla* och det som lämnas till Arkitekturportalen är oförändrat. Se `docs/systemskiss.md`.

## 0.23.1 – 2026-11-24

- **Skyddsklass via Entra-grupp fungerar även för den som är med i många grupper.** Sessionen rymmer högst 40 Entra-grupper; de togs i tokenens ordning, så en användare med fler grupper kunde tappa just gruppen som gav skyddsklassen och inte se de klassade skisserna. Nu går grupperna som ger något – skyddsklasser och administratörsgrupper (`ENTRA_ADMIN_GRUPPER`) – först. Loggen visar vid inloggningen hur många grupper tokenen bar och vilka skyddsklasser användaren fick. Ändrade skyddsklasser gäller grupper från nästa inloggning.

## 0.23.0 – 2026-11-24

- **Större text i flödets rutor på utskriften.** Som anteckningarna sedan 0.22.0 förstoras nu också övriga rutors text så att den fyller rutan, högst dubbelt – med EN gemensam förstoring för hela skissen, så att flödet ser likadant ut i varje ruta. En ruta med luft ger alltså större text på papper. Skärmen och exporten är oförändrade.

## 0.22.1 – 2026-11-24

- **Utskriften delar inte längre en bred skiss i remsor.** I 0.22.0 kunde en mycket bred skiss (t.ex. *Bostadsfördelning – nuläge*) stå i två remsor under varandra på bladet; flödet bröts mitt i och blev svårt att följa. Bilden står nu hel igen. Revisionsrutan i rubriken och de förstorade anteckningarna är kvar.

## 0.22.0 – 2026-11-24

- **Utskriften går att läsa bättre på A3.** Revisionsrutan (klassning, version, vem som justerat) står i bladets rubrik i fast storlek i stället för i bilden, där den krympte med skissen. De gula anteckningarnas text förstoras så att den fyller rutan, högst dubbelt – samma storlek för anteckningar i samma zon eller på samma rad. En mycket bred skiss (t.ex. simbanor) vars text annars blir under 6 pt står i två eller tre remsor under varandra på samma blad. Rutan föreslår *Ett blad per lager* när texten blir liten. Skärmen och exporten är oförändrade.

## 0.21.0 – 2026-11-23

- **Skriv ut systemskissen på A4 eller A3.** Knappen *🖨 Skriv ut* ger ett blad med det som visas eller ett blad per lager, i den riktning som ger störst bild. Rutan visar textstorleken på pappret för varje blad och varnar under 6 pt. Bilden beskärs till det som valts och står mitt på bladet – ETT blad som förval, hur liten texten än blir. Vill man kan en bild med text under 5 pt delas på flera blad som överlappar 1 cm. Utskriften går genom webbläsarens dialog, så den kan också sparas som PDF. Se `docs/systemskiss.md`.

## 0.20.0 – 2026-11-23

- **Gemensam inloggning.** När installationen har gemensam inloggning (portalens *Administration → Organisation*, eller `ARK_GEMENSAM_INLOGGNING=1`) skickas en utloggad besökare direkt vidare till Microsoft – den som redan är inloggad i portalen kommer in i Arkitekten utan att klicka. Ingen automatisk inloggning efter *Logga ut*; högst ett automatiskt försök per minut. Av som förval. Se `docs/inloggning.md`.

- **Skyddsklass via Entra-grupp.** En skyddsklass behöriga kan nu också vara en Entra-grupps objekt-id – då har alla i gruppen klassen. Grupperna läses ur inloggningens gruppanspråk (app-registreringen ska skicka det: Token configuration → groups claim, t.ex. "Security groups") och gäller från nästa inloggning. Högst 40 grupper per session.

## 0.19.0 – 2026-11-23

- **Klassningen styr vem som ser vad.** En administratör lägger upp *skyddsklasser* under *Inställningar → Informationsklassning* – ett namn, nivåerna som kräver klassen och vilka som har den (e-post eller Entra-kontots objekt-id). En process eller systemskiss vars nivå kräver en klass man inte har finns inte för en: den syns inte i katalogen och går inte att öppna, ändra, flytta eller ta bort. Administratören ser allt; en nivå som inte finns i modellen ser bara administratören. Man kan bara välja en nivå man själv får se. Ändringar gäller från nästa begäran. Se `docs/klassning.md`.
- **Kravet till portalen**: flödestjänstens lista bär `klassning` (nivå, namn, `skyddsklass`, `skyddsklassNamn`) för varje klassad process och skiss, oavsett om nivån visas i exporten – EA-portalen (0.31.0) avgör av den vem som ser bilden. Kontraktet är oförändrat (nytt fält).

## 0.18.0 – 2026-11-23

- **Versioner för systemskisser**: varje sparning som ändrar skissen blir en version, som för processerna. *Spara* ger ett utkast (0.1, 1.1 …), den nya knappen *✓ Fastslå* en ny huvudversion (1.0, 2.0 …) med frivillig kommentar. Toppraden visar vilken version man ser; panelen listar historiken, och en äldre version kan visas (låst), exporteras och återställas. Servern bygger historiken ur filen – en tidigare version skrivs aldrig om. Skisser från före versionerna läses som 0.1 och behåller sitt innehåll som första version.
- **Versionen i exporten**: skissens bild (kopiera, PNG, SVG) får samma revisionsruta som processernas – status, version, datum och vem – och filnamnet bär versionen. Portalen visar senaste fastslagna version av en publicerad skiss (den senaste så länge inget är fastslaget), och flödestjänstens lista bär `status` och `beteckning` för skisserna.
- **Informationsklassning** (AV som förval): en administratör slår på den under *Inställningar*, väljer modell – produktens neutrala standard (konsekvensnivåerna 0–3 som i SKR:s KLASSA) eller en egen, inskriven som en nivå per rad med indragna undernivåer – och väljer om nivån visas i exporterade bilder och på varje process och skiss. Nivån sätts i processens rubrik och i skissens topprad av den som får ändra; servern prövar den mot modellen. Ingen ny version. Inställningen ligger i `klassning.json` i `STILAR_DIR`. Se `docs/klassning.md`.
- **Klassningen till portalen**: flödestjänstens scener (processer och skisser) bär nivån i `revision.klassning` när installationen visar den i exporten, så att portalen (från 0.30.0) kan visa den i bildrutan. Kontraktet är oförändrat (nytt fält).

## 0.17.0 – 2026-11-20

- **Lager i systemskissen**: objekt och zoner kan läggas i lager, t.ex. ett per applikation. Raden *Lager* över ritytan skalar bort allt som inte har med de valda lagren att göra: kvar blir lagret, det som det är kopplat till i andra lager (integrationerna) och det gemensamma – utan lager – som hänger ihop med det. Gemensamma zoner dras ihop kring det som visas. Filtret sparas inte.
- **Exporten följer filtret**: kopiera bild, PNG och SVG ger det som visas på ritytan.
- **Systemskiss i Arkitekturportalen**: en administratör kan välja en server ur portalen för en skiss. Flödestjänsten lämnar då ut skissen (familjen `systemskiss`, en färdig bild per lager), och portalen (från 0.26.0) visar den under fliken *Systemskiss* på servern. Flödestjänsten behöver kunna läsa `SKISSER_DIR`. Kontraktet är oförändrat (nya fält och en ny familj).

## 0.16.0 – 2026-11-20

- **Systemskiss**: en ny sorts bild, för systemmiljöer i stället för processer. Kortet *Systemskiss* på startsidan öppnar en fri rityta där man ställer ut servrar, tjänster, databaser, containrar, lagring, klienter, användare, nät, brandväggar, externa tjänster och anteckningar, ramar in dem i zoner (en miljö, ett nät, en värd) och drar kopplingar med etikett mellan dem. Bilden kopieras eller laddas ner som PNG och SVG. Systemskissen står inte i menyn till vänster och inte i processkatalogen. Se `docs/systemskiss.md`.
- **Dold för andra än administratörer**: en administratör kan dölja en systemskiss, när den skapas eller senare. En dold skiss syns bara för administratörer. Övriga skisser läser alla inloggade; den som skapade skissen och administratörer ändrar den.
- Skisserna sparas i en egen katalog, `SKISSER_DIR` (i avbilden `/data/skisser`). En installation som monterar innehållets kataloger var för sig behöver montera även den.

## 0.15.0 – 2026-11-19

- **Ursprung på en process**: en process som en integration läser in från ett annat system kan bära `ursprung` – källsystemets namn, om bilden är framställd automatiskt och vilket flöde i Integrationsplattformen som hämtar underlaget. Uppgiften skrivs bara av integrationen, i flödesfilen; en sparning ur appen kan varken sätta, ändra eller tappa den. Den följer med ut genom flödestjänsten (nytt fält `ursprung` i listan, kontraktet oförändrat), så att EA-portalen kan visa det vid processbilden. I appen står det under sparraden när processen är öppen, med upplysningen att ändringar görs i källsystemet.

## 0.14.0 – 2026-11-13

- **Ny standardstil för affärsprocesser**: symbolerna är omritade – aktiviteten har en markerad vänsterkant, verksamhetsobjektet är en lutad ruta, IT-stödet ett programfönster, arkivet en mapp, tiden ett kalenderblad, forumet en kantig pratbubbla – och pilspetsarna har ny form. Verksamhetsobjektet är ljust i stället för mörkt.
- **Egna symboler i en symbolstil**: ett stilpaket kan byta ut symbolerna sort för sort (`symboler`), välja pilspets (`pilspets`) och säga hur pilar möter forumsymbolen (`forumKontur`). Formen beskrivs i `docs/affarsprocess.md`. Fältet `aktör` läses inte längre – en stil som vill ha en annan aktörssymbol anger den under `symboler`.

## 0.13.0 – 2026-11-13

- AI-stödet kan besvaras av **Berget AI** (öppna modeller, drift i Sverige) i
  stället för Claude: lägg `BERGET_API_KEY` i tjänstens miljö. Stödet för
  `ANTHROPIC_API_KEY` är oförändrat; finns båda nycklarna väljer
  `ARK_AI_LEVERANTOR` (förval Anthropic). `ARK_AI_MODELL` gäller den leverantör
  som svarar (Bergets förval: `moonshotai/Kimi-K3.1-Pro`). Med Berget AI kan en
  PDF inte bifogas som underlag för en rutin – Word och text går.

## 0.12.0 – 2026-11-11

- **Avståndet går att skriva in**: procentfältet mellan **→←** och **←→** tar ett tal (30–200, Enter verkställer, Esc ångrar), och knapparna går ±10 därifrån. Faktorn avrundas nu till hela procent i stället för tiondelar. **↺** återställer till 100 %.
- **Markeringen står kvar** när avståndet ändrats (och vid andra omritningar), i båda verktygen – man kan trycka flera gånger i rad utan att markera om.

## 0.11.0 – 2026-11-11

- **Avståndet mellan markerade objekt** går att ändra, i både Affärsprocess och Systemprocess. Markera objekten (dra en ram, eller Ctrl-klicka) och tryck **→←** för tätare eller **←→** för glesare i verktygsraden (30–200 %, procenttalet återställer till 100 %). Mellanrummen mellan de markerade kolumnerna ändras, också genom kolumner där inget är markerat; resten av diagrammet står still. Faktorn sparas med processen (`kolumnAvstånd` i mellanlagret) och gäller både ritytan och exporterna. Reglaget *Avstånd mellan objekt* under Vy gäller fortfarande hela diagrammet.

## 0.10.0 – 2026-11-10

- **Inloggningen och portalens adress kan komma ur portalen.** Med `ARK_AUTH=auto` och portalen kopplad (`EA_API_KEY`) hämtas tomma `ENTRA_*` (och `BOOTSTRAP_ADMIN_EMAILS`) ur portalens `GET /installation` vid start – starten väntar högst två minuter, svaret sparas i `ARK_DIR/installation.json` (0600) som reserv, annars egna konton med varning. Egna värden i miljön vinner; byte av Entra i portalen kräver omstart. Arkitekten anmäler sin adress (`PUT /installation/arkitekten`) i bakgrunden, och utan `EA_WEBB_URL` används portalens `portal_url`. Kräver en portal med `/installation` – en äldre portal ger bara en rad i loggen.

## 0.9.0 – 2026-11-10

- **Ärendetyperna i processmenyn kommer ur inställningen `ARK_ARENDETYPER`** (kommaseparerad, `Titel` eller `prefix=Titel`) i stället för en lista i koden. **Uppgradering:** en installation som vill behålla menyns indelning sätter `ARK_ARENDETYPER`; utan den visas alla processer i en gren.
- **Säkerhet: flödenas historik byggs bara på** – en sparning får lägga till versioner men inte ändra eller ta bort äldre (409/403), servern behåller hela historiken och sätter `savedBy`. Id:t i kroppen måste vara adressens.
- **Säkerhet: andras egna processer syns inte** – GET ger 404, och en sparning på ett upptaget id får 403 (`kod: "upptaget"`) så att appen tar nästa lediga. Ramseriernas läsbarhet följer processens.
- **Säkerhet: inloggningar kan återkallas.** Lokala konton får en tokenversion i sessionskakan; lösenordsbyte och "logga ut överallt" höjer den. Sessionen gäller 8 timmar (förut 10). Lösenordsbytet delar inloggningsspärren.
- **Säkerhet: Entra-gästkonton (B2B) avvisas**; `ENTRA_TILLAT_GASTER=1` släpper in dem. `ARK_ADMINS` kan ange Entra-`oid` (rekommenderas) eller e-post.
- `/health` svarar bara `{status:"ok"}` (versionen finns i `/__ark/status`). Bryggans och flödestjänstens svar har `Cache-Control: no-store` och `nosniff`. `/underlag` lämnar aldrig ut serverns sökvägar.
- Standardscenens figurer heter Hem, Kund och Kontor, och exempeltexterna nämner inga leverantörer (lagrade id:n är oförändrade).

## 0.8.0 – 2026-11-10

- **Säkerhet: processbilderna kan inte bära skript.** HUKI-bokstaven valideras, alla attribut i SVG-exporten escapas, en bild som inte går att tolka blir tom, och all SVG renas med DOMPurify innan den visas. Servern skickar Content-Security-Policy, `nosniff`, `Referrer-Policy` och HSTS över https; flödestjänstens SVG får en egen strikt policy.
- **Säkerhet: publiceringen i EA-portalen ägs av servern** – den skrivs bara via `PUT`/`DELETE /__ark/ea/publicering/:id` (admin, gemensam yta) och aldrig ur en vanlig sparning, och byte av yta tar bort den. Flödestjänsten lämnar bara ut publiceringen för gemensamma processer; en publicerad Demo-process försvinner ur portalen vid nästa synk.
- **Säkerhet: skydd mot förfalskade anrop** – ändrande anrop under `/__ark` kräver appens eget ursprung och JSON; `/auth/logout` tar bara `POST`. Efter Entra-inloggningen skickas man bara vidare inom appen.
- **Säkerhet: `ARK_BETRODD_PROXY` är antalet betrodda proxyer** (`1`/`true` som förut) och klientens adress tas från höger i `X-Forwarded-For`, så inloggningsspärren inte kan kringgås; spärren rensar gamla poster och har ett tak.
- **Säkerhet: brevlådan för AI-begäranden är per användare även i utvecklarläget** när inloggning är på (`npx tsx scripts/brevlada.mts` visar var begäranden väntar). Bara öppen drift har den delade `.ark/`.
- **Säkerhet: AI-stödet** – utvärderingens systemprompt byggs på servern, underlaget har ett tak (200 000 tecken, uppackade filer 10 MB) och varje användare får högst `ARK_AI_TAK_PER_TIMME` (30) begäranden i timmen.
- Flödestjänsten kraschar inte längre på en felaktig begäran. Dev-servern lyssnar bara på `127.0.0.1` (`ARK_DEV_HOST` för att dela). Organisationsspecifika processnamn är borta ur tester och kommentarer; neutralitetstestets namnlistor läses ur `.lokalt/`. CI har bara läsbehörighet och actions är låsta till commit-SHA. Nytt beroende: `dompurify`.

## 0.7.0 – 2026-11-09

- Utan `ARK_BAS_URL` används `RENDER_EXTERNAL_URL` (adressen Render ger tjänsten), så en ny Render-installation startar innan den egna adressen är ifylld.
- **Säkerhet: flödestjänsten lämnar aldrig ut processer i någons egen katalog** (Mina processer) – de saknas i listan och ger 404 på sitt id.
- **Säkerhet: flödestjänsten kan kräva en nyckel.** Med `ARK_FLODESTJANST_NYCKEL` satt kräver varje `/api/*`-anrop huvudet `X-Arkitekten-Nyckel` med samma värde (401 annars); `/health` är öppen. Utan variabeln är allt som förut, med en varning vid start. **Uppgradering:** sätt samma värde hos Arkitekten och Integrationsplattformen.
- **Säkerhet: flödestjänsten som barnprocess ärver inte längre hela miljön** – bara katalogerna, organisationens namn och nyckeln, inga API-nycklar eller sessionshemligheter.
- **Säkerhet: AI-brevlådan är per användare.** En inloggad kunde förut hämta en annans AI-svar och avbryta en annans begäran. Uppladdade underlag tas bort när svaret är hämtat, gallras efter ett dygn och får vara högst 100 MB per användare. Utvecklarläget (`ARK_UTVECKLARLAGE`) har kvar EN brevlåda i `.ark/`.
- **Säkerhet: en för stor begäran avvisas med 413** utan att läsas in i minnet, också före inloggningen.
- **Säkerhet: inloggningsspärren låser namn + adress** i stället för namnet ensamt, så en gissare inte kan låsa ute administratören; namnet ensamt spärras först efter 50 fel. Nytt: `ARK_BETRODD_PROXY=1` tar klientens adress ur `X-Forwarded-For` bakom en proxy. Lösenordsprövningen låser inte längre servern.
- **Säkerhet: sessionskakan får `Secure`** också när proxyn säger https (`X-Forwarded-Proto`). Lokala konton i drift startar inte utan `ARK_BAS_URL`. **Uppgradering:** sätt `ARK_BAS_URL` (t.ex. på Render, där den är `sync: false`).
- **Säkerhet: en visualisering ändras bara av den som skapade den** (eller en administratör); alla läser och skapar nya som förut.
- **Säkerhet: serverns felbesked går inte ut med sökvägar** – bara avsiktliga besked når användaren, resten loggas. Inloggningssidan visar bara kända felkoder ur adressen, inte fri text.
- **Säkerhet: portalens processträd och applikationer** (`/__ark/ea/processer`, `/__ark/ea/applikationer`) läses bara av administratörer – samma roll som får publicera.

## 0.6.0 – 2026-11-09

- **Säkerhet: i drift startar Arkitekten inte öppen.** Utan inloggning (eller med ett felstavat `ARK_AUTH`) blev alla som nådde appen administratörer. Nu vägrar avbilden (`NODE_ENV=production`) att starta i öppet läge och provläge, utom med `ARK_TILLAT_OPPEN=1`, och ett okänt `ARK_AUTH` är ett fel. **Uppgradering:** en installation som medvetet kör öppen måste sätta `ARK_TILLAT_OPPEN=1` – eller hellre `ARK_AUTH=auto`.
- **Säkerhet: det första lokala kontot kräver engångskoden `SETUP_CODE`** i drift (samma som portalens och plattformens), så den som först hittar en ny installation kan inte ta den.
- Organisationsspecifika processnamn i kommentarer och README ersatta med påhittade.

## 0.5.0 – 2026-11-09

- `ARK_AUTH=auto`: Entra när `ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID` och `ENTRA_CLIENT_SECRET` är satta, annars egna konton – aldrig öppen drift. För installationer där Entra är valfritt (Render).
- Utan `ARK_ADMINS` läses administratörerna ur `BOOTSTRAP_ADMIN_EMAILS`, så att portalen, plattformen och Arkitekten kan dela en lista – och en app-registrering.

## 0.4.0 – 2026-11-09

- **Går att köra på Render och liknande plattformar.** Med `ARK_FLODESTJANST_PORT` startar Arkitekten flödestjänsten själv, som en egen process i samma container – för plattformar där två tjänster inte kan dela en disk. Dör flödestjänsten avslutas Arkitekten också, så att plattformen startar om båda. Utan variabeln är allt som förut.
- `EA_API_URL` kan vara en intern `host:port` och blir då `http://host:port/api/v1`.
- Avbilden startar som root och går över till `node` (`docker/start.sh`), efter att ha gett `node` en datadisk som monterats som root. Med `user:` i compose körs den som förut. Kör kommandon i containern med `docker compose exec -u node arkitekten …`, så att nya filer ägs av `node`.


## 0.3.4 – 2026-11-05

- Affärsprocess: ett steg i kedjan – även ett som AI:n eller regelparsern tolkat fram – tas bort med "Ta bort ur kedjan" i inspektören; kedjan sluts runt luckan. "+ Lägg till aktivitet efter" lägger en ny aktivitet direkt efter steget (efter en regels grenar). En vald kedjepil ger knappen "Bryt kedjan här" uppe till vänster. Ångra tar tillbaka allt.
- Helskärm i både Affärsprocess och Systemprocess: knappen "⛶ Helskärm" visar bara bilden över hela skärmen, utan meny, verktygsrad eller paneler, och låst för ändringar. Esc eller "Avsluta helskärm" går tillbaka.
- Testet för presentationsknappen väntar in att arbetet kvitterats – det föll ibland på CI.

## 0.3.3 – 2026-11-05

- Affärsprocess: export till BMT (.bmt) under Export → Som fil. Knappen visas när `ARK_BMT_MALL` pekar på en mall – en export av en enda modell ur det modellverktyg som ska ta emot filen. Namnrymd, språk och andra installationsberoende id:n hämtas ur mallen (`GET /__ark/bmt/mall`, `bmtMall` i `/__ark/status`).
- Affärsprocess: en checklista i ett krav (`[Krav: Rutin X – ☐ a ☐ b]`) blir kravet "Rutin X" och en rutin med ett moment per ruta, i både regelparsern och AI-tolkningen. Ett sparat flöde gör om sina checklistor med "Skapa rutin ur checklistan" i inspektören.
- Testet för AI-tolkningen avmonterar sin komponent, så att kanvasens fördröjda vyanpassning inte kan fälla körningen efter att testmiljön rivits.

## 0.3.2 – 2026-11-02

- Systemprocess: banan man drar ut sista objektet ur står kvar under redigeringen, så att bytet syns och objektet går att dra tillbaka. Tomma banor visas inte i färdiga bilder.
- `@anthropic-ai/sdk` 1.x (API-versionen 2026-10-21) och elkjs 0.12.1.

## 0.3.1 – 2026-10-26

- Webbläsartesterna (`npm run test:browser`) går igen i en ren klon: de kör mot exempelpaketet i en egen tillfällig installation per rigg och följer dagens gränssnitt. Tester som gäller en installations egna processer hoppar över, utom när `ARK_E2E_INNEHALL` pekar ut installationens innehåll (det läggs då in i den tillfälliga kopian). e2e/ typkontrolleras (`tsconfig.e2e.json`) före körningen.
- Ramarnas test jämför med flödesschemat så som det ritas (perspektivet döljer besluten) – det föll när `flows/` innehöll exempelpaketet.
- Beroendena uppdaterade: @anthropic-ai/sdk 0.137, happy-dom 21.0.4 och tsx 4.23.15.

## 0.3.0 – 2026-10-23

- Organisationens namn, logotyp och profilfärg i skalet och på inloggningssidan: ur `ARK_ORG_NAMN`, `ARK_ORG_KORTNAMN`, `ARK_ORG_LOGO` och `ARK_ORG_FARG`, annars ur portalens organisationsinställningar när portalen är kopplad (`/__ark/utseende`).
- Beroendena uppdaterade: React 19 (react, react-dom och typerna tillsammans), @xyflow/react 12.12, @anthropic-ai/sdk 0.135, happy-dom 21, @testing-library/react 16.3.3, elkjs 0.12 och playwright-core 1.64; verktygskedjan Vite 8, @vitejs/plugin-react 6, Vitest 5 och TypeScript 7; avbilden och CI kör Node 24 (LTS) i stället för 22, och GitHub Actions-stegen har nya huvudversioner (checkout 7, setup-node 7, setup-buildx 4, login 4, metadata 6, build-push 7).

## 0.2.0 – 2026-10-22

- Första versionen i Arkitektursamverkan: verktygen Affärsprocess och Systemprocess, fristående server och avbild, valbar inloggning (Entra ID eller lokala konton), symbolstilar, innehållspaket och versionerade gränssnitt mot plattformen och portalen.
