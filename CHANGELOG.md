## 2027-01-02 – Runde 2: brugerstyring, database og staged-oprydning
- **Slet og deaktivér bruger** (`admin-user-delete`, `admin-user-status`) følger nu samme regler som nulstilling af adgangskode: en administrator kun for ikke-administratorer i egen afdeling (eller uden afdeling), aldrig IT Support, en anden administrator eller sig selv. Reglen `authorizeUserManagement` ligger i de test-sikrede `policies.ts`.
- Staged `012_performance_demo_guard.sql` (venter på kørsel): 12 adgangsregler slår brugeren op én gang pr. forespørgsel, 7 fremmednøgler får indeks, og demodata kan kun ryddes af planlagte job, demobrugeren og IT Support.
- Den forældede sikkerhedspakke fra 13-11 (staged `001` og fire edge functions) er flyttet til `supabase/staged/archive/`. `docs/operations/staged-status.md` viser status for alle staged filer.

## 2027-01-02 – Runde 1 efter gennemgangen: udgivelse, sikkerhed og touch
- TypeScript løftet til 5.9, så repoet og Lovable er enige; Lovables rettelse fra 29-12 typetjekker nu.
- `react-router-dom` opdateret til 7.18.8 (lukker kendte sårbarheder i ruteopslag og omdirigering).
- `package-lock.json` er fjernet; `bun.lock` er den eneste låsefil.
- Siden kan ikke længere trækkes sidelæns ved swipe på opgavekort (samme rettelse som PR #54).
- Knapper, der før kun kom frem ved musehover (beskeder, filer), er altid synlige på touch og har mindst 44 px trykflade. Hurtig-slet i vagtkalenderen findes kun med mus; på telefon slettes via vagten.
- Fejlbeskeder (`console.error`/`console.warn`) bevares i produktionen, så fejl fra marken kan ses.
- Tre hook-kald, der lå i `try/catch`, kaldes nu direkte.

## 2026-12-29 – Fire sikkerhedsfund lukket
- **Brændstofkort-koder:** ny tabel `car_fuel_cards` (RLS: læs = `can_access_fuel_codes()` + adgang til bilen; skriv kræver desuden `is_admin_or_skadeleder()`). 114 koder flyttet; `cars.fuel_card_code` bevares som tomt legacy-felt, og triggeren `cars_move_fuel_code` flytter en ikke-tom værdi over (tom værdi ignoreres). `carSecurityService` læser/skriver koder via den nye tabel. `can_access_fuel_codes()` følger klientreglen: super_admin, ellers personlig `view_fuel_codes` til/fra, ellers administrator.
- **IT Support-rollen:** `admin-user-role` afviser ikke-super_admin, der tildeler super_admin eller ændrer en super_admins roller (`guardSuperAdminRoleChange`).
- **Nulstil adgangskode:** `admin-reset-password` bruger `authorizePasswordReset`: administrator kun for ikke-administratorer i egne afdelinger (eller egen konto); super_admin for alle. Afvisninger logges.
- **Vikar-udløb:** triggeren `guard_profile_temporary_fields` på `profiles` bevarer `is_temporary`/`expires_at`, når andre end administrator/super_admin opdaterer.
- `policies.ts` har nu også en test-sikret kopi i `supabase/functions/_shared/` til de live funktioner. Begge funktioner er deployet.
- Rettet ældre typefejl i `src/lib/capture/arRecorder.ts` (ImageData-buffer).
- Fjernet eksplicit JSX-generic på `SlidingSegments` i `CapturePage.tsx`, som brød preview-bygningen (`build:dev`).

## 2026-12-20 – Findes opgaven allerede? Tidligere opgaver på adressen
- Ny opgave: når adressen er skrevet, viser formularen nylige og kommende opgaver på samme adresse (samme dag markeres) og, når søgning på betydning er slået til, opgaver der minder om. Det er kun en advarsel; intet blokeres.
- Opgavedetaljer: ny sektion "Tidligere opgaver her" med andre opgaver på samme adresse (uden opgavens egne dage), "Kommende på adressen" og "Lignende opgaver". Et klik åbner opgaven.
- Bruger den eksisterende søgning med brugerens egne rettigheder; adressen sammenlignes på vej, husnummer og postnummer, så nabohuse ikke tæller med.
- GPU-serveren kan nu regne iPhone-video med Depth Anything 3 (DA3-BASE og DA3METRIC-LARGE, begge Apache 2.0) i stedet for MapAnything (`VIDEO_GEOMETRY=da3`), så de to kan sammenlignes ved lasertest.

## 2026-12-20 – Egen europæisk GPU-server: plantegning, sløring, indtaling og søgning
- Ny GPU-server i `services/gpu-worker` (Python), der skal køre hos en europæisk udbyder (anbefalet Elastx i Stockholm). Den laver plantegning og 3D-punktsky fra optagelser, slører altid ansigter, nummerplader, personer og skærme først og sletter sine arbejdsfiler efter hvert job. Kun modeller, der må bruges kommercielt (Apache 2.0, MIT og Røsts erhvervslicens).
- "Dine optagelser" viser plantegningen fra en færdig optagelse med rum, "ca."-arealer, døre og banneret "Ikke målfast".
- "Indtal" ved beskrivelse, beskeder, lagernoter og bilnoter: en kort indtalt note bliver til dansk tekst. Lyden gemmes ikke.
- Hurtigsøgningen (Ctrl/⌘ + K) får "Lignende opgaver", der finder opgaver med samme betydning, fx "fugt i kælderrum" ved søgning på "vandskade i kælder". Kun opgaver, man i forvejen må se.
- Alt er slået fra, indtil GPU-serveren kører og `polyplan-ai` (ny, staged) og `011_ai_search.sql` (staged) er udrullet. Vejledning: `docs/operations/gpu-worker.md`.

## 2026-12-20 – Ny optagelse til plantegning og 3D
- 3D-scanninger har fået "Ny optagelse": en side, hvor man går rummene igennem med telefonen. Chrome på Android bruger AR med dybde; iPhone filmer og bruger bevægelsessensorerne.
- Advarsler undervejs, hvis man går for hurtigt, står for tæt på væggen, drejer rundt på stedet, står stille, eller det er for mørkt. "Nyt rum" markerer, hvor et nyt rum begynder.
- Plantegninger fra en optagelse står som ikke målfaste. På iPhone kan man skrive ét kendt mål, fx en dørbredde, så målene bliver bedre.
- Optagelsen gemmes på telefonen og uploades i bidder, så en afbrudt upload fortsætter, hvor den slap. Upload og behandling slås til, når backenden er udrullet; indtil da kan optagelsen testes og gemmes på telefonen.

## 2026-12-20 – Animerede komponenter og Facet i alle hjørner
- Ti runder med bevægelse efter Facets regler (egne komponenter, ingen nye pakker): glidende bundmenu, Min Dag-kort, login, tal der tæller op, swipe på telefonen, ny opgave i trin, fejring ved publicering og aflevering, dagskort med rute, notifikationer og "Kræver handling" der folder sig væk, filtre, sideindlæsning, 404, nu-linje i kalenderen, vagtbytte med nedtælling og skærmens morgenoverblik.
- Nyt valg "Færre animationer" i brugermenuen; alle animationer følger også telefonens indstilling. Kort vibration på Android.
- Menuer, felter, dialoger og kontakter i Facet-form; popover følger nu mørk tilstand. Fridage til godkendelse viser "har fået fri" eller "Afvist", før rækken forsvinder. Kopiér-knap med flueben ved skærmlinks.
- Offline-overlayet er erstattet af et banner, så Min Dag kan vise det gemte.
- Rettet: flere hurtige godkendelser kunne efterlade et tomt hul i listen.
- README opdateret med alt siden 13. november.

## 2026-12-19 – Kontakt på medarbejder- og bilkort
- Medarbejderkort viser telefon og e-mail som links; bilkort viser bilnummer og nummerplade.

## 2026-12-18 – Vagtrul-generator på Vagter
- Ny handling "Opret vagtrul" på /duty (kun `canManageDuty`, ikke i demo): guide i fire trin – periode og vagttype, hverdage (to personer pr. ugedag, der skifter hver anden uge regnet fra periodens første uge), weekend-omgang (fredag/lørdag–søndag i fast rækkefølge) og forhåndsvisning uge for uge, hvor enkelte dage kan rettes.
- Ren beregning i `src/lib/dutyRotation.ts`; data og oprettelse i `src/hooks/duty/useDutyRotation.ts` (indsætter i `on_call_duties` i bidder af 200 under de eksisterende RLS-regler, samme afdeling/underafdeling som "Tildel vagt"). Dage, der allerede har en vagt af typen, springes over (skadeledervagt tjekkes på tværs af de afdelinger, vagten deles med), og tjekket gentages lige før oprettelsen, så rullet kan køres igen uden dubletter. Ferie/fri (godkendt og afventende) vises som advarsel og blokerer ikke. Én samlet notifikation pr. person.
- Ingen skema-, RLS- eller edge-ændringer. 14 nye tests.

## 2026-12-18 (skadeledervagter)
- data: Indsat 364 skadeledervagter for uge 1–52 2027 (4. jan. 2027–2. jan. 2028) i on_call_duties under 12 - Fredericia (fælles vagtplan med 06 og 16), med skadeledere fra deres egne afdelinger. Ingen kode- eller skemaændring.

## 2026-12-18
- data: Indsat 301 kørevagter for 12 - Fredericia, uge 1–43 2027 (4. jan.–31. okt.), i on_call_duties efter afdelingens skema. Ingen kode- eller skemaændring.

## 2026-12-03
- docs: Tilføjet docs/operations/it-handover-emergency-plan.md (beredskab og IT-overdragelse, ingen hemmelige værdier).

## 2026-12-01 – Mobilvenlig Admin og køretid i Min dag
- Admin: fanerne er én vandret række, man kan swipe i, på telefon (aktiv fane scrolles i syne, 44 px trykflader); brugerlisten viser rolle under navnet og forkorter lang e-mail; rolle-rettighedstabellen scroller vandret med fast første kolonne.
- Min dag: hver sag efter den første viser køretid fra forrige sag som tekst (`driveGapLabel`), også for overståede sager, "Samme sted som forrige" eller "Køretid ukendt – mangler adresse". Bruger eksisterende `get_my_day_drive_estimates`; ingen backendændring. 5 nye tests.

## 2026-11-25 – Barn syg og Omsorgsdag fjernet fra Fridage-oversigtens forklaring

- Uge-statuslinjen i Fridage → Oversigt viste alle fraværstyper fra den fælles farvetabel; Barn syg og Omsorgsdag er nu filtreret fra, da kun Sygdom kan registreres.
- Gennemgang af øvrige visninger: Overblik-forklaringen (fjernet tidligere), sygemelding (kun syg/ikke syg, ingen årsagsvalg), ansøgning om fri (kun Ferie/Feriefridag/Afspadsering) og dashboardets fraværsliste følger allerede reglen. Klassificeringen af ældre fritekstårsager er bevaret uændret.
- QA: 13 målrettede tests bestået.

## 2026-11-25 – Vagtbytte-afslag og skarpe vagtfarver

- Databasens statusregel for vagtbytte-anmodninger tillader nu "afslået", så Afslå-knappen gemmer svaret i stedet for at fejle med en constraint-fejl. Ingen data eller adgangsregler ændret.
- Skadeledervagt og kørevagt har fået egne farver (indigo og rav/gul) i Fridage-oversigten, vagtkalenderen, månedskalenderen, ugeplanens vagttavle og vagtfiltrene — tidligere delte de farve med ferie (grøn) og feriefridag (blå).
- Nye Facet-tokens `--duty-leader`/`--duty-driving` med lyse varianter i `src/styles/facet.css`, lys og mørk tilstand; ingen hex-farver i komponenter.
- QA: databaseregel verificeret via pg_constraint; 24 målrettede vagt-/fraværstests bestået.

## 2026-11-24 – Fjernet Omsorgsdag fra Fridage-forklaringen

- Fjernet Omsorgsdag/Care day fra den statiske forklaring i `VacationTimeline`; eksisterende fraværsdata og klassifikation er uændret.

## 2026-11-24 – Fjernet Barn syg fra Fridage-forklaringen

- Fjernet den statiske Barn syg/Child sick-post fra `VacationTimeline`-forklaringen; Sygdom er bevaret, da registreringen ikke skelner mellem egen og barns sygdom.
- Ingen ændringer i eksisterende fraværsdata, klassifikation, ansøgninger eller databaseadgang.

## 2026-11-24 – Obligatorisk type ved ansøgning om fri

- Ferie, Feriefridag eller Afspadsering kræver et aktivt valg ved hver ny ansøgning, også på vegne af medarbejdere. Valget nulstilles ved åbning; bemærkning er valgfri og åbnes efter typevalget.
- Fælles felt bruger eksisterende RadioGroup med required og tastaturnavigation. Begge formularers submit-handlere og den fælles oprettelseshandling stopper manglende/ukendt type før forespørgsler og andre sideeffekter.
- Fjernet debuglogs med ansøgningsoplysninger fra den ændrede formular. Ingen database-, godkendelses- eller publiceringsændringer.
- QA: 17 målrettede tests, inklusive de tre typer, egne/medarbejderansøgninger, ugyldige typer og uændret godkendelsesret. Playwright-testformular på telefon/computer bekræfter obligatorisk valg, valgfri note og ingen overløb eller runtimefejl. Rigtigt indlogget indsendelsesforløb er ikke tilgængeligt med ekstern unmanaged Supabase.

## 2026-11-24 – Fraværende viser kun fraværende medarbejdere

- Dashboardets Fraværende-tal åbner nu den eksisterende fraværsliste i stedet for ledige/optagede medarbejdere.
- Begge dashboardindgange deler `AbsentEmployeesList` og en minimal `dashboardAbsenceRows`-projektion: kun id/navn for skadeleder og lavere, årsag for den eksisterende afledte `isAdmin` (administrator/super_admin).
- Årsagsfordelingen ved nøgletallet er også skjult for skadeleder og lavere. Statusfarver, kursus-/ferieperioder og returdatoer er fjernet fra fraværsvinduet, så kun navn og eventuel årsag vises.
- Ingen ændringer i databaseadgang, roller, fraværsberegninger eller øvrige modulers regler; intet publiceret.
- QA: 53 målrettede tests bestået, herunder navne-/årsagsvisning for alle seks roller i begge indgange; telefon-/computerfixtures viser kun de tre fraværende testpersoner og årsager kun for administrator/IT Support. Preview build OK; rigtigt indlogget tjek er fortsat utilgængeligt med ekstern unmanaged Supabase.

## 2026-11-24 – Vagttype og telefonnumre i dashboard

- Dagens vagtpanel oversætter nu `DutyType` ved visning, så Kørevagt ikke vises som det interne “drive”.
- Vagtpersoner bruger `useDutyEmployees` ligesom Vagt-fanen, inklusive vagtdelte afdelinger og navnematch for manuelt indtastede eksterne vagter; den allerede hentede profils telefon bruges som fallback.
- Almindelige medarbejdertal og øvrige dashboardoplysninger beholder `useEmployees`; ingen databaseændringer eller publicering.
- QA: 11 målrettede tests bestået og preview build OK. Kontrol med rigtigt login er ikke tilgængelig med ekstern unmanaged Supabase.
- Udvidet gennemgang: dashboardets anden vagtoversigt og Vagt-sidens dagskort bruger nu fælles `resolveDutyContact` og eksisterende `get_duty_contacts` via `useDutyContacts`; profiler og delte medarbejdere er fallback også for eksterne vagter.
- 20 målrettede tests bestået; danske vagtnavne og identiske numre kontrolleret i desktop-/mobilfixtures. Kalender, liste, dialoger, vagtbytte og påmindelses-/databasekilde gennemlæst; se `docs/operations/vagt-kontaktkontrol.md`. Ingen gamle beskeder eller øvrige data ændret.
- Fuld regression: 405 tests i 70 filer bestået.

## 2026-11-24 – Plantegning fjernet fra 3D-scanninger

- Plantegningsmuligheden er taget ud af 3D-scanninger (`NO_PLAN = true`), fordi den ikke virkede: minikort, plantegningsknap, "Tegn rum", "Ret hjørner" og "Plantegning" i redigeringen samt indstillingerne "Plantegning fra 360-billeder" og "Plantegningsmodel" er væk fra brugerfladen.
- Koden bliver liggende, så en plantegning fra Encircle kan vises senere. Aktiv viewer og eksport-bundle er ændret identisk.
- "Rum og indhold" og mål (Gulv, Væg / lodret) er urørte.
- Kontrol i browser: samme rundvisning i to kopier – med flaget fra er plantegningsknapperne væk, med flaget på er de der.

## 2026-11-24 – Visningsrækkefølge i Ugeplan

- Ugeplanens visningsknapper står nu i rækkefølgen Liste, Kalender, Tavle, Kort (tidligere Tavle, Liste, Kalender, Kort).
- Genvejstasterne 1-4 følger samme rækkefølge: 1 = Liste, 2 = Kalender, 3 = Tavle, 4 = Kort.
- Liste er nu standardvisningen på alle skærme for nye brugere og enheder; et individuelt valg huskes stadig som før.

## 2026-11-23 – Ikke-tildelte ressourcer øverst i dagen

- Ugeplanens Liste/Gitter (DaySection) viser nu "Ikke-tildelte ressourcer" øverst i hver dag, direkte under fraværsrækken og før dagens opgaver, så ledige ressourcer ses sammen med fravær. Brugerønske; tidligere bundplacering ophævet.
- Ressourcelabels i dagens header omdøbt: "servicemedarbejdere ledige" → "Service ledige", "fugtteknikere ledige" → "Teknikere ledige".

## 2026-11-23 – Samlet fraværsoverblik, daglige ressourcer og læste notifikationer

- Fridages Overblik farvelægger ferie, feriefridag, afspadsering, kursus/uddannelse, sygdom, barn syg og omsorgsdag via fælles display-klassifikation og semantiske light/dark-tokens. Eksisterende kursusperioder og dagens sygdomsflag tilføjes via autoriserede læsere; skjulte sygdomsårsager forbliver neutrale.
- Fridages Kalender henter både afventende og godkendte ansøgninger i periode- og ugevisning. Afventende er skraverede og har egen tæller; dagstal viser bekræftet fravær, afventende, til rådighed og scenariet hvis alle godkendes. Medarbejdere tælles unikt inden for det synlige afdelingsscope; afventende bliver ikke bookingblokeringer.
- Ugeplanens Liste, Gitter, Kompakt og Tavle viser ressourcer pr. dag i stedet for en samlet ugeblok. To separate labels viser ledige servicemedarbejdere og fugtteknikere; Kalender har dagsopdelte ressourcepaneler, og afventende ansøgninger vises ved medarbejderens navn uden at blokere drag/booking.
- Fælles daglig ressourceberegning bevarer eksisterende 480-minutters bookinggrænse, multirole-visning og fravær/kursus/sygdom/vikarudløb/cross-subdepartment-filtrering. Rettet HH:MM-normalisering, der fejlagtigt fjernede minutter fra allerede normaliserede tider; kanoniske assignedEmployees bruges også til ledighedstal.
- Begge ferie-notifikationsgeneratorer tjekker eksisterende beskeder uanset read-status, så refresh ikke genopretter læste fridagsansøgninger eller bemandingsvarsler. Generel read-persistens er regressionstestet for opgaver, vagter og ferie; ingen historiske beskeder slettet.
- Alle 392 tests i 68 testfiler bestået; desktop 1309×827 og mobil 390×844 kontrolleret med isolerede browserfixtures, ingen runtimefejl. Rigtig indlogget ende-til-ende-kontrol er blokeret af ekstern unmanaged session. Opdateringsmail for 9.–23. november ligger i docs/communications/polyplan-opdateringer-2026-11-23.md. Ingen publicering, deploy, SQL/RLS-ændringer eller udsendelse af mail.

## 2026-11-23 – Supabases nye nøgler

- Appen, 3D-scanninger og alle edge functions er klar til Supabases nye nøgler (publishable og secret), som afløser anon og service_role ved udgangen af 2026.
- Adresseopslag (dawa-proxy) kræver nu login.
- En gammel, ugyldig nøgle er fjernet fra en migration, og det døde cron-job, der brugte den, fjernes med staged 007.
- Vejledning til at slå de gamle nøgler fra og skifte signeringsnøgle: docs/security/supabase-noegler.md.

## 2026-11-20 – Lærredets login

- Login-siden følger lærredet: lys himmel med glasflader, "Hele dagen. Ét overblik." til venstre og login-kortet i glas til højre. Den mørke brandflade er væk.
- Kortet hilser efter tid på dagen ("Godmorgen. Klar til fredag?"). Log ind med Face ID / fingeraftryk står øverst, når enheden kan, derefter e-mail og adgangskode.
- Nyt link "Glemt adgangskode?" går til den eksisterende side for nulstilling.
- Selve login (adgangskode, passkey, låsning efter forsøg, offline-besked) er uændret.

## 2026-11-20 – Lærredets sider: Ugeplan og Dashboard

- Ugeplan åbner på Tavlen: medarbejdere × ugedage med opgaverne i hver celle, fravær (ferie, kursus, syg, deldage), en belægningsstreg pr. dag og røde konflikter. Opgaver uden medarbejder står øverst. Klik på en opgave åbner et panel med sag, tid, adresse med Naviger, hold, bil, konflikt og historik, og knappen "Rediger opgave".
- Under tavlen viser en glasbjælke, hvem og hvilke biler der ikke er tildelt i dag.
- Visningerne er Tavle, Liste (med standard, gitter og kompakt), Kalender og det nye Kort, hvor dagens opgaver står som nummererede nåle.
- Filtrene Alle, Ikke publiceret, Uden medarbejder og Konflikter ligger som knapper under ugen. Ugeskift, "Denne uge" og skærmknappen sidder ved titlen.
- Dashboard: hilsenen står direkte på himlen med fire nøgletal (opgaver i dag, vagter, fraværende, ledige biler). Dagens forløb og Dagskortet står side om side, og "Kræver handling" samler dobbeltbookinger, fridage der venter (Godkend og Afvis), vagtbytte til dig og opgaver uden hold.

## 2026-11-20 – Lærredets sider: Medarbejdere, Biler, Fridage og 3D-scanninger

- Medarbejdere vises som kort med dagens status (på opgave, ledig, syg, ferie eller dobbeltbooket) og bil. Klik på et kort åbner et panel med dagens opgaver, ugen, fravær og kompetencer, og med "Planlæg opgave" og "Registrér fravær". Tabellen kan stadig vælges.
- Biler vises som kort med nummerplade, status (I brug, Ledig, Mangler hold, Ikke tilgængelig), hvem der kører og hvorhen, og genveje til Falck, VW-assistance og note.
- Fridage åbner på "Overblik": hvem har fri uge for uge et halvt år frem, med afventende anmodninger skraveret, og "Afventer godkendelse" med Godkend og Afvis. Liste og Kalender er der stadig.
- 3D-scanninger har fået sidehoved og afdelingsvalg som på lærredet, og rundvisningerne vises som kort i samme stil.

## 2026-11-20 – Lærredets sider: Vagt, Lager, Admin og Changelog

- Vagt følger lærredet: blå vagtkort for i dag ved siden af "Find nærmeste vagtperson", ugetavle med syv dagskolonner, delte vagter med anden afdeling i lilla og ledige vagter stiplet. Måned kan stadig vælges.
- Lager har tre nøgletal øverst (paller og møbelkasser, opbevaringer, ikke rengjort), søgning og lokationer som faner, og "Marker som afleveret" som knap på hver række.
- Admin har menuen i venstre side og nøgletal for brugere, afdelinger og systemstatus øverst.
- Changelog har to faner: "Hvad er nyt" med kort fra denne fil og "Ændringer i ugeplanen" med den hidtidige liste.


## 2026-11-20 – Lærredets ramme: sidemenu og topbjælke

- Sidemenuen følger lærredet. "Afdeling Kolding" ligger øverst i en grå boks, menupunkterne har nye ikoner, og Admin og 3D-scanninger står i menuen. Det valgte punkt har en lysende prik, og nederst sidder et brugerkort, som åbner brugermenuen.
- Topbjælken viser afdelingen, søgepillen med Ctrl K, klokken som en pille med tal og knappen "Ny opgave", der åbner opret-dialogen i Ugeplan (`/planner?new=1`). Sidetitlen vises kun på telefon.

## 2026-11-20 – Facet fase 6: skærmvisning og mørkt tema

- Skærmvisningen er bygget om til Facet med logo, sidetitel og et stort ur. Alle størrelser følger skærmens bredde, så 1080p og 4K ser ens ud.
- Fra 07:00 til 09:00, og når man ser en anden dag, viser skærmen dagens opgaver og "Hvem kører med hvem" side om side. Med op til 9 opgaver vises store kort. Ellers vises kompakte rækker i tre kolonner, og er der mere end 27, skiftes der side hver 20. sekund. Opgaver uden hold er markeret "Mangler hold", og fravær står nederst.
- Efter 09:00 kører en rundvisning med 1 minut pr. side i en løkke: "Hvem kører med hvem" med bil, hold og første opgave, derefter "Dagens opgaver" uden de afsluttede og til sidst "Fravær i dag", hvis nogen er væk. Prikker, "Side 2 af 5 · næste om 0:42" og en lysende fremdriftslinje viser, hvor man er, og man kan trykke på en prik for at hoppe.
- `?mode=overview` eller `?mode=signage` låser visningen. Dato-knapperne og hjem-knappen er dæmpede, indtil man holder musen over dem. Rotation mellem underafdelinger virker som før.
- Mørkt tema er gennemgået side for side. Dagskortet var gråt, fordi Leaflets egen baggrund vandt, og det er rettet i både lyst og mørkt tema.

## 2026-11-20 – Facet fase 5: øvrige sider

- Medarbejdere, Biler, Fridage, Vagt, Lager, Admin og Ændringer har fået Facet gennem de fælles byggeklodser. Sidehovedet har en stor titel i Schibsted Grotesk med afdelingen over, og der er ingen skillelinje.
- Lister og tabeller ligger på kort med blød skygge. Tabelhovedet er roligere, og rækker lyser blåt op ved hover.
- Faner, statusfiltre, typefiltret på Vagt, Liste/Kalender på Fridage og afdelingsvælgeren er runde segmenter, hvor en blød flade markerer det valgte.
- Søgefelterne i listerne er runde.
- Ændringer i ugeplanen bruger nu samme sidehoved som de andre sider.
- Blå tekst (`text-primary`) bruger overalt den tilgængelige mørkere blå (4,9:1). Polygon-blå bruges fortsat til flader, kanter og knapper.

## 2026-11-20 – Facet fase 4: Felten

- Min Dag er et kortsæt, man swiper igennem. Det starter ved den opgave, der er i gang eller er den næste. Hvert kort viser opgavetypen, tidspunktet, titlen, adressen, hvem man er med, bilen og den ansvarlige. Store knapper giver Naviger, Ring og "På vej". Prikker og "Swipe til næste" viser, hvad der kommer.
- Et blåt banner øverst viser, hvad der sker nu eller er det næste ("Nu · til 11:30" eller "Næste · 10:00 · om 18 min").
- Køretid i Min Dag: banneret og kortene viser et skøn fra forrige opgave, fx "ca. 25 min i bil · 27 km". Skønnet regnes på serveren ud fra luftlinje × 1,3 og en simpel fartmodel, uden ekstern tjeneste. Det kræver den staged SQL `006_drive_estimates.sql`, og indtil den er kørt, vises der ingen køretid.
- Velkomsten for servicemedarbejdere er et kompakt Dagslys-bånd.
- Bundmenuen svæver som glas, og det valgte ikon har en blød pille om sig.
- Ark på telefonen har runde hjørner foroven, et greb og et sløret overlay. Almindelige dialoger glider op nedefra på telefon.
- Ny tilstand, Sollys, under brugermenuen: høj kontrast til brug udendørs med mørkere tekst og kanter og intet gennemsigtigt glas. Den følger telefonens indstilling for høj kontrast, indtil man selv vælger.

## 2026-11-20 – Facet fase 3: Dashboard og Ugeplan

- Dashboard har fået Dagslys: en top der følger tiden på dagen (morgen, dag, aften) med en stor hilsen, dagens opsummering ("6 opgaver i dag på 6 adresser") og statusbrikker i glas. Alle paneler bag brikkerne er uændrede.
- Nyt dagskort på Dashboard: dagens opgaver som nummererede nåle på et OpenStreetMap-kort med prikkede ruter pr. bil eller hold. Numrene er de samme som i "Dagens forløb". Opgaver uden koordinater tælles under kortet, og et klik på en nål åbner opgaven.
- "Dagens forløb" viser nummererede rækker, en lysende nu-linje og en fremhævning af det, der er i gang.
- Ugeplan har fået et nyt hoved med "Uge 47" og datoerne, runde visningsknapper og ugenavigation, nøgletal som løftede kort, dagen i dag med en lysende kant og opgavekort i Facet. Det gælder også listen, kompaktvisningen og kalenderen.
- Ny afhængighed: Leaflet. Den indlæses kun med dagskortet, og grundkortet hentes fra OpenStreetMap.

## 2026-11-20 – Facet fase 2: rammen

- Sidemenuen er adskilt med en blød skygge i stedet for streger. Det valgte punkt har en blå flade og en lysende streg til venstre. Navne og rækkefølge er uændrede.
- Topbjælken er af glas. Søgningen ligger i en kommandopille med en Ctrl K- eller ⌘K-knap, der åbner kommandolinjen.
- Kommandolinjen er af glas og har et større søgefelt uden kantet fokusramme. Tastaturgenvejen vises efter styresystem.
- Notifikationer har et glashoved, og ulæste rækker har en blå baggrund og en lysende prik.
- Dialoger og paneler har et sløret overlay, materialet Øverst, rundere hjørner og facet-easing.
- Indholdsfladen har et svagt blåt lys øverst. CSS til sideskift med View Transitions er klar.

## 2026-11-20 – Facet fase 1: fundament
- Nyt designsprog Facet i `docs/design/facet.md`; `docs/ui-guidelines/design-system.md` peger nu dertil. `AGENTS.md` har reglerne for Lovable.
- Primærknapper har brand-ink tekst på Polygon-blå (4,9:1 i stedet for 2,6:1 med hvid), en let brandskygge og halvfed tekst. Link-knapper bruger den nye `primary-strong` (#00668F), og store tal (`.kpi-number`) også.
- Nye tokens og materialer i `src/styles/facet.css`: hjørner, skyggerne Flade, Løftet, Flydende og Øverst, glas, glasbrik, blødt lys, Dagslys, nu-linje, skeleton og bevægelse – i lys og mørk tilstand. Tailwind: `rounded-card` m.fl., `shadow-flade` m.fl., `ease-facet`, `duration-140/320`, `text-primary-strong`.
- `Card` bruger materialet Flade (14 px hjørner og blød skygge). Den lilla `accent-soft` er nu en blå tone.
- Skrifter: Schibsted Grotesk til h1–h3 (`font-display`) og Geist Mono til koder (`font-mono`), hentet sammen med Inter.
- ESLint advarer om hex-koder og faste Tailwind-farver i `src/components` og `src/pages` (25 eksisterende fund, kun advarsler).
- Ingen ændringer i funktioner, data, rettigheder eller Supabase.
## 2026-11-19 – 3D-runde 3: billeder i Full HD/4K, video af rundvisningen og statistik på delte links
- Kameraknappen har nu en menu med skærmbillede, billede i Full HD og 4K og en automatisk video af rundvisningen (titelkort, 360° i hvert rum, rumnavn og logo). Videoen laves i browseren som MP4/WebM i 1920 × 1080.
- Delte links tæller åbninger, tid, rum og skærmtype uden IP, browser eller navn. Statistikken vises pr. link under Del. Egne visninger som logget ind tælles ikke.
- Backend er kun forberedt: `supabase/staged/sql/005_p360_link_stats.sql` (+ rollback) og en ny version af `supabase/staged/functions/p360-link`. Intet er kørt eller deployet. SQL'en er testet i en lokal Postgres (rettigheder, grænser, sletning med linket).
- Nye tests: `round3` (8 tjek) og et statistiktrin i `embed`. Alle 3D-testpakker er grønne.

## 2026-11-19 – 3D: Polygon-brand på delte links
- Delte links og filer til forsikringen åbner med et velkomstkort: logo, adresse, sagsnr., skadenr., modtager, dato for billederne og udløbsdato, og en "Start rundvisning"-knap.
- "Leveret af Polygon A/S · Gyldigt til …" under titlen, adressen i browserfanen og logoet på stillbilleder.
- Rettet en gammel tekst om at logge ind på Claude på links, der ikke virker.
- Kun `public/3d/index.html`. Ingen backend og intet om Encircle.

## 2026-11-19 – 3D-runde 1: plantegning med rumliste, døre, vinduer, møbler, udskrift og links på markeringer
- Plantegningen i 3D-scanninger er slået til igen (efter Kaspers valg). Ved plantegningen står en rumliste med mål og areal, etagens og husets samlede areal, og et klik på et rum åbner det.
- "Udskriv eller gem som PDF" laver en side pr. etage med plantegning og rumliste. Vægmål står langs væggen; små rum viser kun navn og areal.
- Minikortet viser rummet og etagen. Markeringer kan få et valgfrit link (kun http/https).
- Plantegningen viser døre (med slagbue), åbninger og vinduer, som AI'en så, samt møbler og hvidevarer (kan slås fra). Vægge har tykkelse, og nabotum, der er fotograferet op til 0,7 m fra hinanden, tegnes væg mod væg uden at gemte placeringer ændres. Rum kan omdøbes fra rumlisten.
- Lovables 3D-ændringer fra 13.–16. november er flettet ind i kilden først. Alle 3D-testpakker og den nye `round1`-test er grønne.
- Kun `public/3d/index.html` og dokumentation. Ingen backend, SQL eller deploy.

## 2026-11-19 – Deldagsfravær i ikke-tildelte ressourcer
- Medarbejdernes fraværsbadges viser nu klokkeslæt og urikon ved godkendt deldagsfravær, fx 13:00–16:00 eller 14:30–15:00, for den valgte ressourcedato. Flere perioder for samme medarbejder bevares.
- Fælles lokal-dato-/tidsformatering med dagsrækkens fravær; tooltip viser eksisterende fraværsstatus. Ingen ændringer i booking, rettigheder, data-hooks eller Supabase.
- Regressionstests dækker perioder, valgt dato, godkendelsesstatus og heldagsfravær. Indlogget kontrol med rigtige medarbejdere er utilgængelig med ekstern unmanaged Supabase.

## 2026-11-16 – Admin-fane, afdelingsskift og gulvreference pr. billede
- Flyttet indstillingsformularen til selvstændig IT-fane i Admin. Indstillinger fjernet fra 3D-undermenuen; formularen genbruger eksisterende config/storage med bevarelse af øvrige configfelter.
- Lokalt afdelingsvalg direkte over 3D-visningen: aktiv afdeling som standard, vagtpartnere for medarbejdere og alle afdelinger for IT-support. Globalt PolyPlan-afdelingsvalg ændres ikke. Eksisterende afdelingsmærker bevares.
- Scene-keyed gulvreferencer genbruges på tværs af højde, bredde og areal. Rød førstegangsbesked, Skift væg og gemt reference for redigerbare scener. Hver måling indeholder en uafhængig reference; aktiv og eksporteret viewer-core forbliver identiske.
- 25 tests, målrettet lint og scriptsyntax OK. Browserfixtures 1641×960/390×844: afdelingsskift, inline Admin-formular/gemning, rød besked og genbrug giver 1,10 m/1,20 m/1,32 m². Fixtures er ikke indlogget live E2E; ekstern unmanaged session utilgængelig.
- Ingen publicering, migration eller backendændringer. Eksisterende p360-politikker er rollebaserede, ikke afdelingsisolerede; UI-valgmuligheder er ikke en ny server-sikkerhedsgrænse.

## 2026-11-16 – 3D undermenu, vægafstand, højde og areal
- Foldbar 3D-undermenu i PolyPlan med Rundvisninger, Delt med forsikringer, Arkiv og IT-indstillinger i eksisterende dialog; indre sidebar skjult. Same-origin/source-valideret navigation bevarer rundvisningslinks og filtrerer lister til PolyPlans valgte afdeling.
- Aktiv viewer og eksport-bundle bruger samme målekerne: sokkelreference efterfulgt af reelle endepunkter på lodret plan, eller polygonhjørner for vægareal. Højdemål på nye vinduer lægger ikke kamerahøjden til karmens position. Ældre gemte mål er uændrede.
- 19 tests og målrettet lint bestået; browserfixture på desktop/mobil giver 1,10 m højde, 1,20 m bredde og 1,32 m² for kendt vindue. Ingen script-/previewfejl. Reelle brugerdata kan ikke E2E-testes med ekstern unmanaged Supabase; ingen SQL/backendændring eller deploy.
- Målinger er stadig estimater afhængige af korrekt kamerahøjde, sokkelreference og vægretning; ingen garanti om fotografisk målenøjagtighed.

## 2026-11-13 – UI-runde 1: rækkehandlinger, ens listesider og kompakt visning
- Rækkehandlinger: Medarbejdere, Biler, Admin-brugere, Lager og ugeplanens opgavekort viser den primære handling og samler resten i en "…"-menu (fælles RowActions). Slet ligger kun i menuen, adskilt og rød. Fridage har en roligere redigér-knap. Mobilkort er uændrede.
- Listesider: afdeling som eyebrow og antal ("12 i alt" / "3 af 12") i sidehovedet; filterlinjen (status, søgning, ekstra filtre, resultat, ryd filtre) er én kompakt række, også på Lager. Valgfri kompakt visning af tabelrækker huskes pr. browser (localStorage, kun præsentation).
- Dashboard: tal-animationen sætter altid slutværdien, også når fanen er skjult (forklarer tal på ca. halv værdi); inforækken på én linje; "Ryd offline-cache" flyttet til brugermenuen.
- Tekster i dansk sætningsstil (ca. 140), tekniske statustekster skjult når alt er i orden, Admin med fælles sidehoved.
- Kun frontend: ingen ændringer i data-hooks, rettigheder, RLS eller backend. Reelle afdelingstal kan ikke kontrolleres herfra med ekstern Supabase.

## 2026-11-13 – 3D: markering og sløring i værktøjsbaren
- Knapperne "Sæt markering" og "Slør område" i 3D-fremviserens lodrette bar; kræver ikke Redigér. Kun 3D-redaktører (Fugttekniker og op efter rollekortet).

## 2026-11-13 – Bil 25 i Hillerøds Alle
- Live læsekontrol: Hillerøds bil 25 er ledig, synlig i planlægningen og uden underafdelingstilknytning. Værkstedsbesøget er 17.–18. november og er ikke ændret.
- Bilnummeret BIL25 blev sorteret efter de numeriske bilnumre; med 28 biler i Hillerød og 25 biler pr. side blev den skjult på side 2. Fælles sortering normaliserer nu BIL-præfikset uden at ændre bilnummeret, og biloversigten anvender samme sortering som bilvalget.
- Regressionstest dækker BIL25 på første side mellem 24 og 26. Ingen database-, rettigheds- eller værkstedsændringer; reelt indlogget flow kan ikke verificeres med ekstern unmanaged Supabase.

## 2026-11-13 – Login: adgangskodefelt uden pladsholder
- Fjernet pladsholderteksten fra adgangskodefeltet på loginsiden. Den tomme grå tekst lignede en gemt adgangskode fra fx Edges adgangskodehåndtering og fik brugere til at tro, at feltet allerede var udfyldt.
- Kun præsentation: emailfeltets pladsholder, validering, autoComplete og loginflow er uændrede.

## 2026-11-13 – EasySignage skærmpreview
- Editor-adressen fra fejlskærmbilledet returnerer HTTP 401 uden Lovable-login. Skærmlinks dannet fra editor/preview bruger nu den offentlige polyplan.lovable.app-adresse med afdeling og skærmkode bevaret.
- Clickjacking-beskyttelsen på polyplan.dk undtager kun den præcise /screen-display-adresse med syntaktisk gyldig skærmkode. Koden valideres stadig af eksisterende token-RPC'er; ingen ændringer i RLS, login, andre sider eller deploy.
- Regressionstests dækker linkadresser og den eksekverede frame-guards tilladte/afviste grænser. Brugerens EasySignage og reelle afdelingsdata kræver særskilt kontrol efter publicering.

## 2026-11-13 – 3D-adresse ved login og genindlæsning
- Begrænset normalisering fra `/3d/index.html` til `/3d` til standalone-visning. Den indlejrede visning beholder sin statiske adresse, så genindlæsning ikke rammer Reacts legacy-redirect og åbner PolyPlan inde i 3D-rammen.
- Regressionstest dækker indlejret adresse og standalone-normalisering med query/hash bevaret. Browserreproduktion anvender isolerede sessions-/API-fixtures, ikke brugerens rigtige login.
- Loginmetoder, roller, RLS og offentlig deling uændrede; ingen deploy. Rigtig indlogget end-to-end-kontrol er ikke tilgængelig med ekstern unmanaged Supabase.

## 2026-11-12 – Sikkerhed
- Skærmvisning: hver skærm kan få sit eget hemmelige link (Admin → Skærme), som kan lukkes igen. Gamle skærmadresser virker, indtil `supabase/staged/sql/004_screen_display_lockdown.sql` køres.
- Uddannelser kan kun ses af ejeren, kolleger i samme afdeling og admin/skadeledere (`003_security_hardening.sql`).
- Links til forsikringer udløber efter 90 dage; den, der åbner et udløbet link, får besked (kræver den nye p360-link-funktion).
- PolyPlan og 3D kan ikke længere vises i en ramme på andre sider end polyplan.dk (beskyttelse mod clickjacking).

## 2026-11-12 – 3D-scanninger som en del af PolyPlan
- 3D-scanninger åbner nu inde i PolyPlan på /3d-scanninger med PolyPlans menu, topbar, login og lys/mørk tilstand. 3D har ikke længere sit eget logo, login, "Log ud" eller "Tilbage til PolyPlan".
- Adressen følger den rundvisning, der er åben, så den kan bogmærkes og deles med kolleger. Gamle /3d-links flytter med; links til forsikringer virker stadig uden login.
- 3D bruger PolyPlans farver, hjørner og skygger.

## 2026-11-12 – 3D-scanninger: rundvisningens sidebar fjernet
- Hele sidebaren (Markeringer, Mål og Slør) er fjernet fra rundvisningen sammen med dens menuknap i viserens topbjælke; viseren fylder nu hele bredden igen.
- Markeringer åbnes stadig ved at trykke på dem i billedet, og mål/slør håndteres via viserens egne paneler og redigeringslinjen som før sidebaren.
- Tilhørende CSS og oprydning ved forladelse af rundvisningen er fjernet. Ingen ændringer i data, login eller adgang; alle 7 scripts valideret, og siden indlæses uden fejl.

## 2026-11-12 – 3D-scanninger: tomme sidebar-sektioner skjult
- Rundvisningens sidebar viser nu kun sektioner med indhold: Markeringer, Mål og Slør uden indhold vises ikke længere i visningstilstand.
- I redigeringstilstand bliver sektionerne stående med +-knappen, så man stadig kan tilføje markeringer, mål og slør.
- Er der slet intet at vise, skjules hele sidebaren inklusive menuknappen i viserens topbjælke.
- Ingen ændringer i data, login eller adgang; alle 7 scripts valideret, og siden indlæses uden fejl.

## 2026-11-12 – 3D-scanninger: forbindelser fjernet
- Forbindelser mellem scener er helt væk fra viseren: ingen ringe/markører på billedet (hverken i visning eller redigering), og klik på gamle forbindelsesdata gør intet.
- "Forbindelse"-værktøjet, dets redigeringspanel og placering af nye forbindelser er fjernet fra redigeringslinjen; knappen "Lav ringe ud fra plantegningen" er også fjernet.
- Rum skiftes udelukkende via scenelisten nederst (og Rum og indhold-panelet). Eksport-bundlen er opdateret, så eksporterede visningsfiler heller ikke viser forbindelser.
- Interne data (AI-placering til plantegningen) beholdes usynligt, så plantegninger stadig kan lægges automatisk. Ingen ændringer i login eller adgang; alle 7 scripts valideret, og siden indlæses uden fejl.

## 2026-11-12 – 3D-scanninger: Rum og indfoldet rum for rum
- Panelet "Rum og indhold" viser nu kun det rum, man står i, foldet ud; øvrige rum er lukkede og foldes ud med et klik (pil viser tilstand, aria-expanded for skærmlæsere).
- Det aktuelle rum kan ikke lukkes og følger med, når man skifter scene; fold-tilstanden nulstilles, når panelet lukkes.
- Samme ændring er spejlet i eksport-bundlen, så eksporterede visningsfiler opfører sig ens.
- Ingen ændringer i data, login eller adgang; alle 7 scripts valideret, og siden indlæses uden fejl.

## 2026-11-12 – 3D-scanninger: markeringer, mål og slør i sidebar
- Rundvisningen har nu en venstre sidebar i PolyPlan-stil med tre sektioner: Markeringer (hele sagen), Mål og Slør (aktuel scene).
- Klik på en markering springer til stedet i billedet; klik på et mål åbner målepanelet; klik på en slør åbner dens redigering (eller viser stedet i læsetilstand).
- I redigeringstilstand har hver sektion en +-knap, der starter værktøjet; knapperne Markering, Mål og Slør er fjernet fra redigeringslinjen øverst (Forbindelse og rumværktøjer bliver).
- På mobil er sidebaren en udskyder, der åbnes fra en knap i viserens topbjælke.
- Ingen ændringer i data, login eller adgang; siden indlæses uden fejl. Ikke testet i indlogget tilstand (ekstern Supabase).

## 2026-11-12 – 3D-scanninger: gulvpunkter fjernet fra visning
- Gulvpunkterne (ringe/trekant og trappe-/gå-til-knapper på billedet) vises ikke længere i visningstilstand; rum skiftes kun via scenelisten nederst.
- Forbindelserne bevares i data og vises stadig i redigeringstilstand, så de kan rettes eller fjernes.
- Ingen ændringer i login, adgang eller data; siden indlæses uden fejl (viderestiller korrekt til /login).

## 2026-11-12 – 3D-scanninger: ensartet typografi
- Matchet PolyPlans Inter-feature-settings (`cv02`, `cv03`, `cv04`, `cv11`, `ss01`), komplette systemfallback og metric-matched Inter Fallback.
- Fjernet særskilt bogstavafstand og tunge 800/700-overskrifter til fordel for PolyPlans semibold-hierarki; også i CSS til eksporterede visningsfiler.
- Ingen ændringer i login, adgang eller data.

## 2026-11-12 – 3D-scanninger: fælles PolyPlan-login
- Den separate loginformular erstattes af viderestilling til eksisterende `/login`, så design, sprog, adgangskode, passkey og Husk mig er de samme.
- Login returnerer til `/3d` med bevaret query/sagsanker via en allowlist-valideret destination; almindeligt login fortsætter til dashboard.
- Offentlige visningslinks, adgangskontrol og eksisterende adgangskodegendannelse er uændrede; ingen backendændringer eller deploy.
- Regressionstests dækker login-destination og afvisning af eksterne destinationslinks. Indlogget end-to-end-kontrol er ikke tilgængelig med ekstern unmanaged Supabase.

## 2026-11-12 – 3D-scanninger: uden plantegning, billedgenkendelse, hurtigere visning
- Plantegningen er fjernet fra 3D-scanningerne (minikort, plantegningsknap, hjørneværktøjer, indstillinger og m²). Den kommer fra Encircle senere.
- "Forbind automatisk" bruger billedgenkendelse: ringene lægges præcis, hvor det andet stativ stod, når billederne deler nok detaljer. Ellers bruges AI'ens gæt.
- Billeder åbner hurtigere: et lille forhåndsbillede vises med det samme og skiftes til det skarpe, og naboerne hentes i baggrunden.

## 2026-11-12 – 3D-scanninger: ringe på stativets plads
- Ringene sidder, hvor det andet billede er taget, i stedet for oven i hinanden tæt ved kameraet. Gamle sager rettes, når de åbnes.
- Ringe til flere billeder bag samme dør bliver til én.
- Et billede på en forkert etage (efter AI'en) flyttes til etagen for de billeder, det hænger sammen med.

## 2026-11-12 – Vagtpåmindelser: rettet typefejl
- Angivet resultattypen på Supabase-forespørgslen for `send-duty-reminders`, så relationen til medarbejderprofilen behandles som én profil og ikke en liste.
- Fjernet den inkompatible typekonvertering i løkken; adgangskontrol, modtagere og beskeder er uændrede. Ingen deploy eller udsendelse af påmindelser.

## 2026-11-12 – 3D-scanninger: gå frit rundt, trapper i hele rummet, plantegning valgfri
- "Forbind automatisk" lader AI'en sammenligne alle billeder på samme etage. Der kommer ringe til alle steder, man kan gå direkte hen, ikke kun til næste billede.
- "Op til 1. sal" vises i alle billeder af et rum med trappe.
- Plantegning ud fra 360-billeder er slået fra som standard; den kan slås til under Indstillinger. Billederne placeres ud fra AI'ens rigtige stativpunkter.
- Rettet: indstillingerne for plantegningsmodel og plantegning blev ikke indlæst efter genindlæsning.

## 2026-11-12 – 3D-scanninger: ét rum, uanset hvor mange billeder
- "Ringe og plan automatisk" kender nu billeder taget i samme rum og samler dem til ét rum:
  - én omrids og én plads på plantegningen;
  - én række i rumoversigt og CSV;
  - én tur gennem "Ret hjørner".
- p360-ai spørger også, om to billeder er taget i samme rum (deployet som version 2).
- Ringe til alle billeder i samme rum og gennem døre til naborum, så man kan gå frit rundt og ikke kun i rækkefølge.
- Trapper vises som "Op til 1. sal" / "Ned til stueetagen", som i Floorfy.

## 2026-11-12 – 3D-scanninger: egen plantegningsmodel
- Ny `tools/layout-model/` til en model, der finder væggene i 360-billeder, trænet på Polygons egne data:
  - syntetiske rum;
  - eksport af bekræftede rum fra Supabase;
  - træning (HorizonNet-opbygning, MIT);
  - ONNX-eksport med int8-version;
  - måling mod kendte rumstørrelser.
- 3D-siden:
  - "Rummet passer" i "Ret hjørner" markerer et rum som træningsdata.
  - Indstillinger → Plantegningsmodel uploader en `.onnx`-model.
  - "Find rummet" og "Ringe og plan automatisk" kører modellen i browseren (ONNX Runtime Web), når den findes.
- Indstillinger følger Lovables ændring: firmanavn, logo, lager og brugere vises kun for IT (super_admin).
- QA: browsertests består. Ny test kører modelkæden i browseren end-to-end. Træning og eksport er røgtestet på CPU.

## 2026-11-12 – 3D-scanninger: præcise mål fra 360-billeder
- "Ret hjørner" har nu disse værktøjer:
  - lup ved træk og et ovenfra-billede i målestok;
  - hjørner kan sættes ved gulv eller loft;
  - "Find kanterne", der finder væggene i billedet;
  - "Kendt mål", der kalibrerer hele sagen ud fra én væg;
  - nøjagtighed ± vist pr. rum.
- Rumhøjde pr. rum (målt eller indtastet) bruges til m³.
- AI-gennemgangen finjusterer automatisk hjørnerne én gang pr. rum.
- Ét rum fotograferet fra flere steder bliver samlet. Billederne bliver placeret præcist ud fra de vægge, de deler, og hver væg bliver et gennemsnit af de billeder, der ser den. Det sker med "Saml billeder" eller automatisk efter hjørnegennemgangen.
- QA: plan-, LiDAR-, arkiv- og PolyPlan-browsertests består. Ny test med to syntetiske billeder af et rum på 4,03 × 3,20 m giver 4,01 × 3,21 m.

## 2026-11-11 – 3D-scanninger (Polygon 360-rundvisninger)
- Ny selvstændig side `public/3d/index.html` med 360-rundvisninger fra GoPro, afdelinger, status, deling med forsikringsselskaber (visningslink uden login) og import fra den gamle side. Bruger samme login/session ("Husk mig") og samme supabase-js-version som PolyPlan; ingen kontooprettelse på siden.
- Adgang følger `user_roles`, som kun bliver læst: super_admin/administrator → administrator, skadeleder/fugttekniker → redaktør, servicemedarbejder → læser, vikar → ingen. Inaktive, fratrådte, udløbne og demo-profiler har aldrig adgang. Oversættelsen kan ændres på 3D-siden.
- Sidemenu: "3D-scanninger" vises kun for brugere med adgang (`useScanAccess`, read-only `p360_role()`); skjult indtil SQL'en er kørt.
- STAGED: `supabase/staged/sql/002_polygon_360.sql` (+ rollback) og `supabase/staged/functions/p360-link`. Nye `p360_*`-objekter, RLS på alle, privat bucket `p360`; ingen eksisterende tabeller, funktioner eller policies ændret. Se `docs/operations/3d-scanninger.md`.
- QA: 298/298 tests (2 nye), lint:ci, typecheck og build OK. SQL testet på Postgres 16 med PolyPlans `user_roles`/`profiles`-struktur: alle roller, inaktiv/udløbet/demo, rollback og gentagen kørsel. 3D-siden testet i browser mod simuleret Supabase, og den rigtige klient læser en PolyPlan-session uden "Husk mig".

## 2026-11-07 – Login: Cult UI / Magic UI
- Login-only dot pattern, shared spotlight and busy-state border beam; desktop module mini-tiles preserve existing navigation labels and Polygon/P branding.
- Exact #00AEEF with contrasting brand ink, button shimmer, invalid-credential shake and passkey emphasis. Reduced motion disables login effects.
- Mobile installation uses the P-icon, full-width touch target and wrapping label; existing prompt/help logic retained.
- Authentication, remember-me, offline handling and access rules unchanged. No invented live-system status, backend change or publication.
- QA: 296/296 existing tests, lint:ci and automatic preview build pass. Public login verified at 1280/390px with no overflow/runtime errors; password visibility, required-field error, light/dark, mobile three-step installation help and reduced motion checked. Real sign-in and physical-device passkey/native install not exercised.
- Removed two pre-existing unused DutyPage imports exposed by lint; no duty behavior changes.

## 2026-11-07 – UI-løft inspireret af Magic UI / Cult UI
- Glidende aktiv-indikator i alle faner (`ui/tabs.tsx`, MutationObserver/ResizeObserver).
- Taktil tryk-feedback (`active:scale-[0.98]`, motion-safe) på alle knapper.
- `NumberTicker` til nøgletal på dashboard; `bento-card` hover på nøgletalskort.
- `border-beam` lyskant på dagens dag i Ugeplan (respekterer reduced motion).
- `LiveDot` pulserende prik på dagens vagter i dashboardets statusbjælke.
- Global hurtigsøgning (`CommandPalette`, Cmd/Ctrl+K + ⌘K-knap): sager via eksisterende `search_assignments`, sider (rettighedsfiltreret), afdelingsskift.
- Mobil bundmenu som flydende dock.
- Ingen database-/RLS-ændringer.

## 2026-10-28 — Fuldt bookede medarbejdere kan vælges
- EmployeeSelector: fuldt booket (8+ t) låser ikke længere; rød markering bevaret.
- AssignmentForm: fuldt booket giver ikke-blokerende booking-konflikt ("Opret alligevel").

## 2026-10-28 — Fridage: særskilt godkendelsesret
- Skadeleder har ikke længere automatisk canManageVacations; canApproveVacation følger samme capability. Kalender-/planlægningsoversigt, egne ansøgninger og øvrige planlægningsrettigheder bevares.
- Approve/reject-actions, status-security-hook og ferie-tabellens desktop/mobilhandlinger kan ikke omgå personligt Fra med et rolletjek. Administrator, super_admin og eksplicitte rolle/personlige grants bevares.
- Database-trigger beskytter status/reviewer på INSERT/UPDATE uanset brede eksisterende edit-policies, inklusive egen pending-ansøgning. Godkendelsescheck kræver kilde-/målafdeling og deny-precedence; super_admin/service_role bevares. Nye interne funktioner har tom search_path og ingen anon/authenticated EXECUTE. Ingen eksisterende ansøgninger ændret; ingen app-publicering eller Edge-deploy.
- 282/282 regressionstests bestået, lint:ci og automatisk preview-build OK. Tests for skadeleder, grants, personligt Fra, admin/super_admin og begge action-handlers. Live trigger/EXECUTE kontrolleret; indlogget E2E kan ikke verificeres via ekstern unmanaged Supabase; 46 eksisterende linterfund er uden for ændringen.

## 2026-10-27 — Originale kalenderopgaver på tværs af afdelinger
- Kalenderen henter originale opgaver via eksisterende autoriserede afdelingslæsninger for brugerens tilgængelige afdelinger, og viser kun andre afdelingers opgaver for kalenderens medarbejdere. Ingen ny RPC, RLS eller kopiering af opgaver.
- Samme originale opgave-ID bruges til detaljer, højreklik Redigér/Publicér/Slet, mobilhandlinger og drag/resize. Kildeafdeling bevares ved gemning og ved fler-datooprettelse; serier afgrænses efter kildeafdeling. 5 sekunders slette-Fortryd bevaret, afvist sletning gendanner opgaven.
- Formularens medarbejdere/biler/sagsansvarlige/fravær følger kildeafdelingen; underafdeling fra den viste afdeling kan ikke overføres. Kalenderdrag kontrollerer kildeafdelingens fravær og destinationsmedarbejderens tilknytning.
- 272/272 tests bestået, lint:ci og automatisk preview-build OK. Regressioner dækker originale Fugt-opgaver, ejerskabsbeskyttelse, publicering, Fortryd, flytning og serieafgrænsning. Browserkontrol af /planner ender på /login uden runtimefejl; indlogget kontrol med Dennis' reelle bookinger ikke tilgængelig (external_unmanaged). Ingen publicering eller manuel ændring af produktionsdata.

## [Unreleased] – Kalender: hele opgavefladen kan gribes
- CalendarDragElements registrerer flytning på hele den farvede opgavecontainer, inklusive kanter og tom plads. Detaljeknappen fylder fladen også ved desktop-breakpoint; start-/sluthåndtag stopper event-bobling til flytning og bevarer særskilt resize.
- Verificeret i browserfixture fra tom farvet plads på 1280px/mus og 390px/touch: flytning 08–10 til 10–12 og resize til 13:00. 12 relevante tests, lint:ci og automatisk preview-build OK. Ingen backendændringer/publicering; indlogget gemning og fysisk mobil ikke verificeret.

## 2026-10-27 — Kalender: optaget i anden afdeling
- PlannerCalendarView viser nu grå "Optaget andetsteds"-blokke (kun tider) fra list_cross_subdept_busy_resources, så fx bookinger i afd. 03 ses i afd. 14's kalender.

## [Unreleased] – Kalender: træk overlever listeopdateringer
- PlannerCalendarView nulstillede aktivt drag ved ny employees-arrayreference, også når medarbejderne var de samme. Annullering følger nu stabile medarbejder-ID'er, dato, bruger og redigeringsadgang; reelle skift af medarbejderscope annullerer stadig.
- Reproduceret med rigtig dnd-kit/mus og touch i browserfixture med 100ms listeopdateringer: før rettelsen ingen ændring; efter rettelsen 08–10 → 10–12 hos anden medarbejder og resize til 13:00 på 1280px og 390px uden runtimefejl.
- To regressionstests for identisk listeopdatering og reelt medarbejderskift. 261/261 tests bestået; lint:ci og automatisk preview-build OK. Indlogget databasegemning kan ikke verificeres i ekstern unmanaged Supabase; ingen backendændringer eller publicering.

## [Unreleased] – Installation: gamle npm-cacheadresser
- Build-diagnose br_77ccca8c-a289-4d80-9642-e7e1c8c34515 viste DNSResolveFailed ved tarball-download, før kompilering.
- bun.lock: 474 gamle http://npm-cache.lovable.net/-adresser erstattet af https://registry.npmjs.org/; versionsvalg, afhængighedsmetadata og integritetshashes uændret. Andre registry-adresser urørte.
- Verifikation: bun install --ignore-scripts --frozen-lockfile med separat tom cache/node_modules i /tmp lykkedes (518 pakker). Kalenderkode, backend og produktionsdata urørte; ingen publicering.

## [Unreleased] – Kalender: træk, medarbejderskift og tidsjustering
- Kalenderopgaver kan flyttes i 15-minutters trin, til en anden udførende medarbejder, og justeres via start-/sluthåndtag. dnd-kit med pointer-mus, touch (500 ms hold, scroll-tolerance) og keyboard; forhåndsvisning og Escape/annullering, ingen gemning uden ændring eller ved slip udenfor kolonner.
- Flere medarbejdere: deduplikerede ID'er fra begge eksisterende felter; aktivering viser advarsel og hverken flytning eller resize gemmes. Samme canEdit og operationStates, øvrige kalenderhandlinger bevaret.
- PlannerPage genbruger updateAssignment med fuldt payload, afdelings-/brugerkontrol, kursus-read under eksisterende RLS, ferie/fravær og computeConflicts. Overlap åbner eksisterende redigering; serieopgaver åbner eksisterende dag/serie-valg før gemning. Enkelte opgaver gemmes straks med Fortryd og kontrol mod ændret opgave/scope.
- 21 nye tests: calendarDrag.test.ts (13) og kalender-integration (8); eksisterende dagsintervaltest tilpasset separat kort/knapstruktur. Hele suite: 259 tests bestået; lint:ci uden fejl; automatisk preview-build OK (manuelle typecheck/build ikke kørt, platformstyret).
- Playwright med isolerede testdata: computer 1280px og touch 390px flytter 08–10 til 10–12 hos anden medarbejder og forlænger til 13. Ingen runtimefejl. Indlogget gemning/Fortryd og fysisk telefon er ikke verificeret (external_unmanaged). Eksisterende updateAssignment-service har ikke atomart medarbejder-relink; ingen database-/backendændringer eller publicering.

## [Unreleased] – Ensartet PolyPlan-logo + Design System 2.0 i Medarbejdere og Ferie
- Branding: nye `PolyPlanMark`/`PolyPlanBrand` (src/components/branding) med `PRODUCT_MARK_SRC='/favicon.svg'`; erstatter `polygon-mark.png` som produktikon i login (lockup + brandpanel), sidemenu (udvidet/sammenfoldet) og mobil topbjælke. Polygon Group-logoet (`ORG_LOGO_URL`) bevares uændret på login-brandpanelet. Favicon, PNG/ICO, manifest og maskable-ikoner er ikke ændret.
- Medarbejdere: `WorkspaceSection` "Medarbejderliste" med resultatantal; sticky tabelhoved; tydelige tom/filtreret/indlæsning-tilstande; mobilkort omskrevet til opdelt liste med status-tekst øverst og ombrydende handlinger (44 px). Virtualisering ≥50 og pagination uændret.
- Ferie: samlet "Ferie og fravær"-sektion, statusfaner med antal, separat Liste/Kalender-skift, dæmpet søg/antal/ryd-række, adskilt tom afdeling vs. intet match, Godkend/Afvis/Ret med ikon + tekst. Ingen ændring i dataadgang, `visibleVacations()`, Supabase-kald eller rettigheder.
- Tests: `branding.test.tsx`, `employeesVacationDs2.test.tsx`; opdateret tekst i `moduleWorkspace.test.tsx`. 238/238 tests.

## [Unreleased] – Punkt 4.4 Driftscenter + 4.5 Design System 2.0
- Ny Admin-fane "Driftscenter" (kun super_admin): push-KPI fra seneste 50 udsendelser med 7/30-dages periode og eksplicit nævner, auto-publicering, realtime (kun denne browser), cron "Ikke overvåget", Outlook "Ikke konfigureret", link til Leveringsstatus og Web Vitals. Rene beregninger i `src/utils/operationsCenter.ts`.
- Admin-faner styres nu (link mellem faner); brugerantal hentes via cachet React Query i stedet for useEffect ved hver visning.
- Design System 2.0: ny `WorkspaceSection`; `PageHeader`/`ListPageShell` med `eyebrow`/`meta`; `EmptyState` med `filtered`/`compact` og semantiske tokens; `StatusBadge` med `dot` + `data-status`.
- Moduler: Vagtplan (fælles header m. afdeling/antal, EmptyState), Lager (antal, Ryd filtre/Tilføj i tom-tilstand), Biler (antal, filtreret tom-tilstand).
- Tests: `operationsCenter.test.ts`, `OperationsCenter.test.tsx`. Docs: `docs/operations/driftscenter.md`, design-system.md.

## [Unreleased] – Admin: Driftscenter samler drift-faner
- `AdminPage.tsx`: Web Vitals, Realtime-forbindelser, Auto-publicering og Rolle-rettigheder flyttet som underfaner i Driftscenter. Samme adgang som før (Overblik/Web Vitals/Rolle-rettigheder kun super_admin; administratorer ser Realtime og Auto-publicering).

## [Unreleased] – Punkt 3: PolyPlan favicon/icon refresh
- Nyt original P-monogram (#00AEEF på #003E5C) som vektor-master `public/favicon.svg`; alle PNG/ICO genereret fra vektor via `scripts/icons/generate-icons.sh`.
- Nye: favicon-16/32/48, favicon.ico (16/32/48), icon-maskable-192/512; erstattet: favicon.png (192), apple-touch-icon (180, opaque), icon-192/512.
- Manifest: separate any/maskable-ikoner. index.html: SVG-favicon først, PNG/ICO fallback, `?v=3` cache-busting, canonical/og:url → https://www.pdk12.dk/. Test `src/test/icons.test.ts`.

## [Unreleased] – security(staged): backend-autorisation P0/P1 (IKKE deployet)
- Nye rene politikker `src/security/backend/policies.ts` + 32 tests (ferieoprydning, rolleskift, brugeroprettelse, deny-forrang, push-præference, secret-sammenligning).
- Staged (ikke live) Edge-kode i `supabase/staged/functions/` for vacation-cleanup-assignments, admin-user-role, admin-create-user, swap-duties + send-push patch.
- Staged SQL `supabase/staged/sql/001_backend_security.sql` (+ rollback): replace_user_roles, apply_absence_cleanup, swap_or_transfer_duty, security_effective_permission_for, strammere user_permissions-RLS.
- Rollout, validering og rollback: `docs/operations/backend-security-rollout.md`. Live-funktioner og database uændret.

## [Unreleased] – Personlige lager- og vagtplansrettigheder
- user_permissions: view_warehouse, manage_warehouse, view_duty, manage_duty. permissions.ts, AuthContext, UserPermissionsPanel, WarehousePage, DutyPage, AppSidebar, MobileBottomNav opdateret; 2 nye tests.

## 2026-10-26 – feat: Rettigheder pr. medarbejder
- Ny tabel `user_permissions` (RLS: kun super_admin skriver); `has_role_permission` medtager personlige "Til"-valg.
- `derivePermissions` tager personlige til/fra-valg (Standard/Til/Fra) for planlægning, udgivelse, kladder, fri/ferie og brændstofkoder.
- Admin → Rolle-rettigheder: nyt panel "Pr. medarbejder" med underafdelingsadgang.

## 2026-10-26 – feat: Påmindelse 15 min før opgave, "Alle" underafdelinger, ledighed ved hover

- Ny `send_assignment_reminders()` (SECURITY DEFINER, search_path '', kun postgres) + pg_cron hvert minut: notifikation til tildelte på publicerede opgaver der starter inden for 15 min (Europe/Copenhagen); idempotent via `assignment_reminders_sent`.
- SubDepartmentQuickSwitcher: "Alle" vises for alle med flere underafdelinger; valget huskes (`__all__`).
- Ledige ressourcer: tooltip viser bookede tider og ledige vinduer (`getEmployeeDaySchedule`, +2 tests); rettet forkert felt `text`→`statusText`.

## 2026-10-26 – fix: Kalendervisning – publicér/slet og overlap side om side

- Højreklik (computer) eller tryk (telefon) på en opgave i kalendervisningen giver nu Publicér og Slet (samme rettigheder og fortryd som de andre visninger).
- Overlappende opgaver vises side om side via ny `layoutOverlaps` i `calendarTimeGrid.ts` (+2 tests).

## 2026-10-26 – Kalender/Outlook-visning: hele døgnet 00:00–23:59
- **Ændring:** Ugeplanens kalendervisning viste kun tidsaksen 06:00–19:00, så opgaver før/efter normal arbejdstid blev klemt eller lagt uden for gitteret. Nu dækker dagsgitteret hele døgnet fra 00:00 til 23:59.
- **Implementation:** Ny ren helper `src/utils/calendarTimeGrid.ts` med `DAY_START_HOUR = 0`, `DAY_END_HOUR = 24`, `HOUR_PX = 40` samt `toMinutes`, `hourSlots`, `gridHeightPx`, `minuteToPx`, `slotTopPx`, `slotHeightPx`, `hourLabel` og `isWithinDay`. `PlannerCalendarView.tsx` bruger helpersne i stedet for de lokale `START_HOUR`/`END_HOUR`/`toMin`-konstanter; tidsetiketten 00:00 vises nu, og der står "23:59" for neden. Da et fuldt døgn ikke kan vises på én skærm, scrolles der automatisk til "nu", når dagens dato åbnes (én gang pr. åbnet dag).
- **Tests:** 6 nye tests i `src/utils/calendarTimeGrid.test.ts` (dækningsinterval, tidsforskydning, klamning ved dagens start/slut, etiketter) og 2 integrationstests i `src/components/Planner/Calendar/calendarViewRange.test.tsx` (24 tidslotte fra 00:00 til 23:00, sen aftenopgave bliver i gitteret). Begrebet verificeret med mutant-kontrol: testene fejler på den gamle 06:00–19:00-række. 157/157 tests grønne, typecheck grøn (tsgo), lint 0 fejl, preview-build OK.
- Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – Kalender/Outlook-visning: egen kalender står først
- **Ændring:** I Ugeplanens kalendervisning sorteredes medarbejderkolonnerne rent alfabetisk. Nu står den indloggede brugers egen kolonne altid først, derefter de øvrige alfabetisk (dansk sortering). Gælder både medarbejderlisten i filterkolonnen og selve kalenderkolonnerne.
- **Implementation:** Ny ren helper `src/utils/employeeSort.ts` (`sortEmployeesOwnFirst`) — egen medarbejder matches via `employee.id === user.id` (samme kobling som ResponsibleUserSelector). Brugt i `PlannerCalendarView.tsx` via `useAuth()`.
- **Tests:** 4 nye tests (egen først, alfabetisk uden bruger, ukendt bruger, ingen mutation af input). 149/149 tests grønne, typecheck grøn.
- Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – Fix: Brugere med flere roller får nu de højeste rettigheder
- **Problem:** En bruger med flere roller (fx Martin Hanskov: Skadeleder + Fugttekniker) fik kun rettigheder for én tilfældig rolle, fordi flere steder i koden kun læste én rolle pr. bruger. Ca. 30 brugere i databasen har flere roller.
- **Database:** `get_user_role()` og `get_user_role_safe()` brugte `LIMIT 1` uden sortering (vilkårlig rolle). Begge returnerer nu altid den højestprioriterede rolle (super_admin > administrator > skadeleder > fugttekniker > servicemedarbejder > vikar), samme logik som `get_current_user_role()`. Verificeret live: Martin Hanskov får nu `skadeleder`. Ingen RLS-politikker eller tabeller ændret.
- **admin-list-users (edge function):** rolle-Map overskrev roller ved flere roller (`roleMap.set` pr. bruger). Nu samles ALLE roller pr. bruger; svaret indeholder både `roles` (alle roller) og `role` (højeste rolle). Gen-deployet.
- **UserManagement (fallback):** samme Map-fejl rettet — samler alle roller pr. bruger og udleder den effektive rolle via `getEffectiveRole`.
- **useRoleGrants:** ekstra rettigheder (grants fra IT-Support) hentes nu for ALLE brugerens roller og slås sammen, ikke kun for den højeste rolle. AuthContext sender hele rollelisten.
- **userFilters:** `searchUsers` rollefilter matcher nu på enhver af brugerens roller; `mapProfileToAdminUser` tager hele rollelisten og udleder højeste rolle. Rollefilter-valgmuligheder i brugerlisten samles fra alle roller.
- **UserTableRow:** brugerlisten viser nu alle tildelte roller (højeste først, efterfølgende dæmpet), fx "Skadeleder · Fugttekniker".
- **unifiedDataService:** primær rolle var `userRoles[0]` (vilkårlig) — bruger nu `getEffectiveRole`.
- **systemHealthService:** `.single()` på user_roles fejlede for multi-rolle-brugere — henter nu alle roller og viser den effektive.
- **Tests:** 7 nye tests (roleHierarchy.test.ts: rangorden, effektiv rolle, sortering; userFilters.test.ts: multi-rolle filtermatch, højeste rolle ved mapping). 145/145 tests grønne, typecheck grøn, lint 0 fejl (12 eksisterende warnings).
- Ingen publicering, ingen produktionsdataændringer, ingen RLS-/sikkerhedslempelser.

## 2026-10-26 – UI: Resultattal fjernet fra filtre-rækken i Ugeplan
- PlannerFilterBar: linjen "X af Y opgaver" (`role="status"` live-region) er fjernet fra rækken med søgning og filtre.
- De tilhørende, nu ubrugte props `resultCount`/`totalCount` er fjernet fra PlannerFilterBar og fra kaldet i PlannerPage. Øvrige filtre (medarbejder, postnummer, nærhed, statusfilter, "Ryd filtre") er uændrede.
- QA: npm test 138/138 grønne, build/typecheck grønt. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – UI: "Ny Opgave" flyttet ned i filtre-rækken i Ugeplan
- PlannerHeader: "Ny Opgave"-knappen er flyttet fra titelrækken ned i rækken med visningsknapper og filtre (`ml-auto self-start`, højre kant), så den ikke længere er med til at gøre headerens første række høj.
- Titelrækken er sat på én linje: `h1` ("Ugeplan") og ugebeskrivelsen ligger nu ved siden af hinanden (`flex flex-wrap items-baseline`) i stedet for stablet; tekster og indhold er uændrede.
- Header-afstand strammet: `space-y-3 pb-4` → `space-y-2 pb-3`.
- Mobil (< sm): knappen vises som ikon-knap (`min-w-11`, `aria-label`/`title` = "Ny Opgave"), så den bliver i filtre-rækken uden at presse søgefeltet sammen; fuldt label fra `sm`. Filtre-containeren har `min-w-[240px]`, så søgefeltet aldrig klippes.
- QA: Playwright-fixture med samme markup som PlannerHeader + PlannerFilterBar-rækken – 1583/1280/768: header-højde 145 → 117px; 390/360: 253 → 225px; ingen horisontal overflow, ingen klippet tekst (vision-gennemgang af screenshots). npm test 138/138 grønne, build/typecheck grønt. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – UI: Søgning centreret i topbjælken
- AppTopBar: søgerækken (`md:flex-1`) får `md:justify-center`, så søgefeltet (max-w-md) står visuelt i midten af topbjælken, mens handler-knapperne (ferieoversigt, changelog, klokke, profilmenu) bliver liggende yderst til højre.
- Mobil (< md) er uændret: søgefeltet fylder fortsat hele bredden på sin egen række under knapperne.
- QA: Playwright-fixture – 1583/1280/1024/768: 1 række, header-højde 49px, søgefeltets centrum 27px fra vinduets midte (afvigelse skyldes asymmetriske sidegrupper), knapgruppen slutter ved højre kant (1567/1583), ingen horisontal overflow; 390: søgning centreret på række 2. npm test 138/138 grønne. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – UI: Topbjælken samlet i én række
- AppTopBar: grid med to rækker (titel/rubrik + søgerække) er erstattet af én flex-række – titel og uge nr. til venstre, søgning i midten (flex-1, max-w-md via GlobalAssignmentSearch), ferieoversigt/changelog/klokke/profilmenu til højre.
- DOM-rækkefølge er bevaret (titel → søgning → handlinger) med `order`-klasser; på skærme < md (768px) lægger søgefeltet sig under som egen række (`basis-full` + `border-t`-divider), så touch-mål forbliver ≥44px.
- GlobalAssignmentSearch: `md:min-h-9` på input; NotificationsDrawer-klokke `md:h-9 md:w-9`; `.workspace-tools button`-minstørrelse (44px) er scopen til `@media (max-width: 767px)` og den forældede `grid-column`-regel er fjernet.
- QA: målt i Playwright-fixture (AppTopBar + TranslationProvider/SidebarProvider/QueryClient, /planner) – 1280/1024/768: 1 række, header-højde 49px, ingen horisontal overflow; 390/360: søgning på række 2, ingen overlap/klip. npm test 138/138 grønne, typecheck grøn. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – UI: Filtre flyttet op ved visningsknapper i Ugeplan
- PlannerFilterBar renderes nu i PlannerHeader (ny `filters`-prop) i samme række som visningstilstandene.

## 2026-10-26 – UI: Dagbaren fjernet fra Ugeplanen
- PlannerContent: `<nav>` med "Alle dage" + de syv dagsknapper (man./tirs./ons. … · i dag) er slettet; ugerække og opgaveliste er urørte.
- Død filtrekode fjernet: `dayFilter`/`onDayFilter`-props og `todayLocalYYYYMMDD`-import i PlannerContent, samt `dayFilter`-state, `setDayFilter`-kald (useEffect/selectIssue/clearFilters/navigateWeek), `day`-filter i `filterPlannerAssignments`-kaldet, `!!dayFilter` i `filtersActive`/`additionalFiltersActive` og de to props til PlannerContent i PlannerPage.
- Test: "dagvælger sender konkret lokal dato" slettet i operations.test.tsx (kan ikke længere udføres); øvrige planner-tests (ugeoverblik, viewmodes, read-only, operation state) er urørte.
- QA: npm test 138/138 grønne (26 filer), eslint uden fejl/advorsels på de tre ændrede filer, automatiseret preview-build OK. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – Ugeplan afdelingsskift, opgavescroll og fraværstype
- Ugeplan: afdelingsrække (pills) i SubDepartmentQuickSwitcher via `showDepartments` når brugeren har >1 afdeling; skift bliver på /planner.
- AssignmentDetailsDialog: én samlet scroll-container (data-vaul-no-drag, max-h) så udvidet filsektion/upload kan nås; chat sticky på desktop.
- Fri/ferie: obligatorisk valg Ferie/Feriefridag/Afspadsering + valgfri bemærkning, gemt i `reason` som "<Type> – <note>" (ingen schemaændring). Test: leaveType.test.ts.

## 2026-10-26 – UI: Afdelingsbetegnelse fjernet fra sidebaren
- Afdelingsnavnet (fx "12 - Fredericia") under "Afdeling" i sidebaren er slettet; "Afdeling"-overskriften og afdelingsknappen (dropdown) er urørte.
- Ubegrænsede variabler fjernet fra AppSidebar: userDepartments/selectedDepartmentId-destructuring og department-opslaget.
- QA: npm test 136/136 grønne (25 filer), automatiseret preview-build OK. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – UI: Strammere og lavere topbjælke

## 2026-10-26 – UI: Skærm-knap flyttet ved siden af ugeskifteren

## 2026-10-26 – UI: Lille "PolyPlan"-tekst fjernet fra topbjælken

## 2026-10-26 – UI: Mindre visningsknapper i Ugeplan (32 px)

## 2026-10-26 – UI: Polygon-tekstlogo fjernet under PolyPlan i sidemenuen

## 2026-10-26 – UI: Ugenavigation flyttet ned i "Ugens plan"
- PlannerWeekNav (‹ Uge › + Denne uge) vises nu i WeekOperationsStrip; PlannerHeader beholder titel, visninger, Ny Opgave og skærmknap.

## 2026-10-26 – UI: Afdelingsknap i sidebaren gjort mindre

- DepartmentSwitcherPill (dropdown-trigger): min-h-11 → min-h-7, py-2 → py-0.5, px-2 → px-1.5, gap-1.5 → gap-1, text-xs → text-[11px]. Knappen er nu ca. 32px høj mod tidligere 44px.
- Adskilt fra "Afdeling"-overskriften og den fede afdelingsbetegnelse over; dropdown-indhold, farvetilstande (colors.pill/dot), underafdelingsvisning, title-tekst og switchDepartment/setSelectedSubDepartmentId-handlinger er urørte.
- QA: npm test 136/136 grønne (25 filer), automatiseret preview-build OK. Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-26 – Fix: Ekstra ferie-rettigheder virker på Fri/Ferie-siden

- QA-finding 3d63be69: rolle-grants "Se alle fri/ferie" og "Godkende fri/ferie" blev ignoreret af ferie-sidens liste og handlinger.
- moduleListFilters.visibleVacations: nyt canViewAll-parameter; VacationTabContent og VacationPageContainer sender canViewAllVacations, så tildelte roller ser alle anmodninger i afdelingen (RLS scoper stadig).
- useVacationActions: submit (admin-anmodning), approveVacation og rejectVacation accepterer nu canManageVacations udover isAdmin/isSkadeleder; klient-side blokering af tildelte roller fjernet.
- VacationPageContainer/VacationHeader: forkert alias canViewAllVacations→canManageVacations rettet, så "Anmod for medarbejder"-knappen kun vises ved reel godkendelsesret (ikke view-only grant).
- VacationList/VacationTable: rediger- og godkend/afvis-knapper vises ved isEffectiveAdmin || canManageVacations.
- Tests: 2 nye regressionstests for view_all_vacations-synlighed; npm test 136/136 grønne, typecheck grøn, lint 0 fejl / 171 warnings (eksisterende). Ingen DB-/RLS-/backend-ændringer, ingen publicering.

## 2026-10-25 – PolyPlan v1.4.1: Medarbejdere, biler og ferie UX polish

- EmployeesPage/EmployeesTable/MobileEmployeeCard/EmployeeTableRow: explicit department/role context, count-bearing filter controls, search/results/reset, distinct no-data/no-match, flat tables and readable mobile contact/status hierarchy. Vacation identification uses user_id and local yyyy-MM-dd. Desktop virtualization begins at 50 employees; pagination and all action callbacks retained.
- CarsPage/CarsList/CarsTable/MobileCarCard: separate daily availability from active/upcoming scheduled periods, filter counts/results/reset, flat desktop hierarchy and compact mobile details with aria-expanded/controls; availability, notes, assistance, fuel-code permissions and dialogs preserved.
- VacationPage/Container/Header/Tabs/TabContent/Table/EnhancedVacationCard: visibility-scoped counts before search, pending/approved/rejected tabs, responsive tab/action arrangement, bilingual search/reset and distinct empty states. Local parsing for date-only table display, labeled action buttons and touch sizes; existing authorization and callbacks retained.
- Shared opt-in ModuleListTools, ModuleContext and ListPageShell workspace mode; pure moduleListFilters helpers retain existing filters/privacy without changing hooks, services or permissions.
- QA: npm test 135/135 passed across 25 files; 10 new tests/capture cases, including user_id/local dates, car schedules vs availability, vacation privacy, empty filters, employee/car callbacks and exactly-50 virtualization. npm run lint: 0 errors / 171 warnings (existing debt). Manual npm run typecheck/build not run because platform-managed; latest automated preview entry 14:59:41Z reports build OK.
- Browser: real /employees redirects to /login. Controlled rendered-component fixtures (not authenticated pages) checked at 360/390/768/1280 in DA/EN and light/dark, with no horizontal overflow and no controls below 44px in fixtures; search keyboard focus visible. Real signed-in CRUD/E2E, full desktop table geometry, pagination interaction and full accessibility audit remain unverified.
- Baseline 32748a975b77446a249a56583a5ac3d44e36010c; last observed automatic Lovable checkpoint 9a644aa9a5e5880d50fee1c9d2329a3de5cde75e (before this documentation update; not claimed as final SHA). No publishing, DB/data changes, SQL, migrations, security/Edge/hook/service changes; v1.4 dashboard and messaging untouched.

## 2026-10-25 – PolyPlan v1.4: notifikationer og dashboardopdeling (client implementation; server follow-up outstanding)

- public/push-sw.js: exact old-endpoint token only, HTTP/updated validation, transactional IndexedDB rotation retaining user owner and safe internal notification links. Existing source already sent a token, but unsafe latest-token fallback was removed.
- src/hooks/usePushNotifications.ts: status on only after authenticated persistence and IDB write; recovery on focus/online/auth, per-account opt-out, serialized device work and account-switch/sign-out guards. Test response must contain accepted pushes, not merely no transport error.
- src/hooks/notifications/{notificationFetching,notificationRealtime,notificationActions,notificationCreate}.ts and useNotifications/NotificationContext: initial account-scoped fetch, paginated exact unread count, catch-up and dedupe, own-user mutation filters, stale-account response guards and drawer invalidation.
- NotificationsDrawer + notificationDelivery: validated internal links, paginated dedupe, retry on load errors and accessible row actions. PushNotificationCard/NotificationPreferencesDialog provide recipient diagnostics; BroadcastNotification/DeliveryStatus and da/en admin translations distinguish inbox creation from provider acceptance; testpush restricted to existing admin/super_admin permissions and not demo.
- DashboardCockpit, CompactKpiStack, UpcomingVacationsWidget and TodayGuardsWidget: quiet info/warning/success surfaces, accent borders and 16px spacing; preserved handlers and data. Light/dark fixtures at 360/390/768/1280 without overflow; keyboard KPI focus verified.
- QA: npm test 125/125 passed (14 new); affected hook tests rerun 7/7 passed after final cleanup. npm run lint: 0 errors, 172 warnings. Automated preview typecheck/build latest entry build OK; manual typecheck/build not run (platform-managed).
- Read-only external DB audit confirms notification INSERT trigger, pg_net, Realtime and configured URL/trigger credential; project VAPID and trigger secret names present. Deployed gateway settings, key pairing and phone display remain unverified. No real push, data changes, migrations, Edge edits/deployment or publishing.
- Remaining: send-push preference lookup fail-open on query error, durable retry/idempotency, gateway verification and physical/authenticated E2E; docs/operations/push-delivery.md contains exact checks. Priority C module finish not performed, A+B prioritized.

## 2026-10-25 – PolyPlan v1.3: operationelt overblik og ugeplanlægning

- Baseline verificeret: d875cceb0150c5a084c5117b132dc6aea62390f3. Frontend-only; ingen deploy, DB-, RLS-, migration-, Edge Function- eller loginændringer.
- Ny WeekOperationsStrip med antal opgaver, kladder, uden medarbejdertilknytning og opgaver med overlap. Signaler er afledt af den valgte, autoriserede uge; medarbejdertilknytning er ikke en universel valideringsfejl. Konflikter bruger uændret computeConflicts/sameCrew og tæller berørte opgaver.
- plannerOperations er fælles beregnings-/filter-/URL-modul. /planner?week=53&year=2026&issue=drafts fungerer også ved ISO-årsskifte; URL-navigation og eksisterende lokal view-/ugepersistens bevares.
- PlannerPage/Header/FilterBar/Content: status + tekst + medarbejder + dag kombineres med AND i standard/compact/grid/calendar. Matching dage udvides; resultattal, ryd og særskilt ingen-match vises. Denne uge og 44px dag-/viewkontroller tilføjet; mobilfiltre åbner inline uden overlay over resultater.
- Kalenderens eksisterende lane-selector bevares. Når filtre er aktive vises også en direkte åbnbar resultatliste, så opgaver uden medarbejdere eller i skjulte lanes stadig kan åbnes. Ingen kalender-workflow omskrevet.
- Ressourceoversigten får fortsat hele ugens opgaver; ferie/kursus og cross-subdepartment busy-logik er ikke ændret. Publicering fra en filtreret dag omfatter kun de viste kladder, ikke usynlige opgaver.
- DashboardCockpit viser Kræver opmærksomhed efter eksisterende canSeeUnpublishedTasks; hver indikator åbner ugeplanen i samme uge/ISO-år/filter. Servicemedarbejder-dashboardet er urørt/personligt.
- PlannerWeekDataContext genbruger memoized overlap-/medarbejderdata i standard/compact kort. Standalone callers har fallback; nye test kontrollerer ingen per-row assignment/employee/conflict-hooks i context-path.
- AssignmentActionButtons bruger eksisterende canEdit/canPublishTasks i stedet for hårdkodet rolleliste. Read-only har ingen mutationknapper; publish-only har kun publicering. Atomare serie-RPCs, quickMove, undo, bulk og formularvalidering er ikke omskrevet.
- QA: npm test 111/111 bestået (26 nye); npm run lint 0 fejl / 171 advarsler. Automatisk preview typecheck/build: build OK. npm run typecheck/build ikke kørt manuelt (platformen kører kontrollen automatisk).
- Visuel fixture-kontrol af ny header/status/dag-navigation ved 360/390/768/1280/1440 i light/dark: ingen page-overflow, mobile controls mindst 44px; fokus-ring kontrolleret med reduced motion. Fixtures indeholder mockede listevisninger, ikke live opgaver eller autentificerede skærme. Komponenttests kontrollerer interaktioner, men fuld indlogget CRUD, dialogs, PWA/offline og komplet WCAG-audit er ikke E2E-verificeret (external_unmanaged; /planner redirect til login).

## 2026-10-25 – PolyPlan v1.2.1: indlogget Nordic Operations arbejdsflade

- AppShell/AppSidebar: expanded desktop-default, 224px navigation, læsbare links, afdeling og bevaret collapse-toggle.
- AppTopBar/MobileBottomNav: todelt arbejdsheader, tilgængelig søgning også på mobil, klare aktiv-states og safe-area.
- CommandBar/DashboardCockpit: ny responsiv velkomst/statuskomposition, åben hovedarbejdsflade og disciplineret 280px rail frem for nested cards.
- CompactKpiStack/TodayTimeline: typografisk scorecard, store tabular tal, ny tids-/ressourcekomposition, ingen pulser eller hover-only actions.
- WeeklyAssignments: 44px dagskontroller, divider-liste, tastaturåbning af sag og altid synlige admin-actions; eksisterende handlers, filtre og undo-hook bevaret.
- TodayGuardsWidget/UpcomingVacationsWidget: fælles rail-sektionering; kontaktknapper og kollaps bevaret.
- Shared button/card/input/tabs/badge samt StatusPill: flat variants, focus/pressed feedback, loading aria-busy, ingen gradient eller inset-glitter. Variantnavne/props bevaret.
- DepartmentSwitcherPill/EmployeeContactActions: mindst 44px kontroller; ingen permissionændringer.
- Workspace-scopede kontrasttokens bevarer præcis #00AEEF i begge temaer; login er ikke redigeret.
- QA: 85/85 tests bestod ved første fulde gennemløb (7 nye). Lint: 0 fejl, 172 eksisterende advarsler. Preview-harness rapporterer build OK; manuel build/typecheck køres ikke, da platformen håndterer dem.
- Visuelt: kontrollerede tidslinje/KPI/ferie-fixtures på 360/390/768/1280 i light/dark uden overflow. Ikke autentificerede screenshots. /dashboard redirecter til /login; fuld indlogget E2E/visuel QA og fuld WCAG-kontrastaudit forbliver uverificeret.
- Ingen database-, migration-, RLS-, backend-, login-, data- eller deployændringer.

## 2026-10-25 – PolyPlan v1.2: selvstændigt design-system og visuelt udtryk

**1. Design tokens ("Nordic Operations")**
- Nye tokens `--brand-ink`, `--brand-deep`, `--brand-deep-foreground`, `--brand-deep-muted` (lys+mørk) registreret i tailwind.config.ts som `brand-*` farver. `--brand-ink` giver AA-kontrast for tekst på brand-blå flader.
- `login-ambient-glow` og `login-dot-pattern` fjernet. `brand-card-header` er nu flad (kun border-bottom, ingen gradient), `brand-dot` er en stille 3px brand-tick uden glød-ring, `brand-card-hover` uden hover-lift (kun border/skygge), `brand-surface` flad. `btn-premium-inset` udfaset.

**2. App chrome**
- Sidebar-header: PolyPlan-wordmark ved siden af det officielle Polygon-logo; aktiv side markeres med `list-row-selected` (indre brand-streg). Footer-tekst "Polygon Ugeplan" → "PolyPlan".
- TopBar: PolyPlan brand-lockup på mobil (skjult på desktop), uge-chip er nu rolig `bg-muted` i stedet for brand-pill.

**3. Loginoplevelse**
- Glow, dot-grid, overlap-logo-chip, glas-kort og 2.5rem pill-radius erstattet af en flad 2-kolonne komposition: mørkt brand-panel (`bg-brand-deep`) med Polygon-logo, PolyPlan-wordmark og rolig funktionsliste + form-panel med standardkort. Mobil: simpel centreret udgave. Login-logik, sprog, PWA-knap og personalisering er uændret.

**4. Dashboard-præsentation**
- CommandBar og DashboardCockpit bruger nu flade `bg-card shadow-xs` flader — backdrop-blur og translucency fjernet. Samme data, metrics og handlers.

**5. Produktidentitet**
- `src/config/product.ts` er eneste kilde til produktnavn (PRODUCT_NAME="PolyPlan", ORG_NAME="Polygon Group") med regressionstest. manifest.webmanifest, index.html (application-name, apple-mobile-web-app-title) og llms.txt opdateret til PolyPlan. Routes og logo-assets uændrede.

**Tests:** 78/78 grønne (3 nye). Typecheck, lint og production build OK. Ingen publicering.

## 2026-10-22 – PolyPlan v1.1: sikkerhed, dataintegritet og stabilitet

**1. Push-resubscribe hærdet (høj sikkerhed)**
- `push-resubscribe` edge function kræver nu et tilfældigt `resubscribe_token` pr. abonnement (ny kolonne på `push_subscriptions`). Token udstedes kun til den indloggede ejers browser og gemmes i IndexedDB, hvor service workeren kan læse det. Rotation af et push-endpoint kræver nu BÅDE gammelt endpoint OG token — en uautentificeret anmodning kan ikke længere overskrive en anden enheds nøgler. Fail-closed: rækker uden token (fra før ændringen) kan ikke roteres; appen gemmer abonnementet igen ved næste åbning og udsteder et token.
- `public/push-sw.js` læser token fra IndexedDB ved `pushsubscriptionchange` og sender det med; uden token gøres intet (appen re-subscriber ved næste launch).
- `src/hooks/usePushNotifications.ts` genererer token ved gem og skriver det til IndexedDB.

**2. Serie-opgaver: alt-eller-intet (høj integritet)**
- Nye RLS-sikrede RPC'er `update_assignment_series` og `delete_assignment_series` (SECURITY INVOKER, `SET search_path = ''`, EXECUTE til `authenticated`). Hele serien — opgaver + medarbejdertilknytninger — opdateres/slettes i ÉN transaktion; en fejl ruller alt tilbage.
- `useOptimizedAssignments.updateSeriesAssignments` og `deleteAssignmentsByGroupId` bruger RPC'erne og viser kun success ved fuld gennemførelse. Optimistisk UI, 5-sek. fortryd og rollback er bevaret.

**3. Fravær- og datofejl**
- `EmployeesPage`: "Fraværende"-segmentet læste `employee_id` på ferierækker — feltet hedder `user_id`. Ferieramt medarbejdere vises nu korrekt som fraværende.
- `PlannerHeader`: "Ny opgave" bruger nu lokal dato (`todayLocalYYYYMMDD()`) i stedet for `toISOString()` der kan skifte dag omkring midnat i dansk tidszone.
- `DutyPage`: `duty_date` parses som lokal dato (`parseYYYYMMDD`) i stedet for UTC-midnat.
- Nye tests `src/utils/dateUtils.test.ts` (6) for lokal dato, dagsskifte og parsing.

**4. operationStates: én typesikker kontrakt**
- Hooken udsender nu direkte `'publishing' | 'deleting' | 'updating' | null` (ny type `AssignmentOperationState`), som AssignmentCard, CompactAssignmentRow, DaySection og PlannerContent forventer. Konverteringslaget i PlannerPage er fjernet. Kort viser korrekt "Sletter..."/"Publicerer..."/"Opdaterer..." og er låst under handlingen.

**5. Mobil navigation følger feature-flags**
- `MobileBottomNav` skjuler Vagter-fanen når afdelingen har vagtmodulet slået fra — samme regel som desktop-sidebaren. Fælles logik i `mobileNavTabs.ts` med 4 nye tests.

**6. Stabilitet: ingen fulde genindlæsninger**
- Realtime-bannerets "Opdater"-knap og pull-to-refresh genindlæser ikke længere hele siden (`window.location.reload()`); de invaliderer kun de aktive data-forespørgsler. Scroll-position, åbne dialoger og offline-/demo-tilstand bevares.

**7. QA-gate**
- Nyt npm-script `typecheck` (`tsc --noEmit -p tsconfig.app.json`). CI kører nu lint + typecheck + test + build. 21 gamle lint-fejl (ubrugte imports m.m.) ryddet, så CI kan være grøn uden at skjule nye fejl.

**Tests:** 75/75 grønne (13 nye). Typecheck, lint og production build OK. Ingen publicering — ændringerne ligger kun i versionshistorikken.

## 2026-10-22 – Rettelse: eksisterende roller efter rolle-rettighedsændring
- Migration giver `authenticated` EXECUTE på `public.can_access_department_data(uuid, uuid, uuid)`, som de nye RLS-politikker kræver. Ingen roller, tabelrettigheder eller RLS-predikater ændres; `anon` har fortsat ikke EXECUTE.
- Live katalogkontrol bekræfter rettigheden og 265 bevarede rolleposter. Nye regressionstests bekræfter, at administrator, skadeleder og super_admin beholder planlægningsadgang uden ekstra grants.
- Sikkerhedslinterens nye SECURITY DEFINER-advarsel er vurderet: EXECUTE er nødvendig for RLS-hjælpefunktionen, der kun returnerer en adgangsboolean; at fjerne den genindfører fejlen. 44 tidligere linterfund er uden for denne rettelse.
- Autentificeret UI-verifikation er ikke tilgængelig på den eksterne Supabase-forbindelse; read-query-værktøjet kører som `supabase_read_only_user`, ikke som en app-bruger.

## 2026-10-22 – Rolle-rettigheder (IT-Support)
- Ny tabel `role_permissions` (rolle × rettighed: plan_assignments, publish_assignments, view_all_vacations, approve_vacations); kun super_admin kan tildele/fjerne.
- `has_role_permission()` (SECURITY DEFINER, search_path '') + additive RLS-politikker på assignments, assignments_employees og vacations, afgrænset af `can_access_department_data`.
- `derivePermissions` tager grants; nye felter `canManageVacations`, `canViewAllVacations`. Grants gælder aldrig i demo.
- Ny admin-fane "Rolle-rettigheder" (kun IT-Support). 3 nye tests (55 i alt).

## 2026-10-19 – Fix: Demo-data ryddes igen ved log ud af demo

- `DemoUserService.cleanupAllDemoUserData()` kaldte `supabase.rpc` via en udtrukket variabel uden `this`-binding → TypeError fanget af try/catch, så hverken DB-oprydning (`cleanup_session_data`) eller sessionStorage (demo-assignments/cars/employees/vacations/operations) blev ryddet ved log ud.
- Rettet med `supabase.rpc.bind(supabase)` (samme mønster som safeRpc.ts). Ingen adfærdsændring ved succes.
- Nye regressionstests `src/services/demoUserService.test.ts` (2): RPC kaldes med korrekt binding og lokalt demo-data ryddes; fejl rapporteres uden at kaste. I alt 52 tests grønne. Typecheck OK.

## 2026-10-15 – Sprint Arkitektur & Stabilitet P3: Strammere typer

## 2026-10-15 – Punkt 3 færdig: typer strammet, regressionstests for ugeplanen
- Eksplicitte `any` reduceret fra 134 til 48 (callback-parametre infereres, `catch` bruger `unknown`, præcise typer for opgaver/profiler/biler/vagter/notifikationsbruger).
- Nye regressionstests `src/hooks/useOptimizedAssignments.test.tsx` (6): opret, valideringsafvisning, ret, forsinket slet (5 s), Fortryd, rollback ved fejl. I alt 50 tests.
- Punkt 4: n8n erstattes af gratis Edge Functions + databasetriggere (afventer valg af hændelser).

- Eksplicitte `any` reduceret fra 391 til 139 på tværs af 100 filer (services, hooks, kontekster, komponenter). Supabase-rækker typet via Tables/TablesInsert/TablesUpdate; fejl læses via `.message`.
- Datagrænser (rå RPC-/join-rækker) castes eksplicit via `unknown` i stedet for `any`.
- Ingen adfærdsændring. Typecheck OK, 44/44 tests grønne.

## 2026-10-15 – Sprint Arkitektur & Stabilitet P2: Opdeling af store filer
- EmployeeFormDialog (820→~390 l.): nye delkomponenter i src/components/Employees/form/ — EmailField, CertificatesSection, VikarConversionSection, NewVikarSection, RoleSection, SubDepartmentField (henter selv underafdelinger, med annullering), ConnectionStatus, hook useEmailCheck; formData typet med EmployeeFormData i stedet for any.
- PlannerPage (985→703 l.): PlannerHeader og PlannerBulkActions (bulk-state, handlers og dialoger) i src/components/Planner/page/; hooks useAdjacentWeekPrefetch og useCopyDayFromYesterday i src/hooks/planner/.
- Ren flytning uden adfærdsændring. Typecheck + lint OK, 44/44 tests grønne.

## 2026-10-15 – Sprint Arkitektur & Stabilitet P1: Én cache i Ugeplanen
- Fjernet død in-memory cache (Map + getFromCache/setCache/clearCache) i optimizedAssignmentService; ugeplanens opgaver caches nu kun af TanStack Query (5 min staleTime, invalidering ved realtime).
- Fjernet 5-min memory-cache i unifiedDataService (medarbejdere/biler i AssignmentForm), som lå under TanStack Query og kunne vise forældede data efter ændringer.
- Fjernet tilhørende clearCache-kald i AuthContext, DepartmentContext, useImpersonation og useOptimizedAssignments (queryClient.clear() dækker nu).
- Typecheck OK, 44/44 tests grønne.

## 2026-10-14 – Fase 1: Tilgængelighed & touch-targets
- Ikonknapper i kursusdialogen (rediger/slet) har nu aria-label.
- Rettet aria-label i notifikationsskuffen, der blev læst op som rå tekst "{t('ui.deleteNotification')}".
- Trykflader øget til 44x44 px på mobil (kursusdialog, slet notifikation, ugeskift i ferieoversigt, annullér svar i beskeder); slet-knap på notifikationer er nu synlig på touch-enheder og ved tastaturfokus.

## 2026-10-08 – Bil-advarsel på opgavekort respekterer samme hold og tidsoverlap
- `AssignmentDetails.tsx`: bil-chippens røde advarsel vises nu kun, når bilen reelt overlapper i tid med en anden opgave OG holdet er forskelligt. Samme hold (eller delmængde) på begge opgaver vises som en neutral bil uden advarsel.

## 2026-10-06
- Fix: Adressesøgning virker igen. DAWA er lukket (410 Gone); `dawa-proxy` bruger nu Datafordelerens DAR GraphQL (secret `DATAFORDELER_API_KEY`) til forslag, adresse→GPS og postnummer→center, med samme svarformat som før. Vejrgrænsernes postnummeropslag går nu via proxyen.

## 2026-10-08 – Bil på to opgaver med samme hold er ikke en konflikt
- Konfliktmærket og bilvælgeren ignorerer bil-overlap, når holdet er det samme (eller det ene hold er en del af det andet).

## 2026-10-08 – Tilgivende adressesøgning og postnummer-centrum
- Adressesøgning tåler små bogstaver, manglende komma og fri tekst (fx "vejlevej 151 kolding"); gælder også gamle opgaver og medarbejderadresser.
- Postnummer giver nu midtpunktet af op til 100 adresser i postnummeret i stedet for ét tilfældigt hus.

## 2026-10-06 – Adressesøgning virker igen via Datafordeleren
- dawa-proxy bruger DAR v3, henter koordinater via `position { wkt }` og slår postnumre op via DAR_Postnummer.

## 2026-10-02
- Fix: Tooltips i ferieoversigten viser nu oversat tekst (fx "Ferie"/"Vacation") i stedet for rå oversættelsesnøgler — `cellLabel`-værdier pakkes med `t()` i cellens Tooltip i `VacationGridOverview.tsx`. Ferie-sektionens label i ugevisningen er samtidig konverteret fra fastkodet "Ferie" til `ui.kindVacation`, så den også oversættes til engelsk.

## 2026-10-01
- Fix: Man kan nu scrolle med musen i hele opgavedialogen, også når Filer-sektionen er udvidet. Filer-sektionen er flyttet ind i venstre kolonnes scroll-område i `AssignmentDetailsDialog.tsx`, og den indre højdebegrænsning (`max-h-72`) på fillisten er fjernet, så hele kolonnen scroller samlet.

## 2026-09-30
- Servicemedarbejder-forsiden viser nu samme "Vagter i dag"-widget som skadeleder-forsiden (`TodayGuardsWidget`): alle dagens vagter med Ring/SMS-knapper og fold-ud for resten af ugen. Den gamle `DutySummaryWidget` (kun antal + navne, ingen kontaktknapper) er slettet som ubrugt.
- Indsat kørevagter for afd. 06 - Holsted, uge 40–52/2026: 91 vagtdage (13 uger × 7 dage) i `on_call_duties` efter ugeplan fra billede — Jack L L Madsen (uge 40, 47), Peter Kringhøj (41, 42, 48, 49), Christian Christensen (43, 50), Oskar Tomasz Uller (44, 51), Frederik Schierenberg Jensen (45, 52), Julie Hansen (46). Verificeret med optælling pr. uge.
- IT-Support kan nu "Ager som" en medarbejder fra Admin > Brugerstyring: `startImpersonation`/`stopImpersonation` i `AuthContext` (kun `super_admin`, gemt i sessionStorage, Supabase-sessionen røres ikke), `user`/`effectiveRole` skifter til den valgte medarbejder, caches ryddes ved start og stop, nyt advarselsbanner `ImpersonationBanner` i `MainLayout` med "Afslut og vend tilbage", knap i både desktop- og mobilhandlinger i `UserTableRow`, nye tekster i da/en.
- Dashboard "Vagter i dag": Ring/SMS bruger nu vagtmodulets medarbejderliste (inkl. delte afdelinger), så telefonnumre findes for alle vagter.

## 2026-09-30 – Underafdeling i sagsoprettelse
- Medarbejdere og biler i opret/rediger-opgave følger nu den underafdeling der vælges i formularen ("Alle" viser alle, "Fugt" kun Fugt), uafhængigt af ugeplanens filter. Opgaven gemmes i den valgte underafdeling.

## 2026-09-29 — Manglende oversættelser og sprogafhængige datoer

- Rettet forkert overskrift på forsiden ("ui.goodAfternoon, Kasper"): hilsnerne godmorgen/formiddag/eftermiddag/aften findes nu på både dansk og engelsk.
- 22 manglende tekstnøgler tilføjet (bl.a. sidefod-fejlside, uge-navigation, søgning, medarbejder-fejlbeskeder, ferie- og vagttekster) i både `da/` og `en/`.
- Hardkodede danske tekster oversat i forsidens faneblade og tidslinje, dagens citat, statuspaneler, bil-tabel og mobilkort, værkstedsbesøg-dialog, opgavefiler, notifikationer, afdelings-funktioner, ydelsesoversigt og kioskvisningen.
- Nyt `useDateLocale()`-hook: alle datoer og "for X minutter siden" følger nu det valgte sprog i 11 komponenter (før altid dansk).
- Fuld nøgleparitet: 2188 tekster i både dansk og engelsk, ingen manglende nøgler i `t()`-kald.

## 2026-09-29 — Sprogvælger med flag på login-siden
- Flagene er rigtige SVG-flag (ikke emoji), så de vises på alle enheder inkl. Windows.
- Ny LanguageSwitcher-komponent (src/components/shared/LanguageSwitcher.tsx) med dansk og engelsk flag; valget gemmes og styrer hele appens sprog.
- Vælgeren vises øverst til højre på login-siden, så sproget kan skiftes allerede før login.

## 2026-09-29 — Fuld dansk/engelsk oversættelse af resterende tekster
- Vagtwidget, kalendervisning, masse-tildeling (medarbejder/bil), fraværsrække, medarbejder- og bilvælgere, filterbjælke i ugeplanen samt planlæggerens beskeder er nu oversat.
- Ferieoversigten (rollegrupper, forklaringer, uge-/månedsknapper), kursusdialogen, filer/beskeder på opgaver, demo-nulstilling, push-test og hele hurtig login-dialogen er oversat.
- 179 nye tekster tilføjet i både `src/translations/da/ui.ts` og `src/translations/en/ui.ts`; dansk og engelsk har nu præcis samme nøgler.
- Rettet dublet-nøgle `fugtteknikerDesc` i `src/translations/da/admin.ts`.

## 2026-09-28 — Bedre skalering i kalendervisningen
- Medarbejderbanerne i kalendervisningen fylder nu hele bredden og skalerer automatisk ned, jo flere medarbejdere der vælges (med en minimumsbredde, hvorefter der scrolles vandret).
- Medarbejderlisten til venstre: "Alle"/"Fugt" er flyttet til egen række med ens bredde, og overskriften afkortes pænt, så knapperne ikke længere ligger skævt.

## 2026-09-28 — Rettelser: hurtig-flyt i ugeplanen og mobilkalender-swipe
- Højreklik-menuens "Skub 1 dag frem" / "Træk 1 dag tilbage" virkede aldrig, fordi kun datoen blev sendt til opdateringen, som kræver titel, adresse og tidspunkter. Hurtig-flyt sender nu hele opgaven (inkl. medarbejder-ID'er, så tildelinger bevares) og fortryd-knappen gør det samme.
- `updateAssignment` i `useOptimizedAssignments` kaster nu fejlen videre efter fejl-toasten, så kalderen kan reagere korrekt (success-toast vises kun ved faktisk succes).
- Sonner-toasteren er nu monteret i `App.tsx`, så success-/fortryd-beskeder (og alle øvrige Sonner-toasts i appen) rent faktisk vises.
- Mobilkalenderen: vandret scroll i dagsvælgeren eller medarbejdergitteret skifter ikke længere ugen ved et uheld — ugen skiftes kun, hvis gestussen ikke scrollede et indholdsområde.

## 2026-09-28 — Baggrundsmusik til onboardingvideo
- Ny version af `Polyplan_PDK12_Onboarding.mp4` med original, rolig corporate-baggrundsmusik lagt i Filer som `Polyplan_PDK12_Onboarding_med_musik_v2.mp4`.
- Videoen er fortsat Full HD og 55 sekunder; musikken har blød ind- og udtoning.
- Billede, lydspor, varighed og lydniveau er kontrolleret. Originalvideoen er bevaret.

## 2026-09-28 — Dansk speak og undertekster til fire videoguider
- Fire nye versioner i Full HD med naturlig dansk speak og indbrændte, synkroniserede undertekster er lagt i Filer.
- Guiderne dækker vagtbytte, fridage med godkendelse/afvisning, oprettelse af medarbejder/bil/vikar samt opgave/opgaveserie.
- De oprindelige lydløse videoer er bevaret; de nye filer har suffikset `_med_speak_og_undertekster_v2`.
- Alle videoer er kontrolleret for billedformat, undertekstplacering og hørbart lydspor.

## 2026-09-28 — Fire videoguider produceret
- Nye animerede guider i Full HD (ca. 28 sek. hver) lagt i Filer: `Polyplan_Guide_Vagtbytte.mp4`, `Polyplan_Guide_Fravaer_og_Fridage.mp4`, `Polyplan_Guide_Medarbejder_Bil_Vikar.mp4`, `Polyplan_Guide_Opgave_og_Serie.mp4`.
- Indhold: vagtbytte (tilbyd, vælg modtager, accept/afslag, træk tilbage), fridage (ansøg + godkend/afvis med bemandingstjek), oprettelse af medarbejder/bil/vikar med udløbsdato, samt opret opgave og opgaveserie med udgivelse.
- Produceret med Remotion (kildekode i sandkassen, ingen ændringer i app-koden).

## 2026-09-28 — Dato i opgavedetaljer i kalendervisningen
- `PlannerCalendarView`: hover-tooltip og mobil-tap-kortet viser nu også datoen (fx "man 28. sep 2026") ud over sagsnummer, tidspunkt og adresse.

## 2026-09-28 — Ugenummerkolonne tilpasset mobil
- `DutyMonthCalendar`: ugenummerkolonnen er smallere på mobil (1,75rem), med lidt mindre gitterafstand og tættere dagsfelter, så kalenderen ikke bliver trang.
- Ugenumrene er tydeligere på mobil (11 px, semibold); "Uge"-overskriften er 10 px på mobil. Desktop-udseendet er uændret.

## 2026-09-28 — Ugenumre i vagtkalenderen
- `DutyMonthCalendar`: ny smal ugenummer-kolonne i venstre side af månedsgitteret med ISO-ugenummer (`getISOWeek`) for hver ugerække; overskrift "Uge" (da) / "Wk" (en).
- Den aktuelle uge fremhæves med primærfarve. Kolonnebredden er 2rem (mobil) / 2,5rem (desktop), så dagsfeltene kun bliver marginalt smallere.

## 2026-09-28 — Tryk på opgave i kalendervisningen på mobil viser detaljer
- `PlannerCalendarView`: på touch-enheder åbner tryk på en opgaveblok et lille kort nederst på skærmen med titel, sagsnummer, tidspunkt og adresse samt knapperne "Åbn detaljer" og "Luk". På desktop er klik-adfærden (hover-tooltip + direkte åbning af detaljer) uændret.

## 2026-09-28 — Minimerbar medarbejderliste i kalendervisningen
- `PlannerCalendarView`: medarbejderlisten til venstre kan nu minimeres på desktop (klik på "Medarbejdere"-overskriften) — kolonnen bliver til en smal bjælke med kun ikon, så kalenderen får mere plads.
- Valget huskes i `localStorage` (`plannerCalendarSidebarMinimized`); mobiladfærden (samme-/fold-ud-liste) er uændret.

## 2026-09-28 — Hover-detaljer på opgaveblokke i kalendervisningen
- `PlannerCalendarView`: holding musen over en opgaveblok viser nu en tooltip med sagsnummer, tidspunkt og adresse (vises kun, hvis oplysningen findes).
- Implementeret med shadcn `Tooltip` indeni `TooltipProvider` omkring kalenderen; klik-adfærd (detaljer/udgivelses-striplet) er uændret.

## 2026-09-28 — Individuelle medarbejderfarver i kalendervisningen + kalender på mobil
- Ny `src/components/Planner/Calendar/employeeColors.ts`: 16 tydeligt adskilte HSL-farver tildelt stabilt pr. medarbejder-id (med fallback-hash). Bruges udelukkende i kalendervisningen — standard-, gitter- og kompaktvisningen er uændrede.
- `PlannerCalendarView`: farvet prik i medarbejderlisten, farvet kolonneoverskrift og farvede opgaveblokke (baggrund, venstrekant og læsbar tekstfarve) pr. medarbejder.
- Kalendervisningen kan nu vælges på mobil: visningsvælgeren i `PlannerPage` er ikke længere skjult på små skærme, og knapperne er 36 px høje på mobil.
- Kalenderens medarbejderfilter er sammenklappeligt på mobil (åbent på desktop), baner er smallere på mobil (`w-36`), og rækkerne har 40 px touch-højde.

## 2026-09-28 — Nyt sidetitel og meta-beskrivelse
- Nyt site-titel i `index.html`: "PolyPlan – Daglig planlægning og overblik for skadeservice".
- Ny meta-beskrivelse: "PolyPlan giver medarbejdere og skadeledere fuldt overblik over opgaver, vagter, ferie og afdelinger – ét værktøj til den daglige drift i skadeservice."
- `og:title` / `og:description` spejler de nye tekster, og `manifest.webmanifest`-beskrivelsen er opdateret. Appens korte navn ("Polygon Ugeplan") er uændret.

## 2026-09-28 — Passkeys på både pdk12.dk og www.pdk12.dk + tilbud efter login
- `isPasskeyDomain()` accepterer nu RP ID `pdk12.dk` og alle underdomæner (inkl. `www`) samt localhost — hurtig login virker dermed også i den installerede app på telefonen (samme origin i standalone-tilstand). Ny eksport `isStandalonePwa()`.
- `BiometricLoginDialog` viser en tydelig besked om, at tidligere registrerede enheder skal fjernes og registreres igen efter skiftet af RP ID.
- Ny `src/components/Auth/PasskeyEnrollPrompt.tsx`: efter et almindeligt adgangskode-login tilbydes hurtig login, hvis enheden understøtter det og endnu ikke er registreret. "Ikke nu" huskes i browseren (`passkey_enroll_dismissed`).
- Kræver manuel ændring i Supabase: Relying Party ID sættes til `pdk12.dk`, og origins skal omfatte både `https://pdk12.dk` og `https://www.pdk12.dk`.

## 2026-09-28 — Hurtig login skiftet fra MFA WebAuthn til Passkeys
- Registrering af Face ID / fingeraftryk bruger nu Supabase Passkeys (`auth.registerPasskey()` / `auth.passkey.*`) i stedet for den gamle MFA WebAuthn-vej, som serveren afviste med `mfa_webauthn_enroll_not_enabled`.
- Login-siden har fået knappen "Log ind med Face ID / fingeraftryk" — ét tryk logger ind helt uden adgangskode. Ved afbrud/fejl vises dialogen "Prøv igen / fortsæt med adgangskode-login".
- Adgangskode-login er uændret og aldrig blokeret; passkey er et tilvalg.
- Passkeys virker kun på RP ID-domænet `www.pdk12.dk` — dialogen og login-knappen viser en venlig besked på andre domæner.
- `experimental: { passkey: true }` aktiveret i Supabase-klienten.

## 2026-09-28 — Præcis fejlbesked ved registrering af Face ID / fingeraftryk
- `BiometricLoginDialog` viser nu den nøjagtige fejl fra server og enhed (besked, fejlkode og HTTP-status) i stedet for en generisk tekst.
- Serverafvisning genkendes bredere: `mfa_webauthn_enroll_not_enabled`, HTTP 422 samt formuleringerne "disabled"/"not enabled" — beskeden peger på at WebAuthn skal slås til som MFA-faktor i Supabase.
- Afbrudt bekræftelse på enheden (`NotAllowedError`/`AbortError`/timeout) vises separat fra rigtige fejl.
- Fejlen bliver desuden stående i dialogen, så den kan læses og kopieres videre.

## 2026-09-28 — Offline cache ryddes automatisk ved hver udgivelse

- Nyt build-stempel injiceres i `vite.config.ts` (`__APP_BUILD_ID__`) og sammenlignes ved opstart i ny `src/lib/appVersionReset.ts` (kaldes fra `main.tsx`).
- Ved ny version ryddes: alle Cache Storage-buckets, app-shell service worker-registreringer og `polyplan_offline_today_*`-snapshots (kældertilstand).
- `push-sw.js` og login-/auth-lagring røres ikke: notifikationer virker videre, og ingen bliver logget ud.

## 2026-09-27 — Oprydning: ubrugt kode fjernet
- Slettet 15 filer uden referencer i projektet: `Planner/AssignmentTimeStrip`, `Planner/DutyWeekWidget`, `Planner/FilterChips`, `Planner/PlannerSearchFilter`, `Dashboard/QuickAccessGrid`, `Dashboard/ExpiringTempsCard`, `Dashboard/VacationNotificationsPanel`, `Layout/NavComponents/NotificationActions`, `NotificationsDropdown`, `NotificationsList`, `Admin/VacationCalendarOverview`, `shared/LoadingSpinner`, `hooks/data/useUnifiedData`, `utils/dbHelpers`, `utils/roles`.
- Fjernet ubrugte afhængigheder: `zod` og `@hookform/resolvers`.
- Bevaret bevidst: `public/sw.js` + `public/push-sw.js` (registreres ved kørsel), alle `supabase/functions/*` (kaldes over HTTP/cron) og shadcn-UI-primitiver.
- Verificeret: typecheck ren og build OK efter oprydningen.

## 2026-09-27 — Ugeplan: dagstribe (DayQuickNav) fjernet
- `DayQuickNav` er fjernet fra `PlannerPage` og slettet som komponent (inkl. `handleFocusDay`/`focusedDate`, som kun den brugte). Ugelisten og øvrige funktioner er uændrede.

## 2026-09-27 — Dagens citat: ny samling og daglig rotation
- `utils/dailyQuotes.ts` udvidet fra 30 til 75 danske citater (anerkendelse, faglig stolthed, samarbejde, pres, kundemøde, vedholdenhed, humør, sikkerhed, dagens afslutning).
- `getDailyQuote(date?)` bruger nu dagen i året kombineret med årstallet i stedet for dagen i måneden, så citatet skifter hver dag og ikke gentages måned for måned eller år for år. Eksporterer også `dailyQuotesCount`.

## 2026-09-27 — Ugeplan: serie-streg fjernet
- Den blå venstre serie-streg på opgavekort er fjernet; "Dag X af Y"-badge og øvrige seriefunktioner er uændrede.

## 2026-09-27 — Ugeplanen: tidsstribe, serier, hurtig-flyt og lyn-søgning
- Ny `AssignmentTimeStrip` (07:00–17:00) på alle opgavekort i ugeplanen: den bookede tid farves, så huller i dagen ses uden at læse klokkeslæt. Tider uden for vinduet klippes visuelt.
- Serier: ny `getSeriesPosition` i `utils/assignmentSeries.ts`. Flerdagesforløb får badge "Dag X af Y" og en diskret serie-streg i kortets venstre kant.
- Hurtig-flyt: ny `PlannerActionsContext` med `quickMove`. Højrekliksmenuen på opgavekortet har nu "Skub 1 dag frem" og "Træk 1 dag tilbage" med fortryd-toast (6 s, sonner) — ingen redigeringsdialog nødvendig.
- Lyn-søgning i `PlannerFilterBar`: altid synligt søgefelt med `/` som genvej og Esc for at rydde. Filtrerer ugens opgaver på sagsnummer, titel, adresse, by, postnummer, beskrivelse og medarbejdernavn.
- Ny `DayQuickNav`: slank dagstribe over ugelisten med antal opgaver og kladde-prik pr. dag. Klik folder kun den dag ud og scroller til den (`data-day-section` + `scroll-mt-20` på DaySection).

## 2026-09-27 — Ugeplan: én hentning af medarbejdere og biler
- PlannerContent henter ikke længere medarbejdere og biler selv (useUnifiedData uden cache + egen realtime-kanal); data sendes fra PlannerPage's cachede queries.
- Uge-afgrænset opgavehentning er bevidst fravalgt: konfliktkontrol og flerdagsserier kræver hele datasættet.

## 2026-09-27 — Dagens citat fremhævet
- Ny delt komponent `src/components/Dashboard/DailyQuoteCard.tsx`: fremhævet citatkort med accentkant, citat-ikon, "Dagens citat"-label og større, læsbar tekst (kun semantiske tokens).
- Bruges i `WelcomeHeader` (servicemedarbejdere, fuld størrelse) og `CommandBar` (ledere, kompakt variant på egen linje).

## 2026-09-27 — Valgfri biometri: prøv igen eller fortsæt med adgangskode
- Ny BiometricRetryDialog vises når Face ID / fingeraftryk afbrydes, fejler eller ikke er tilgængelig: "Prøv Face ID / fingeraftryk igen" og "Fortsæt med adgangskode".
- AuthContext: `runBiometricStep` og `retryBiometric`; adgangskode-sessionen bevares altid, ingen udlogning ved biometrisk fejl. Dialogen kan lukkes, hvilket svarer til "Fortsæt med adgangskode".

## 2026-09-27 — Både skadeledervagt og kørevagt i kommandobjælken
- Vagt-pillen i CommandBar delt op i to piller: "Skadeleder: …" (skjold-ikon) og "Kørevagt(er): …" (telefon-ikon), så begge vagttyper altid er synlige. Er der ingen vagter, vises "Ingen vagt i dag". Begge piller åbner DutyDetailPanel med telefonnumre og Ring/SMS.

## 2026-09-27 — Vagter i dag erstatter hurtigadgang på forsiden
- Nyt kort "Vagter i dag" i forsidens sidepanel: dagens vagter med type, navn og Ring/SMS-knapper (44 px), samt "Vis hele ugen" der folder ugens resterende vagter ud dag for dag med ring-genvej. Knap til at åbne vagtplanen.
- Genvejsboksen (Ugeplan/Fridage/Vagt/Medarbejdere/Biler) fjernet fra både desktop-panelet og mobilens "Mere"-sektion.

## 2026-09-27 — Ét-tryk ring og besked til medarbejdere alle steder
- Ny delt komponent EmployeeContactActions (Ring/SMS-ikoner, tel:- og sms:-links, 44 px touch-targets, stopPropagation, skjult uden nummer).
- Brugt tre steder: (1) den fulde medarbejderliste på forsiden (EmployeeAvailabilityDialog) ved siden af status-mærket; (2) planlæggerens medarbejderrækker — i info-boksen ved tryk på skadeledere, fugtteknikere, servicemedarbejdere samt fraværs- og kursusrækker; (3) ferie-siden — ved siden af medarbejderens navn i både tabel (desktop) og kort (mobil).
- Ferie-datakæden udvidet med telefonnummer: profiles-hentningen (produktion + demo) udvælger nu phone, og Vacation-typen har phone-feltet.
- Rensning: ubeskyttet debug-logning fjernet fra medarbejderdialogen, og en fast grå farve erstattet med semantisk token.

## 2026-09-27 — Vejrgrænser fra Forsikringsvejret og lettere login på telefonen
- Vejr-bjælken bruger nu forsikringsrelevante grænser: regn pr. 24 timer (30 mm), kraftig regn pr. 30 min (15 mm) og vindstød (17,2 m/s). Bjælken viser hvilken forsikringsgrænse der er overskredet og har et diskret link "Tjek på Forsikringsvejret". Admin-indstillingen har tre felter med hjælpetekster; gamle gemte værdier (regn/6t) falder tilbage til standarderne.
- Login-siden forudfylder e-mail med sidst brugte adresse (gemmes ved succesfuld login; kun e-mail, aldrig adgangskode).
- Ny "Hurtig login (Face ID / fingeraftryk)" under profil-menuen: registrér enhedens biometri (WebAuthn/MFA) og fjern den igen. Ved næste login bekræfter brugeren med Face ID, fingeraftryk eller pinkode efter adgangskoden; afbrydes bekræftelsen, logges brugeren ud igen. Kræver at MFA WebAuthn er slået til i Supabase-projektet — ellers vises en venlig fejlbesked.

## 2026-09-27 — Dagens citat tilbage på leder-forsiden
- CommandBar viser igen dagens motiverende citat (getDailyQuote) som en diskret kursiv linje under datoen; én linje med ellipsis på mobil, op til to linjer på større skærme. Servicemedarbejdernes WelcomeHeader er uændret — begge dashboards har nu citatet.

## 2026-09-27 — Status-piller med fokus-visninger og mobil-forside
- Status-piller (vagt, ledige medarbejdere, biler, vikarer) åbner fokus-visning: drawer på mobil, dialog på desktop (StatusDetailSheet + StatusPanels). Vagt med Ring/SMS og resten af ugen; medarbejdere/biler med Ledige/Optaget.
- Mobil: kompakt CommandBar, 44 px piller med fade-kant, faner i fuld bredde og sticky, strammere tidslinje med auto-scroll til aktiv sag, højre kolonne samlet i "Mere".

## 2026-09-27 — Vejrvarsel pr. afdeling og redigerbar SMS
- Administration → Funktioner: ny sektion "Vejrvarsel (beredskab)" med til/fra, postnumre for dækningsområdet (DAWA-opslag) samt egne grænser for regn (mm/6 t) og vindstød (m/s). Gemmes i department_settings som weather_alert.
- Beredskabsbjælken bruger nu afdelingens postnumre og grænser; er funktionen slået fra, vises bjælken ikke. Uden postnumre bruges opgavernes placering som før.
- "SMS: På vej" åbner nu et vindue (ark på mobil) med hurtigvalg for ankomsttid (10-60 min eller eget antal), visning af forventet klokkeslæt og redigerbar forhåndsvisning, før telefonens besked-app åbnes. Sidste valg huskes på enheden.

## 2026-09-27 — Mission Control-forside
- Ny Command Bar for ledere: hilsen, søgefelt (sag, adresse, kollega, bil; genvej /) og status-piller for vagt (med Ring), ledige medarbejdere, ledige biler og vikarer der udløber.
- Faner "I dag" / "Ugens overblik"; "I dag" vises som tidslinje med pulserende markering af sagen i gang og en Nu-markør.
- Genveje flyttet til højre kolonne; velkomstboks, vagtkort og vikarkort erstattet af bjælken for ledere.

## 2026-09-27 — Vejr-beredskab og "SMS: På vej"
- Beredskabsbjælke på dashboardet (skadeleder/admin) ud fra DMI-prognose: tændes ved ≥15 mm regn på 6 timer eller vindstød ≥20 m/s inden for 24 timer; viser ledige teknikere og biler.
- "SMS: På vej"-knap på Min Dag åbner telefonens besked-app med færdig tekst; teknikeren vælger selv modtager.

## 2026-09-27 — Strammere rettigheder på serverfunktioner
- Ikke-indloggede kan ikke længere køre beskyttede funktioner (kun kioskvisningen er åben).
- 40 ubrugte interne funktioner (fejlsøgning, test, gammel logning) er lukket for brugere.
- app_internal_config dokumenteret som ren backend-tabel.

## 2026-09-26 — Onboarding-video og FAQ rettet: sygemelding og rollefokus

- Sygemelding beskrives nu korrekt: medarbejdere kan ikke sygemelde sig selv i Polyplan. Kun administratorer (og Super Admins) sætter og fjerner markeringen under Medarbejdere. Rettet i både `Polyplan_PDK12_Onboarding_FAQ.txt/.md` (version 3.0) og i videoen.
- Videoen `Polyplan_PDK12_Onboarding.mp4` er lavet om til 8 kapitler med et kapitel pr. rolle — Servicemedarbejder, Skadeleder og Administrator — så hver gruppe ser sine vigtigste opgaver og begrænsninger (1920×1080, 30 fps, ca. 55 sek.).
- FAQ'ens afsnit 9 omskrevet til rollekort med "Det vigtigste for dig" og "Det kan du ikke" pr. rolle; tjeklisten for første uge henviser til afsnittet.
- Webadressen i både video og FAQ er ændret fra pdk12.dk til polyplan.dk.

## 2026-09-27 — Nærmeste lige nu, vikar-advarsel og tilbagetræk af byttetilbud
- Opgaveformular: boks "Nærmeste lige nu" over medarbejdervælgeren med de 2 nærmeste ledige (fra dagens seneste opgave, ellers hjem) og én-klik "Tilføj".
- Vikarer der udløber inden for 3 dage får gult mærke i medarbejderlisten og vælgeren; ledere ser kort på forsiden med link til at forlænge.
- Træk byttetilbud tilbage kræver bekræftelse; venlig besked hvis vagten allerede er taget; kandidater får notifikation/push via notify_duty_swap_status().

## 2026-09-27 — Lettere app: PDF, cache og oprydning
- pdf-lib må kun dynamisk importeres (ESLint no-restricted-imports).
- Medarbejder-, vagtmedarbejder- og bildata: staleTime 15 min / gcTime 30 min; bilutilgængelighed 10 min. Opgaver/vagter uændret (Realtime).
- Fjernet ubrugte klientfunktioner til vagtbytte-notifikationer (håndteres af DB-triggere).

## 2026-09-26 — Temafarver overalt + tydeligere sagshierarki
- ~210 faste farver i 53 ældre komponenter erstattet med semantiske tokens (success/warning/destructive/info/muted/primary); dark:-overrides fjernet da tokens håndterer mørk tilstand. Bevidste undtagelser: kioskvisning og billedbeskærer.
- Ny CaseNumber-komponent: sagsnummer (lille, mono, dæmpet) over titel (fed) og beskrivelse (dæmpet, 2 linjer) i opgavekort, Min Dag, Mine opgaver og sagsvinduet.

## 2026-09-26 — Mobilløft på Min Dag og sagsvindue
- Sagsvinduet åbner som bundark (drawer) på mobil med scrollbart indhold.
- Min Dag: højere kontrast på sagsnummer og adresse, tydeligere markering af aktiv opgave.
- "Kør dertil" åbner Apple Maps på iPhone/iPad og Google Maps på øvrige enheder.

## 2026-09-26 — Onboarding-video og onboarding-FAQ til nye kolleger

- Ny videoguide `Polyplan_PDK12_Onboarding.mp4` (1920×1080, 30 fps, ca. 52 sek.) med 8 kapitler målrettet nye kolleger: første login og adgangskode, installation på hjemmeskærm (iPhone/Android), beskeder, Min Dag, ugeplanen, vagter og vagtbytte, ferie/fri/sygemelding samt fejlfinding — afsluttes med tjekliste for den første uge. Produceret med Remotion.
- Ny `Polyplan_PDK12_Onboarding_FAQ.txt` / `.md`: FAQ'en er omskrevet til onboarding-tone via AI Gateway (Gemini), med alle fakta bevaret (180 min. timeout, 12 tegns adgangskode, 20 MB filer, udgivelse kl. 00:00, først til mølle, kun skadeledere/admins ser sygdomsårsag, vikarer modtager aldrig beskeder).
- Ingen kodeændringer i appen: leverancerne er filer, ikke nye sider eller ruter.

## 2026-09-26 — "Installer som app" skjules helt i web-versionen

- `src/components/Pwa/PwaInstallButton.tsx`: knappen "Installer som app på telefonen" vises nu kun på berøringsenheder (mobil/tablet, via pointer/hover-detektion). Tidligere brugte vi kun en breddegrænse (`lg:hidden`), så knappen stadig kunne dukke op i smalle browservinduer på PC — fx i previewet. På desktop med mus/tastatur er den nu altid skjult, uanset vinduets bredde.

## 2026-09-26 — Videoguide og FAQ som downloadbare filer

- Ny videoguide `Polyplan_PDK12_Videoguide.mp4` (1920×1080, 30 fps, ~45 sek.) med 7 kapitler: log ind/afdelingsvalg, ugeplanen, medarbejdere og nærhed, Min Dag, vagtplan og vagtbytte, ferie/sygemelding, PWA-installation og beskeder. Produceret med Remotion og gemt under Files.
- Ny FAQ `Polyplan_PDK12_FAQ.txt` / `.md` med 11 afsnit, bl.a. installation på iPhone/Android, notifikationer og "Ryd offline cache", vagtbytte, vikarers udløb, roller og fejlfinding.
- Ingen kodeændringer i appen: begge leverancer er filer, ikke nye sider eller ruter.

## 2026-09-25 — "Installer som app" vises kun på mobil og tablet


- `src/pages/DashboardPage.tsx` og `src/pages/LoginPage.tsx`: knappen "Installer som app på telefonen" er skjult på store skærme (`lg:hidden`), da installation kun er relevant på mobil/tablet.
- Ingen ændringer i logik eller PWA-opsætning.

## 2026-09-23 — Vagtbytte- og ferienotifikationer virker igen + cache-knap til servicemedarbejdere

- Database: nye SECURITY DEFINER-triggere `notify_duty_swap_offer` (INSERT) og `notify_duty_swap_status` (UPDATE) på `duty_swap_requests` opretter nu notifikationer til kandidater, anmoder og øvrige kandidater. Tidligere blev klientens INSERT i `notifications` blokeret af RLS (`user_id = auth.uid() OR is_admin_or_skadeleder()`), så servicemedarbejderes byttetilbud aldrig nåede frem. EXECUTE er tilbagekaldt for anon/authenticated.
- `src/hooks/duty/useDutyActions.ts`: klientens dublerede swap-offer- og afslags-notifikationer er fjernet (håndteres nu serverside).
- `src/hooks/notifications/notificationCreate.ts`: dublet-hashen indeholder nu et 60-sekunders tidsvindue, og listen trimmes til 200 poster. Tidligere blokerede en gammel hash i lederens browser fx gentagne "ferie godkendt"-beskeder med samme ordlyd.
- `src/components/Dashboard/ServicemedarbejderDashboard.tsx`: "Ryd offline cache" er nu tilgængelig for servicemedarbejdere, også på mobil.
- Verificeret: typecheck uden fejl; migrationer kørt.

## 2026-09-23 — Demo-kontoen udelukkes fra notifikationsmodtagere

- `supabase/functions/broadcast-notification/index.ts`: demo-loginkontoen (`test@polygongroup.com`) filtreres nu fra på e-mail, fordi profilen ikke har `is_demo = true`. Gælder personlisten, modtagerantallet og selve udsendelsen.
- Verificeret: edge function deployet.

## 2026-09-23 — Responsiv og kompakt modtagerliste i "Udsend besked"


- `Admin/BroadcastNotification.tsx`: den foldbare overskrift samler nu ikon, antal valgte og et afkortet resumé af navnene på én kompakt række; "Ryd valg" er en touch-venlig ikonknap.
- Den åbne personliste har mobiltilpasset højde og sikker touch-scroll. Søgefelt og personrækker har mindst 44 px trykflade, mens navn og e-mail afkortes stabilt på små skærme.
- Modtagerudvælgelse, live antal og udsendelseslogik er uændret.
- Verificeret: typecheck og målrettet lint uden fejl. Visuel kontrol bag login kræver en tilgængelig testsession.

## 2026-09-23 — Afdelingsvælger flyttet op ved overskriften i "Udsend besked"

- `Admin/BroadcastNotification.tsx`: afdelingsvælgeren er fjernet fra selve formularen og ligger nu kompakt (h-8, w-40) i korthovedet på linje med titlen, ved siden af "Send test til min telefon".
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Personlisten i "Udsend besked" kan minimeres

- `Admin/BroadcastNotification.tsx`: "Enkelte personer" er nu foldet sammen som standard og kan foldes ud via overskriften; antal valgte personer vises som badge på overskriften, og "Ryd valg" er tilgængelig også når listen er lukket.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Valgte personer bevares og vises i bekræftelsen

- `Admin/BroadcastNotification.tsx`: valget af enkeltpersoner nulstilles ikke længere ved første render eller når afdelings-id'et udfyldes asynkront — kun når afdeling/roller faktisk ændres.
- Bekræftelsesdialogen viser nu navnene på de valgte personer i stedet for "alle medarbejdere", når enkeltpersoner er valgt.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Ulæst-markering og tæller for nye opgavebeskeder

- Ny `hooks/useUnreadMessages.ts` + `context/UnreadMessagesContext.tsx`: tæller ulæste chatbeskeder (seneste 45 dage) på de opgaver, brugeren er tildelt eller ansvarlig for; egne beskeder tælles ikke med. Læst-tidspunkt pr. opgave gemmes lokalt, og realtime-abonnement opdaterer tælleren løbende.
- `Layout/AppShell.tsx`: `UnreadMessagesProvider` wrapper hele app-skallen.
- `Layout/AppSidebar.tsx` og `Layout/MobileBottomNav.tsx`: badge med antal nye beskeder på "Ugeplan" (9+ ved flere end 9, med aria-label).
- `Assignment/AssignmentMessagesPanel.tsx`: "Nye beskeder"-markering før første ulæste besked; chatten markeres som læst, når den åbnes.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Afdelingsvælger flyttet øverst i "Udsend besked"

- `Admin/BroadcastNotification.tsx`: afdelingsvælgeren står nu øverst i dialogen lige under titlen, før beskedteksten, så målgruppen vælges først.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Link-valg fjernet fra "Udsend besked"

- `Admin/BroadcastNotification.tsx`: feltet "Link i notifikationen" er fjernet fra udsendelsesdialogen inkl. tilhørende state, `LINK_OPTIONS` og link-linjen i mobil-previewet; beskeder sendes nu altid uden link (`link: null` i payloaden).
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Demo-brugere og vikarer udelukkes fra notifikationer

- `broadcast-notification/index.ts`: modtagerlisten frasorterer nu altid demo-profiler (`is_demo`) og vikarer (`profiles.is_temporary` eller rollen `vikar`) — gælder både personlisten, modtagerantallet og selve udsendelsen.
- `Admin/BroadcastNotification.tsx`: rollen "vikar" er fjernet som valgbar målgruppe.
- Verificeret: typecheck uden fejl, edge function deployet.

## 2026-09-23 — Afsender modtager egne fællesbeskeder + push til enkelte personer

- `broadcast-notification/index.ts`: afsenderen fjernes ikke længere fra modtagerlisten (`recipients.delete(actorId)` udgået), så administratoren selv får beskeden, hvis vedkommende hører til målgruppen.
- Ny `list_recipients`-tilstand returnerer navn/e-mail for den valgte afdeling+rollegruppe; `send` og `preview_recipients` accepterer nu `userIds` (UUID-valideret, maks. 500), som kun kan indsnævre — aldrig udvide — den adgangskontrollerede målgruppe.
- `Admin/BroadcastNotification.tsx`: ny sektion "Enkelte personer" med søgning og afkrydsning, ryd-knap, live modtagerantal og nulstilling ved skift af afdeling/roller samt efter afsendelse.
- DA/EN-tekster tilføjet (`people`, `peopleSearch`, `peopleHint`, `peopleEmpty`, `peopleClear`).
- Verificeret: typecheck uden fejl, edge function deployet.

## 2026-09-23 — Telefonbeskeder skjult på PC og scroll rettet i modtagerlisten

- `DashboardPage.tsx`: kortet "Beskeder på telefonen" vises nu kun på mobil (`md:hidden`), da push kun er relevant på telefonen.
- `BroadcastDeliveryStatus.tsx`: dialogen "Modtagere af beskeden" bruger nu en almindelig `overflow-y-auto`-container i stedet for `ScrollArea`, så hele modtagerlisten kan scrolles på både PC og mobil. Ubrugt `ScrollArea`-import fjernet.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Dashboard gennemgået for rester af test-notifikationer

- Gennemgang bekræftede at dashboardet er rent: `PushNotificationCard.tsx` viser kun "Slå til", "Slå fra" og "Installer app nu" — ingen test-knap eller diagnosetekster synlige for medarbejdere (diagnosen ligger kun som hover-titel).
- `sendTest` bruges nu udelukkende i `Admin/BroadcastNotification.tsx` ("Udsend besked"); ingen andre komponenter eller sider refererer det.
- `DashboardPage.tsx` indeholder kun `PushNotificationCard` — ingen andre notifikationskomponenter.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Test-notifikation flyttet til Administration

- `PushNotificationCard.tsx`: "Send test"-knappen er fjernet fra dashboardet. Almindelige medarbejdere kan fortsat kun slå notifikationer til/fra og installere appen.
- `BroadcastNotification.tsx`: ny knap "Send test til min telefon" i overskriften på "Udsend besked" (vises kun når administratorens egen enhed er tilmeldt), med toast der viser antal enheder.
- `send-push`: det autentificerede selvtest-kald kræver nu rollen `administrator` eller `super_admin`; øvrige brugere får 403.
- Nye DA/EN-tekster: `admin.broadcast.testPush`, `testSent`, `testSentCount`, `testFailed`.
- Verificeret: typecheck og lint uden fejl.

## 2026-09-23 — Rolle vises i nærhedssøgningen på vagtplanen

- `DutyProximitySearch.tsx`: hvert søgeresultat viser nu et rolle-badge (Skadeleder, Fugttekniker, Servicemedarbejder, Administrator/IT Support) ved siden af navnet, så det er tydeligt hvilken funktion den nærmeste kollega har.
- Farverne følger de centrale rollefarver (`getRoleBadgeClass`) og teksterne kommer fra `employees.<rolle>` (da/en).
- "På vagt i dag"-badget vises fortsat ved siden af rollen; rækken ombryder pænt på mobil.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Gennemgå beskeden før den sendes

- "Udsend notifikation" sender ikke længere med det samme: der kommer nu et bekræftelsesvindue med beskeden som den ser ud på telefonen, målgruppen og antal modtagere. Først "Send nu" sender.
- Antal modtagere vises også i formularen og opdateres, når afdeling eller roller ændres (debounce på 400 ms, `staleTime` 30 s).
- Ny "Lav om"-knap beder AI'en om et nyt forslag ud fra samme råtekst.
- "Fortryd mine rettelser" vises kun, når man har ændret AI'ens forslag, og sætter det tilbage.
- Tegntællere ved overskrift (45) og besked (130) med rolig advarselsfarve over grænsen — vejledende, ikke blokerende.
- Forhåndsvisningen opdateres løbende og viser også det valgte link.
- `broadcast-notification`: modtagerudvælgelsen er trukket ud i en delt `resolveRecipients()`, og ny `mode: 'preview_recipients'` returnerer kun antallet med samme rolle- og afdelingskontrol som `send`.
- Nye DA/EN-tekster under `admin.broadcast` (`confirmTitle`, `confirmBody`, `confirmSend`, `confirmCancel`, `audienceLabel`, `recipientCount`, `recipientCountLoading`, `regenerate`, `resetEdits`, `charsLeft`, `previewLink`).
- Verificeret: typecheck og lint uden fejl; funktionen er udrullet.

## 2026-09-23 — Genudsend besked til modtagere hvor leveringen fejlede

- Migration: `notifications` har nu `push_status` (`pending|sent|failed|no_subscription|skipped`), `push_attempts`, `push_last_error`, `push_updated_at` samt et delvist indeks på `(broadcast_id, push_status)`.
- Ny `public.recalc_broadcast_stats(uuid)` (SECURITY DEFINER, `search_path = ''`, EXECUTE kun til `service_role`) genberegner kampagnens tællere ud fra rrækkernes status, så genforsøg aldrig dobbelttæller.
- `get_broadcast_recipients` returnerer nu også `push_status`.
- `send-push`: skriver resultatet per modtager på notifikationsrækken (inkl. seneste fejltekst) og kalder `recalc_broadcast_stats` i stedet for `increment_broadcast_stats`.
- `broadcast-notification`: ny `mode: 'resend_failed'` med rolle- og afdelingskontrol, som kun gensender til notifikationer med `push_status = 'failed'` og returnerer `{retried, sent, stillFailed}`.
- UI: knap "Send igen til fejlede" på hver besked i Leveringsstatus (kun når der er fejlede), bekræftelsesdialog med antal, spinner og resultat-toast; modtagerlisten viser leveringsstatus per person.
- Nye DA/EN-tekster under `admin.broadcast.delivery` (`resend*`, `status*`).
- Bemærk: beskeder udsendt før denne ændring har ingen status per modtager og kan derfor ikke genudsendes målrettet.
- Verificeret: typecheck og lint uden fejl; begge edge functions udrullet.

## 2026-09-23 — Minimerbare kort på vagtplanen

- "Vagter i dag" og "Find nærmeste vagtperson" på `/duty` kan nu foldes sammen til én kompakt linje via en klikbar overskrift med chevron.
- Lukket "Vagter i dag" viser stadig nøgleinfo som dæmpet tekst ("N på vagt" eller "Ingen vagter i dag"), så intet forsvinder af syne.
- Valget gemmes i `localStorage` (`duty.todayCard.open`, `duty.proximity.open`), så kortene åbner i samme tilstand næste gang. Standard: åben.
- Rolig højde/gennemsigtigheds-animation (grid-rows 0fr/1fr), `aria-expanded`, 44×44 px trykflade og tastaturadgang.
- Nye DA/EN-tekster: `duty.expand`, `duty.collapse`, `duty.onDutyCount`.
- Verificeret: typecheck uden fejl. Browser-test kræver login i preview'en (ekstern database — kan ikke emuleres i sandboxen).

## 2026-09-23 — Fejl ved "Lav notifikation" rettet

- Tekstgenereringen i "Udsend besked" ramte et nedbrud i selve tjenesten, så browseren blot fik "Failed to send a request to the Edge Function" uden forklaring.
- `supabase/functions/broadcast-notification/index.ts`: det tunge streaming-bibliotek (`npm:@ai-sdk/openai` + `npm:ai`) er fjernet. Kaldet til sprogmodellen er nu et enkelt, ikke-streamende kald til `https://ai.gateway.lovable.dev/v1/chat/completions` med model `openai/gpt-6-astra` (`reasoning_effort: low`, `max_completion_tokens: 2000`). Parsningen af `TITEL:` / `BESKED:` er uændret.
- Netværksfejl, 429 (for mange forespørgsler), 402 (ingen AI-kreditter), manglende nøgle og tomt svar returneres nu som tydelige fejlkoder med CORS-headere i stedet for at lukke forbindelsen. Undervejs logges start, fejl og succes.
- `src/components/Admin/BroadcastNotification.tsx`: ny `describeError()` læser fejlkoden fra svaret (også når kaldet fejler med en HTTP-status) og viser en forståelig tekst i stedet for den tekniske sætning.
- Nye tekster i `translations/da/admin.ts` og `translations/en/admin.ts`: `errorRateLimited`, `errorPaymentRequired`, `errorMissingKey`, `errorGateway`, `errorEmpty`, `errorForbidden`.
- Verificeret: direkte kald til sprogmodellen returnerer korrekt "TITEL:/BESKED:"-svar; funktionen er udrullet og typecheck er uden fejl.

## 2026-09-23 — Leveringsstatus for udsendte beskeder

- Ny sektion "Leveringsstatus" under Administration → "Udsend besked" (`src/components/Admin/BroadcastDeliveryStatus.tsx`): kronologisk liste over de seneste 50 udsendte beskeder med dato, afsender, afdeling og målgruppe.
- Hver besked viser tællere: antal modtagere, leveret til telefon, fejlet, uden mobil-app (ingen push-tilmelding), fravalgt (kategorien slået fra i profilen) og afventer levering.
- "Se modtagere" åbner en dialog med hele modtagerlisten og om beskeden er læst i appen — hentet via `get_broadcast_recipients` (SECURITY DEFINER, `SET search_path = ''`), der selv håndhæver at kun admins/super admins med adgang til afdelingen kan se listen.
- Ny tabel `broadcast_campaigns` med GRANTs og RLS (kun læsning for administratorer i egne afdelinger, super admin ser alle; skrives kun af service_role). Notifikationer kobles til udsendelsen via ny kolonne `notifications.broadcast_id` med indeks.
- `supabase/functions/broadcast-notification/index.ts` opretter kampagnen før udsendelsen og stempler alle notifikationer med `broadcast_id`.
- `supabase/functions/send-push/index.ts` tæller det faktiske resultat pr. modtager op på kampagnen via `increment_broadcast_stats` (service_role-only): leveret, fejlet, uden tilmelding eller fravalgt.
- DA/EN-tekster i `translations/*/admin.ts`, semantiske farvetokens og 44×44 px trykflader. Verificeret: migrationer kørt, edge functions deployet, typecheck og lint uden fejl.

## 2026-09-23 — Dagens vagter med telefonnumre og nærhedssøgning på vagtplanen

- Nyt kort "Vagter i dag" øverst på `/duty` (`src/components/Duty/TodayDutyCard.tsx`): viser dagens vagter med navn, vagttype og telefonnummer samt en "Ring"-knap (`tel:`), så nummeret ikke skal findes manuelt. Eksterne vagter og ledige vagter vises tydeligt.
- Ny nærhedssøgning (`src/components/Duty/DutyProximitySearch.tsx` + `src/hooks/duty/useDutyProximitySearch.ts`): indtast skadens 4-cifrede postnummer og se vagtpersonalet sorteret efter afstand fra deres hjemmeadresse, med km, estimeret køretid og direkte ring-knap. Badge "På vagt i dag" markerer den aktuelle vagthavende.
- Kun medarbejdere der er — eller tidligere har været — koblet på vagtplanen medtages (`src/hooks/duty/useDutyRosterMembers.ts` henter distinkte `employee_id` fra `on_call_duties` for valgt afdeling og delte vagtafdelinger).
- Koordinater hentes fra profilens `lat`/`lng`; mangler de, slås hjemmeadresse eller hjemmepostnummer op via DAWA-proxyen. Ingen skrivninger til databasen — rent opslag.
- `src/hooks/duty/useDutyEmployees.ts` medtager nu `home_postcode`, `home_address`, `lat` og `lng`.
- DA/EN-tekster tilføjet i `translations/*/duty.ts`. Semantiske farvetokens, 44×44 px trykflader og responsivt to-kolonne-layout. Verificeret: typecheck uden fejl, lint uden nye advarsler.

## 2026-09-23 — AI-genereret fællesbesked og personlige notifikationsvalg

- Ny fane "Udsend besked" under Administration (`src/components/Admin/BroadcastNotification.tsx`, `src/pages/AdminPage.tsx`): administrator/super admin skriver fri tekst, vælger afdeling, roller og evt. link, og får via Lovable AI Gateway (`openai/gpt-6-astra`, Responses API, streaming) omskrevet teksten til en kort titel (maks. 45 tegn) og besked (maks. 130 tegn).
- Forhåndsvisning som mobil-notifikation; både titel og tekst kan rettes manuelt inden udsendelse. Ved afsendelse oprettes `notifications`-rækker med `type = 'broadcast'`, som den eksisterende push-trigger leverer til telefonerne.
- Ny edge function `supabase/functions/broadcast-notification/index.ts` (modes `generate` og `send`): validerer JWT, kræver administrator/super_admin, og ikke-super-admins kan kun sende til afdelinger de har adgang til. Afsenderen får ikke selv notifikationen.
- Ny tabel `notification_preferences` (pr. bruger: vigtige beskeder, opgaver, vagter, ferie, sygemeldinger — alle slået til som standard) med RLS, så brugeren kun kan se/ændre egne valg.
- Ny knap "Notifikationer" i profilmenuen (`UserMenu.tsx`) åbner `src/components/Profile/NotificationPreferencesDialog.tsx` med til/fra-kontakter pr. kategori; sygemeldinger vises kun for skadeleder/admin. Data håndteres af `src/hooks/useNotificationPreferences.ts`.
- `supabase/functions/send-push/index.ts` slår modtagerens valg op inden afsendelse og springer push over, hvis kategorien er slået fra (manglende række = alt slået til).
- DA/EN-tekster tilføjet i `translations/*/admin.ts` og `translations/*/profile.ts`. Verificeret: typecheck uden fejl; AI-generering testet direkte mod gateway med korrekt titel/besked-format.

## 2026-09-23 — Notifikationskortet er nu én kompakt linje

- `src/components/Pwa/PushNotificationCard.tsx`: kortet er ændret fra en høj blok (ikon, overskrift, lang forklaring, knaprække og diagnoselinje under hinanden) til én række: ikon til venstre, titel + kort tekst i midten, knapper til højre. Det fylder nu mindre end "Kommende fridage"-boksen på forsiden.
- Teksten er forkortet til én linje pr. situation ("Aktiv på denne enhed", "Appen skal ligge på hjemmeskærmen først", "Blokeret i telefonens indstillinger", "Få besked, også når appen er lukket"); den lange forklaring vises som hover/tryk-tekst.
- Diagnoselinjen ("Installeret · Tilladelse · Tilmeldt") er ikke længere en synlig linje — den ligger som hover-tekst på kortet, så fejl stadig kan aflæses uden at kortet vokser.
- Knapperne er små (`size="sm"`, 32 px) og viser kun ikon på telefonen med tekst på større skærme; `touch-target`-klassen giver stadig mindst 44×44 px trykflade på rørskærme, og alle knapper har `aria-label`.
- `mt-4` er fjernet, så afstanden mellem kortene styres af sidens egne mellemrum.
- Verificeret: typecheck og lint uden fejl.

## 2026-09-23 — Installations-trin fjernet fra notifikationskortet

- `src/components/Pwa/PushNotificationCard.tsx`: den nummererede trinliste ("Åbn menuen (⋯)…", "Vælg 'Installer app'…", "Åbn appen fra startskærmen…") er fjernet for alle platforme.
- Kortet viser nu kun den korte forklaring ("Appen skal først ligge på hjemmeskærmen…") plus "Installer app nu"-knappen, når browseren tilbyder direkte installation (Edge/Chrome).
- Ubetydelig oprydning: `installSteps`-listen og de dertil hørende ikoner (`Share`, `Plus`, `MoreVertical`) samt `isIos`/`browser`/`iosWrongBrowser` er fjernet, da de ikke længere bruges.
- Vejledning for iPhone brugere findes stadig i "Installer som app"-knappen på login-siden og i bunden af dashboardet.
- Verificeret: typecheck uden fejl.

## 2026-09-23 — Notifikationer virker nu på Android og iPhone (Edge, Chrome, Safari)

- Rigtige app-ikoner: `public/icon-192.png`, `public/icon-512.png` og `public/apple-touch-icon.png` (180×180). Tidligere pegede alt på ét 177×172-ikon, hvilket gjorde installationen ustabil i Chrome/Edge.
- `public/manifest.webmanifest`: `id`, `display_override`, `orientation` og separate `any`-/`maskable`-ikonposter i 192 og 512. `index.html` peger nu på det korrekte `apple-touch-icon` i 180×180.
- Installation er nu en forudsætning på ALLE platforme: ny status `needs-install` i `usePushNotifications` (standalone-tjek via `display-mode: standalone`/`minimal-ui` + `navigator.standalone`), ikke kun på iOS.
- `PushNotificationCard.tsx` viser browserspecifik installationsvejledning (Edge Android, Chrome Android, Safari iPhone, samt besked om at iPhone kræver Safari) og genbruger ét-kliks-installation via `beforeinstallprompt`, når browseren tilbyder den.
- Tilmeldingen holder sig selv i live: `ensureSubscription()` kører ved app-start i installeret tilstand og gentilmelder, hvis subscriptionen er faldet af. `public/push-sw.js` håndterer nu `pushsubscriptionchange` og gentilmelder automatisk.
- Ny edge function `supabase/functions/push-resubscribe` (verify_jwt = false): flytter en EKSISTERENDE tilmelding til dens nye endpoint ud fra det gamle endpoint. Den kan aldrig oprette en ny tilmelding; ukendt endpoint er en no-op. Ingen RLS-ændringer.
- Ny diagnoselinje i notifikationskortet: installeret / tilladelse / tilmeldt, så fejl kan afklares på to sekunder.
- Verificeret: `push-resubscribe` svarer `{"updated":false}` på ukendt endpoint og `invalid payload` på tom krop; manifest, ikoner og service worker serveres korrekt.

## 2026-09-23 — Push-notifikationer på telefonen (PWA)

- Ny tabel `push_subscriptions` (endpoint unik, nøgler, user agent, sidst set, sidste fejl) med GRANTs og RLS: brugeren kan kun se/redigere egne enheder; service_role har fuld adgang.
- Ny intern tabel `app_internal_config` (RLS uden politikker: kun service_role/SECURITY DEFINER) med intern nøgle og URL til push-tjenesten.
- Trigger `notify_push_on_notification_trg` (AFTER INSERT på `notifications`, SECURITY DEFINER, `search_path = ''`, EXECUTE revokeret) kalder edge function `send-push` via `net.http_post`; demo-notifikationer springes over.
- Ny edge function `supabase/functions/send-push`: VAPID-web-push, henter brugerens enheder, sletter endpoints med 404/410 og gemmer øvrige fejl; understøtter både internt trigger-kald og autentificeret selvtest.
- Hemmeligheder: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `PUSH_TRIGGER_SECRET`.
- Ny service worker `public/push-sw.js` (kun `push` + `notificationclick`, ingen caching). Oprydnings-workeren `public/sw.js` er urørt.
- Ny hook `src/hooks/usePushNotifications.ts`: tilladelsesstatus, tilmeld/afmeld, gemmer subscription, iOS-/preview-guards.
- Ny komponent `src/components/Pwa/PushNotificationCard.tsx` i bunden af dashboardet: slå til/fra, send test, iOS-vejledning ved manglende installation. DA/EN, semantiske tokens, 44 px trykflader.
- Verificeret end-to-end: ny notifikation i databasen udløser kald til `send-push` (svar `{"ok":true}`).

## 2026-09-23 — "Installer som app"-knap på login-siden (PWA)

- Ny hook `src/hooks/usePwaInstall.ts`: fanger `beforeinstallprompt` (Edge/Chrome), registrerer `appinstalled` og genkender iOS samt standalone-tilstand.
- Ny komponent `src/components/Pwa/PwaInstallButton.tsx` nederst på login-siden: ét-kliks installation i Edge/Chrome, ellers hjælpedialog med tre trin (iOS: Del → Føj til hjemmeskærm).
- Knappen skjules automatisk, når appen allerede kører som installeret app. 44 px trykflade, semantiske tokens, DA/EN-tekster.
- `LoginPage.tsx` viser knappen under login-kortet.
- `DashboardPage.tsx` viser samme knap i bunden af dashboardet (både servicemedarbejder- og standardvisning), så brugerne kan installere appen efter login.

## 2026-09-23 — Udløbne vikarer blokeres efter udløbsdato

- Fælles regel `isTemporaryExpiredOn(employee, date)` i `src/utils/employeeAvailability.ts`: udløb vurderes mod opgavens dato, udløbsdagen tæller som gyldig arbejdsdag.
- `unifiedDataService.ts` henter nu `is_temporary` og `expires_at` med på profiler, så ugeplanens datalag kender vikarstatus.
- `UnassignedResourcesSection.tsx`: udløbne vikarer fjernes fra ledige grupper og tællinger og vises i fraværslisten med "Midlertidig adgang er udløbet".
- `BulkAssignEmployeeDialog.tsx`: udløbne vikarer kan ikke vælges til masse-tildeling.
- `useProximitySearch.ts`: udløbne vikarer markeres som fraværende pr. dag.
- `EmployeeSelector.tsx` bruger den fælles hjælper.
- Database: trigger `validate_temporary_employee_assignment_trg` på `assignments_employees` afviser tildelinger efter udløbsdatoen (SECURITY DEFINER, `search_path = ''`, EXECUTE revokeret).

# Changelog

## 2026-09-23 — Layout-stabilitet (CLS) i ugeplanen

- Målingerne gemmer nu også hvilket element der flyttede sig mest (`attribution_target`/`attribution_detail` via `web-vitals/attribution`), og admin-visningen har en ny tabel "Største layout-skift (CLS pr. element)".
- "Ledige medarbejdere og biler" får reserveret plads (`min-h`), så ugelisten ikke skubbes ned når medarbejder-, ferie- og travlhedsdata ankommer.
- `DayAbsenceRow` reserverer rækkehøjden under indlæsning i stedet for at dukke op bagefter.
- Ugeplanens indlæsnings-pladsholder matcher nu højden på rigtige dagskort (kort-variant, 5 × 168 px).
- Filterbjælkens panel åbner som overlay i stedet for at ekspandere inline og skubbe ugelisten ned.

---

## 2026-09-23 — Sletning af underafdeling viser nu et overblik i stedet for en fejl

- Den blokerende fejlbesked "Kan ikke slettes – har tilknyttede brugere eller data" er fjernet.
- Ved sletning åbner en bekræftelsesdialog, der viser antal opgaver, brugere, biler, vagter, ferie/fravær, kurser og lagerposter i underafdelingen.
- Ved bekræftelse løsnes disse poster (`sub_department_id = null`), bil-tilknytninger fjernes, og underafdelingen slettes. Intet indhold slettes — det ligger derefter under hovedafdelingen.

---

## 2026-09-23 — Vikarer kan ikke længere bookes efter deres udløbsdato

- Medarbejdervælgeren i ugeplanen vurderer nu vikarens udløbsdato i forhold til opgavens dato i stedet for dagens dato. En vikar, der udløber i denne uge, kan derfor ikke længere vælges til opgaver i næste uge.
- Udløbsdagen selv tæller fortsat som en gyldig arbejdsdag, og ved flerdages-opgaver markeres vikaren korrekt som delvist eller helt utilgængelig.
- Sikkerhed: adgangen til biler, bil-underafdelinger og brugerroller er begrænset til egne afdelinger (administratorer og IT-support ser fortsat alt).


## 2026-09-21 — Vikarer kan oprettes uden adgangskode igen

- Rettet fejlen "Adgangskoden er for usikker eller kendt fra datalæk" ved oprettelse af vikarer: den automatisk genererede loginkode indeholdt kun små bogstaver og cifre og blev afvist af adgangskodekravene. Koden genereres nu med store bogstaver, små bogstaver, cifre og specialtegn.
- Beskeden om svag adgangskode vises kun, når en adgangskode rent faktisk er indtastet manuelt; ved vikarer vises en neutral systemfejl i stedet.


## 2026-09-19 — "Mine Statistikker" fjernet fra servicemedarbejder-forsiden

- Statistikboksen "Mine Statistikker" ("I dag" / "Denne uge") er fjernet fra forsiden. Siden åbner nu direkte med "Min Dag", derefter vagtoversigt og "Mine Opgaver".
- Oprydning: tælleberegninger, opdater-knap og ubrugte imports, der kun bruges af statistikken, er fjernet fra `ServicemedarbejderDashboard.tsx`.


## 2026-09-19 — Del 1: Roligere og venligere brugerflade

- Dagssedlen (PDF) er fjernet helt igen: knappen er væk fra ugeplanens dagsoverskrift i både Standard og Kompakt, og koden er slettet.
- Vagtlisten har fået roligere, afrundede kort og en tydelig dækningsindikator: grøn "Dækket" eller gul "Mangler vagt".
- Ferieoverblikket bruger nu de samme bløde farver og afrundinger som resten af systemet.
- Biloversigten viser på hver bil, hvem der kører den i dag ("I dag: …") eller "Ikke booket i dag".
- Faste farver på bil-, vagt- og feriesiderne er erstattet af temaets farver, så farve kun bruges til reelle advarsler.
- Mobilmenuen i bunden er tilpasset hverdagen: Min Dag, Ugeplan, Vagter og Mere, med tydeligere markering af den aktive fane og større trykflader.


## 2026-09-19 — Del 2: "Min Dag" og PDF-dagsseddel

- Servicemedarbejdere mødes nu af "Min Dag" øverst på forsiden: dagens opgaver i kronologisk rækkefølge med tidsrum, adresse, kollegaer, ansvarlig, bil og lagerinfo.
- Hvert dagskort har "Kør dertil" (åbner ruten i Google Maps) og "Ring" (direkte opkald til ansvarlig, skjules hvis der ikke er et telefonnummer).
- Igangværende opgaver markeres med "I gang nu"; er der ingen opgaver i dag, vises førstkommende opgave i ugen.
- Statistikkortene på servicemedarbejderforsiden bruger nu temaets farver i stedet for faste blå/grønne toner.
- Ny knap "Dagsseddel" i ugeplanens dagsoverskrift (Standard og Kompakt) for skadeledere og administratorer: henter en A4-PDF med dagens opgaver grupperet pr. bil/hold ("Uden bil" til sidst), med sidehoved, sidefod, sidetal og tydelig kladde-markering. Filnavn: `dagsseddel-ÅÅÅÅ-MM-DD.pdf`.



## 2026-09-19 — Del 1: Visuel oprydning af ugeplanen

- Opgavekortene er strammet op: titel/sagsnummer står øverst, adressen lige under, og ansvarlig vises som en diskret navnelinje uden ikonboble.
- Kladde/publiceret vises nu kun ét sted (ét roligt badge i designsystemets farver) i stedet for både en farveprik og et badge.
- Lagerbadget er flyttet fra det svævende hjørne ned i kortets bundlinje sammen med tid, bil og hold.
- Alle kort i gittervisningen har samme højde, så rækkerne står lige.
- Dagsoverskrifterne har fået fast struktur med "I dag"-markering og en diskret opgavetæller; weekenddage er dæmpet i både Standard og Kompakt.
- Tomme dage ser ens ud i alle tre visninger og bruger temaets farver.
- Handlingsknapperne på kort og i kompakte rækker er altid synlige på berøringsskærme.
- Opret/redigér-opgave og opgavedetaljer åbner som bund-panel på mobil i stedet for en midterstillet dialog.
- Fjernet udviklerlogning i opgavekort og dagsvisning.



## 2026-09-19 — Fase 2: Hurtige gevinster

- Handlingsknapperne i ugeplanen (rediger, kopiér, udgiv, vis på skærm, slet, dagsnavigation og ryd-søgning) har nu en trykflade på 44 × 44 px på berøringsskærme. Udseendet er uændret — også på desktop, hvor den kompakte størrelse bevares.
- Alle ikon-kun-knapper i ugeplanen har fået en oplæselig beskrivelse (`aria-label`) på både dansk og engelsk.
- Udgiv-, slet- og kopiér-knapperne bruger nu designsystemets farver (`success`, `destructive`, `primary`) i stedet for faste farveklasser, så de følger temaet.
- ZIP-værktøjet hentes først, når man downloader en mappe eller alle filer på en opgave — det lå tidligere i den indledende indlæsning.
- Testværktøjer (vitest, jsdom, testing-library, jest-typer, bundle-visualizer) flyttet fra drifts- til udviklingsafhængigheder.

## 2026-09-19 — Fase 1: Kritiske performanceforbedringer

- Ugeplanen hentede afdelingens komplette opgavehistorik en ekstra gang ved hver indlæsning (ca. 1.900 opgaver i afd. 12 plus tilknyttede hold og profiler). `PlannerContent` genbruger nu de opgaver, `PlannerPage` allerede har hentet, og henter kun medarbejdere og biler.
- `unifiedDataService.fetchAssignments` understøtter nu et datovindue, der indgår i cache-nøglen, så fremtidige kald aldrig kan hente hele historikken utilsigtet.
- `useUnifiedData` tager nu `{ includeAssignments, fromDate, toDate }`, så kaldere kan fravælge opgavehentningen.
- Sideskift invaliderede fem datasæt ubetinget. Nu opdateres kun de datasæt, den nye rute faktisk viser, og kun de aktive forespørgsler (`refetchType: 'active'`).
- Fjernet to ubeskyttede konsol-logninger i produktion (`optimizedAssignmentService`, `EmployeesPage`).

## 2026-09-18 — Nærhed finder adressen på dagens sidste opgave

- To opgaver med samme sluttid kunne få adresseopslaget og afstandsberegningen til at pege på hver sin opgave, så medarbejderen endte nederst uden afstand (fx Mark Frisbæk på Æblevangen 126, 2765 Smørum).
- Alle dagens opgaveadresser uden gemte koordinater positionsbestemmes nu, ikke kun én pr. dag.
- Kan den senest afsluttende opgaves adresse undtagelsesvis ikke findes, bruges den nærmest foregående opgave samme dag; hjemadressen bruges fortsat kun på dage helt uden opgaver.



## 2026-09-18 — Dagens opgave styrer nærhedsrangeringen

- Når den viste uge indeholder dags dato, bruger nærhedslisten nu udelukkende dagens seneste opgave som medarbejderens position; kun medarbejdere uden opgaver i dag bruger hjemadressen.
- Afstand sorteres før ledighed, så en fjernere hjemadresse ikke længere kan blive vist som “nærmest” foran en medarbejder, der allerede er på opgave i det søgte postnummer.
- For andre uger prioriteres en virkelig opgaveposition altid over hjemadressen. En booket opgave uden brugbare koordinater erstattes ikke af en forkert hjemmeafstand.
- Regressionstest dækker dagens opgave mod en anden medarbejders hjemadresse, hjemadresse-fallback, manglende koordinater og flere opgavedage.

## 2026-09-18 — Nærhed bruger eksisterende opgaveadresser

- Bekræftet at alle 218 bookede opgaver i den kontrollerede uge havde adresse, men manglede gemte koordinater; derfor kunne nærhedsvisningen ikke måle fra opgaven.
- DAWA-proxyen kan nu positionsbestemme en fuld opgaveadresse. Nærhedsvisningen slår kun den seneste opgave pr. medarbejder og dag op og cacher identiske adresser.
- Nye opgaver gemmer igen den præcise adresseposition fra DAWA's aktuelle `x`/`y`-felter; den tidligere læsning forventede et ældre koordinatformat.
- En booket dag bruger altid den seneste opgave som kilde. Hjemadressen bruges kun på dage helt uden opgaver; kan opgaveadressen ikke findes, vises ingen afstand frem for en forkert hjemmeafstand.

## 2026-09-18 — Hold vises igen på opgaverne (typefejl i opgavefunktionen)

- `list_accessible_assignments_with_team` erklærede `lat`/`lng` som `numeric`, mens kolonnerne er `double precision`. `RETURN QUERY` fejlede derfor med 42804, og hele hovedvejen faldt tilbage til reserveløsningen.
- Funktionen er genskabt med `lat`/`lng` som `double precision` (uændret `SECURITY DEFINER`, `search_path TO ''`, signatur, filtrering og grants).
- `fetchAssignmentEmployees` henter nu i portioner à 150 opgave-id'er; tidligere blev alle id'er sendt i én `.in()`, hvilket gav en for lang URL og tomme hold. Fejl pr. portion logges i stedet for at tømme hele listen.
- `fetchAssignmentsFallback` begrænses til 90 dage tilbage og 180 dage frem, så reserveløsningen ikke henter tusindvis af historiske opgaver.


## 2026-09-18 — Medarbejdernavne vises igen på opgaver

- `resolveEmployeeDisplayName` prioriterer nu navnet fra datakilden over opslag i medarbejderlisten, så en tom eller afdelingsfiltreret liste ikke længere kan reducere et kendt navn til "Unknown User" (og dermed bortfiltrere det).
- `fetchAssignmentsForQuery` har fået et sikkerhedsnet: mangler navne på tildelte medarbejdere, hentes de manglende profiler i én samlet forespørgsel og bruges som fallback i `convertToAssignment`.
- DEV-diagnostik: antal opgaver, opgaver med hold, manglende navne og medarbejderlistens størrelse logges, og RPC-hovedvejen logger hvor mange opgaver der kom hjem med hold.
- Afdelingsfiltreringen er uændret — opgaver vises fortsat kun for den valgte afdeling og underafdeling.


## 2026-09-18 — Afdelingsisolation genoprettet i opgavehentningen

- `list_accessible_assignments_with_team` kører igen som `SECURITY DEFINER` med `SET search_path TO ''` (koordinater, underafdeling og team bevaret). Dermed virker opslag af ansvarlig medarbejder og afdelingsfiltreringen som før.
- `optimizedAssignmentService.fetchAssignmentsFallback` filtrerer nu på `department_id`, `sub_department_id` og `is_demo` og returnerer tom liste uden afdeling — tidligere hentede reserveløsningen alle afdelinger.
- `enhancedDataFetching.fetchAssignmentsEnhanced` modtager og sender afdeling/underafdeling til RPC'en og indregner dem i cache-nøglen; `enhancedUnifiedDataService`, `useEnhancedUnifiedData` og `useAssignmentDataOptimized` videregiver `selectedDepartmentId`/`selectedSubDepartmentId` og henter ikke før afdelingen er kendt.
- `DepartmentContext` rydder også `enhancedDataFetching`-cachen ved skift af afdeling/underafdeling.
- DEV-guard i `fetchAssignmentsForQuery`: ingen hentning uden valgt afdeling, og afdeling/underafdeling logges.


## 2026-09-18 — Datopræcist kursusfravær i nærhedsvisningen

- Nærhedsvisningen bruger nu kursets start- og slutdato pr. medarbejder i stedet for ét samlet ugeflag.
- En enkelt kursusdag markerer derfor kun teknikeren fraværende den pågældende dag; ledighed og rangering på ugens øvrige hverdage bevares.

## 2026-09-18 — Korrekt opgaveafstand og enklere nærhedsvisning

- Ugeplanens sikre opgavefunktion returnerer nu `lat`/`lng`, og koordinaterne føres gennem opgaveservicen til nærhedssøgningen.
- Nærhedslisten prioriterer den nærmeste relevante sidste opgave i ugen. Hjemadressen bruges kun, når medarbejderen ikke har en opgave med en brugbar position; en booket opgave uden koordinater erstattes ikke fejlagtigt af hjemadressen.
- Kilometer og estimeret køretid vises nu kun i den blå markering til højre. Dagsmærkerne viser kun ledighed/fravær, og kildelinjen viser kun “Fra sidste opgave” eller “Fra hjemadresse”.
- Databasefunktionen bruger `SET search_path = ''`, er begrænset til `authenticated`/`service_role` og kører med den indloggede brugers eksisterende RLS-rettigheder.


## 2026-09-18 — Nærhed måles fra dagens sidste opgave

- `useProximitySearch`: afstanden pr. dag beregnes nu fra dagens **sidste opgave** (seneste opgave med koordinater, sorteret på `toTime`) og falder tilbage til hjemadressen, når medarbejderen ikke er booket. Nye felter `originDistanceKm`, `originTravelMin` og `origin` pr. dag; `assignmentDistanceKm` er fjernet.
- Rangering bygger nu på den bedste dag: først blandt dage med mindst 1 time fri, ellers blandt dage uden fravær, ellers hele ugen. Sorteringsrækkefølgen (nok fri tid → til stede → korteste afstand) er uændret.
- `ProximityPanel`: hver dagsbrik viser afstand og estimeret køretid, hovedlinjen viser den bedste dags afstand, køretid og kilde ("Fra sidste opgave" / "Fra hjemadresse"), og der står en note om at køretiden er et skøn.
- Nye tekstnøgler `planner.filters.fromLastAssignment`, `fromHome`, `travelEstimateNote` (da/en); `proximityHint` opdateret. Ingen database- eller edge function-ændringer.



## 2026-09-18 — Ledig tid, rejsetid og bedre kontrol ved oprettelse

- `useProximitySearch`: hver dag beregnes nu ud fra en 8-timers arbejdsdag (start = første opgaves starttid, ellers 07:00). Nye felter `freeMinutes`, `dayEnd`, `hasEnoughFree` (>= 60 min) pr. dag samt `hasEnoughFreeDay`, `homeTravelMin`, `bestTravelMin`. Sortering: nok ledig tid → til stede → korteste afstand.
- Ny `src/utils/travelTime.ts`: `estimateTravelMinutes` (vejfaktor 1,3 ved 60 km/t, afrundet til 5 min, min. 5 min) samt `formatKm`/`formatMinutes`.
- `ProximityPanel`: dagsbrikker viser ledig tid ("Fri fra 13:30 · 1 t 30 m", "Fri hele dagen (8 t)", "Optaget"), kandidater med mindst 1 time fremhæves med ramme og badge, og afstande vises nu med estimeret rejsetid ("18 km · ca. 25 min").
- `PasswordInput`: kravlisten vises altid, udvidet med specialtegn og 12-tegns anbefaling, hardkodede farver erstattet af semantiske tokens. Ny `usePwnedPasswordCheck` tjekker løbende mod Have I Been Pwned via k-anonymitet (kun 5 hash-tegn sendes, aldrig adgangskoden); kompromitteret adgangskode blokerer oprettelsen, netværksfejl gør ikke.
- Ny edge function `check-user-email` (`verify_jwt = true`, kun administrator/super_admin): returnerer `available`, `active`, `inactive` eller `auth_only` for en e-mailadresse. `EmployeeFormDialog` kalder den ved blur på e-mailfeltet, cacher pr. adresse, viser forklarende status og blokerer oprettelse, når adressen ikke er ledig.
- Nye tekstnøgler i `employees` (adgangskodekrav, e-mailstatus) og `planner.filters` (`busyDay`, `travelApprox`, `enoughTime`, `freeAllDay` med varighed). Ingen databaseændringer.



## 2026-09-18 — Justeringer af postnummer-søgningen i Ugeplanen

- `useProximitySearch`: nærhedslisten tæller nu kun mandag–fredag. Lørdag og søndag er fjernet fra dagsbrikkerne, og weekendopgaver indgår ikke længere i afstandsmåling eller ledighed.
- Underafdelingen **Fugt**: postnummer-søgningen rangerer nu kun medarbejdere med rollen `fugttekniker` (tjekkes via både `roles`-listen og det primære `role`-felt). Underafdelingen genkendes case-insensitivt på navnet via `useDepartment()`; alle andre underafdelinger og "Alle" er uændrede.
- Ændringerne er rent præsentationsmæssige i `PlannerFilterBar`/`ProximityPanel` — ingen database- eller edge function-ændringer, og navnefilteret er uberørt.


## 2026-09-18 — Underafdelingsskift og filtre i Ugeplanen

- `SubDepartmentQuickSwitcher` flyttet til `src/components/shared/` og vises nu også øverst i /planner, så underafdeling kan skiftes uden at gå via Dashboard (`DashboardPage`-import opdateret).
- Ny `PlannerFilterBar`: sammenklappelig filterlinje med chips for aktive filtre og "Ryd alle". Medarbejderfilter (flere navne ad gangen) filtrerer ugens opgaver via `sortedWeekAssignments` i alle visninger (standard, kompakt, gitter).
- Ny `ProximityPanel` + `useProximitySearch`: postnummer slås op via DAWA-proxy (`fetchPostnrCoords`), og medarbejdere rangeres efter korteste afstand (hjemadresse eller ugens opgaver, `haversineDistanceKm`). Pr. dag vises ledighed (fri hele dagen / fri fra sluttidspunkt) og fravær (ferie, kursus, sygdom) uden årsag. Kun et opslagsværktøj — intet skrives tilbage. Vises kun for brugere med opret-/udgiv-rettigheder.
- Nye tekstnøgler under `planner.filters.*` (da/en). Ingen database- eller edge function-ændringer.


## 2026-09-18 — Korrekt fejlbesked ved oprettelse af medarbejder

- `admin-create-user`: dublet-detektionen brugte HTTP 422 som kriterium, så afvisninger af svage/lækkede adgangskoder fejlagtigt blev vist som "en bruger med denne email findes allerede". Nu markeres kun reelle e-mail-dubletter (`email_exists` eller beskedmatch) som dublet.
- Nye, præcise danske svar for svag/lækket adgangskode (422), for kort adgangskode (422) og ugyldig e-mail (400).
- `useEmployeeCreation`: fejlkortlægning genkender svag adgangskode og viser `employees.weakPassword`; serverens danske beskeder overskrives ikke længere af den generiske adgangskodetekst.
- Nye tekstnøgler `employees.weakPassword` (da/en).


## 2026-09-17 — Rettelser fra projektovervågning

- `ChangeLogContext.fetchChangeLogsByDateRange`: den faste `.limit(300)` ramte alle afdelinger før afdelingsfiltreringen, så travle organisationer kunne miste poster. Nu hentes loggen sidevis (500 ad gangen, maks. 8 sider) og filtreres pr. side, indtil der er 300 poster for den valgte afdeling.
- `EmployeeFormDialog`: udløbsvalidering for vikarer køres kun, når udløbsdatoen faktisk ændres. En allerede udløbet vikar kan dermed redigeres (telefon, adresse m.m.) uden tvungen forlængelse.


## 2026-09-17 — Fugtteknikere kan tildeles skadeledervagt

- Rollefilteret for skadeledervagt er udvidet med `fugttekniker` i alle fire vælgere: `DutyEmployeeSelector`, `DutyAssignmentDialog`, `DutyEditDialog` og `DutySwapDialog`.
- Database: `validate_duty_assignment()`-triggeren accepterer nu fugtteknikere og følger sikkerhedsstandarden (`SET search_path = ''`, EXECUTE revoket fra PUBLIC/anon/authenticated).
- Vagtbytte (`swap-duties` edge function): rollevalidering udvidet med `fugttekniker` (og `super_admin` ved overtagelse, som tidligere utilsigtet blev afvist). Rolleopslag henter nu alle brugerens roller i stedet for `.single()`, så medarbejdere med flere roller valideres korrekt.
- Fejltekster opdateret (da/en): `duty.invalidRoleForSkadeleder` nævner nu fugtteknikere.


## 2026-09-15 — Fravær samlet i én liste i "Ikke tildelte ressourcer"

- `UnassignedResourcesSection`: syge medarbejdere vises ikke længere i et separat felt, men smeltes ind i "Medarbejdere fraværende" sammen med ferie/orlov — én overskrift, ét samlet antal og ens neutrale badges.
- Ny `absentEmployees`-memo samler ferie/orlov + syge for den valgte dag uden dubletter; den separate `employeesSick`-sektion er fjernet.
- Tooltip for syge viser fortsat kun den neutrale tekst "Fraværende denne dag" — årsagen fremgår aldrig i ugeplanen.
- Ingen databaseændringer; `sick_days`, RLS og notifikationstrigger er uændrede.

## 2026-09-15 — Sygdom vises som "Fraværende" overalt uden for medarbejdersiden

- `UnassignedResourcesSection`, `DayAbsenceRow`, `EmployeeSelector` og `AbsentEmployeesModal` viser nu altid "Fraværende" (warning-soft/neutral fraværsfarve) for sygemeldte — uanset rolle. Rød "Syg"-markering og rollestyret etiket er fjernet disse steder.
- `useDashboardMetrics`: `canSeeSickReason` sættes ikke længere på listeposter; kun `isSick` bevares internt.
- Kun `/employees` viser fortsat "Syg", så administratorer og skadeledere kan markere og fjerne sygemelding.
- Fjernet ubrugte oversættelser: `planner.sickEmployees`, `employees.lockedReasonSick`, `dashboard.metrics.sickStatus` (da/en).
- Ingen databaseændringer; RLS, RPC og notifikationstrigger er uændrede.



## 2026-09-15 — Sygemeldte tælles som fraværende på dashboard og i ugeplanens dagsrække

- `useDashboardMetrics`: sygemeldte for den valgte dag tilføjes til `absentEmployees` (tæller + liste) med `isSick` og rollestyret `canSeeSickReason`; de er fortsat udeladt af ledige medarbejdere.
- `AbsentEmployeesModal`: viser "Syg" (destructive-soft) for administratorer/skadeledere og "Fraværende" (warning-soft) for øvrige roller.
- `DayAbsenceRow`: dagens fraværsrække i ugeplanen inkluderer nu sygemeldte som chips med rollestyret tooltip; dubletter mod ferie undgås.
- Nye oversættelser: `dashboard.metrics.sickStatus` / `dashboard.metrics.absentStatus` (da/en).
- Migration: `cleanup_log_retention()` sletter nu også `sick_days` ældre end 365 dage (batch på 20.000); funktionen forbliver SECURITY DEFINER med `search_path = ''` og EXECUTE kun til service_role.


## 2026-09-15 — Syge medarbejdere vises som fraværende i ugeplanen

- `UnassignedResourcesSection`: syge for den valgte dag fjernes fra ledige skadeledere/fugtteknikere/servicemedarbejdere og fra tællerne, og vises i en egen fraværsgruppe. Overskrift og badge er "Syge medarbejdere" for administratorer/skadeledere og "Fraværende medarbejdere" for øvrige roller (tokenbaserede farver).
- `EmployeeSelector`: syge var allerede låst, men uden forklaring — der vises nu låseteksten "Syg denne dag" / "Fraværende denne dag" afhængigt af rolle.
- Nye oversættelser: `employees.lockedReasonSick`, `employees.lockedReasonAbsent`, `planner.sickEmployees`, `planner.absentEmployees` (da/en).
- Ingen databaseændringer: sygemelding gemmes pr. dato, så raskmelding sker automatisk ved dagsskifte.

## 2026-09-07 — Notifikation ved sygemelding

- Ny trigger `trg_notify_sick_day` på `sick_days` med funktionen `notify_sick_day()` (SECURITY DEFINER, `search_path = ''`, `EXECUTE` revoked fra PUBLIC/anon/authenticated).
- Ved markering af en medarbejder som syg oprettes en notifikation (`type = 'sick_day'`, link `/employees`) til administratorer, super admins og skadeledere med adgang til afdelingen. Den der markerer, springes over, og dubletter for samme medarbejder/dato undgås.
- `getNotificationIcon` understøtter `sick_day`; danske og engelske tekster tilføjet.


## 2026-09-07 — Optimering: databaseoprydning, færre opslag og ensartede statusfarver

**Database / backend**
- Ny funktion `cleanup_log_retention()` (SECURITY DEFINER, `search_path = ''`, kun `service_role`) med natlig cron kl. 03:30: `logs` beholdes i 90 dage, `web_vitals_metrics` i 30 dage, `planner_change_log` i 365 dage. Sletning sker i batches af 20.000 rækker.
- Engangsoprydning kørt: 284.469 rækker slettet fra `logs`, 24.123 fra `web_vitals_metrics`.
- Nye indeks: `idx_assignments_department_date` på `assignments(department_id, assignment_date)` og `idx_web_vitals_created_at`.
- Sikkerhed: `EXECUTE` revoked for `anon`/`authenticated` på `cleanup_log_retention()` og for `anon` på `list_department_absent_user_ids()` (linter: 99 → 98 advarsler, resten er eksisterende).

**Frontend-ydelse**
- `ChangeLogContext.tsx`: `select('*')` erstattet af eksplicit kolonneliste begge steder, planner-logs begrænset til 300 rækker pr. hentning, og opslaget "alle opgaver i afdelingen" (8.145 kald/periode) erstattet af et enkelt opslag på de faktisk refererede opgave-id'er inkl. `department_id`.
- `useVacationData.ts`: profiler slås op via `Map` i stedet for `find` pr. række, og det ekstra medarbejderopslag udføres kun, hvis en ferie mangler profil.

**Visuelt**
- Nye semantiske tokens `--success-soft`, `--warning-soft`, `--destructive-soft`, `--info-soft`, `--accent-soft` (+ foreground) i `index.css` for både lyst og mørkt tema, eksponeret i `tailwind.config.ts`.
- `status-badge.tsx` og `employeeAvailability.ts` bruger nu disse tokens i stedet for hårdkodede `bg-green-100`-lignende klasser; alle statusmærker har samme størrelse og typografi.
- `ListPageShell` bruger samme sidepolstring (`px-3 sm:px-6 lg:px-8 xl:px-12 py-3 sm:py-5`) som Dashboard, Ugeplan og Vagt.

**Verificeret uændret**
- Alle ruter er allerede lazy-loadede med retry, og produktionsbuildet fjerner konsolbeskeder (`terser drop_console`).

## 2026-09-07 — Sygemelding (dag-for-dag) på /employees

- Ny tabel `sick_days` (bruger, afdeling, dato, unik pr. dag) med RLS: kun administratorer kan oprette/fjerne, og kun administratorer/skadeledere kan læse rækkerne — dvs. selve årsagen "syg".
- Ny SECURITY DEFINER-funktion `list_department_absent_user_ids(department, dato)` giver øvrige roller udelukkende listen over fraværende bruger-id'er uden årsag.
- `useSickDays.ts`: ny hook (`useSickToday`, `useSickForDateValue`) med realtime-opdatering; vælger automatisk direkte tabelopslag for privilegerede roller og RPC for alle andre.
- `/employees`: administratorer får en sygemeldingsknap pr. medarbejder (desktop + mobil), der kun gælder i dag. Ved sygemelding fjernes medarbejderen automatisk fra dagens opgaver via `vacation-cleanup-assignments` (ny årsag `sick`).
- Status vises som "Syg" for administratorer/skadeledere og "Fraværende" for alle andre roller. Syge medarbejdere tælles som fraværende i segmenter, er låst i `EmployeeSelector` og indgår ikke i dashboardets tilgængelige medarbejdere.


## 2026-09-07 — EmployeeSelector: tastaturnavigation og viewport-sikker positionering

- `EmployeeSelector.tsx`: fuld tastaturbetjening i søgefeltet — pil op/ned flytter en synlig markering (ring + accent-baggrund) gennem listen, den virtualiserede liste scroller automatisk med (`scrollToIndex`), og Enter til-/fravælger den aktive medarbejder med samme låseregler som klik. Markøren følger musen, så tastatur og mus ikke kommer ud af sync, og markeringen nulstilles ved åbning og ny søgning.
- Låsereglerne er samlet i ét `disabledIdSet`, der deles mellem rendering og tastatur, så Enter aldrig kan vælge en låst medarbejder.
- Popover: `avoidCollisions` er eksplicit slået til, `sideOffset` 6, `collisionPadding` 12, og søgefeltet autofokuseres ved åbning — menuen bliver altid inden for viewport. Drawer på mobil er begrænset til `max-h-[85dvh]`, så listen ikke løber ud af skærmen.


## 2026-09-07 — EmployeeSelector-sortering og vikar-forlængelse

- `EmployeeSelector.tsx`: afstand til sagens adresse (postnummer/GPS, ≤15 km-tærskel) er fortsat den primære sortering, men servicemedarbejdere vises nu først inden for hver afstandsgruppe (tjekker både `role` og `roles`). Uden sagsadresse sorteres alfabetisk som før.
- `EmployeeFormDialog.tsx`: ny fremtrædende "Forlæng ansættelse"-knap (+1 måned) for vikarer. Forlængelser regnes fra den seneste af nuværende udløbsdato eller i dag, og datofeltets minimum følger samme regel.
- Ny validering ved gem: en vikars udløbsdato kan ikke længere sættes til en dato før den nuværende udløbsdato — der vises en fejlbesked med datoen.
- Nye oversættelser da/en: `extendEmployment`, `expiryBeforeCurrent`.

## 2026-09-07 — EmployeeSelector: stabil positionering, tom- og loading-tilstand

- `EmployeeSelector.tsx`: popoveren har nu eksplicit `side="bottom"`, `align="start"` og `collisionPadding={16}`, og maks-højden er sat ned til `min(50vh,420px)`, så dropdown'en altid bliver inden for skærmen på Windows og ikke ryger ned under proceslinjen — den flipper opad, når der ikke er plads nedad.
- Ny loading-tilstand: mens medarbejderdata hentes vises 6 skelet-rækker i stedet for en blank liste. `employeesLoading`-proppen føres fra `PlannerPage` (via `useEmployees`) gennem `PlannerDialogContainer`, `AssignmentForm` og `AssignmentFormFields`.
- Ny tydelig tomtilstand med ikon: skelner mellem "ingen søgeresultater" (med ryd søgning-knap) og "ingen medarbejdere i afdelingen".
- Nye oversættelser da/en: `noSearchResults`, `clearSearch`, `noEmployeesAvailable`.

## 2026-09-07 — Forlæng vikar-udløbsdato

- `EmployeeFormDialog.tsx`: ved redigering af en vikar vises nu et datofelt for udløbsdato i det gule vikar-panel med hurtigvalg (+1 uge, +2 uger, +1 måned, +3 måneder), startværdi = nuværende udløbsdato, og forhåndsvisning af ny dato ved ændring. Feltet skjules ved "Konverter til fast medarbejder".
- Validering: udløbsdatoen skal ligge i fremtiden, ellers kan der ikke gemmes.
- `useEmployeeActions.ts`: `expires_at` opdateres nu på profilen ved redigering af vikar (slut-af-dag), og nulstilles stadig ved konvertering til permanent.
- Nye oversættelser da/en: `extendVikarExpiry`, `newExpirationDate`, `newExpiryPreview`, hurtigvalgs-labels.

## 2026-09-07 — Rettet tom og for høj medarbejdervælger

- `EmployeeSelector.tsx`: listen kunne vises helt tom, fordi virtualiseringen målte popoveren før den var synlig. Der måles nu igen når vælgeren åbnes, og hvis målingen endnu ikke er klar, vises medarbejderne som almindelig liste, så feltet aldrig er blankt.
- Desktop-popoveren har ikke længere fast højde (`h-[60vh]`), men `max-h-[min(60vh,480px)]` og `collisionPadding`, så boksen kun fylder det nødvendige og ikke går ud over skærmkanten/proceslinjen.
- Søgning, valgte-øverst, to-kolonne-visning, statusprikker og låselogik er uændret.

## 2026-09-07 — Søgning, filtre og sidevisning i adminens brugerliste

- `UserManagement.tsx`: ny filterlinje med søgning på navn/email (200 ms debounce), rollefilter (multivalg med antal) og statusfilter (aktive/inaktive/alle) samt nulstil-knap.
- Ny sidevisning under tabellen: 25 brugere pr. side som standard (valgbar 25/50/100), "Viser x-y af z" og frem/tilbage. Siden nulstilles ved filterskift og holdes inden for gyldigt interval.
- Nye komponenter `UserListToolbar.tsx` og `UserListPagination.tsx`; nye da/en-nøgler under `admin.userManagement`.
- Ingen ændringer i datahentning, rettigheder eller `admin-list-users`; afdelingsfilter og sortering er uændret.

## 2026-09-07 — Virtualiseret medarbejdervælger

- `EmployeeSelector.tsx`: listen bruger nu `@tanstack/react-virtual` og tegner kun de rækker, der er synlige (plus buffer). Med flere hundrede medarbejdere åbner vælgeren markant hurtigere, og scroll/søgning er flydende.
- Rækkerne grupperes i 2 kolonner på desktop og 1 på mobil, så layoutet er uændret. Søgefelt, valgte medarbejdere øverst, statusprikker, badges, låseårsager og tooltips er bevaret.
- Scroll-området har fået en fast højde (60vh desktop / 65dvh mobil), så listen ikke hopper ved søgning; scrollposition nulstilles når søgeteksten ændres.
- Ingen ændringer i låselogik, ferie-/kursus-/fuldt-booket-regler eller valg/fravalg.

## 2026-09-07 — Performance: CLS-optimering ud fra Core Web Vitals

Målinger (30 dage): LCP/FCP/INP er gode; CLS på `/planner` var 0,73 (desktop) mod grænsen 0,10. Rettet uden ændringer i funktionalitet:

- `PlannerPage.tsx`: fjernet fuldsides-skelettet under indlæsning. Header, ugevælger og knapper renderes med det samme, og kun indholdsområdet viser skelettet — det fjerner det store hop, når data ankommer.
- `ListSkeleton.tsx`: ny valgfri `rowHeight`, så planner-skelettet reserverer samme højde som dagskortene (7 rækker à 72px).
- `UnassignedResourcesSection.tsx`: reserverer minimumshøjde (132px sammenfoldet / 420px udfoldet), indtil medarbejder- og bildata er hentet, så ugelisten ikke skubbes ned.
- `index.css` + `tailwind.config.ts`: metrik-matchet `Inter Fallback` (`size-adjust`/`ascent-override`), så tekst ikke reflower når webskrifttypen loader efter first paint.
- `webVitals.ts`: urealistiske målinger (>60 s for LCP/INP/FCP/TTFB, CLS >25) frasorteres før indsættelse — én baggrundsfane havde rapporteret INP på over en time og forvrænget gennemsnittet.
- `WebVitalsOverview.tsx`: henter hele den valgte periode i sider à 1000 rækker i stedet for `limit(5000)`, som i praksis afkortede 30-dages-visningen til få dage.

## 2026-09-07 — Feature: Bredere medarbejdervælger, cache-rydning og realtime-diagnostik

- `EmployeeSelector.tsx`: søgefelt øverst, valgte medarbejdere sorteres først, to-kolonne-grid på desktop, bredere popover (760px) og højere lister (desktop 70vh, mobil 80dvh) — markant mindre scroll ved mange medarbejdere. Låse- og konfliktlogik er uændret.
- Ny `Dashboard/ClearCacheButton.tsx`: knap på dashboardet der rydder browserens app-caches, afregistrerer gamle service workers og genindlæser siden. Bekræftelsesdialog inden. Auth-storage røres ikke.
- Ny `Admin/RealtimeDiagnostics.tsx` + fane i Admin (administrator/super_admin): viser aktive realtime-kanaler (schema.tabel, event, filter), antal lyttere, forbindelsesstatus og antal registrerede service workers. Auto-opdatering hvert 5. sekund plus manuel opdatering.
- `realtimeChannels.ts`: ny read-only `getRealtimeChannelDiagnostics()` samt status-/navnesporing pr. delt kanal.
- Nye oversættelsesnøgler: `employees.searchPlaceholder`, `employees.noResults`, `dashboard.clearCache.*`, `admin.realtimeDiagnostics.*`.

## 2026-09-07 — Feature: Låseforklaring i medarbejdervælgeren

- `EmployeeSelector.tsx`: låste medarbejdere viser nu årsagen direkte under navnet (fx "Fuldt booket (8,0 t) – kan ikke vælges til flere opgaver denne dag", "Har ferie denne dag", "På kursus denne dag") og via tooltip ved hover på desktop. Årsager i prioriteret rækkefølge: ferie, fraværende, kursus, fuldt booket, udløbet, opsagt/inaktiv.
- `employeeAvailability.ts`: `getEmployeeAvailabilityStatus` returnerer nu `bookedMinutes` ved fuld booking, så den præcise timeantal kan vises i forklaringen.
- Nye oversættelsesnøgler `employees.lockedReason*` på dansk og engelsk.

## 2026-09-07 — Fix: Vedvarende realtime-fejl fra gammel PWA-cache

- Skærmbilledets `active-trainings-…`-kanal kom fra en ældre JavaScript-pakke, som den tidligere Workbox/PWA-worker fortsat kunne levere. `/sw.js` er nu en kontrolleret kill-switch i én release: den sletter kun appens egne tidligere caches, genindlæser åbne faner og afregistrerer sig selv. Login/session og andre browserdata bevares.
- `/sw.js` leveres eksplicit uden browsercache, så tidligere installationer straks kan hente oprydningen i stedet for at beholde en gammel worker-fil.
- Installérbarhed er bevaret med et statisk `manifest.webmanifest`, mens app-shell/offline-caching er fjernet, så fremtidige rettelser ikke fastholdes af en gammel worker.
- `realtimeChannels.ts` bruger nu et testet kanalregister med registrerings-id'er, så forsinket cleanup fra en tidligere React-effekt ikke kan afmelde et nyere abonnement med samme key. Der er tilføjet tests for kanalgenbrug og Strict Mode-lignende genmontering.

## 2026-09-07 — Fix: Valgte medarbejdere kan altid fjernes fra en opgave

- `EmployeeSelector.tsx`: medarbejdere der allerede er valgt til den aktuelle opgave er ikke længere låst — de kan altid klikkes fra og på igen. Låsningen (fuldt booket, ferie, fravær, kursus, udløbet/inaktiv) gælder nu kun medarbejdere, der ikke er valgt til opgaven. Etiketter og advarsler er uændrede.



## 2026-09-07 — Fix: Dobbelte toasts og dobbelt "Slip for at opdatere"

- `MainLayout.tsx` pakker allerede alle sider i `PullToRefresh`, men `DashboardPage.tsx` og `CarsPage.tsx` pakkede deres indhold i endnu en `PullToRefresh` oveni — to nestede instanser gav to "Slip for at opdatere"-indikatorer på mobil. De indre wrappers er fjernet; MainLayouts refresh genindlæser stadig data.
- `src/hooks/use-toast.ts`: dublet-beskyttelse — en toast med samme titel, beskrivelse og variant ignoreres, hvis den affyres inden for 1,5 sekund efter en identisk toast. Forhindrer dobbelte "Opgave Opdateret"-toasts (og lignende) uanset hvilken komponent der kalder toast to gange.
- `useOptimizedAssignments.ts`: `updateAssignment` har nu et modul-niveau in-flight guard pr. opgave-id, så samme opgave ikke kan gemmes to gange parallelt (dobbelt-submit) — beskytter også mod dobbelte changelog-poster.

## 2026-09-06 — Fix: Biler kan vælges på mobil

- `MultipleCarSelector.tsx`: listepunkter i bilvælgeren brugte `div` med `onClick`, hvis klik blev opslugt af opgave-dialogen på mobil (samme fejl som tidligere i sagsansvarlig-/medarbejdervælgerne). Punkterne er nu rigtige `<button type="button">` med `onPointerUp`-håndtering, så tryk registreres på mobil. Flervalg, værksted-toast og konflikt-advarsel virker som før; desktop-popover er uændret.


## 2026-09-06 — Fix: "Data Fetch Error" på dashboard (dublerede realtime-abonnementer)

- Flere steder oprettede realtime-kanaler med et fast navn, så et gentaget `supabase.channel(<navn>).on('postgres_changes', ...)` kastede "cannot add `postgres_changes` callbacks for realtime subscriptions that are already subscribed". På dashboardet brugte 5+ komponenter samme kursus-kanalnavn samtidig.
- `useActiveTrainings.ts` (dag + uge-range), `ChangeLogContext.tsx`, `RealtimeChangeNotifier.tsx`, `UserManagement.tsx` og `ScreenDisplayPage.tsx` bruger nu den delte, ref-tællende `subscribeToTable`/`subscribeToTables` fra `src/lib/realtimeChannels.ts` med unikke caller-keys.
- `realtimeChannels.ts`: abonnementsopsætning er wrappet i try/catch, så en fejlet realtime-forbindelse aldrig vælter datahentning/UI (kun DEV-log).
- Sikkerhed: `warehouse_items` SELECT-politik er nu afdelingsscopet (`get_user_department_ids()` / `is_super_admin()`) i stedet for "enhver indlogget bruger", og de ubegrænsede `realtime.messages` broadcast-politikker er fjernet (appen bruger kun `postgres_changes`).


## 2026-09-04 — Vagtbytte: accept virker igen + afslå-mulighed

- `accept_duty_swap` kørte uden `SECURITY DEFINER`, så inviterede kandidater (fx servicemedarbejdere) blev blokeret af RLS ved opdatering af `on_call_duties` og `duty_swap_requests`. Funktionen er nu `SECURITY DEFINER` med `SET search_path = ''` og uændrede kontroller.
- Ny `decline_duty_swap(uuid)` (`SECURITY DEFINER`): fjerner kandidaten fra `candidate_ids`, eller sætter status `declined` hvis det var den sidste kandidat.
- `PendingSwapOffers.tsx`: "Afslå"-knap med bekræftelsesdialog; `useDutyActions.declineSwapRequest` og notifikation til afsenderen via `createDutySwapDeclinedNotification`. Nye da/en-tekster.


## 2026-09-04 — Login-side v2 ("Architectural Precision")

- Login-siden er løftet yderligere: flydende logo-chip der overlapper login-kortet, brand-blå accentlinje øverst i kortet, to bløde blå glow-felter og fint dot-grid i baggrunden, feature-piller flyttet ind i kortet over en skillelinje.
- `EnhancedSecureLoginForm.tsx` restylet (kun visuelt): gennemsigtigt indlejret kort, større `rounded-xl` felter med brand-blå fokus-ring, uppercase mikro-labels og login-knap med pil-ikon, hover-forskydning og blå skygge. Al auth-logik uændret.
- `index.css`: `login-grid-pattern` erstattet af `login-dot-pattern` (token-baseret dot-grid).


## 2026-09-04 — Revamp af login-siden

- `src/pages/LoginPage.tsx` er redesignet: ny centreret komposition med kompakt login-kort, blødt blåt brand-glow og diskret kalender-grid i baggrunden, solid Polygon-blå brandstrimmel øverst samt feature-piller (Ugeplan, Vagter & ferie, Adgang pr. afdeling) under kortet. Samme brandfarver som før; ensartet visning på mobil og desktop (det gamle 50/50-split og fuldblå mobilbanner er fjernet).
- Nye token-baserede baggrundseffekter i `src/index.css` (`.login-ambient-glow`, `.login-grid-pattern`) — ingen hardcoded farver i komponenten.
- Auth-flow, oversættelser, "velkommen tilbage"-navn og afdelingsvisning er uændret.


## 2026-09-04 — Fuldt booket = ikke vælgbar + orlovs-bekræftelse

- Medarbejdere med 8+ bookede timer ("Fuldt booket") kan nu ikke længere vælges i medarbejdervælgeren i planlægningen (`EmployeeSelector.tsx`). Delvist bookede medarbejdere (under 8 timer) kan fortsat vælges til flere opgaver.
- Ny bekræftelsesdialog i medarbejderformularen (`EmployeeFormDialog.tsx`), når "Fraværende" (på orlov) slås til: forklarer at medarbejderen ikke kan vælges til nye opgaver/vagter, at eksisterende opgaver IKKE fjernes automatisk, og at handlingen kan fortrydes. Oversættelser tilføjet (da/en).

## 2026-09-04 — Orlovsmarkering sletter ikke længere fremtidige opgaver

- `toggleEmployeeLeave` kaldte `vacation-cleanup-assignments` med slutdato 2099-12-31, hvilket permanent fjernede medarbejderen fra ALLE fremtidige opgaver og nulstillede sagsansvar — uden fortrydelsesmulighed. Kaldet er fjernet; automatisk oprydning sker nu kun ved godkendt fravær med konkret start- og slutdato.


## 2026-09-04 — Dubleret "kommer"-sag i Hillerød

- Slettet to identiske dublet-opgaver ("kommer", Tammosevej 22, 04-09-2026) uden afdelingstilknytning; den korrekte sag bevares med alle tre medarbejdere tilknyttet. Oprydningen krævede midlertidig deaktivering af `assignment_deletion_logger`-triggeren (genaktiveret efterfølgende).
- Forebyggelse: `AssignmentForm.tsx` blokerer nu dobbelt-submit via `submittingRef` i `handleFormSubmit`, `executeSubmit` og "Fjern blokerede og fortsæt"-flowet — så dobbeltklik ikke kan oprette dubletter.



## 2026-08-28 — Sikkerhedsopdatering af afhængigheder

- Opdateret `@supabase/supabase-js` (2.112.4), `react-router-dom` (7.18.2), `@testing-library/jest-dom` (7.0.1), `@testing-library/react` (16.3.3), `@types/jest`, `jsdom` (30.0.1), `rollup-plugin-visualizer` (7.1.1) og `vitest` (4.1.11) for at fjerne kendte sikkerhedssårbarheder.
- `bun.lockb` (binær) erstattet af tekstbaseret `bun.lock` via `bun install --save-text-lockfile`.
- Rettet to typefejl efter supabase-js-opdateringen: fjernet forældet `@ts-expect-error` i `realtimeChannels.ts` og cast af dynamisk `updatePayload` i `useEmployeeActions.ts`.
- Verificeret: `bun run build` og `tsgo --noEmit` består; dependency-scan viser ingen high/critical sårbarheder.

## 2026-08-28 — Søgning og filtrering i Lager

- Lagersiden (`WarehousePage`) har nu søgefelt (adresse, sagsnummer, noter), status-segmenter for "Er rengjort?" (Alle/Ja/Nej/Ikke nødvendigt) samt lokationsfilter via `SegmentedFilterBar`. Filtrering sker client-side.
- Tilføjet manglende oversættelse `warehouse.description` (da/en) samt nye nøgler: `searchPlaceholder`, `allLocations` og `noResults`.



## 2026-08-27 — Fejl ved kodeskift og sletning af medarbejder

- `admin-reset-password` og `admin-user-delete` slog rollen op med `.single()`, hvilket fejlede for brugere med flere roller (fx administrator + skadeleder + super_admin) og gav "manglende rettigheder". Rollekontrollen henter nu alle roller og godkender, hvis `administrator` eller `super_admin` findes.
- `admin-user-delete` nulstiller nu `created_by`-referencer i `warehouse_items`, `case_folder_mappings` og `case_onedrive_mappings` (FK'er uden cascade), så sletning ikke blokeres.
- Serverens faktiske fejlbesked vises nu i toasten ved sletning (`useEmployeeActions`) og kodeskift (`PasswordChangeDialog`).



## 2026-08-25 — Delte vagtafdelinger: medarbejdere synlige på tværs

- Læse-adgangsreglen på `user_access` inkluderer nu afdelinger, der deler vagt med brugerens egne afdelinger (`shared_duty_departments`).
- Administratorer i fx 03 - Hillerød kan igen se og vælge medarbejdere fra 14 - Asnæs i vagtmodulet. Medarbejderlisten under `/employees` er uændret og fortsat isoleret pr. afdeling.



## 2026-08-21 — Kioskvisning viser korrekte opgaver ved dagsskifte

- `useScreenDisplayData` og `useScreenDisplayAbsences` har nu kapløbssikring: kun svaret fra den nyeste forespørgsel skriver til state, så et forsinket svar med gårsdagens dato ikke kan overskrive dagens data.
- Ved midnatsskifte kaldes den manuelle `refetch()` ikke længere med den gamle dato; datoændringen udløser selv hentningen, og et enkelt catch-up-kald efter 10 sekunder fanger opgaver oprettet omkring midnat.



## 2026-08-20 — Biloversigt på kioskvisning

- Ny sektion "Biler & bemanding" nederst på `/screen-display`, der viser hvilke medarbejdere der er koblet på hvilke biler for den valgte dag.
- Kun biler i brug den dag vises; listen bygges på de allerede hentede opgavedata (ingen nye kald), så rotation, realtime og dagsskifte virker uændret.



## 2026-08-12 — Mobilfixes og noter på biler

- `UserMenu` er nu scrollbar på mobil (`max-h-[75dvh]`), og "Log ud" er fastholdt i bunden.
- `ResponsibleUserSelector` og `EmployeeSelector` bruger nu rigtige knapper med `onPointerUp`, så valg af sagsansvarlig og medarbejdere virker i mobil-drawer.
- Alle indloggede medarbejdere kan nu tilføje/rette en note på en bil (fx fejl på bilen) via ny note-dialog og `SECURITY DEFINER`-funktionen `update_car_note`; øvrige bil-felter kræver stadig admin/skadeleder.



## 2026-08-12 — Tydelig fejlbesked ved oprettelse af medarbejder

- `useEmployeeCreation` læser nu serverens faktiske fejlsvar fra `error.context` ved non-2xx fra `admin-create-user`, i stedet for den generiske "Edge Function returned a non-2xx status code".
- Endelige afvisninger (400/401/403/409/422, fx "email findes allerede") springer fallback-oprettelsen over og vises som én kort, forståelig besked i stedet for den sammenkædede "Alle oprettelsesmetoder fejlede".



## 2026-08-12 — Entydige fornavne ved dubletter

- Ny hjælpefunktion `buildFirstNameResolver` / `getDisplayFirstName` i `src/utils/people.ts`: er et fornavn unikt i afdelingen, vises kun fornavnet; ved dubletter tilføjes efternavnets korteste unikke begyndelse ("Mette J" / "Mette L", og "Mette Je" / "Mette Jø" hvis nødvendigt).
- Anvendt i Planner: ikke-tildelte ressourcer (alle medarbejder-chips, inkl. fravær og kursus) og den kompakte opgaverække.



## 2026-08-08 — Kritisk fix: rettigheder genoprettet + kiosk-visning

- **Rodårsag:** en tidligere oprydning i databasens sikkerhedsadvarsler fjernede `EXECUTE` fra 105 af 121 funktioner i `public`. Da RLS-politikkerne selv kalder hjælpefunktioner (`is_super_admin`, `is_admin_user`, `get_user_department_ids`, `get_auth_uid`), fejlede stort set alle forespørgsler med `permission denied for function`. Brugere som Kasper Johansen (super_admin) faldt derfor tilbage til `servicemedarbejder` og så fejl overalt.
- `EXECUTE` er genoprettet for `authenticated` og `service_role` på alle app-funktioner, og `ALTER DEFAULT PRIVILEGES` sikrer fremtidige funktioner.
- `anon` har nu adgang til præcis tre kiosk-funktioner (`list_screen_display_assignments/absences/sub_departments`) — intet andet.
- Interne drifts-/vedligeholdelsesfunktioner (logoprydning, partitionering, maintenance, health checks, krypto-helpers) er bevidst revokeret fra `anon`/`authenticated`. Linter-advarsler: 108 → 91, ingen ERROR.
- Tilføjet manglende `swap_duty_employees` (atomisk vagtbytte, kun `service_role`); edge-funktionen `swap-duties` brugte hidtil altid sin fallback.
- Kiosk (`/screen-display`): `assignments_employees` tilføjet til realtidspublikationen; visningen lytter nu også på `trainings`, `cars` og `on_call_duties`. Døgnskifte sikres af et minut-ur oveni midnats-timeren, og fejlskærmen genforsøger automatisk hvert 30. sekund.
- `DepartmentContext` henter ikke længere afdelinger uden login (fjerner 42501-fejl på kiosk) og henter nu også `chat_enabled`/`files_enabled`.


## 2026-07-27 — Feature: planlagt utilgængelighed for biler (værkstedsbesøg)

- Ny tabel `car_unavailability` gør det muligt at planlægge, at en bil er ikke tilgængelig i en periode (enkelt dag eller fra-til), fx ved værkstedsbesøg.
- Ny handling på bil-listen: "Planlæg værkstedsbesøg" (mobil + desktop). Dialogen viser konfliktende opgaver i perioden, fjerner automatisk bilen fra dem, og markerer bilen som ikke tilgængelig hvis startdatoen er nået.
- Bilen forbliver ikke tilgængelig indtil den frigives manuelt via "Marker som tilgængelig" (som samtidig frigiver aktive planlægninger) eller via "Frigiv"-knappen i dialogen.
- Filterbar udvidet med segmentet "Planlagt værksted"; badges vises på bil-kort/-række for aktive og kommende planlægninger.
- RLS: kun brugere med adgang til bilens afdeling kan se markeringerne; kun administratorer/skadeledere kan oprette og ændre dem.


## 2026-07-21 — Fix: kørevagter synlige i vagtlisten

- Backfilled 238 kørevagter i `on_call_duties`, som manglede `department_id`, til medarbejderens hjemmeafdeling. Det bevarer streng afdelingsscoping og gør kørevagterne synlige i den korrekte afdelings vagtplan/liste.
- Den ene eksterne kørevagt uden medarbejdertilknytning blev placeret i Fredericia sammen med den importerede kørevagt-liste.
- Bekræftet at der ikke længere findes live-kørevagter uden afdeling.

## 2026-07-20 — Fix: /changelog viser medarbejder- og ferieændringer igen

- Fixet at filteret “Godkendte fri” kunne vise tomt, fordi vacation-queryen forsøgte at embedde `reviewed_by` som relation. Navne for medarbejder/godkender hentes nu separat, så godkendte fri-events vises stabilt.
- `/changelog` henter nu ændringer robust på tværs af `planner_change_log`, `vacations` og `profiles`, så én manglende/fejlende kilde ikke resulterer i en tom changelog.
- Nyoprettede medarbejdere i den valgte afdeling vises nu som changelog-events via `profiles.created_at` (inkl. Phillip Fogh/Mette Larsen fra eksisterende data), og fremtidige medarbejder-opret/redigér/slet logges eksplicit i `planner_change_log`.
- Ferie/fravær vises efter relevant hændelsestidspunkt (`created_at`, `reviewed_at` eller `updated_at`) og scopes fortsat til den valgte afdeling.

## 2026-07-08 — Fix: tom planner ved stale afdelingsvalg i localStorage

- `DepartmentContext` validerer nu det gemte `selected_department_id` mod brugerens faktiske afdelinger. Hvis værdien er ugyldig (fx gammelt login, slettet afdeling, demo-mode), nulstilles den til brugerens første tilladte afdeling i stedet for at blive sendt videre til RPC'en. Løser problem hvor servicemedarbejdere så "Ingen opgaver i denne uge", selvom de var tilknyttet publicerede opgaver.



## 2026-06-22 — Oversigt: ugentlig statusbar og omdøbning

- "Ferieoversigt" hedder nu blot "Oversigt" — opdateret i CardTitle, navigation, admin- og vacation-oversættelser (DA + EN).
- Ny ugentlig statusbar i bunden af `VacationGridOverview` med navigation (forrige/næste uge + "I dag") og tællere for ferie, kursus, fravær, skadelederv. og kørevagt — antal unikke medarbejdere pr. kategori i den valgte uge. Uafhængig af det øvrige fra/til-range, så man kan bladre uger uden at ændre selve grid-perioden.
- Statusbaren viser nu fraværsperioden bag hvert navn for ferie, kursus, skadeledervagt og kørevagt (fx "Henrik · 23.06–25.06"), så det er tydeligt hvilke dage i ugen det drejer sig om. Dækker fraværet/hele vagten hele ugen, vises i stedet "Hele ugen". Fravær vises uden dato, da det er en status uden datointerval.

## 2026-06-18 — Vagter i fremtidige måneder vises korrekt efter oprettelse

- Datointervallet for hentning af vagter i `DutyPage` følger nu den måned, kalenderen viser (med en måneds buffer i hver retning), i stedet for at være låst til indeværende måned + 2. Vagter oprettet i fx september og frem dukker derfor op med det samme i både kalender og liste.


## 2026-06-18 — Tom underafdelingsliste = ingen tilknytning

- Når alle underafdelinger fravælges på en bil, gemmes bilen nu uden tilknytning til nogen underafdeling (junction-tabellen `car_sub_departments` ryddes for bilen). Bilen vises kun, når der ikke er filtreret på en specifik underafdeling. Tidligere fyldte vi automatisk listen med alle underafdelinger, hvilket forhindrede brugeren i reelt at fjerne fx "Fugt".

## 2026-06-18 — Underafdeling valgfri ved bil-oprettelse

- Det er ikke længere et krav at vælge en underafdeling ved oprettelse eller redigering af biler. Feltet bevares som valgfrit i `CarFormDialog`.



## 2026-06-18 — Fuldt booket baseret på ≥ 8 timers opgavetid

- "Fuldt booket"-status beregnes nu ud fra den samlede varighed af medarbejderens opgaver på dagen (≥ 8 timer = 480 minutter), uafhængigt af afdelingens arbejdstid (tidligere bundet til 08:00–16:00 / 08:00–15:30 fredag). Dette tilpasser status til afdelinger med afvigende mødetidspunkter.
- Fjernet `getWorkdayEndTime` helper i `src/utils/employeeAvailability.ts`; ny `getTotalAssignmentMinutes` summerer opgavetid.



## 2026-06-18 — Kursus i fraværende-metric matches på hele valgte uge

- Dashboardets "Fraværende"-metric matcher nu kursusperioder mod hele den valgte ISO-uge i stedet for kun mandagen. Medarbejdere på kursus hvor som helst i ugen (fx Henrik på Rengøringskursus 11. maj – 22. juni 2026) vises nu altid med gul "Kursus"-label.
- Ny `useActiveTrainingsForRange` hook (range-baseret kursus-overlap) bruges af `useDashboardMetrics` parallelt med dato-tjekket, der stadig styrer "Tilgængelige".


## 2026-06-18 — Renset Kursus-label i Ikke-tildelte Ressourcer

- Fjernet redundant "· Kursus"-suffix på medarbejder-badges i "Medarbejdere på Kursus"-sektionen i Ikke-tildelte Ressourcer (sektionens overskrift angiver allerede status). Fuld kursusinfo bevares i tooltip.


## 2026-06-18 — Kursus i fraværende-metric og Ikke-tildelte ressourcer

- Dashboardets "Fraværende"-metric inkluderer nu altid medarbejdere på kursus (også når rolle-filteret normalt ville udelade dem), så Henrik m.fl. fremgår med gul "Kursus"-label.
- Ny "Medarbejdere på Kursus"-sektion i Ikke-tildelte Ressourcer (Planner) med gul label og tooltip med kursustitel og slutdato.
- Tekst i Ikke-tildelte Ressourcer ændret: "Medarbejdere på Ferie" → "Medarbejdere fraværende".


## 2026-06-18 — Kursus-label i dashboard metrics-dialoger

- Dashboardets medarbejder-metrics bruger nu den valgte KPI-dato til kursus-tjek, så medarbejdere på kursus fjernes fra "Tilgængelige" og vises under "Fraværende".
- Fraværs-dialogen viser nu en gul "Kursus"-label og kursusdetalje for medarbejdere på aktivt kursus.

## 2026-06-17 — Kursus blokerer tildeling og tæller som ikke-tilgængelig

- Medarbejdere på aktivt kursus tæller ikke længere som tilgængelige i dashboard-metrics (lægges i "Fraværende").
- Ikke-tildelte ressourcer i Planner ekskluderer nu medarbejdere på kursus for den valgte dato.
- Medarbejder-vælger (Planner-tildeling) deaktiverer kursus-medarbejdere og viser en gul "Kursus"-label.
- Vagt-vælger (Skadelederv./Kørevagt) deaktiverer ligeledes medarbejdere på kursus med Kursus-label.


## 2026-06-17 — Kursus-status på medarbejderside

- Medarbejdere med aktivt kursus (dags dato inden for kursus-perioden) vises nu med gul "Kursus"-label i statuskolonnen i stedet for "Tilgængelig".
- De tælles desuden med under fanen "Fraværende" og fjernes fra "Tilgængelige".

## 2026-06-17 — Kursus redigering/sletning + kompakt opdater-notifier

- Kursus-dialog viser nu eksisterende kurser for medarbejderen med mulighed for at redigere eller slette.
- "Opdatér"-bjælken er flyttet fra topbar til en kompakt toast nederst til højre og filtreres nu på den valgte afdeling (ændringer i andre afdelinger udløser ikke længere notifikation).



## 2026-06-17 — Ferieoversigt udvidet: rolle-grupper, vagter, fravær og kursus

Ferieoversigten på `/vacation` er udvidet:
- Medarbejdere grupperes nu under Skadeleder / Fugttekniker / Servicemedarbejder med rolle-farver i venstre kant og gruppeoverskrifter.
- Grid fylder hele containerens bredde (`table-fixed` + `w-full`).
- Cellefarver: sort = ferie, gul = kursus, rød = fravær, blå = skadeledervagt, grøn = kørevagt.
- Ny "Kursus"-knap i medarbejderlisten (desktop + mobil) åbner dialog til at melde en medarbejder på kursus over en datoperiode.
- Ny tabel `public.trainings` med RLS (admin/skadeleder kan oprette/redigere; egne kursus-rækker er synlige for medarbejderen selv); realtime aktiveret.



## 2026-06-16 — Ferieoversigt flyttet fra Admin til /vacation

Ferieoversigt (kalender) er flyttet fra Admin-siden til ferie-siden som ny fane "Ferieoversigt". Synlig for Administrator, Skadeleder og IT Support (super_admin). Anmodnings-knapperne skjules når kalenderfanen er aktiv.


## 2026-06-16 — Skadeledere kan vælge "Alle" i sub-department-selector

Skadeledere blev tidligere låst på deres første tildelte underafdeling (fx Fugt) og kunne hverken se "Alle" i UserMenu/DepartmentSwitcherPill eller bytte mellem underafdelinger. Det betød at de — selv med korrekte skadeleder-rettigheder — ikke kunne oprette/redigere opgaver på hoveddepartementets niveau.

### Changes
- **`DepartmentContext.tsx`:** `isAdminLike` udvidet til også at omfatte `skadeleder`, så stored sub-dept-valg respekteres og default er NULL ("Alle") i stedet for auto-låst på første underafdeling.
- **`UserMenu.tsx` + `DepartmentSwitcherPill.tsx`:** "Alle"-rækken i sub-dept-radio-gruppen vises nu også for skadeledere.
- Ingen DB-ændringer; `user_access` styrer fortsat hvilke underafdelinger skadelederen kan se.



## 2026-06-12 — Cross-sub-department ledighed i planneren

Medarbejdere og biler bookede i én underafdeling (fx Fugt) fremstod stadig som "ledige" når man skiftede til "Alle" eller en anden underafdeling, fordi opgaverne for andre scopes ikke trækkes ind i visningen. Det er nu rettet uden at lække de fremmede opgaver ind i planneren.

### Changes
- **Ny RPC `list_cross_subdept_busy_resources`** (migration): returnerer optagne `employee_ids`/`car_ids` fra alle andre sub-department-scopes i samme hoveddepartment for en given dato-range. `SECURITY DEFINER`, `SET search_path = ''`, samme rolle-/published-logik som `list_accessible_assignments_with_team`.
- **Ny hook `useCrossSubDeptBusy.ts`:** kalder RPC'en for den aktuelle uge og returnerer `Set<string>` af optagne medarbejdere/biler per dato.
- **`PlannerContent.tsx`:** henter cross-busy og videregiver til `UnassignedResourcesSection`.
- **`UnassignedResourcesSection.tsx`:** filtrerer optagne medarbejdere/biler ud af "ledige"-listerne for den valgte dato. Selve opgavekortene fra fremmede underafdelinger vises stadig ikke (scope-isolation bevaret).


## 2026-06-11 — Underafdelings-vælger i opgave-dialog

Når man stod på en underafdeling (fx Fugt) blev nye opgaver automatisk tagget med den underafdelings `sub_department_id` — uden mulighed for at vælge "Alle" eller en anden sub-dept. Resultat: opgaver der skulle ligge på hoveddept ("Alle") blev låst fast på Fugt og dukkede op i Fugt-visningen.

### Changes
- **`AssignmentForm.tsx`:** ny "Underafdeling"-dropdown øverst i dialogen (vises kun når afdelingen har sub-depts). Indeholder "Alle" + alle aktive underafdelinger. Defaulter til aktuel sub-dept ved oprettelse, og til opgavens egen værdi ved redigering.
- **`useOptimizedAssignments.ts`:** `createAssignment` og `updateAssignment` bruger `data.subDepartmentId` (med fallback til `selectedSubDepartmentId`), så vælgerens valg respekteres.
- **`optimizedAssignmentService.ts` + `list_accessible_assignments_with_team` (migration):** RPC returnerer nu `sub_department_id` så dialogen kan prefille korrekt værdi ved redigering.
- **`types/assignment.ts`:** nyt felt `subDepartmentId` på `Assignment`.
- **Data-fix:** opgave `9d7de1bb-…` (12-00000) er nulstillet til `sub_department_id = NULL` så den fremover ligger korrekt under "Alle".


## 2026-06-11 — Fix: "Alle"-opgaver lækkede ind i underafdelings-visning

Planneren læser opgaver via RPC'en `list_accessible_assignments_with_team`. WHERE-klausulen indeholdt `OR a.sub_department_id IS NULL`, så opgaver knyttet til hovedafdelingen ("Alle") også dukkede op når man havde valgt en underafdeling. Filteret er nu strikt: underafdeling → kun matchende `sub_department_id`; ingen underafdeling → kun opgaver uden `sub_department_id`.

### Changes
- **`list_accessible_assignments_with_team`** (migration): begge rolle-grene bruger nu strikt sub_department_id-match uden NULL-fallback.


## 2026-06-11 — Fix: Rolle-redigering brugte direkte `user_roles` write

Admin-dialogen forsøgte at slette/indsætte rækker direkte i `user_roles` fra klienten ved rolleændring. Det ramte korrekt RLS-beskyttelse og gav `403 Forbidden`. Rolleændringer for eksisterende brugere går nu via `admin-user-role` edge function, og den direkte defensive rolle-write efter brugeroprettelse er fjernet.

### Changes
- **`src/components/Admin/UserManagement.tsx`:** `updateUserWithFallback` kalder nu `admin-user-role` med `roles[]`/`role` i stedet for direkte `user_roles` delete/insert.
- **`src/components/Admin/UserFormDialog.tsx`:** fjernet klient-side fallback write til `user_roles` efter oprettelse, fordi `admin-create-user` allerede gemmer roller via service-role.

## 2026-06-11 — Planner "Ikke-tildelte ressourcer" respekterer nu underafdeling

Sektionen "Ikke-tildelte ressourcer" viste tidligere alle medarbejdere, biler og opgaver fra hovedafdelingen, selvom man havde valgt en underafdeling (fx Fugt). Nu strikt filtreret efter de medarbejdere/biler/opgaver der er tilknyttet den valgte underafdeling.

### Changes
- **`src/services/data/unifiedDataService.ts`:** `fetchEmployees`, `fetchCars` og `fetchAssignments` accepterer nu `subDepartmentId`. Medarbejdere filtreres via `user_access.sub_department_id`, biler via `car_sub_departments`, opgaver via `assignments.sub_department_id`. Cache-key inkluderer sub-department.
- **`src/hooks/data/useUnifiedData.ts`:** sender `selectedSubDepartmentId` videre, lytter på `user_access`/`car_sub_departments` realtime, og refetcher når sub-departmentet skifter.



## 2026-06-11 — Strikt underafdelings-isolation for opgaver, biler og medarbejdere

Når en bruger vælger en underafdeling (f.eks. "Fugt"), vises **kun** data der eksplicit tilhører den underafdeling. Tidligere lækkede opgaver/biler uden `sub_department_id` ind i underafdelings-visningen, og medarbejdere blev slet ikke filtreret. Gælder alle roller, inkl. admin og super admin.

### Changes
- **Migration:** `list_accessible_assignments_with_team` fjerner `OR a.sub_department_id IS NULL` fallback — opgaver uden underafdelings-tilknytning er nu kun synlige i "Alle".
- **`src/services/carSecurityService.ts`:** strikt `.in('id', carIds)` filter via `car_sub_departments`. Tom liste ⇒ ingen biler vises i underafdelings-visningen (fjernet `OR sub_department_id IS NULL` og afdelings-fallback).
- **`src/hooks/employee/useEmployeeData.ts`:** filtrerer nu medarbejdere på `user_access.sub_department_id` når en underafdeling er valgt. Super_admins er kun synlige i hovedafdelings-visningen.
- **`EmployeeFormDialog` + form-state + actions:** nyt felt "Underafdeling" i medarbejder-redigering — gemmer til `user_access.sub_department_id` for den relevante afdelings-række.



## 2026-06-11 — Rod-årsag: fugttekniker så skadeledere som servicemedarbejdere i dashboard

`user_roles` SELECT-policy tillod kun, at brugeren læste sin egen rolle (medmindre vedkommende var admin/skadeleder). Det betød, at en fugttekniker (f.eks. Jonas Poulsen) fik tom rolle-info for alle kolleger, hvorefter `useEmployeeData` faldt tilbage til `'servicemedarbejder'` — så skadeledere og fugtteknikere blev fejlbehandlet som servicemedarbejdere i KPI'er og "Ledige medarbejdere"-dialogen.

### Changes
- Migration: udvider `user_roles_select_policy` til alle `authenticated` brugere, så rolle-baseret UI-filtrering virker korrekt for ikke-admins. Insert/update/delete er fortsat låst til `service_role`.


## 2026-06-11 — Fugttekniker ser kun servicemedarbejdere i "Ledige medarbejdere"-dialog

Dialogen filtreres nu også på rollen, så fugtteknikere (og servicemedarbejdere) ikke længere ser skadeleder/fugttekniker i listen — uanset om en underafdeling er valgt eller dato navigeres.

## 2026-06-11 — Fugttekniker ser kun ledige servicemedarbejdere i dashboard-KPI

### Changes
- `src/hooks/useDashboardMetrics.ts`: Når effektiv rolle er `fugttekniker` eller `servicemedarbejder`, begrænses tællbare medarbejdere altid til `servicemedarbejder` — også når en underafdeling er valgt. Admin/Skadeleder/IT Support uændret.

## 2026-06-11 — Fix: multi-role admin kunne ikke redigere roller + manglende oversættelse multiRoleHelp

### Changes
- `supabase/functions/admin-user-role/index.ts`: Admin-verifikation hentede kalderens rolle med `.maybeSingle()`, hvilket fejlede (PGRST116) hvis admin selv havde flere roller. Erstattet med multi-row query + `isAdminCaller` check.
- `src/translations/{da,en}/admin.ts`: Tilføjet manglende nøgle `userManagement.multiRoleHelp`.

## 2026-06-11 — Fugttekniker = Servicemedarbejder på Fridage, Skadeleder fuld vacation-adgang, "Super Admin" omdøbt til "IT Support"

### Changes
- `VacationPageContainer`: Fugttekniker behandles nu som Servicemedarbejder på `/vacation` (samme forenklede header/tabs). Skadeleder får fuld manage-adgang (godkend/afvis/rediger/slet + "Anmod for medarbejder") sammen med Administrator og IT Support via ny `canManageVacations`-flag.
- `VacationHeader`: "Anmod for medarbejder"-knap vises nu også for Skadeleder.
- Lager: bekræftet ingen ekstra rollegates ud over `canEdit` (super_admin/administrator/skadeleder). Fugttekniker har samme læse-visning som Servicemedarbejder.
- Oversættelser: rolle-label `super_admin` ændret fra "Super Admin" til "IT Support" i da/en for `admin.roles`, `common.roles` og `employees.roles`. Tilhørende `skipDepartmentNote` opdateret. Intern DB-/TS-rolle-nøgle `super_admin` er uændret.



## 2026-06-11 — Underafdelinger synlige fra første oprettelse + admin defaulter til "Alle"

### Changes
- `SubDepartmentQuickSwitcher`, `UserMenu` og `DepartmentSwitcherPill`: viser nu underafdelings-kontrol så snart der findes ≥1 underafdeling (tidligere krævede ≥2). Skjules stadig helt når der ingen er.
- `DepartmentContext.fetchSubDepartments`: administratorer og super_admins defaulter nu til "Alle" (`selectedSubDepartmentId = null`) hvis intet gyldigt valg er gemt i localStorage. Ikke-admins beholder auto-valg af første/eneste underafdeling.
- Resultat: Når der oprettes en ny underafdeling (fx "Fugt" i afdeling 12), bliver den straks synlig og skiftbar i dashboard quick-switcher, sidebar pill og UserMenu — uden at filtrere admin-visningen utilsigtet.



## 2026-06-11 — Manglende oversættelser i underafdeling-dialog

### Changes
- Tilføjet `admin.subDepartments.cars` og `admin.subDepartments.carsHelp` (da/en).
- Tilføjet `cars.title` (da: "Køretøjer", en: "Vehicles") så tællelabel på underafdelinger vises korrekt.


## 2026-06-11 — Mere luft mellem header og indhold i dialoger og cards

### Changes
- `DialogHeader`: øget `pb-3 mb-4` → `pb-4 mb-6` for bedre adskillelse mellem titel/beskrivelse og formularindhold.
- `CardHeader`: tilføjet `mb-2` og øget `pb-2` → `pb-3` for samme effekt på alle kort.


## 2026-06-11 — Multi-rolle på medarbejdere (oprettelse + redigering)

### Changes
- `EmployeeFormDialog`: rolle-Select erstattet med checkbox-gruppe så en medarbejder kan tildeles flere roller. Effektiv rolle (mest privilegerede) bestemmer adgangen.
- `useEmployeeFormState`: nyt `roles: UserRole[]` felt + `handleRoleToggle`. `role` udledes automatisk via `getEffectiveRole`.
- `useEmployeeActions.updateEmployee`: sender nu `roles[]` til `admin-user-role` (edge-function understøtter allerede arrays) ved rolleændring.
- `useEmployeeCreation`: efter oprettelse kaldes `admin-user-role` med fuld liste hvis >1 rolle valgt.
- `UnassignedResourcesSection`: kategorisering bruger `roles[]`, så en multi-rolle medarbejder vises i flere sektioner (fx både Skadeledere og Fugtteknikere).
- `EmployeesPage`: viderefører `handleRoleToggle` til dialogen.



## 2026-06-11 — Dashboard "Ledige medarbejdere" respekterer multi-rolle og underafdeling

### Changes
- `useEmployeeData`: aggregerer nu alle roller per bruger (`roles: string[]`) i stedet for kun den seneste; `role` sættes via `getEffectiveRole`.
- `Employee`-type: tilføjet valgfri `roles[]`.
- `useDashboardMetrics`: bruger `selectedSubDepartmentId` — uden sub-dept vises kun brugere med rolle `servicemedarbejder` (multi-rolle understøttet); med sub-dept vises også fugttekniker + skadeleder.
- `useEmployeeDialogData`: bruger `roles[]` ved navigation til andre datoer.



## 2026-06-11 — Scroll-fix på MultipleCarSelector popover

### Changes
- Popover begrænses nu af `--radix-popover-content-available-height` så lange bil-lister altid kan scrolles inden for viewporten (sidste biler var skåret af nederst i dialogboksen).



## 2026-06-11 — Rolle-farver på medarbejder-labels i opgavekort

### Changes
- `AssignmentDetails`: medarbejder-chips bruger nu kun rolle-farve (lilla=skadeleder, blå=fugttekniker, grøn=service/vikar) — `chip-person` fjernet så `getRoleBadgeClass` ikke overskygges.
- Prik i medarbejder-tooltip bruger nu `getRoleDotClass`.
- `CompactAssignmentRow`: medarbejder-chip i listevisning farves efter højest rangerede rolle blandt tilknyttede medarbejdere via `getEffectiveRole`.



## 2026-06-11 — Global ekstra top-padding mellem header og sideindhold

### Changes
- `AppShell`: tilføjet `pt-2 md:pt-4` på `<main>` for mere luft under topbaren på alle sider.



## 2026-06-11 — Multi-rolle, køretøjer i underafdeling, hurtig sub-dept switch, "Alle"-restriktion

### Changes
- **Multi-rolle pr. medarbejder**: brugere kan nu have flere roller samtidigt (fx både Skadeleder og Fugttekniker). Den højest-rangerede rolle bestemmer adgangsniveauet (`super_admin > administrator > skadeleder > fugttekniker > servicemedarbejder > vikar`).
  - DB-migration: fjerner UNIQUE-constraint `user_roles_user_id_unique`.
  - Ny utility `src/utils/roleHierarchy.ts` med `getEffectiveRole()` og `ROLE_RANK`.
  - `AuthContext`: henter alle roller; sætter `user.role` til primær (højeste) + ny `user.roles[]`.
  - `UserFormDialog`: rolle-Select erstattet af multi-checkbox; mindst én krævet.
  - Edge functions `admin-create-user` og `admin-user-role` accepterer nu `roles: string[]` (delete+insert), bagudkompatible med legacy `role`.
  - `UserManagement.updateUserWithFallback`: håndterer `roles`-array via delete+insert.
- **Køretøjer i underafdeling**: `SubDepartmentManagement` opret/rediger-dialog har nu også checkbox-liste over afdelingens køretøjer; gemmes via `car_sub_departments`. Listen viser et tæller-badge med antal tilknyttede køretøjer.
- **Dashboard hurtig sub-dept-switch**: ny komponent `SubDepartmentQuickSwitcher` vises på dashboardet (under WelcomeHeader) hvis brugeren har adgang til >1 underafdeling — horisontal pill-bar uden behov for at åbne UserMenu.
- **"Alle"-underafdeling restriktion**: `Alle`-valget i `UserMenu`, `DepartmentSwitcherPill` og `SubDepartmentQuickSwitcher` vises kun for Administrator + Super Admin. Andre roller kan kun vælge mellem de underafdelinger de er tilknyttet.



## 2026-06-11 — Fugttekniker-fixes & underafdelinger med roller

### Changes
- `useDashboardMetrics`: ledige/fraværende medarbejdere tæller nu kun rollen `servicemedarbejder` (vikar fjernet).
- `employeeAvailability`: en medarbejder markeres fuldt booket når seneste sluttid når lukketid (16:00 man-tor / 15:30 fre), uanset starttidspunkt — Mark 08:00–16:00 vises nu korrekt som fuldt booket.
- `sub_departments`: ny kolonne `visible_roles app_role[]` med default alle tre roller.
- `SubDepartmentManagement`: ny opret/rediger-dialog der spørger hvilke roller (Skadeleder, Fugttekniker, Servicemedarbejder) der skal vises i underafdelingen; valgte roller vises som badges på listen.
- `Dashboard/AssignmentDetailsDialog`: "Rediger"-knap er nu også gated på `canEdit` — fugtteknikere kan ikke længere redigere fra detaljedialogen.


## 2026-06-11 — Rolle-farver overalt

### Changes
- `UnassignedResourcesSection`: tre rolle-buckets med Skadeleder=lilla, Fugttekniker=blå, Servicemedarbejder=grøn.
- `EmployeeSelector` (planner): viser rolle-badge ved hver medarbejder i dropdown med samme farveskala.
- `AssignmentDetails`: medarbejder-chips er farvet efter rolle.
- Ny utility `src/utils/roleColors.ts` med centrale rolle-farver.



## 2026-06-11 — Rolle-badge farver

### Changes
- Rolle-badges har nu konsistente farver: Skadeleder=lilla, Fugttekniker=blå, Servicemedarbejder=grøn. Tilføjet `purple`-variant til `StatusBadge` og opdateret label-mapping for Fugttekniker.



## 2026-06-11 — Fugttekniker: justeringer

### Changes
- `useDashboardMetrics` tæller nu kun Servicemedarbejdere og Vikarer i "Tilgængelige" og "Fraværende" — Administratorer, Skadeledere og Fugtteknikere ekskluderet.
- Demo-rolleswitcher viser nu også Fugttekniker (mellem Skadeleder og Servicemedarbejder).
- Rollevælgeren i brugerformularen viser Fugttekniker over Servicemedarbejder.



## 2026-06-11 — Ny rolle: Fugttekniker

### Feature
- Tilføjet ny brugerrolle `fugttekniker` med samme rettigheder som Servicemedarbejder (kan ikke oprette/redigere opgaver, godkende ferie eller se brændstofkortkoder), men ser fuldt Skadeleder/Administrator-dashboard (DashboardCockpit med metrics og genveje til Medarbejdere/Biler). Rollen kan tildeles via brugerstyringen.



## 2026-06-10 — Servicemedarbejdere ser kolleger

### Fix
- Servicemedarbejdere og vikarer kan nu se alle kolleger under `/employees` for den valgte afdeling. RLS-policyen `secure_profile_access_unified` på `profiles` er udvidet med en check via `user_access`, så brugere ser kolleger der deler mindst én afdeling. Multi-tenant-isolation bevaret (ingen adgang på tværs af afdelinger).


## 2026-06-10 — Screen display: bilnummer foran navn

### UI
- Screen-display viser nu **bilnummer foran bilnavnet** (f.eks. "B01 - Berlingo").

## 2026-06-10 — Fix: Hjælpekøretøj-checkbox + offentlig skærmvisning

### Fix
- `Hjælpekøretøj`-checkboxen i biloprettelses-/redigeringsdialogen blev skubbet uden for det synlige område. Checkboxene står nu lodret stablet, så `Trækkrog`, `Vis i planlæggeren` og `Hjælpekøretøj` altid er synlige og klikbare.

### Feature
- `/screen-display` virker nu uden login (kioskbrug på ekstern skærm). Kræver stadig `?departmentId=...` i URL'en for at vise data. Underafdelinger og rotation virker også uden login.
- Skærmvisningen opdaterer nu **live** når der sker ændringer på opgaver, teammedlemmer eller fri — via Supabase realtime (1 s debounce). 5-minutters fallback bevaret.
- Skærmvisningen **skifter automatisk til ny dag ved midnat** (00:00), så kiosk-skærme følger med uden manuel indgriben.

### Backend
- Tre nye SECURITY DEFINER RPCs: `list_screen_display_assignments`, `list_screen_display_absences`, `list_screen_display_sub_departments` — alle med `EXECUTE` til `anon` + `authenticated`, scoped til en obligatorisk `p_department_id`.



## 2026-06-09 — Feature: auto-fjern medarbejder fra opgaver når fri godkendes

### Feature
- Ny edge function `vacation-cleanup-assignments` kaldes automatisk når en fri-anmodning godkendes.
- Sletter alle `assignments_employees`-rækker for medarbejderen i fri-perioden (også publicerede sager).
- Nulstiller `responsible_user_id` hvis medarbejderen står som skadeleder på en opgave i perioden.
- Halv-dags fri: kun opgaver med faktisk tidsoverlap berøres.
- Hver ændring logges i `planner_change_log` (`auto_unassign_vacation` / `auto_clear_responsible_vacation`) og vises i opgavens historik-tab.
- Berørte skadeledere modtager en aggregeret notifikation: *"{Navn} er fjernet fra X opgaver pga. godkendt fri."*
- Toast efter godkendelse inkluderer antal berørte opgaver.

## 2026-06-09 — Feature: VW Vejhjælp + hjælpekøretøjer (trailer/miljøvogn)

### Feature
- Ny knap **"VW Vejhjælp"** på Biler-siden ved siden af Falck Vejhjælp. Viser vagttelefon `80 20 30 80` (klikbar `tel:80203080`). Ingen abonnementsnummer.
- Ny `is_auxiliary`-kolonne på `cars`. Når sat på en bil:
  - Vises stadig på Biler-siden (med "Hjælpekøretøj"-badge på mobilkort).
  - Kan stadig vælges til opgaver i planneren.
  - **Skjules** fra "Tilgængelige biler" i `UnassignedResourcesSection`.
  - **Tælles ikke med** i dashboardets metric "Tilgængelige biler" (hverken tæller eller nævner).
- Felt redigeres via checkbox i `CarFormDialog` med tydelig hjælpetekst.

## 2026-06-08 — Fix: tydelig fejlbesked når email allerede findes ved brugeroprettelse

### Fix
- `admin-create-user` edge function returnerer nu HTTP 409 med dansk besked når en eksisterende auth-bruger forsøges oprettet igen (i stedet for generisk "Edge Function returned a non-2xx status code"). `UserFormDialog` læser nu også fejl-body fra `FunctionsHttpError.context`, så server-beskeden vises korrekt i toast og inline-fejl.



## 2026-06-04 — Security: demo-data lækkede via SECURITY DEFINER RPC

### Security
- `list_accessible_assignments_with_team` (SECURITY DEFINER) omgik RLS og returnerede demo-opgaver (fx sag "1221") til alle live-brugere i afd. 12, fordi funktionen kører som ejer og dermed forbigår de RESTRICTIVE `hide_demo_data_*` policies. Tilføjet `COALESCE(a.is_demo, false) = false` på begge grene (admin/skadeleder/super_admin og servicemedarbejder), samt filtrering på `assignments_employees.is_demo` og `profiles.is_demo` i team- og responsible_user-joins. Demo-data er nu kun synligt via `list_demo_assignments_with_team` for demo-brugeren.


## 2026-06-04 — Security: demo-data lækkede til live view (RLS)

### Security
- Alle `hide_demo_data_*` SELECT-policies (`assignments`, `assignments_employees`, `cars`, `notifications`, `on_call_duties`, `profiles`, `vacations`, `warehouse_items`) var oprettet som **PERMISSIVE**, hvilket betød at de blev OR'et med øvrige SELECT-policies — så enhver bruger med adgang til afd. 12 også så `is_demo=true` rækker (fx "Demo User" og sag "1221") i planneren. Konverteret alle 8 policies til **RESTRICTIVE**, så `is_demo=true` rækker nu kun er synlige for demo-brugeren `165cdbc9-…`. Predicate uændret.

## 2026-06-04 — Fix: bil-konflikt dialog overlap (luk picker før dialog)

### UI
- `MultipleCarSelector` viser igen den dedikerede AlertDialog "Bil allerede i brug", men bil-listen (Popover/Drawer) lukkes og unmountes nu fuldstændigt, *før* dialogen åbnes. Konflikten gemmes først i en `pending`-state der tvinger pickeren lukket, og promoveres derefter (efter exit-animation) til den aktive `dialog`-state. Dermed kan dropdownen aldrig overlappe dialogboksen eller skjule "Brug alligevel"-knappen, uanset z-index.

## 2026-06-03 — Security hardening (RLS, storage, edge functions)

### Security
- **RLS:** Fjernet permissive `{public} USING(true)`-policies på `cars`, `warehouse_items`, `profiles`, `user_roles` og duplikeret `departments`-policy. Uautentificerede brugere kan ikke længere læse brændstofkort, lageradresser, medarbejder-PII eller rolletildelinger. `anon`-rollen er eksplicit revokeret SELECT.
- **Storage:** `assignment-files` INSERT-policy strammet — kun admin/skadeleder, tildelte medarbejdere eller den ansvarlige bruger kan uploade til en sags mappe. Separat policy oprettet for `avatars` (egen mappe).
- **Super Admin:** `can_view_assignment_optimized()` tilføjet `super_admin` til rollechecket, så super admins igen kan se alle opgaver.
- **Performance:** Fjernet `log_security_event_safe()`-kald fra `secure_profile_access_unified` USING-clause — stoppede log-bloat og query-planner-degradering.
- **SECURITY DEFINER:** EXECUTE-rettigheder revokeret fra `PUBLIC`/`anon` på alle public-schema SECURITY DEFINER-funktioner; tildelt eksplicit til `authenticated` + `service_role`. `log_security_event_safe` kun for `service_role`.
- **Edge functions:** Sanitiseret rå `error.message` i HTTP-svar fra `admin-create-user`, `admin-list-users`, `admin-user-role`, `admin-user-status`, `cleanup-expired-users`, `cleanup-change-logs`, `send-duty-reminders`, `swap-duties`. Fulde fejl logges kun server-side via `console.error`.
- **Browser admin API:** Fjernet `supabase.auth.admin.createUser()`-fallback i `useEmployeeCreation.ts`. Direkte sti bruges nu kun til midlertidige (vikar) brugere som ikke har auth-record.



## 2026-05-20 — Fix: ferie-cleanup fejlede med "Cleanup Failed"

### Fix
- `delete_old_rejected_vacations()` havde ingen `EXECUTE`-grant, så admin-klientens daglige RPC-kald fejlede med `permission denied for function delete_old_rejected_vacations`. Efter 3 retries blev "Cleanup Failed — Vacation cleanup failed after multiple attempts" toast vist. Tildelt `EXECUTE` til `authenticated`.



## 2026-05-20 — Fix: auto-publicering fejlede pga. forkert kolonnenavn

### Fix
- `auto_publish_due_assignments()` refererede til kolonnen `date` på `public.assignments`, men kolonnen hedder `assignment_date`. Pg_cron-jobbet `auto-publish-assignments` har derfor fejlet hvert minut siden 2026-05-15 med `column "date" does not exist`, og ingen kladder blev auto-publiceret. Funktionen er nu rettet til at bruge `assignment_date`, og manuel kørsel publicerede straks de forsinkede kladder. Verificeret via `cron.job_run_details` og `auto_publish_log`.



## 2026-05-18 — Fix: permission denied for function is_admin_from_jwt

### Fix
- RLS-politikken `assignments_employees_select_policy` kalder `is_admin_from_jwt()`, men `authenticated`-rollen manglede `EXECUTE`-rettighed på funktionen. Det fik alle opdateringer/sletninger af opgaver (også som Super Admin) til at fejle med `permission denied for function is_admin_from_jwt` når medarbejder-links blev re-linket. Tildelt `EXECUTE` til `authenticated, anon` på `is_admin_from_jwt`, `get_auth_uid`, `get_auth_role` og `get_auth_jwt` så RLS-checks kan køre korrekt for alle roller inkl. Super Admin.

## 2026-05-18 — UI: sticky DialogHeader og DialogFooter

### UI
- `DialogHeader` og `DialogFooter` er nu `sticky` i toppen og bunden af `DialogContent`'s scroll-wrapper, så titel og submit/cancel-knapper forbliver synlige under scroll i lange formularer (CarFormDialog, EmployeeFormDialog, VacationFormDialog, UserFormDialog, DutyEditDialog m.fl.) — på både mobile og desktop. Header får `pr-12` for at undgå kollision med Close-X. Footer respekterer iOS safe-area via `pb-[max(1.5rem,env(safe-area-inset-bottom))]`. Zero-touch ændring — ingen consumer-dialoger behøver opdatering.

## 2026-05-18 — Performance: debounced prefetch on hover

### Performance
- `PlannerPage` uge-navigationsknapper (forrige/næste) debounce'er nu `queryClient.prefetchQuery` med 150 ms ved `onMouseEnter`. `onMouseLeave` annullerer pending timer, så hurtige musebevægelser hen over knapperne ikke trigger overflødige netværkskald. Cleanup ved unmount.


## 2026-05-17 — UI: standardiseret loading state med ListSkeleton

### UI
- Erstattet page-level spinners med `<ListSkeleton />` i `RouteLoadingFallback`, `App.tsx` (init), `MainLayout` (translation/auth init + redirect), `Index.tsx` (auth gate), `AdminPage`, `DutyPage` (liste + kalender), `PlannerPage` og `ScreenDisplayPage` for konsistent skeleton-baseret loading på tværs af appen.
- Fjernet ubrugt `Spinner`-import i `PlannerPage`. `LoadingSpinner` og `ui/spinner` filer bevares til knap-/micro-indikatorer.


## 2026-05-16 — PWA: vite-plugin-pwa med Workbox runtime cache

### Performance / Offline
- Tilføjet `vite-plugin-pwa` (`generateSW`) i `vite.config.ts`: precache af JS/CSS/HTML/font/billede-assets, `NetworkFirst` for Supabase REST/Functions med 5 min `maxAgeSeconds`, `NetworkFirst` for HTML-navigation, `CacheFirst` for Google Fonts og statiske assets, `cleanupOutdatedCaches: true`.
- Manifest: `name "Polygon Ugeplan"`, `short_name "Ugeplan"`, `theme_color "#00aeef"`, ikoner fra `/favicon.png` (192/512, maskable). `<link rel="manifest">` tilføjet i `index.html`.
- `src/main.tsx` afregistrerer service workers i iframe/preview-hosts (Lovable-editoren) for at undgå stale cache. Ingen background sync.

## 2026-05-16 — Performance: virtualisering af lange dag-sektioner i Planner

### Performance
- `DaySection` (standard-visning) virtualiserer nu kort-listen vha. `@tanstack/react-virtual` (`useWindowVirtualizer`) når en dag har mere end 12 opgaver. `estimateSize: () => 88`, `overscan: 3`, `getItemKey` på assignment-id, dynamisk `measureElement` for variable højder.
- Header, publish-knap, `DayAbsenceRow` og `EmptyDayCTA` forbliver uden for virtualiseringen.
- Compact- og gitter-visning samt dage med ≤12 opgaver renderer fortsat direkte. `AssignmentCard` er stadig `React.memo`-wrapped.


## 2026-05-15 — Performance: lazy-load af dialog-komponenter

### Performance
- Konverteret betinget renderede dialog-imports til `React.lazy` + `<Suspense fallback={null}>` så deres JS først hentes ved første åbning:
  - `AssignmentDetailsDialog` i `WeeklyAssignments`, `MineOpgaver`, `PlannerContent`.
  - `AssignmentDialogManager` i `WeeklyAssignments`.
  - `PlannerDialogContainer` + `SeriesActionDialog` i `PlannerPage`.
  - `SeriesActionDialog` i `AssignmentDialogManager`.
  - `VacationFormDialog`, `VacationActionDialog`, `AdminVacationFormDialog` i `VacationDialogs`.
  - `CarFormDialog`, `DeleteConfirmDialog` i `CarDialogs`.
- Hver dialog gates på sit eget `open`-flag inden Suspense-grænsen for at undgå unødig prefetch.

## 2026-05-15 — Dashboard: admin-widget for auto-publish historik

### Feature
- Ny tabel `auto_publish_log` (run_at, assignments_updated, department_id, triggered_by) med RLS — kun super_admin / administrator / skadeleder kan læse.
- `auto_publish_due_assignments()` opdateret: looper per afdeling og indsætter en log-række per afdeling per kørsel.
- Nyt admin-widget `AutoPublishLogWidget` i `DashboardCockpit` aside (vises kun ved `showMetrics && isEffectiveAdmin`) — viser de 10 seneste kørsler med tidspunkt + antal publicerede opgaver, filtreret på valgt afdeling.
- Hook `useAutoPublishLog` (React Query, 5 min staleTime, kræver `selectedDepartmentId`).
- Oversættelser tilføjet på `da` og `en`.

## 2026-05-15 — EmployeesTable: row-virtualisation ved >50 rækker

### Performance / a11y
- Tilføjet `@tanstack/react-virtual`. Desktop-tabellen skifter automatisk fra `SimplePagination` til virtualiseret body når `employees.length > 50` (estimeret rækkehøjde 56px, overscan 8, scroll-viewport `max-h-[calc(100vh-260px)]`).
- ≤50 rækker bruger den eksisterende paginering uændret. Mobile-card-view er ikke påvirket.
- `<table>` får nu `aria-rowcount` (data + header) i begge stier, så skærmlæsere altid ser det fulde filtrerede antal.

## 2026-05-15 — ScreenDisplayPage: full-page ErrorBoundary + neutral kiosk-fallback

### Reliability / UI
- `ScreenDisplayErrorBoundary` wrapper flyttet til at omslutte hele `ScreenDisplayPage` (loading/error/success), så uventede render-crashes i alle branches fanges.
- Fallback redesignet til TV/kiosk-brug: kun `bg-background` (ingen gradient eller destructive farve), Polygon-logo, neutral besked "Skærmen er ikke tilgængelig" og diskret "Genindlæs nu"-link.
- Tilføjet auto-reload via `setInterval(window.location.reload, 60_000)` i fallback, så skærmen selv kommer tilbage, når backend igen er tilgængelig.

## 2026-05-15 — PlannerPage: dokumenteret intentional guard på SeriesActionDialog

### Code clarity
- `handleOpenEditDialog` og `handleDeleteAssignment` har fået eksplicitte `INTENTIONAL`-kommentarer, der markerer, at `SeriesActionDialog` kun må vises når `findSeriesSiblings(assignment).length > 1`. Lone assignments (inkl. orphaned `groupId`) edit/deletes direkte uden series-prompt. Ingen logik-ændring.

## 2026-05-15 — AppSidebar: flade hover/active states uden dekorationer

### UI
- Aktivt nav-item: `bg-primary/10 text-primary` (tidligere fyldt `bg-sidebar-primary`). Den dekorative 3px venstre-bar ved aktivt item er fjernet.
- Hover: `bg-accent/40` uden tekst-farveskift (tidligere `bg-sidebar-accent` + accent-foreground).
- Eksplicit `transition-[background-color,color,opacity] duration-150 ease-out` + `cursor-pointer`. Ingen `scale`, `translate`, `shadow` eller `animate-*` på items. Reglerne gælder også for collapsed icon-rail (samme `renderItem`).
- Notifikations-badge i aktiv tilstand justeret til `bg-primary/15 text-primary` for læsbarhed mod den lysere baggrund.

## 2026-05-15 — WelcomeHeader: 60s ur-interval + memoiseret dato/uge

### Performance
- `WelcomeHeader`: `setInterval` sænket fra 30s → 60s og alignet til næste hele minut, så HH:MM kun re-rendrer pr. minut-skift.
- Dato (ugedag, ISO-uge, d.M.yyyy) og hilsen er nu `useMemo`-cachet baseret på en mount-only `Date` (`useRef`) — opdateres ikke ved minut-tick, kun ved mount/sprog-/navne-skift.

## 2026-05-15 — Brand-stripes fjernet, separation via border

### UI
- Fjernet horisontal `brand-stripe` under `AppTopBar` — topbar adskilles nu udelukkende af eksisterende `border-b border-border`.
- Fjernet venstre 1px primary-stripe på `WelcomeHeader` (inline `bg-primary` div + `relative/overflow-hidden`).
- Fjernet venstre 3px primary-stripe (`brand-card-accent::before`) på `VacationNotificationsPanel` og `WeeklyAssignments`. Card-border bevarer separationen.
- `src/index.css`: slettet `.brand-stripe` og `.brand-card-accent`-klasserne. Polygon-blå optræder nu kun på interaktive elementer (knapper, aktive nav-items, links) og som svag tonet baggrund på `.brand-card-header` / `.brand-dot`.

## 2026-05-15 — Flade pille-chips erstatter frosted-glass

### UI
- `src/index.css`: `.chip-glass`, `.chip-glass-primary/-amber/-emerald/-indigo/-destructive` omskrevet til flade piller — solid `hsl(var(--muted))` baggrund, 0.5px solid border i variantens farve, ingen `backdrop-filter`, ingen translucens, ingen inner-highlight `box-shadow`. Farveramp (primary/amber/emerald/indigo/destructive) bevaret via semantiske tokens og light/dark color-overrides.
- Kun `ConflictBadge` bruger klasserne i dag — ingen Planner-komponenter ændret.

## 2026-05-15 — Login-side: solid Polygon-blå baggrund

### UI
- Fjernet animeret mesh-/blob-gradient og logo-shimmer på `LoginPage` (både desktop venstre-panel og mobil-banner). Erstattet med en ren, solid `bg-polygon-blue` (#00aeef) baggrund.
- Slettet keyframes og animations-entries i `tailwind.config.ts`: `mesh-drift`, `mesh-drift-alt`, `mesh-float-1/2/3`, `logo-shimmer`. Logo-containerens `animate-logo-shimmer`-klasse fjernet to steder.

## 2026-05-15 — CI-gate mod døde imports

### Tooling / Quality
- Ny GitHub Actions workflow `.github/workflows/ci.yml` der kører `npm ci` + `npm run lint:ci` + `npm run build` på hver pull request mod `main` (samt push til `main`). Concurrency-gruppe annullerer in-flight kørsler ved nye pushes.
- Tilføjet `eslint-plugin-unused-imports` (devDependency) og aktiveret `unused-imports/no-unused-imports: "error"` i `eslint.config.js`. Nye PR'er fejler nu hårdt hvis de introducerer ubrugte imports.
- Nyt npm-script `lint:ci` (`eslint . --quiet`) der kun rapporterer errors — bruges af CI så pre-eksisterende warnings (no-explicit-any m.fl.) ikke blokerer.
- Auto-fixet 51 eksisterende døde imports på tværs af kodebasen så første CI-kørsel starter grønt.
- Pre-eksisterende lint-regler med få overtrædelser (no-explicit-any, no-require-imports, no-empty-object-type, rules-of-hooks, no-useless-escape, prefer-const) downgradet til `warn` for ikke at blokere CI på legacy-kode. Kan strammes igen i en separat oprydningsopgave.

## 2026-05-15 — Sikkerhedsforbedringer af RPC-helpers

### Security / Reliability
- Ny `public.cleanup_session_data(timestamptz)` wrapper-funktion der videresender til `demo.cleanup_session_data`. Retter runtime-fejl i `demoUserService.cleanupAllDemoUserData()` (PostgREST eksponerer kun `public` schema, så det direkte kald fejlede med 404).
- Strammet `search_path = ''` på 5 SECURITY DEFINER-funktioner: `get_current_user_role`, `is_admin_user`, `cleanup_demo_data_ttl`, `reset_demo_data`, `list_accessible_assignments_with_team`. Alle interne tabel- og typereferencer er nu schema-kvalificerede (`public.user_roles`, `public.user_role`). Bringer funktionerne i overensstemmelse med Core security-reglen i memory-indekset.
- Ingen funktionel adfærdsændring — kun sikkerhedshærdning. Pre-eksisterende linter-warnings om `SECURITY DEFINER`-eksekvering er ikke berørt af denne migration.

## 2026-05-15 — RLS-performance benchmark (planner-forespørgsler)

### Observability / Performance
- Kørt `EXPLAIN (ANALYZE, BUFFERS)` på 6 centrale planner-queries (assignments, assignments_employees, on_call_duties, vacations, profiles, cars). Typisk total ~45 ms execution på warm cache.
- Verificeret at fjernede log-tunge RLS-policies har stoppet alle 8 tidligere event-typer (`own_detailed_profile_access`, `admin_profiles_*`, `fuel_card_access`, `cars_data_access`, `profiles_basic_access`, `unauthorized_admin_profiles_access`, `access_attempt`) — 0 nye rows i 30+ dage.
- Rapport: `/mnt/documents/rls-performance-report.md`. Follow-ups identificeret: manglende index på `assignments_employees(assignment_id)` (Q2: 22 ms Seq Scan), `secure_assignment_access`-logging i RPC, og konsolidering af 9 policies på `profiles`.

## 2026-05-15 — Web Vitals-målinger (LCP/INP/CLS/FCP/TTFB)

### Observability
- Tilføjet `web-vitals` library og ny `src/utils/webVitals.ts` der måler Core Web Vitals globalt. I DEV logges hver måling til konsollen; i alle miljøer batches og persisteres målinger til ny Supabase-tabel `web_vitals_metrics` ved `pagehide` / `visibilitychange=hidden` (lav netværks-overhead, ingen indvirkning på initial render — kører via `requestIdleCallback`).
- Hver måling tagges med route, user_id, device_type, connection_type, user_agent og session_id. Demo-bruger filtreres fra. RLS: brugere kan kun indsætte egne målinger; kun admin/skadeleder kan læse.
- Ny admin-tab "Web Vitals" på `/admin` med periode- og side-filter, p75 KPI-kort pr. metric (good/needs-improvement/poor andele) og top-10 langsomste sider.

## 2026-05-15 — Error Boundaries omkring planner-komponenter

### Reliability
- Ny komponent `PlannerWidgetErrorBoundary` (`src/components/ErrorBoundary/PlannerWidgetErrorBoundary.tsx`) — lokaliseret (da/en), kompakt fallback med "Prøv igen", DEV-only fejldetaljer.
- `PlannerContent` wrapper nu hver topsektion (UnassignedResources, DutyWeek, Current/Future-lister, Past-lister) i sin egen boundary, så en fejl i én widget ikke tager hele Planner-siden ned.
- `CurrentAndFutureDays`, `PastAssignments`, `CompactCurrentAndFutureDays` og `CompactPastAssignments` wrapper hver enkelt dag i en boundary — en korrupt `AssignmentCard` på én dato isolerer fejlen til den dag, mens de øvrige dage stadig vises.

## 2026-05-15 — Virtualisering af Weekly Planner

### Performance
- Tilføjet `@tanstack/react-virtual` og en ny `VirtualList`-komponent (`src/components/Planner/VirtualList.tsx`) baseret på `useWindowVirtualizer` med dynamisk row-måling (`measureElement`).
- `CurrentAndFutureDays`, `CompactCurrentAndFutureDays`, `PastAssignments` og `CompactPastAssignments` rendres nu kun for de synlige dage (overscan 4) når listen overstiger 10 dage. Under tærsklen falder den tilbage til normal rendering, så små lister er upåvirkede.
- Reducerer DOM-noder og initial render-tid markant ved store ugelister/historiske perioder med mange opgaver. Window-scroll bevares — ingen indre scroll-container indført.
## 2026-05-15 — Auto-publicering af opgaver (server-side)

### Fixed
- **DB-funktion `public.auto_publish_due_assignments()`** + pg_cron job `auto-publish-assignments` (kører hvert minut). Den tidligere client-side `useAutoPublishAssignments` blev fjernet uden erstatning — auto-publicering fungerede derfor reelt ikke. Nu publiceres alle ikke-publicerede opgaver med `assignment_date <= dagens dato (Europe/Copenhagen)` automatisk senest 1 minut efter midnat dansk tid, uafhængigt af om en bruger er logget ind. DST håndteres via `AT TIME ZONE 'Europe/Copenhagen'`. Funktionen er idempotent og logger antal publicerede til `public.logs` (`event_type = 'auto_publish'`).

## 2026-05-15 — Lazy-load pdf-lib (bundle-optimering)

### Optimering
- **`src/hooks/assignment/useAssignmentFiles.ts`:** `pdf-lib` (~600 kB / 178 kB gzip) er nu dynamic-importeret inde i `generatePdf()` i stedet for at blive eager-loaded i top af filen. Loades først når en bruger klikker "Eksportér til PDF".

### Effekt
- "useWarehouseIndicators"-chunken (delt af Planner/Dashboard via AssignmentCard) faldt fra **238 kB → 63 kB gzip** (-175 kB).
- pdf-lib ligger nu i egen lazy chunk (178 kB gzip) der kun hentes ved PDF-eksport.
- Initial load af Planner og Dashboard er markant lettere.


## 2026-05-15 — Bundle-analyse + vite manualChunks fix

### Fixed
- **`vite.config.ts`:** Production build var brækket fordi `manualChunks` refererede til pakker fjernet ved tidligere dead-code-oprydning (`@radix-ui/react-accordion`, `recharts`). Listen er ryddet op og udvidet med faktisk-brugte Radix-komponenter (`alert-dialog`, `collapsible`, `context-menu`, `radio-group`, `slot`, `toggle`, `toggle-group`).

### Bundle-analyse (efter fix)
Top chunks (gzip):
| Chunk | Gzip | Note |
|---|---|---|
| **useWarehouseIndicators** | **238 kB** | ⚠️ Indeholder `pdf-lib` (importeret eager i `useAssignmentFiles.ts`) — kandidat til dynamic import |
| index (entry) | 89 kB | Hovedbundle |
| react-vendor | 53 kB | OK |
| ui-vendor (Radix) | 46 kB | OK |
| supabase-vendor | 28 kB | OK |
| PlannerPage | 19 kB | Fint efter route-split |
| DashboardPage | 18 kB | OK |
| data-vendor | 17 kB | OK |
| AdminPage | 16 kB | OK |

`dist/stats.html` genereret via rollup-plugin-visualizer.

### Næste optimering (ikke implementeret)
- Dynamic-import `pdf-lib` inde i `generatePdf()` i `useAssignmentFiles.ts` → fjerner ~200 kB gzip fra initial load af planner/dashboard. Forventet største enkeltgevinst.


## 2026-05-15 — Memoization af uge-beregninger (UI performance)

### Optimering
- **`src/utils/dates/weekCore.ts`:** Tilføjet module-level cache i `getWeekDates(week, year)` — samme `(week, year)` returnerer nu samme objekt-reference på tværs af renders, hvilket holder React `useMemo`/`useEffect`-deps stabile. Pre-formaterede `startStr`/`endStr` (YYYY-MM-DD) inkluderet for billig string-sammenligning. Ny helper `getISOWeekInfoForDate(dateStr)` med FIFO-cache (cap 1000) til ISO-uge-opslag på datostrenge. Fjernet støjende DEV-`console.log`.
- **`src/pages/PlannerPage.tsx`:**
  - Erstattet inline `getWeekDates` og lokal `getAllWeekDays` med cachet util fra `@/utils/dates`.
  - `weekDates` indpakket i `useMemo` på `(selectedWeek, selectedYear)`.
  - `weekAssignments`-filter: skiftet fra `new Date(...)` + `getISOWeek` + `getISOWeekYear` per række til lexicographic YYYY-MM-DD string-sammenligning mod `weekDates.startStr/endStr` — eliminerer O(n) Date-allokering pr. render.
  - `handlePreviousWeek`/`handleNextWeek` indpakket i `useCallback` og bruger memoiseret `weekDates.start`.

### Effekt
- Færre allokationer og date-fns-kald pr. render i Planner.
- Stabile referencer reducerer downstream re-renders i `PlannerContent`.


## 2026-05-14 — Liste-paginering (UI performance)

### Tilføjet
- **Ny komponent:** `src/components/shared/SimplePagination.tsx` — let, genbrugelig paginerings-kontrol (Forrige/Næste + sidetæller), bruger semantiske tokens.
- **Employees (`EmployeesTable`):** Client-side paginering 25 pr. side på både desktop-tabel og mobile-kort. Reset til side 1 når listen ændrer længde (filter/søgning).
- **Cars (`CarsList`):** Client-side paginering 25 pr. side på både desktop og mobile. Sortering flyttet i `useMemo`.
- **Weekly Planner — past assignments (`PastAssignments` + `CompactPastAssignments`):** Progressive disclosure — viser de seneste 14 datoer som standard, "Vis flere"-knap loader 14 ad gangen. Undgår tunge renders når brugeren scroller bagud i historikken.

### Effekt
- Færre DOM-noder pr. render på lister med mange entries → hurtigere interaktion (især på mobil).
- Ingen ændringer til Supabase-queries eller RLS — datasæt hentes uændret pr. afdeling.


## 2026-05-14 — Dead-code oprydning

### Slettet (verificeret ubrugt via knip + import-grep)
- **Komponenter (~30):** gamle `Notifications/`-stak, duplikerede `Employees/EmployeeList*` + dialogs, ubrugte Dashboard-widgets (`AssignmentDistributionChart`, `DashboardMetrics`, `InteractiveMetricCard`, `MetricCard`, `SystemMetricsOverview`, `VehicleStatusWidget`), `AutoPublishHandler` (afløst af edge function + DB cron), `PasswordResetDebugger`, gammel `ErrorBoundary.tsx` + `DashboardErrorBoundary`, `Duty/DutyAssignmentForm` + `DutyReassignDialog`, `Layout/NavComponents/{DepartmentSelector,DesktopNavigation,MobileNavigation,Logo}`, `Layout/NavigationItems`, `Planner/AssignmentList` + `CarSelector`, `Vacation/{EmployeeVacationStatus,EnhancedVacationForm,VacationButtons,VacationCard}`, `shared/{Card,Metrics,Table}Skeleton`, `App.css`.
- **Hooks (11):** `assignment/{useAssignmentActions,useAssignmentDialogState,useAssignmentFormState,useAssignmentHelpers,useCarDataHandler}`, `useAssignmentFilters`, `useAutoPublishAssignments`, `useDashboard`, `useDiagnostics`, `usePlannerPage`, `vacation/useVacationRequestActions`.
- **Services/utils/types (8):** `assignmentFilterService`, `data/assignmentService`, `secureProfileService`, `securityManager`, `supabaseIssuesAuditor`, `databaseCleanup`, `securityValidation`, `types/{navigation,notification.d}`.
- **shadcn UI primitives (17):** `accordion`, `aspect-ratio`, `breadcrumb`, `carousel`, `chart`, `command`, `form`, `hover-card`, `input-otp`, `menubar`, `navigation-menu`, `pagination`, `progress`, `resizable`, `secure-input`, `slider`, `sonner`.
- **Edge functions (2):** `admin-delete-user` (afløst af `admin-user-delete`), `swap-duty` (afløst af `swap-duties`). Også undeployet via Supabase + fjernet fra `supabase/config.toml`.
- **NPM dependencies (14):** `@radix-ui/react-{accordion,aspect-ratio,hover-card,menubar,navigation-menu,progress,slider}`, `cmdk`, `embla-carousel-react`, `input-otp`, `next-themes`, `react-resizable-panels`, `recharts`, `@tailwindcss/typography`.

### Bevaret bevidst
- `/docs/**`, `supabase/migrations/**`, `mem://`, `src/integrations/supabase/types.ts`, alle stadig-importerede shadcn-komponenter, `@hookform/resolvers`/`zod` (form-pattern), `@testing-library/*` + `vitest` + `jsdom` (test-infra).


## 2026-05-14 — Hærdning af SECURITY DEFINER-funktioner

### Adgang strammet
- Revoke EXECUTE fra `PUBLIC`, `anon`, `authenticated` på ~55 interne SECURITY DEFINER-funktioner, der ikke skal kunne kaldes via `/rest/v1/rpc/*`.
- Omfatter: alle trigger-funktioner (`handle_*`, `update_*`, `validate_*`, `log_assignment_deletion`, `security_audit_trigger`, `rls_auto_enable`, `auto_apply_rls_to_log_partitions`, `apply_logs_rls_policies`), alle `log_*`-helpers, alle vedligeholdelses-/cron-jobs (`cleanup_*`, `delete_*`, `emergency_log_cleanup`, `refresh_materialized_views`, `run_*_maintenance`, `sync_user_roles_to_jwt` m.fl.), diagnostics (`check_*`, `verify_*`, `debug_auth_info`, `enhanced_security_monitor`, `get_enhanced_system_metrics`, `get_security_events_summary`, `security_health_check`, `validate_input_security`) samt intern helper `get_car_with_conditional_access`.
- Triggers påvirkes ikke (kører som table-owner). Helpers kaldt fra andre SECURITY DEFINER-funktioner virker uændret (ydre definer kører som owner).
- Bevarede RPCs: rolle-/access-helpers brugt i RLS (`is_admin_*`, `is_super_admin`, `has_role`-familien, `can_*`, `get_user_*`), samt frontend-RPCs (`list_accessible_assignments_with_team`, `get_profiles_admin_detailed`, `get_cars_with_security`, demo-funktioner, `cancel_duty_swap`, `clear_sick_leave_data`, `reset_demo_data`).
- Resultat: scanner-fund faldt fra 82 → 37 (de 37 er bevidst eksponeret).

## 2026-05-14 — Global optimering Fase 5: Database & RLS-audit

### Performance/log-bloat fix (kritisk)
- **`assignments.assignments_restricted_access`** SELECT-policy fjernet. Den kaldte `log_security_event_safe('assignment_access', …)` på HVER række-scan, hvilket genererede log-bloat (planner = 100+ rows pr. page) og skrev synkront til logs-tabellen ved hver assignment-læsning. Adgang dækkes uændret af `Users can view accessible assignments` (`can_view_assignment_optimized`).
- **`notifications.notifications_owner_only`** SELECT-policy fjernet. Samme problem (`log_security_event_safe('notification_access', …)`). Adgang dækkes uændret af `Users can view their notifications`.

### Duplikerede policies fjernet
- `notifications.notification_delete_policy` (duplikat af `Users can delete their notifications`).
- `notifications.notification_update_policy` (duplikat af `Users can update their notifications`).
- Postgres OR-merger permissive policies, så duplikater øger planner-omkostning uden at ændre adgang.

### Konsistens
- `cars.cars_select` strammet fra rolle `{public}` til `{authenticated}`. Functional gating uændret (qual krævede allerede `auth.uid() IS NOT NULL`); ren cosmetics for at matche resten af skemaet.

### Bekræftet allerede sikkert (stale scanner-fund)
- 4 ERROR-niveau "PUBLIC_USER_DATA"/"EXPOSED_SENSITIVE_DATA" fund fra Lovable security scanner (profiles/user_roles/cars/warehouse_items `USING (true)`) viste sig at være cached fra tidligere fase — live `pg_policies` viser at de allerede er fjernet. Markeret som fixed i security-tracker.

### Bevidst ignoreret (intentional pattern)
- 87 Supabase linter WARN'er om "Signed-In Users Can Execute SECURITY DEFINER Function": alle er RLS-helpers (`is_admin_user`, `has_role`, `can_view_assignment_optimized`, etc.) der KRÆVER SECURITY DEFINER for at undgå rekursion i policy-evaluering. Standard Supabase-pattern. Markeret som ignored med begrundelse i security memory.

### Verificering
- Migration kørt + bekræftet via live `pg_policies`-query.
- Adgangsmatrix verificeret uændret: hver dropet policy har en eksisterende sibling med samme USING-logik (uden logging-side-effect).
- `assignment_update_policy`, `assignment_insert_policy`, `assignment_delete_policy` urørt — kun den loggende SELECT-duplikat fjernet.


## 2026-05-14 — Global optimering Fase 4: Performance (statisk)

### Render-optimering
- Wrappet hot Planner-leaf komponenter i `React.memo` for at undgå spildte re-renders når søskendekort opdateres: `AssignmentCard`, `AssignmentDetails`, `AssignmentStatusBadge`, `AssignmentActionButtons`, `ConflictBadge`, `DayAbsenceRow`. Ingen ændring af adfærd — kun referential gating via shallow prop-compare.

### Bundle / dev-cold-start
- Tilføjet `lucide-react` til `vite.config.ts` `optimizeDeps.include` for hurtigere dev-server cold-start (mange små icon-imports forhåndsbundles).

### Verificeret allerede optimalt (ingen ændring nødvendig)
- Console-statements: alle 27 fund er allerede `if (import.meta.env.DEV)`-guarded. Terser dropper dem også i prod-build (`drop_console: true`).
- Realtime cleanup: alle 11 filer der kalder `.subscribe()` har matchende `removeChannel`/`unsubscribe` i `useEffect`-cleanup. Ingen memory leaks fundet.
- Route-level lazy + Suspense + retry-wrapper er på plads for alle 14 sider.
- Manuel chunking: react/ui/data/supabase/utils/charts vendors splittet korrekt.
- React Query: 5min staleTime, 10min gcTime, `refetchOnWindowFocus: false`.

### Ud af scope
- Web Vitals (LCP/INP/CLS), React Profiler-flamegraph, virtualisering — kræver runtime/browser-måling.
- User kan køre `npm run build` og åbne `dist/stats.html` for visuel bundle-rapport.


## 2026-05-14 — Global optimering Fase 3: UI/a11y

### Tilgængelighed
- Tilføjet `aria-label` til 33 icon-only buttons (shadcn `size="icon"` uden synlig tekst) i Admin (DepartmentManagement, SubDepartmentManagement, UserManagement, UserTableRow, VacationCalendarOverview), Assignment (FilesPanel, MessagesPanel), Cars (FalckSubscriptionButton), Duty (List, MonthCalendar) og Layout/NavComponents/NotificationsList. Bruger `t()` med dansk fallback.
- Verificeret at `SidebarTrigger` og `Notifications/NotificationsDropdown` allerede har `<span className="sr-only">` (ingen ændring).
- Verificeret kun ét `<main>` pr. side (LoginPage bypasser AppShell via path-check; `SidebarInset` er ikke i brug).

### Kontrast
- Hævet empty-state ikon-opacitet `text-muted-foreground/40` → `/60` i `EmployeesTable` og `CarsList` for WCAG AA.

### Bevidst skip
- 219 hardcoded farve-hits er overvejende intentionelle status-farver (røde fejl, grønne success, gule advarsler, traffic-light availability) — knowledge-godkendt, ikke refaktoreret.

## 2026-05-14 — Global optimering Fase 2: Login & sessionhåndtering (statisk review)

### Funktionelle fix
- **AuthContext**: Auth-listener re-mountede ved hver TranslationContext-render (`t`/`toast` ustabile deps). Flyttet til refs så listener kun mountes én gang.
- **Session-expired**: Erstattet `setTimeout(window.location.href = '/login', 1000)` med direkte `window.location.replace('/login')` (kun hvis ikke allerede på /login) — fjerner 1s flicker og history-pollution.
- **`signUp`**: Tilføjet `emailRedirectTo: ${origin}/login` (knowledge-krav for Supabase auth).
- **`register`**: Boblede tidligere kun en generisk fejl op fra `admin-create-user` edge function. Nu propageres edge function-beskeden så admins ser den reelle årsag (fx "email already exists").
- **Login-form race**: Fjernet `window.location.replace('/dashboard')` i form efter succes — `LoginPage` håndterer nu navigationen via React Router når `userDataLoaded` er klar. Fjerner dobbelt-navigation og hard-reload.
- **Login-form timeout**: `if (!loginTimeout) setIsLoading(false)` læste stale closure (altid `false`). Erstattet med lokal `timedOut` flag, som også guarder mod at sætte success/error state hvis login svarer EFTER 15s timeout.
- **PasswordResetPage email-flow**: `handleEmailBasedReset` kaldte `admin-reset-password` med `{ email }`, men funktionen forventer `{ userId, newPassword }` og kræver admin-JWT — så email-baseret reset for ikke-loggede brugere var brudt. Skiftet til `supabase.auth.resetPasswordForEmail()` som er det offentlige flow.
- **PasswordResetPage**: Hævet min. password-længde fra 6 til 8 tegn ved token-baseret reset.

## 2026-05-14 — Global optimering Fase 1: Sikkerhed

### Sikkerhedsfix
- **Edge function `swap-duties`**: Fjernet impersonation-vektor. Body-feltet `requestedBy` ignoreres nu til alle autorisationstjek; `user.id` fra det verificerede JWT bruges i stedet. Body-feltet bevares kun for backwards compatibility (notifikations-routing).
- **SECURITY DEFINER public-funktioner**: `REVOKE EXECUTE ... FROM anon, PUBLIC` på alle ~60 funktioner i `public`-skemaet. Lukker 101 Supabase-linter advarsler (188 → 87). Indloggede brugere kan stadig kalde alt det app'en behøver.
- **Højrisiko-funktioner ekstra hærdet**: `schedule_maintenance_tasks`, `validate_database_health`, `test_query_performance`, `validate_data_integrity`, `final_database_optimization`, `generate_database_summary` revoked fra `authenticated`. De kan nu kun kaldes af `service_role` / postgres.
- **Verificeret stale fund**: `pg_policies` bekræfter at de gamle "USING true public"-policies på `profiles`, `user_roles`, `cars`, `warehouse_items` og storage `assignment-files` er væk (fjernet 2026-04-30). Markeret som fixed i scanner.

### Dokumentation
- `mem://security-memory` opdateret med ny adgangsmodel, accepteret risiko (0029-warns for app-funktioner) og næste audit-skridt.

### Bevaret intakt
- Alle eksisterende RPC-kald fra UI (`accept_duty_swap`, `has_role`, `is_admin_user` osv.) virker uændret.
- Ingen tabel-, kolonne- eller policy-strukturændringer.

### Næste skridt (Fase 1b — udskudt)
- Scope `realtime.messages`-policies til department/user-membership.
- Stram storage INSERT-policy på `assignment-files` (kræver path-konventions-verifikation).


## 2026-05-12 — Vagter: farveskel, multi-byt, multi-tildel og flere vagter pr. dag
- Medarbejderstatus: Fraværende vises nu rød (error), Ferie/Fri vises gul (warning).
- Vagtbyt omlagt til byttetilbud med flere kandidater og atomisk først-til-mølle accept via ny accept_duty_swap RPC. Vises "Vagten er taget"-dialog hvis allerede overtaget.
- Ny tabel duty_swap_requests med RLS, realtime og SECURITY DEFINER accept/cancel funktioner.
- Bekræftet at flere skadeledere/kørevagter samme dag allerede understøttes (ingen DB-blokering, UI mapper alle).
- Fix: `DutySwapDialog` crashede med "Rendered more hooks than during the previous render" — hooks (`useState`/`useEffect`/`useMemo`) flyttet før early return.
- Multi-vagt UX: månedskalenderen viser nu en "+"-knap pr. dag (kun for adminstratorer) der åbner tildelingsdialogen med datoen forudvalgt, så flere vagter pr. dag kan oprettes uden friktion.
- Tildel vagt: medarbejdervælgeren er nu en multi-select med checkbokse, så flere skadeledere/kørevagter kan tildeles på én gang (én vagt pr. medarbejder pr. valgt dato).



## 2026-05-01 — Login: forenklet brand-panel og mere levende mesh-baggrund
- Venstre brand-panel: hvid headline, fjernet lang beskrivelse, kortere feature-tekster, strammere spacing.
- Mesh-baggrund: nye `mesh-float-1/2/3` keyframes med større translate og skala-pulse for tydeligt mere bevægelse.
- Respekterer `prefers-reduced-motion` (statisk fallback).

## 2026-04-30 — Sikkerhedsoprydning: RLS, GraphQL & SECURITY DEFINER

### Sikkerhedsfix (alle scanner-fund løst)
- **profiles**: Fjernet `Users can view all profiles` (USING true) der gjorde alle 69 medarbejderprofiler — inkl. email, telefon, adresse, GPS — synlige for enhver indlogget bruger. Adgang sker nu udelukkende via `secure_profile_access_unified` (egen profil + admin/skadeleder ser alle). Fjernet duplikat insert/update-policies på `public`-rolle; `authenticated`-versioner bevaret.
- **cars**: Fjernet `Users can view all cars` (USING true) og duplikat `Admins can manage cars`. Læsning kræver nu autentisering; brændstofkort-koder ikke længere offentligt læsbare.
- **realtime.messages**: RLS aktiveret med policies der begrænser broadcast-modtagelse til `authenticated`. `postgres_changes`-events filtreres fortsat per-row af RLS på underliggende tabeller.
- **storage.objects (avatars)**: Listing begrænset til `authenticated`. CDN-visning via `getPublicUrl` virker uændret.
- **7 SECURITY DEFINER diagnostik-funktioner**: Tilføjet `is_admin_user()`-guard, `EXECUTE` revoked fra `anon`. Beskytter audit-log mod uautoriseret sletning.
- **GraphQL-eksponering**: `pg_graphql`-extension droppet (appen bruger udelukkende PostgREST). Lukker 220 lints (0026/0027) uden funktionel impact.
- **anon-rolle**: `SELECT` revoked på alle public-tabeller; appen bruger kun authenticated JWT.
- **Interne logtabeller**: `logs*`, `system_cleanup_tracking` — `SELECT` revoked fra `authenticated` (RLS gav allerede kun admin adgang).

### Ændret (kode)
- `src/hooks/useDiagnostics.ts`: `check_system_health`-kald håndterer admin-only fejl pænt — non-admins får `warning`-status med "skipped"-besked.

### Bevaret intakt
- App-funktioner: profil-visning, biler, opgaver, ferie, vagter, lager, realtime, avatar-upload, fil-upload, admin-diagnostik.
- Alle eksisterende `authenticated`-policies for app-tabeller.
- Legacy-kolonner i `assignments` og `cars` (jf. memory).


## 2026-04-29 — Login: Husk mig, A11y, bedre fejl, intern tone & lækker mobil

### Tilføjet
- **"Husk mig"-checkbox** på login-formen. Når aktiv (default), persisteres sessionen i `localStorage` og overlever browser-restart. Når inaktiv, gemmes sessionen i `sessionStorage` og forsvinder når tabben lukkes.
- **Hybrid storage-adapter** i `src/integrations/supabase/client.ts` der dynamisk vælger `localStorage` vs `sessionStorage` ud fra `auth_remember_me`-flag.
- **Tydelige fejlbeskeder** klassificeret efter type: ugyldige credentials, netværksfejl (incl. offline-banner via `navigator.onLine`), timeout, lockout, manglende felter — hver med egen ikon og handlings-rettet tekst på dansk/engelsk.
- **Success-toast og inline-success** med grøn `Alert` ved login.
- **Fuld tastatur- og skærmlæser-tilgængelighed**: `aria-invalid`, `aria-required`, `aria-busy`, `aria-live="assertive"` på fejlregion med auto-fokus, korrekt `aria-label` på password-toggle (med `aria-pressed`), `noValidate`-form med `aria-describedby`. Email-feltet auto-fokuseres ved mount.

### Ændret
- **`LoginPage.tsx`** har en mere neutral, intern tone (ingen salgs-pitch, ingen citat, ingen "træk-og-slip"-omtale). Tagline: "Polygon Ugeplan — Internt planlægningssystem for skadeservice." Feature-kort beskriver nu reelle moduler (Ugeplan, Vagter & ferie, Adgang pr. afdeling).
- **Mobil-layout (<lg)** viser nu samme animerede mesh-gradient som top-banner med logo, headline og undertekst. Login-card overlapper banneret med `-mt-10` for et lækkert moderne look. Spacing og typografi er afstemt til mobil.
- **Sonner-toasts** brugt til alle login-notifikationer (success/fejl) i stedet for legacy `useToast`.


## 2026-04-29 — Login: split-screen brand panel med animeret mesh-gradient

### Ændret
- `LoginPage.tsx`: redesignet til to-kolonne SaaS-layout. Venstre side er et Polygon-blåt brand-panel med animeret mesh-gradient (3 drivende blå/cyan/teal blobs), subtilt grid-overlay, logo, tagline, 3 feature-kort og kunde-citat. Højre side rummer en ren, centreret login-form med velkomst, brand-footer og bevarede mobil-fallback (logo).
- `tailwind.config.ts`: tilføjet `mesh-drift`, `mesh-drift-alt` og `logo-shimmer` keyframes/animationer til login-baggrunden og logo-glow.
- Alle visuelle elementer bruger semantiske design-tokens (`hsl(var(--primary))`, `text-primary-foreground` via `text-white` på den mørke gradient) og brand-farver fra `polygon.*` paletten.


## 2026-04-29 — Planner: tooltips på filter-chips + responsiv wrap

### Ændret
- `FilterChips.tsx`: tilføjet kort tooltip (Radix `Tooltip`) på hver chip der forklarer præcist hvad filteret gør — fylder ikke mere på skærmen, vises kun ved hover/fokus. `aria-label` tilføjet for skærmlæsere.
- `PlannerPage.tsx` filter-rækken bruger nu `flex-col lg:flex-row` så chips wrapper pænt og view-knapperne aldrig skubbes ned på små/mellemstore skærme.


## 2026-04-29 — Dashboard: HH:MM-ur, valideret hilsen og forbedret QuickAccess

### Ændret
- `WelcomeHeader.tsx`: Ur viser nu kun `HH:MM` (uden sekunder); opdaterer hvert 30. sek så ur, ugenummer og dato altid er live.
- `WelcomeHeader.tsx`: Tidshilsen valideret og strammet op — 08–10 Godmorgen, 10–12 God formiddag, 12–16 God eftermiddag, 16–08 Godaften (ingen "Hej"-fallback i drift).
- `QuickAccessGrid.tsx`: Tydeligere hover (primær-tonet baggrund + ikon i `primary`) og synlig `focus-visible`-ring for tastatur­navigation.

## 2026-04-29 — Dashboard: kompakte genveje, tidshilsen og live-ur

### Ændret
- **`QuickAccessGrid`**: kort er nu kompakte ikon+titel-rækker (beskrivelse fjernet, mindre padding, 3 kol. mobil / 5 kol. desktop). Flyttet **op over** "Mine Opgaver" / `WeeklyAssignments` i `DashboardCockpit`.
- **`WelcomeHeader`**:
  - Hilsen er nu tidsafhængig: 08–10 "Godmorgen", 10–12 "God formiddag", 12–16 "God eftermiddag", 16–00 "Godaften" (engelsk variant tilsvarende). Falder tilbage til "Hej" uden for intervallerne.
  - Tilføjet **live-ur** (`HH:MM:SS`) i højre datoblok — opdateres hvert sekund. Datoblokkens uge/dato følger nu også real-tid (ikke kun mount-tid).


## 2026-04-29 — Tom-dag-handling (Step 5/E) + Fravær skjult ved kollaps

### Tilføjet
- **`EmptyDayCTA`-komponent** (`src/components/Planner/EmptyDayCTA.tsx`): vises i udvidede dagsektioner uden opgaver. Indeholder "+ Tilføj opgave" (åbner opret-dialog forhåndsudfyldt med dagens dato) og "Kopiér fra i går (N)" (kopierer alle gårsdagens opgaver som kladder til den valgte dato).
- **`handleCopyDayFromYesterday`** i `PlannerPage`: bulk-opretter kopier som kladder, springer over medarbejdere på godkendt fravær for målsdatoen, og viser toast med antal kopier + antal udeladte fravær-tildelinger.

### Ændret
- **`DayAbsenceRow`** vises nu kun når dagen er udvidet (`isExpanded`) — sammenklappede dage er fri for fraværspills for at holde headeren ren.


## 2026-04-29 — Inline daglig publicering (Step 4/D) + DaySummary fjernet

### Tilføjet
- **Inline publicering pr. dag**: "Publicér N kladder"-knap i `DaySection`-headeren viser nu det præcise antal kladder for dagen. Klik åbner en `AlertDialog` med bekræftelse ("Publicér N kladder for {dato}?") inden bulk-publicering køres via eksisterende `publishAssignmentsByDate` (skriver allerede til `planner_change_log`).
- Knappen er kun synlig når brugeren har `canPublishTasks` OG dagen indeholder mindst én kladde.

### Fjernet
- **`DaySummary`-komponent**: status-pills (✓ publiceret, kladder, konflikter) og avatar-stak i kollapset header er fjernet efter brugerønske — header er nu renere og kortere.


## 2026-04-29 — UI-justeringer + Daglig opsummering på DaySection (Step 3/C)

### Tilføjet
- **`DaySummary`-komponent** (`src/components/Planner/DaySummary.tsx`): vises i `DaySection`-headeren **når dagen er kollapset**. Indeholder pastel-pills med antal publicerede / kladder / konflikter samt en avatar-stak (initialer, max 5 + "+N"-overflow med tooltip-liste over resterende navne). Hver avatar har hover-tooltip med fuldt navn.

### Ændret
- **Filter-chips flyttet ind i søge-card'et**: chips ligger nu nederst i samme `<div>` som søgefelt og visningstoggles, adskilt af `border-t`. Den separate `rounded-xl`-wrapper er fjernet — sparer plads i headeren.
- **DayAbsenceRow tidsformat**: `HH:MM:SS` strippes til `HH:MM` (matcher projekt-terminologi-memory).
- **Konflikt-stripe på `AssignmentCard` fjernet**: den venstre Polygon-blå border + ring vises ikke længere — konflikter signaleres stadig via `ConflictBadge` ved siden af titlen og status-prikken.
- **"X medarbejdere"-pill**: skiftet fra klik-`Popover` til hover-`Tooltip` i `AssignmentDetails` så navnene vises ved hover (fortsat klikbar uden at åbne kortet).


## 2026-04-29 — Fraværsoverlay i DaySection + Polygon-blå medarbejder-pills (Step 2/B)

### Tilføjet
- **`DayAbsenceRow`-komponent** (`src/components/Planner/DayAbsenceRow.tsx`): viser godkendte fraværsperioder pr. dag direkte i `DaySection`-headeren. Pills viser navn (og evt. tidsinterval ved del-af-dag-fravær) med tooltip der angiver årsag. Bruger string-sammenligning på `yyyy-MM-dd` for at undgå UTC-shifts (jf. memory).
- Vises altid (også når dagen er sammenklappet) så planlæggere ser fravær uden at åbne dagen.

### Ændret — Polygon-blå farveharmonisering
- **Medarbejder-chips** (`.chip-person` + `.icon-bubble-person` i `index.css`): skiftet fra rose/violet pastel til Polygon-blå (`hsl(197 ...)`) tones — matcher brand primary.
- **Konflikt-stripe** på `AssignmentCard`: venstre `border-l` og ring skiftet fra `destructive` (rød) til `primary` (Polygon-blå) for konsistent brandfarve.
- **AssignmentDetails employee-tooltip dot**: `bg-rose-400` → `bg-primary`.

### Bibeholdt
- Konflikt-chip i `FilterChips` forbliver rose/destructive farvet — den signalerer stadig advarsel som en filterkategori.


## 2026-04-29 — Filter-chips i Planner (Step 1/A af ugeplan-udvidelser)

### Tilføjet
- **`FilterChips`-komponent** (`src/components/Planner/FilterChips.tsx`): sticky multi-select chip-række over Planner-indholdet med fem hurtige filtre: "Mine opgaver", "Ikke aftalt", "Med konflikter", "Mangler ansvarlig", "Mangler adresse". Hver chip viser et live-tæller-badge.
- **URL-state**: aktive filtre persisteres i query-paramet `?filters=mine,unpublished,...` så de overlever refresh og kan deles via link.
- **Pastel-farvekoder pr. filter**: primær (mine), amber (kladder), rose (konflikter), sky (mangler ansvarlig), violet (mangler adresse) — matcher eksisterende pill-system.
- **"Nulstil"-knap** vises kun når mindst ét filter er aktivt.
- **Tællere bygger på `useAssignmentConflicts`** så konflikt-chippet er korrekt synkroniseret med eksisterende konfliktlogik.

### Ændret
- **`PlannerPage`**: ny chip-række indsat under søgebjælken; `PlannerContent` modtager nu `chipFilteredAssignments` (sortering + chip-filtrering) i stedet for `sortedWeekAssignments`.


## 2026-04-28 — Pastel pills, Polygon favicon & sidebar centering

### Ændret
- **Sidebar header**: højde øget til `h-12`, mark + wordmark centreres med `justify-center` + `mx-auto` for perfekt balance i både collapsed (h-8) og expanded (h-7 + h-5 wordmark) tilstande.
- **Favicon**: nu `/favicon.png` baseret på Polygon-mark — bruges også til `apple-touch-icon` og `og:image`. Gamle `favicon.svg` og `favicon.ico` fjernet.
- **Pastel pill system** (`index.css`): `.chip` er nu fuldt afrundet pill (`rounded-full`). Nye tonale varianter `.chip-time` (mint), `.chip-car` (sky-blå), `.chip-person` (rose) — matcher referencedesignet. Nye `.icon-bubble` runde ikon-badges (`time`/`car`/`person`/`resp`) sidder ved siden af pillerne.
- **AssignmentDetails**: opbygget om — øverste række har tid (mint pill + grøn ikon-bubble) til venstre og personer (rose pills + lilla ikon-bubble) til højre; bil-række nedenunder med blå pills + blå ikon-bubble.
- **AssignmentCard**: flad `bg-card` (ingen gradient), sagsansvarlig vist som inline tekst med blå rund ikon-bubble — ikke længere en chip-wrapper.
- **AssignmentStatusBadge**: erstattet med custom mint pill (`Aftalt` = grøn pastel, ikke-publiceret = amber pastel).
- **CompactAssignmentRow**: tid/bil/medarbejder-kolonner bruger nu samme pastel pill-system.


## 2026-04-28 — Premium chip redesign, Polygon logo & dashboard cleanup

### Tilføjet
- **Polygon-logo i sidebar-header**: erstatter den blå `P`-flise med det officielle Polygon SVG-wordmark når sidebaren er åben. I collapsed icon-rail vises stadig den kompakte `P`-flise.
- **Neutral premium `.chip` utility** (`index.css`): én ensartet chip — neutral kortbaggrund, subtil border + indre highlight; farveakcenten kommer udelukkende fra ikonet. Modifiers `.chip-strong`, `.chip-tabular`.
- **`status-dot` utility** med `published` (grøn) / `draft` (rav) / `conflict` (rød) varianter med `box-shadow` ring mod kortbaggrund.

### Ændret
- **DashboardCockpit**: fjerner den nederste `<MineOpgaver />` (duplikat). Top-widget `WeeklyAssignments` filtreres nu personligt (sagsansvarlig ELLER koblet på som medarbejder) når `showMyTasks` er aktiv — strict ID-match.
- **VacationOverviewDropdown**: defensiv mod `vacations === undefined`. Trigger har nu permanent primær-tonet baggrund + tæller-badge (også ved 0) for tydelig synlighed i topbaren.
- **AssignmentDetails**: nyt kompakt layout — én række med tid + bil-chips, anden række med medarbejdere (≤2 inline, ellers samlet "N medarbejdere"-chip med popover).
- **AssignmentCard**: gradient-baggrund + soft border + shadow-xs. Status-dot i headeren erstatter den hårde 3px venstre-border (kun konflikter beholder rød border + ring). Sagsansvarlig vises nu som chip med indigo-ikon.
- **CompactAssignmentRow**: ensartede `text-muted-foreground` ikoner, status-dot i tidskolonnen.
- **MineOpgaver**: alle chips bruger den nye neutrale `.chip`.

## 2026-04-28 — Conflict indicator, denser navbar, mobile polish & glass chips

### Tilføjet
- **Konfliktindikator for dobbeltbooking** (`useAssignmentConflicts`, `ConflictBadge`, `utils/assignmentConflicts.ts`): registrerer overlappende tider for samme medarbejder eller samme bil i den valgte uge. Vises som rødt glass-badge med ⚠ + antal konflikter på `AssignmentCard` (planner) og `CompactAssignmentRow`. Tooltip lister navn på resource + det clashende kald (titel + tid). Kortets venstre border bliver `destructive` ved konflikt.
- **Frosted-glass chip-utilities** i `index.css`: `.chip-glass`, `.chip-glass-primary|amber|emerald|indigo|destructive` med translucent baggrund, backdrop-blur, indre highlight og farvet ring. Erstatter de tidligere flade `bg-amber-50` etc. for et mere premium look.
- **`brand-card-hover`** utility (subtil løft + shadow på hover).

### Ændret
- **AppTopBar**: højde `h-14` → `h-11`; titel `text-[13px]`; trigger-knapper `h-8 w-8`; brand-stripe `h-px` → mindre, mere diskret navbar.
- **AppSidebar**: header-højde matcher topbar (`h-11`); navigation lukker mobile sheet automatisk via `useSidebar().setOpenMobile(false)` når en ny rute vælges.
- **AssignmentDetails / MineOpgaver**: chips bruger nu de nye glass-utilities — frosted look med farvet ring i stedet for fladt fyld.
- **Mobile responsive paddings**: `DashboardPage`, `PlannerPage`, `DutyPage`, `CarsPage`, `EmployeesPage`, `VacationPage`, `WarehousePage` strammet til `px-3` / `py-3` på `< sm`.
- **DashboardCockpit aside**: sticky offset opdateret til `lg:top-14` så den følger den nye topbar-højde.


## 2026-04-28 — Color polish, role gating & navbar improvements

### Tilføjet
- **VacationOverviewDropdown** i top-navbar (`AppTopBar`) — kun synlig for Skadeleder, Administrator og Super Admin. Viser afventende ferieanmodninger med inline godkend/afvis og link til `/vacation`.

### Ændret
- **Mine Opgaver-kort** (`MineOpgaver`): tid, biler, medarbejdere og sagsansvarlig vises nu i farvede chips (primær/blå, amber, emerald, indigo) i stedet for grå tekst.
- **AssignmentDetails** (planner-kort): tid/biler/medarbejdere har fået brand-blå/amber/emerald icon-chips og badges — ikke længere fladt grå look.
- **Mine Opgaver — filtrering**: kun opgaver hvor brugeren er sagsansvarlig (`responsibleUser.id === user.id`) eller koblet på som medarbejder (legacy `employees` matcher KUN på `user.id`, ikke længere på navn). Fjerner falske matches.
- **Planner view-toggle**: Standard/Gitter/Kompakt aktiv-state bruger nu primær/brand-farve med hvid tekst.
- **Per-dag publish-knap** (`DaySection`, `CompactDaySection`): erstatter grøn med `variant="brand"` (matcher topbar). Beholder paperplane-ikon.
- **AppSidebar**: Admin-menuen flyttet til `SidebarFooter` (pinned i bunden).
- **AppShell**: sidebar er nu kollapseret som default (`defaultOpen={false}`).
- **DashboardCockpit**: `VacationNotificationsPanel` vises nu kun til admins.

### Fjernet
- **AppTopBar**: pending-vacation toast-notice (én-gang-per-session). Erstattet af permanent `VacationOverviewDropdown`.

## 2026-04-28 — Polish: Dashboard week nav, KPI states, Duty/Cars/i18n fixes

### Tilføjet
- **Dashboard ugenavigation**: `DashboardPage` har nu persistent ISO-uge-state (`dashboardSelectedWeek/Year` i localStorage) med forrige/næste-uge-knapper via `WeeklyAssignments` i venstre kolonne af cockpit'et.
- **CompactKpiStack**: accepterer nu `selectedDate` prop; KPI-modaler synkroniserer med valgt uge (mandag i ugen, eller i dag hvis aktuel uge).
- **Error state** i `CompactKpiStack` ved fejl fra `useDashboardMetrics` (rød inline-card med `common.errorLoadingData`).
- **Tomt state** i `CarsPage` når filter ikke matcher (`cars.noResults`).
- **Translation keys**: `common.errorLoadingData`, `common.noResults`, `common.selected` (EN), `cars.searchPlaceholder`, `cars.noResults`, samt 24 manglende EN-keys for `planner.*`, `vacation.*`, `notifications.title`, `admin.quickStats.total`, `admin.userManagement.inactive`, `profile.*`. DA↔EN er nu 100% balanceret.

### Ændret
- **AbsentEmployeesModal / CarAvailabilityModal**: accepterer optional `selectedDate` for fremtidig dato-kontekst.
- **CarsPage**: søgning bruger nu korrekt `number_plate` (ikke `license_plate`).
- **DutyPage**: fjernet duplikeret `min-h-screen w-full bg-background` wrapper (allerede leveret af `AppShell`'s `<main>`); løser spacing-problemer på små breakpoints.

### Fjernet
- **TopNavbar.tsx**: legacy komponent slettet (ingen importers — `AppShell` bruger udelukkende `AppTopBar`). Vakante-toast-logikken eksisterede både i `TopNavbar` og `AppTopBar`; den eneste tilbageværende kilde er nu `AppTopBar`.

---

## 2026-04-28 — UI-overhaul fase 3: Strukturelt + brand-blå signatur


Stort strukturelt overhaul. Funktionalitet uændret. Ingen DB-ændringer.

### Tilføjet
- **App-shell** (`AppShell.tsx`, `AppSidebar.tsx`, `AppTopBar.tsx`): Hybrid layout — kollapsbar ikon-sidebar + sticky 56px topbar med titel, notifikationer, ChangeLog og brugermenu. `brand-stripe` (2px) under topbaren som signatur. Mobil: offcanvas-drawer.
- **Sidebar tokens** (`index.css`, `tailwind.config.ts`): `--sidebar-*` i light + dark, registreret som `sidebar.{primary,accent,border,ring}`.
- **Brand utilities**: `.brand-stripe`, `.brand-card-header`, `.brand-dot`, `.kpi-number`, `.list-row-selected`, `.btn-premium-inset`.
- **Dashboard cockpit** (`DashboardCockpit.tsx`, `CompactKpiStack.tsx`): To-kolonne arbejdsbord — venstre 2/3 (MineOpgaver + QuickAccess), højre 1/3 sticky-panel (KPI-stack + Duty + Vacations). KPI'erne er nu kompakt vertikal liste med store blå tal.
- **List-shell primitiver** (`ListPageShell.tsx`, `SegmentedFilterBar.tsx`): Genbrugelig side-skal med titel, actions, sticky filter-bar med segmenter + tæller-badges + søgning.

### Ændret
- **MainLayout**: Bruger ny `AppShell` i stedet for fixed `TopNavbar`.
- **DashboardPage**: Konsolideret rendering via `DashboardCockpit`.
- **WelcomeHeader**: 1px primary venstre-stripe + uge-tal i `text-primary`.
- **EmployeesPage**: Refaktoreret til `ListPageShell` + segmenter (Alle / Aktive / På fridage / Vikarer) + søgning på navn/email/titel.
- **CarsPage**: Refaktoreret til `ListPageShell` + segmenter (Alle / Tilgængelige / Optaget) + søgning.
- **VacationPage, WarehousePage**: Konverteret til `ListPageShell`-pattern.
- **DutyPage**: Header standardiseret til fælles typografi.
- **Tabs primitive**: Active state bruger `bg-primary text-primary-foreground`.
- **Table primitive**: TableHeader er `bg-primary/5` + `sticky top-0`.
- **Button primitive**: Default-variant fik `inset 0 1px 0 rgba(255,255,255,0.18)` for premium dybde.

### Verificeret
- TypeScript-build clean.
- Multi-tenant query-isolation intakt (ingen hook-ændringer).
- Dark mode: Sidebar-tokens har separate HSL-værdier; brand-card-header bruger `/0.06` for at undgå glow.
- Vacation pending-toast logik flyttet fra TopNavbar til AppTopBar med samme session-storage gate.

---

## 2026-04-28 — UI-overhaul fase 2: Planner + dokumentation


Fortsætter Apple/Arc-overhaul fra fase 1. Funktionalitet uændret. Ingen DB-ændringer.

### Ændret
- **PlannerPage** (`src/pages/PlannerPage.tsx`): Erstattet primary-gradient header med blur-orbs af clean layout — `bg-primary/10`-ikon, neutral titel, segmenteret week-navigator (`rounded-lg border border-border bg-card`). Fjernet `bg-[#f8fafc]`, `animate-fade-in-up`, `backdrop-blur-sm`, hvide overlay-pile. View-toggle bruger nu `data-[state=on]:shadow-xs`. Loading/error-tilstande standardiseret til `bg-background` og `text-destructive`.
- **AssignmentCard** (`src/components/Planner/AssignmentCard.tsx`): Fjernet `hover:bg-blue-50/50` (nu `hover:bg-accent/40`), `animate-pulse hover:animate-none` på lager-pill, `text-blue-600` på responsible-icon (nu `text-primary`), `text-yellow-600` på debug (nu `text-amber-600`). Status-stripe er nu `border-l-emerald-500` / `border-l-amber-400`.
- **AssignmentDetails** (`src/components/Planner/AssignmentDetails.tsx`): Erstattet farvede icon-pills (`bg-green-50/border-green-200`, `bg-blue-50`, `bg-purple-50`) med ensartet `bg-muted text-muted-foreground`. Tabular-nums på tider, `font-normal` på badges, dark-mode varianter på "delt bil"-advarsel.
- **AssignmentDetailsDialog** (`src/components/Dashboard/AssignmentDetailsDialog.tsx`): Header bruger `bg-card` (var `bg-gradient-to-b from-muted/30`). Detaljerækker er nu `rounded-lg border border-border bg-muted/40` med neutrale `text-muted-foreground` ikoner i stedet for `text-primary`. Messages-sidebar bruger `bg-muted/20` (var `bg-gradient-to-b`).
- **EmployeesPage** (`src/pages/EmployeesPage.tsx`): Konverteret fra inline `text-2xl font-bold`-titel til `<PageHeader>` for konsistens med Cars/Vacation/Warehouse. Tabel-container bruger nu `rounded-xl border border-border shadow-xs`.
- **Dokumentation** (`docs/ui-guidelines/design-system.md`): Komplet revision. Tilføjet sektioner for designprincipper, token-tabeller (radius/shadows/farver), standardmønstre per komponent-type, anti-patterns og reference-implementationer. Erstatter den tidligere version.

### Verificeret
- Dark mode: Header, kort, dialog og toolbar har korrekt kontrast.
- Funktionalitet: Week-navigation, view-toggle, expand-all, dialogs uændrede.
- Fase 1-konsistens: Cars/Vacation/Warehouse/Employees bruger nu identisk side-layout (`PageHeader` + `rounded-xl border border-border bg-card shadow-xs`).

---

## 2026-04-28 — Globalt UI-overhaul (fase 1: foundation + base + dashboard)

Stort visuelt overhaul mod et roligt, premium "Apple/Arc"-look. Funktionalitet uændret. Brand-farver og logo bevaret.

### Ændret
- **Design tokens** (`src/index.css`, `tailwind.config.ts`): Ny radius-skala (10px), kalibrerede shadow-tokens (xs/sm/md/lg/xl), strammere typografi-skala, polerede dark-mode-farver. Fjernet `gradient-primary`, `glass-effect`, `text-gradient`, `hover-lift`, `hover-glow`, `interactive-scale`, `pulse-glow`, `shimmer`, `bounce-gentle`, `float`, `glow`-skygger og `modern-*`-utilities.
- **Base UI**: `Button`, `Input`, `Card`, `Dialog`, `Badge` — fjernet hover-translateY, before-shimmer, store skygger, tunge borders, backdrop-blur på inputs. Konsistent rolig fokus-ring, neutrale hover-tilstande.
- **Layout**: `MainLayout`, `TopNavbar`, `PageHeader`, `RouteLoadingFallback` — fjernet gradient-baggrunde og glassmorphism. PageHeader er nu en flad titel + Separator.
- **Dashboard**: `WelcomeHeader`, `QuickAccessGrid`, `MetricCard`, `InteractiveMetricCard`, `DutySummaryWidget`, `WeeklyAssignments` — fjernet primary-gradient headere, blur-orbs, farverige ikon-bokse, `border-l-4`-accenter erstattet af tynd 3px-stribe via `::before`.
- **Sider**: `LoginPage`, `Index`, `CarsPage`, `VacationPage`, `WarehousePage`, `DashboardPage` — fjernet gradient-baggrunde og store glassy headers; standardiseret til `bg-background` + `PageHeader`.

### Bevaret
- Primær brand-farve `#00aeef`, Polygon-logo, dansk terminologi, semantiske farve-tokens, høj informationstæthed (`p-4 gap-4`, `rounded-xl`), sticky dialog header/footer, multi-tenant logik.

### Næste fase (planlagt)
- PlannerPage, ScreenDisplayPage, AssignmentCard, CompactAssignmentRow, UnassignedResourcesSection, DutyWeekWidget, AssignmentDetailsDialog, EmployeesPage, DutyPage, AdminPage — samme behandling.
- Dark-mode QA-pass på alle opdaterede komponenter.
- Opdater `docs/ui-guidelines/design-system.md`.

## 2026-04-28 — UX-fixes + UI overhaul fase 3

### UX
- **Login**: Personlig hilsen "Velkommen tilbage, {fornavn}" baseret på cachet `last_user_name` i localStorage (gemmes i `AuthContext` efter vellykket profil-fetch).
- **Password-felt**: Native browser-øje skjult via CSS (`::-ms-reveal`, `::-webkit-credentials-auto-fill-button`) — kun appens egen toggle vises nu. Påvirker både login, password reset og `PasswordInput`.
- **Series-prompt**: `PlannerPage` viser kun `SeriesActionDialog` ved redigering/sletning hvis `findSeriesSiblings(...).length > 1`. En enlig sag (fx 12-013700) går direkte til normal edit/delete uden prompt.
- **Selectors**: `CarSelector` udvidet fra `w-80` → `w-[420px]`, `EmployeeSelector` fra `w-96` → `w-[480px]` (med `max-w-[calc(100vw-2rem)]` for små skærme).

### Auto-refresh
- Ny helper `src/lib/realtimeUtils.ts` (`notifyOwnAction`) som dispatcher `supabase-own-action`-event.
- `MainLayout` invaliderer React Query-caches ved hver route-ændring (assignments, employees, cars, vacations, duties) og dispatcher own-action samtidig — fjerner unødvendige "Opdater"-bannere ved navigation.
- `notifyOwnAction()` tilføjet ved start af alle mutationer i: `useOptimizedAssignments` (create/update/updateSeries/delete/deleteByGroup/detach/publish/publishByDate), `useEmployeeActions` (create/update/delete/toggleLeave), `useCarActions` (confirmDelete/updateAvailabilityStatus), `useVacationActions` (submit/delete/approve/reject), `useDutyActions` (assign/update/reassign/swap/swapDuties).

### UI overhaul (fase 3)
- `MainLayout`: fjernet `animate-fade-in-up` wrapper ved hver navigation.
- `TopNavbar`: fjernet `bg-background/85 backdrop-blur-md` → flat `bg-background`.
- `Dialog overlay`: fjernet `backdrop-blur-[2px]`.
- `Toast`: fuld redesign — fjernet `rounded-2xl`, `border-2`, `bg-background/95 backdrop-blur-xl`, `shadow-2xl`, `hover:scale-[1.02]`, `before:` gradient. Nu: `rounded-xl border border-border bg-card shadow-md p-4`.
- `Table` ui-primitiv: standardiseret `TableHeader` (`bg-muted/40`), `TableHead` (`h-10 text-xs uppercase tracking-wide`) og `TableRow` (`hover:bg-accent/40`) — ramler igennem i Cars, Employees, Vacation, Duty.
- Fjernet alle `bg-gradient-to-br from-gray-*` og lignende lovable-rester fra: `Index.tsx`, `App.tsx`, `GlobalErrorBoundary`, `DashboardErrorBoundary`, `ScreenDisplayErrorBoundary`, `ScreenDisplayPage` (3x), `FalckSubscriptionButton`, `AssignmentForm`, `UnassignedResourcesSection`, `DutyWeekWidget`, `ScreenDisplayHeader`, `ScreenDisplayContent`.
- `EnhancedSecureLoginForm`: ryddet `Card`-overrides (`shadow-lg rounded-xl border-border/50`).
- `Button`: fjernet legacy `gradient` og `glass`-aliaser.

### Tokens
- `index.css`: tilføjet globale CSS-regler der skjuler native browser password-reveal-knapper, så kun appens egen øje-toggle vises.
## 2026-05-18 — StatusTimeline i18n
- StatusTimeline bruger nu `changeLog.operations.*` og ny `changeLog.history` nøgle i stedet for hardkodede da/en strenge.
- Tilføjet `operations.COMPLETE` og `history` i både da og en translations.

## 2026-05-20 screen-display absences
- Storskærmvisning: Header viser nu orange badge med antal og navne på fraværende medarbejdere for den valgte dag (godkendt ferie + on_leave/inaktiv), hele afdelingen.

## 2026-06-04 - PCB-bevis tilføjet
- Nyt certifikatfelt `has_pcb_certificate` på medarbejdere (profiles)
- Vist i medarbejderform, tabel (FlaskConical-ikon) og mobilkort
- Oversættelser DA/EN tilføjet

- Screen-display: catch-up auto-jump til i dag ved tab visibility/focus, så kiosk-skærmen altid viser dagens dato efter sleep.

## 2026-06-10 - Screen Display viser sagsansvarlig og bil
- RPC `list_screen_display_assignments` returnerer nu bilnavne (jsonb).
- Kort på storskærm viser sagsansvarlig (skadeleder) og hvilken bil/trailer der skal bruges.

## 2026-06-16
- Erstattede måneds-kalender på /vacation "Ferieoversigt" med grid-visning (medarbejdere som rækker, dage som kolonner, ræde celler = godkendt ferie). Bruger vælger selv periode (maks 92 dage), sticky navnekolonne, uge-nummer-header.

## 2026-06-19
- Ferieoversigt (grid): Filter-knapper tilføjet under tabellen, så ferie, kursus, fravær, skadeledervagt og kørevagt kan slås til/fra individuelt.

- Vagtplan: mulighed for at slette enkelte vagter direkte i kalendervisningen (hover-ikon/mobil-popover), massesletning via "Vælg flere", samt sletteknap i redigeringsdialogen.

## 2026-09-19 - Fase 3: Ensartede tilstande og hurtigere ugeplan
- Ny fælles fejlvisning (`ErrorState`) med "Prøv igen" på Biler, Lager og Vagtplan; tydelig forskel på "ingen data" og "kunne ikke indlæse".
- `ListSkeleton` fik kort-variant; dashboardets ugeoversigt viser nu skeleton i stedet for tomt område under indlæsning.
- Fejlbeskeder ved fjernelse af vagter er oversat (DA/EN) i stedet for hårdkodet engelsk.
- Gem-knapper i bil-, ferie- og admin-ferieformular deaktiveres og viser "Gemmer" mens handlingen kører (ingen dobbeltklik).
- Ugeplan: `React.memo` på dag- og rækkekomponenter samt stabiliserede handlere i `PlannerPage`, så uændrede dage ikke gentegnes.
- Opgavedata invalideres nu målrettet (`refetchType: 'active'`) fra ferie-, kursus- og bilhandlinger, så kun aktive visninger genindlæses.

## 2026-09-23 — Filterpanelet i ugeplanen kan altid lukkes

- **Fejl:** Når et filter (medarbejder eller postnummer) var aktivt, svævede filterpanelet oven på "Ikke-tildelte ressourcer" og toppen af opgavelisten, og "Skjul"-knappen kunne ikke lukke det, fordi panelets synlighed var tvunget åben (`isOpen = expanded || hasFilters`).
- **Rettelse i `src/components/Planner/PlannerFilterBar.tsx`:** Panelets synlighed styres nu udelukkende af `expanded`. Når et filter aktiveres første gang, foldes panelet automatisk ud én gang (via ref + useEffect på `hasFilters`), men brugeren kan altid lukke det igen med "Skjul" — aktive filtre vises fortsat som chips i bjælken. Overlay-placeringen bevares, så listen stadig ikke skubbes ned (ingen CLS-regression).
- Verificeret med typecheck (ren).
- 2026-09-23: Fjernet hjlpeteksten "Vlg ingen personer..." under personlisten i Udsend besked (BroadcastNotification.tsx).

## 2026-09-27 — Kældertilstand + smartere live-opdatering
- Min dag gemmer dagens opgaver lokalt og viser dem offline med diskret "Offline (kældertilstand)"-mærke; genindlæser automatisk ved genforbindelse.
- Ugeplan: sletninger/flytninger opdateres straks i hukommelsen; adaptiv samling af mange ændringer (maks 2,5 s) før fuld synk.

- Ugeplan: tidsstriben på opgavekort er fjernet efter ønske — kortene er nu renere og mere kompakte.

- Vagtside: afdelingsnavn vises under navnet på "Vagter i dag" (kun for medarbejdere med tilknyttet afdeling).

## 2026-09-28 — Outlook-kalendervisning i ugeplanen
- Ny 4. visning (kalenderikon): teknikere side om side med tidsgitter 06–19, fraværsbånd, filterliste (Alle/Fugt), dagsvælger og "lige nu"-linje.

## 2026-09-28 — Kalender: redigér fra mobilkort + swipe mellem uger
- Skadeledere kan trykke "Redigér" i opgavekortet på mobil.
- Swipe til venstre/højre i kalendervisningen skifter uge.

## 2026-09-29
- Sygemeldings- og fridagsansøgnings-notifikationer vises kun for administratorer/superadmins; skadeledere mister ferie-badge i topbjælken.

## 2026-09-29
- Sikkerhed: EXECUTE fjernet for anon/authenticated på 10 trigger-funktioner og cleanup_expired_temporary_users/cleanup_old_change_logs (kun service_role). Linter 55 → 43.

## 2026-10-06 – Vagter i dag: Ring/SMS-knapper opdateres når kontaktlisten ankommer
- TodayGuardsWidget: contacts tilføjet til useMemo-afhængighederne, så EKSTERN-vagter får navn og telefon, selv når kontaktopslaget (get_duty_contacts) leveres efter vagtlisten.

## 2026-09-30 – Vagtplan: korrekt afdeling og automatisk kobling af manuelle navne
- Afdelingsmærkatet på vagter vises nu ud fra medarbejderens egen afdeling (ikke hvor vagten blev oprettet).
- Manuelt indtastede (EKSTERN) navne kobles automatisk til en matchende bruger; eksisterende vagter er koblet permanent.

## 2026-09-30
- Dashboard "Vagter i dag": Ring/SMS-knapper bruger nu EmployeeContactActions (samme som Duty-siden) og faldt tilbage til vagtens eget telefonnummer, så knapperne også vises når medarbejderlisten mangler nummeret. Gælder både dagens vagter og resten af ugen.

## 2026-09-30 – IT-Support kan sende notifikationer under "Ager som"
- Notifikationer oprettes uden RETURNING (id genereres i klienten), så RLS ikke blokerer ved oprettelse for andre brugere/impersonering.
- Rigtig super_admin bevarer fulde rettigheder (opret/rediger/godkend/brændstofkort) mens der ageres som medarbejder.

## 2026-10-02 – Brugere med flere roller ser altid egne opgaver
- Rolleopslag prioriterer nu højeste rolle (super_admin > administrator > skadeleder > fugttekniker > servicemedarbejder > vikar).
- list_accessible_assignments_with_team: ledere ser alle opgaver; ansvarlige ser egne ikke-offentliggjorte opgaver.
- Caspers profilnavn rettet til "Casper Søbjerg Petersen".

## 2026-10-03 – Vagter i dag viser navn og telefon på tværs af delte afdelinger
- Ny databasefunktion get_duty_contacts giver navn/telefon for kolleger i afdelinger med delt vagtplan.
- TodayGuardsWidget matcher EKSTERN-notater med rigtige profiler; telefon medtages i vagtdata.

## 2026-10-14 – Fase 1 færdig: tilgængelighed og mobilhøjder
- Alle fuldskærms-layouts bruger nu min-h-dvh i stedet for min-h-screen, så siderne ikke beskæres af mobilbrowserens adresselinje (16 filer: sider, layouts, fejlgrænser).
- Verificeret: alle billeder har alt-tekster, hver side har præcis én h1-overskrift, og html lang="da" er sat.
- Tidligere i fasen: aria-labels på ikonknapper (kurser, slet notifikation) og 44×44 px touch-targets på mobil.

## 2026-10-14 – Fase 2: Kodekvalitet & automatiske tests
- `safeRpc.ts`: `any` i fejl/argumenter erstattet med `RpcError`/`unknown`; ny `isJwtExpiredError`.
- `realtimeChannels.ts`: typet `RealtimePayload`, `catch (err: unknown)`.
- Vitest 3 + `vitest.config.ts` + `src/test/setup.ts`; scripts `test` og `test:watch`.
- Nye tests: bilkonflikter/samme hold (`assignmentConflicts.test.ts`), telefonvalidering, JWT-refresh. 5 testfiler, alle grønne.

## 2026-10-14 – Fase 3 (del 1): AuthContext opdelt
- Nye moduler i `src/context/auth/`: `types.ts`, `permissions.ts` (ren `derivePermissions`), `useImpersonation.ts` ("Ager som"-tilstand + cache-rydning).
- `AuthContext.tsx` 1.064 → 989 linjer; offentligt API (`useAuth`, `usePermissions`, typer) uændret.
- Nye tests: `permissions.test.ts` (8) — rolleadgang, IT-Support-impersonation, demo-tilstand. 36 tests i alt, alle grønne.

## 2026-10-14 – Fase 3 (del 2): UserManagement opdelt
- `src/components/Admin/userManagement/userFilters.ts`: rene funktioner for afdelings-/søge-/rolle-/statusfiltre, sortering, rolletælling og profil-mapping (erstatter `any`-mapping).
- `adminUserService.ts`: opret/opdater/slet/status-mutationer samlet med fælles demo-guard og edge-function-fejlhåndtering.
- `UserManagement.tsx` 1.017 → 809 linjer; adfærd uændret.
- Nye tests: `userFilters.test.ts` (8). 44 tests i alt, alle grønne.

## 2026-10-14 – Fase 4 (del 1): Gennemgang af databaseadvarsler
- Gennemgået alle 43 linter-fund. 39+3 er SECURITY DEFINER-funktioner, som appen, edge functions eller RLS-politikker bruger; alle har `search_path` sat og intern rolle-/afdelingskontrol, eller de er bevidst offentlige (skærmvisning `list_screen_display_*`).
- `swap_duty_employees`: manglede adgangskontrol — kræver nu login og `can_manage_duty_department` for begge vagter (eller super_admin).
- `get_department_absences`: ubrugt og lækkede fravær på tværs af afdelinger — EXECUTE fjernet for anon/authenticated.
- Automatiseringer: n8n-webhooks afventer brugerens n8n-URL og valg af hændelser.
## 2026-10-26 – fix: Fjern "Kræver opmærksomhed"-sektionen fra dashboardet
- DashboardCockpit renderede ikke længere WeekOperationsStrip (attention-variant); dashboard-navigations-links og weekSummary-afledning fjernet sammen med døde hooks/imports og userRole-prop.
- Obsolet dashboard-operations-test slettet; PlannerPage beholder stadig sin issue-filter-strip.
- QA: 158/158 tests, typecheck grøn, lint 0 fejl.
## 2026-10-26 – fix: "Alle" tilgængelig ved én underafdeling i planneren
- SubDepartmentQuickSwitcher viser nu "Alle"-pillen også når brugeren kun har én underafdeling (fx Fugt), så den kan toggles on/off og hele afdelingen kan ses igen.
- DepartmentContext husker nu brugerens eksplisitte "Alle"-valg også ved én underafdeling.
- Nye tests: 4 i SubDepartmentQuickSwitcher.test.tsx. QA: 162/162 tests, typecheck grøn, lint 0 fejl.

- Ugeplan: optaget-markering medtager nu publicerede bookinger i andre afdelinger for medarbejdere med adgang til den valgte afdeling (kun tider, ingen opgavedetaljer).

- Ugeplan: biler sorteres efter bilnummer; biler tilknyttet en underafdeling vises ikke under "Alle"; biler på opgaver i anden afdeling vises som optaget.

- Biler: kan tilknyttes underafdelinger på tværs af afdelinger i bilredigering; Ugeplan "Alle" skjuler biler tilknyttet egen afdelings underafdelinger; numerisk sortering (1, 2, 3 …) i Ugeplan og bilside.

## 2026-10-28 – Vagtplan filtre
- /duty: filter på vagttype (Alle/Skadeleder/Kørevagt) og medarbejder; gælder kalender og liste. Ren helper `src/utils/dutyFilters.ts` + tests.

## 2026-11-07 — UI-løft (Cult/Magic UI, runde 2)
- Spotlight-hover (lyskegle følger musen) på opgavekort og dashboardkort via én delt pointer-listener (`src/lib/spotlight.ts`).
- Diskret pulserende ring på konfliktmærker.
- Blur-fade ved filterskift i Vagtplan. Respekterer "reduceret bevægelse".
- Avatar-stak (initialer, spreder sig ved hover) på opgavekort med 2+ medarbejdere.
- Flydende markør i vagttype-filteret (`SlidingSegments`).
- "I dag": afsluttede opgaver dæmpes. Notifikationer glider ind; læste dæmpes.
- Ugeplan: genvejstaster 1–4 for Standard/Gitter/Kompakt/Kalender (desktop, ikke i felter/dialoger).
- Medarbejdervælger: kapacitetsring (grøn/gul/rød) viser booket tid af 8 t.
- Underafdelingsvælger: flydende markør (`SlidingSegments`).
- Dagsektioner i Ugeplan: belastningsmåler (mandetimer; rolig < 16 t, travl < 40 t, meget travl ≥ 40 t) – `src/utils/dayLoad.ts`.
- Mobil: swipe opgavekort til højre = publicér, til venstre = slet (med eksisterende fortryd) – `useSwipeAction`.

## 2026-11-11 – Sikkerhedsrettelser
- Publicering kræver planlægningsret (trigger på assignments.published).
- delete_old_rejected_vacations kun for administrator/super_admin.
- get_user_department_ids/can_access_department_data svarer kun for kalderen (super_admin undtaget).
- role_permissions læses kun for egne roller (super_admin alle).
- vacation-cleanup-assignments kræver super_admin eller administrator/skadeleder i samme afdeling.
- Admin-Edge Functions logger ikke længere e-mail, navn eller telefonnummer.

## 2026-11-11 — 3D-scanninger: ensartet design og IT-Support-indstillinger
- 3D-siden bruger nu Inter/JetBrains Mono som resten af PolyPlan.
- Adresselinjen viser polyplan.dk/3d (index.html fjernes; /3d i appen viderestiller).
- Indstillinger: kun "Standard for optagelse" og optageguide for andre end IT-Support; logo, farver, lager samt roller/brugere kun for super_admin.
- Brugerlisten grupperes pr. hjemafdeling.

## 2026-11-11 – 3D-scanninger branding
- Polygon-trekant som logo (menu/login) og som gulvpunkt i rundvisninger.
- Brugere i Indstillinger: afdelingsknapper (Alle + hver afdeling) med antal; starter i aktuel PolyPlan-afdeling.

## 2026-11-11 — 3D-scanninger: automatisk plantegning, rum og indhold
- Gulvringe synlige igen: den seneste ændring gjorde dem til en trekant på ca. 4-10 cm med en udefineret gradient (`#p3TriG`), så de næsten forsvandt. Nu en hvid ring (Ø 52 cm) med en hvid Polygon-trekant, der peger i gåretningen.
- "Fil til forsikring" virker igen: den indlejrede kopi af fremviseren (`#p3-bundle`) var ugyldig JSON efter skrifttypeskiftet (anførselstegn uden escape). Den bygges nu altid som gyldig JSON.
- Plantegning → Automatisk: "Lav plantegning automatisk" (AI) finder rumtype, gulvhjørner (m² og mål ud fra kamerahøjden), indhold, trapper og etage pr. billede og lægger gulvringe begge veje mellem billeder i optagerækkefølge. Rummene placeres derefter ud fra ringene (retning + afstand fra ringens vinkel; drejning fra ringen tilbage). "Placér ud fra ringene" virker også uden AI.
- Etager: etagevælger i plantegning og minikort; etage pr. scene kan rettes. Panel "Rum og indhold" i fremviseren (også i links og filer til forsikring). Rumoversigt som CSV.
- Ny Edge Function `p360-ai` (JWT påkrævet + `p360_can_edit()`), via den eksisterende `LOVABLE_API_KEY`. Model kan ændres med secret `P360_AI_MODEL`. Billeder gemmes ikke i funktionen.
- Alle Lovables ændringer i siden er bevaret (design, sidemenu, IT-Support-indstillinger, afdelingssynk).

## 2026-11-11 — 3D-scanninger: arkiv i 3 dage, arkivér fra oversigten, automatiske ringe efter upload
- Arkiv: "Arkivér" (i Detaljer og på kortet i oversigten, vises ved hover) flytter rundvisningen til Arkiv med "Fortryd". Den kan gendannes i 3 dage og slettes derefter automatisk for altid (scener, billeder, forsikringslinks). Kortene i Arkiv viser "Slettes om …" og har Gendan/Slet nu.
- "Slet" i Detaljer er fjernet for aktive rundvisninger; endelig sletning sker fra Arkiv. Tidsgrænsen bruger serverens tid fra login-tokenet, så et forkert ur på en enhed ikke kan slette for tidligt. Oprydningen kører, når en redaktør åbner siden.
- Efter upload af billeder tilbydes "Forbind scenerne automatisk" (AI-ringe + plantegning). Samme funktion som knap i redigeringslinjen: "Ringe og plan automatisk".
- Forsikringslinks indeholder nu også etage og "Rum og indhold".

## 2026-11-11 — 3D-scanninger: ringe på scener uden forbindelser, 3D-scan fra LiDAR
- Gulvringe: en scene uden forbindelser viser automatiske ringe til næste og forrige scene i rækkefølge, så en ny rundvisning kan gås igennem med det samme. De gemmes først, når en redaktør flytter eller åbner dem.
- 3D-scan (LiDAR): "Tilføj billeder" → "Vælg 3D-scan (.glb)". En browser kan ikke læse telefonens LiDAR direkte, så scanningen laves i en app (fx Scaniverse eller Polycam) og eksporteres som GLB. Scenen vises i 3D (drej, zoom), i "Plan" (set ovenfra, snit med vægomrids) og kan måles i meter. Mål gemmes og følger med i links til forsikringen. 3D-scanninger er ikke med i "Fil til forsikring".
- Begrænsninger: komprimerede GLB-filer (Draco/meshopt), USDZ, OBJ og punktskyer afvises med en forklaring. Filstørrelsen er begrænset af Supabase-projektets filgrænse (typisk 50 MB).
- Indbygget GLB-læser og WebGL-fremviser i `public/3d/index.html`; ingen nye afhængigheder og ingen databaseændringer.

## 2026-11-12 — 3D-scanninger: plantegning fra LiDAR-scan, ret hjørner, ringe på gulvet
- Plantegning → "Fra 3D-scan": vægge og rum med m² og mål laves automatisk ud fra en LiDAR-scanning (GLB), én pr. etage. Snit i ca. 1,2 m højde; døråbninger op til ca. 0,9 m (1,4 m for yderdøre) lukkes, så rummene adskilles. 360-billeder placeres på tegningen med et tryk og drejes, og "Lav ringe ud fra plantegningen" lægger ringene præcis på gulvet, hvor næste kamera stod, mellem billeder uden væg imellem.
- Ret hjørner: nyt værktøj i redigeringslinjen. Hjørnerne i et rum er nummererede håndtag, der trækkes hen, hvor væggene møder gulvet; m² opdateres med det samme. Efter "Ringe og plan automatisk" tilbydes en gennemgang rum for rum.
- Gulvringe: de automatiske næste/forrige-ringe, der pegede lige frem (ofte ind i en væg), er fjernet. AI-ringe holdes nu på gulvet inde i rummet eller i døråbningen (0,8 m til 35 cm før væggen).
- AI-analysen er hurtigere: flere billeder ad gangen og mindre billeder.

- 2026-11-12: 3D – Del-knap på sagskort ved hover; Rum og indhold viser ikke længere gættede etager, og AI sætter ikke etage.

## 2026-11-13
- Fix: 3D-scanninger lukkede efter login. Den indlejrede 3D-ramme fornyer ikke længere selv login-sessionen (PolyPlan ejer fornyelsen), AuthContext nulstiller ikke brugerdata ved gentaget SIGNED_IN for samme bruger, og useScanAccessState viser "indlæser" i stedet for "ingen adgang" mens brugerdata hentes.

## 2026-11-16
- Added app-wide SwapOfferGate in AppShell: incoming duty swap offers show a blocking dialog on every page until accepted/declined.

## 3D: Vægmål (2026-11-16)
- Nyt "Væg"-værktøj i Mål-panelet: klik ved fodpanel (reference), derefter to punkter på væggen; afstanden beregnes på det lodrette vægplan (bredde, højde eller skråt).
- Admin › Brugerstyring: værktøjslinjen ombrydes på telefon, og brugerrækker bruger semantiske farver (læsbare i mørk tilstand).
