## Fridage-forklaring uden Barn syg/Omsorgsdag (2026-11-25)
- [x] Filtrer Barn syg og Omsorgsdag fra uge-statuslinjen i Fridage → Oversigt; kun registrerbare typer vises.
- [x] Verificeret at Overblik, sygemelding, ansøgningsformular og dashboard-fraværsliste allerede følger reglen.

## Vagtbytte-afslag og vagtfarver (2026-11-25)
- [x] Tillad status "afslået" i vagtbytte-anmodninger, så Afslå ikke fejler (constraint udvidet, verificeret i databasen).
- [x] Giv skadeledervagt (indigo) og kørevagt (rav/gul) egne farver i fridage-oversigt, vagtkalendere, vagttavle og filtre.
- [x] 24 målrettede tests bestået; ingen adgangs- eller dataændringer.

## Fridage-forklaring (2026-11-24)
- [x] Fjern Omsorgsdag fra Overblik-forklaringen uden at ændre eksisterende fraværsdata.
- [x] Fjern Barn syg fra Overblik-forklaringen; bevar Sygdom og eksisterende data uændret.

## Obligatorisk type ved ansøgning om fri (2026-11-24)
- [x] Kræv aktivt valg af Ferie, Feriefridag eller Afspadsering i egne og medarbejderansøgninger; ingen forhåndsvalgt type.
- [x] Stop indsendelse uden gyldig type i begge formularer og fælles oprettelseshandling; bevar bemærkning som valgfri.
- [x] 17 målrettede tests og telefon-/computerformular kontrolleret med testdata; ingen databaseændringer eller publicering.
- [ ] Rigtigt indlogget indsendelsesforløb — ekstern unmanaged Supabase-session utilgængelig.

## Dashboardets Fraværende (2026-11-24)
- [x] Åbn kun den eksisterende fraværsliste fra Fraværende i begge dashboardvisninger.
- [x] Navne uden årsager for skadeleder og lavere; administrator og IT Support ser årsager, også ved nøgletallet.
- [x] Bevar fraværsdata, datofilter, øvrige modulers regler og databaseadgang uændret.
- [x] 53 målrettede tests bestået og preview build OK; klikforløb for alle seks roller i begge dashboardindgange samt desktop-/mobilfixtures.
- [ ] Rigtig indlogget kontrol — ekstern unmanaged Supabase-session utilgængelig.

## Dagens vagtpanel (2026-11-24)
- [x] Ret tekniske vagtnavne til eksisterende danske oversættelser; brug samme telefonkilde som Vagt-fanen inklusive vagtpartnere.
- [x] Bevar almindelige medarbejder-/bemandingsoplysninger afdelingsafgrænset; ingen ændringer i adgang eller database.
- [x] 11 målrettede tests bestået: delte telefonnumre, profilsvar som fallback, eksterne navne og intet opkald uden et korrekt nummer; preview build OK.
- [ ] Rigtig indlogget kontrol — ekstern unmanaged Supabase-session utilgængelig.

- [x] Udvidet vagtgennemgang: fælles kontaktlogik i tre oversigter, 20 tests bestået og desktop-/mobilfixtures; kalender, dialoger og beskedfunktioner gennemlæst (se operations/vagt-kontaktkontrol.md).

## Samlet fravær, ugeplan og notifikationer (2026-11-23)
- [x] Semantiske farver for ferie, kursus, sygdom og øvrige fraværstyper i Overblik og Kalender.
- [x] Afventende ansøgninger i periode-/ugekalender og ved medarbejdere i Ugeplans kalender; separate unikke bemandingstal uden bookingblokering.
- [x] Ressourcer pr. dag i Liste/Gitter/Kompakt/Tavle samt dagsopdelte paneler i Kalender; separate rollelabels og fælles beregning.
- [x] Læste beskeder genoprettes ikke af ferie-generatorerne; generel read-persistens testet ved frisk mount.
- [x] Alle 392 tests bestået, desktop-/mobilfixtures og opdateringsmail for 9.–23. november; ingen udsendelse eller publicering.
- [ ] Rigtig indlogget ende-til-ende-kontrol — ekstern unmanaged Supabase-session utilgængelig.

## Deldagsfravær i ikke-tildelte ressourcer (2026-11-19)
- [x] Vis klokkeslæt ved godkendt deldagsfravær på den valgte dato med samme oplysninger som dagsrækken.
- [x] Bevar flere fraværsperioder og eksisterende booking-/adgangsregler; tilføj regressionstests.

## 3D Admin og billedreference (2026-11-16)
- [x] Selvstændig IT-fane i Admin med eksisterende indstillinger; fjernet fra 3D-undermenuen.
- [x] Lokalt afdelingsvalg i 3D, aktiv afdeling først; vagtpartnere eller alle afdelinger for IT-support.
- [x] Rød gulvreferencebesked, reference pr. scene og genbrug mellem højde/afstand/areal; Skift væg nulstiller kun aktivt billede.
- [x] 25 regressionstests og desktop-/mobilfixtures: målinger, afdelingsskift, inline indstillinger og gemning.
- [ ] Indlogget afprøvning med rigtige sager og indstillingsgemning — ekstern unmanaged Supabase-session utilgængelig.

## 3D undermenu og vægmål (2026-11-16)
- [x] Foldbar PolyPlan-undermenu og skjult indre menu; afdelingsafgrænsning og IT-indstillinger i dialog.
- [x] Vægafstand, vindueshøjde og vægareal med sokkelreference i aktiv viewer og eksport; ældre mål bevares.
- [x] 19 regressionstests, lint og desktop-/mobil-browserfixtures med kendte mål.
- [ ] Kontrol på brugerens rigtige rundvisning og login — ekstern unmanaged Supabase-session er ikke tilgængelig.

## Bil 25 i Hillerøds Alle (2026-11-13)
- [x] Kontrollér Hillerøds bil 25, afdeling, underafdeling og værkstedsperiode med læseforespørgsler.
- [x] Ret BIL-præfiks-sortering og biloversigtens afvigende sortering, så BIL25 ligger ved 25 frem for bagest på side 2.
- [x] Regressionstest for bil 25 på første side; ingen ændringer i værkstedsperioden 17.–18. november.
- [ ] Kontrol af bilvalg med brugerens rigtige login — ekstern unmanaged Supabase-session kan ikke injiceres.

## EasySignage preview (2026-11-13)
- [x] Bekræft HTTP 401 på editor-adressen og brug den offentligt udgivne adresse til skærmlinks fra preview.
- [x] Tillad ekstern indlejring kun af /screen-display med skærmkode; behold beskyttelse af resten af PolyPlan og databasekontrol af skærmkoden.
- [ ] Kontrol i brugerens EasySignage med afd. 12 — kræver adgang til EasySignage og publicering af rettelsen.

## Adgang til 3D efter login (2026-11-13)
- [x] Bevar den statiske adresse inde i 3D-rammen, så genindlæsning ikke åbner PolyPlans /3d-viderestilling inde i rammen.
- [x] Regressionstest for indlejret adresse, offentlige standalone-links og genindlæsning med isoleret sessionfixture.
- [ ] Kontrol med brugerens rigtige login — ekstern unmanaged Supabase-session kan ikke injiceres.

## Typografi i 3D-scanninger (2026-11-12)
- [x] Match PolyPlans Inter-bogstavformer, fallback, bogstavafstand og semibold-overskrifter i siden og eksporterede visningsfiler.

## Fælles login til 3D-scanninger (2026-11-12)
- [x] Brug eksisterende PolyPlan-login frem for separat 3D-login, med tilbagevenden til /3d og bevaret sagslink.
- [x] Bevar loginmetoder, delt session, offentlig deling og eksisterende adgangskontrol; ingen backendændringer eller deploy.

## Preview-typefejl i vagtpåmindelser (2026-11-12)
- [x] Angiv forespørgslens resultat som `Duty[]` og fjern inkompatibel typekonvertering uden ændringer i adgang eller påmindelser.

## Fridagsgodkendelse (2026-10-28)
- [x] Fjern automatisk skadeleder-godkendelse i capability, handlers og desktop/mobilhandlinger; behold godkendt fravær i planlægningen.
- [x] Database-trigger håndhæver godkendelsesrettighed for status/reviewer, eksplicit grants/Fra og afdelingsadgang uden ændring af eksisterende ansøgninger.
- [x] Tilføj regressionstests og dokumentér adskilt læse-/godkendelsesadgang.
- [ ] Indlogget godkendelsesflow — ekstern unmanaged Supabase-session er ikke tilgængelig.

## Originale kryds-afdelingskalendere (2026-10-27)
- [x] Autoriserede originalopgaver med kildeafdeling og samlet overlaplayout i medarbejderkalendere.
- [x] Eksisterende edit/publish/delete/drag/resize og Fortryd; formularressourcer og serier følger original afdeling.
- [x] Automatiske regressionstests, lint og previewkontrol; ingen RLS-lempelse eller publicering.
- [ ] Indlogget kontrol med Dennis' faktiske opgaver — ekstern Supabase-session kan ikke tilgås her.

## Kalender træk-og-slip (2026-10-27)
- [x] Hele den farvede opgaveflade som gribeområde, med særskilte resize-håndtag og bevaret detaljeklik.
- [x] Rettet afbrudt drag ved identisk medarbejderliste-refresh; browserreproduktion før/efter med mus/touch, 261 tests og lint:ci OK.
- [x] Mus/touch-flytning, medarbejderskift, start/slut-resize, flermedarbejderadvarsel og forhåndsvisning.
- [x] Eksisterende permissions, fuldt payload, fravær/kursus/overlap, serievalg og Fortryd; ingen nye backend writes/deploy.
- [x] 259 tests, lint:ci og automatisk preview-build; desktop/touch browserfixtures for flytning og resize.
- [ ] Indlogget gemning/Fortryd og fysisk mobilkontrol — ekstern unmanaged Supabase-session; fixtures er ikke live E2E.

## PolyPlan v1.4.1 (2026-10-25)
- [x] Medarbejdere: afdeling/rolle, kontrollerede filtre, resultater/nulstil, tomtilstande og tabel/mobilhierarki; user_id/lokal dato og virtualisering >=50 testet.
- [x] Biler: ledighed adskilt fra aktive/kommende perioder, filtre/resultater og skannbare liste-/kortvisninger med bevarede handlinger.
- [x] Ferie: privatlivsafgrænsede tællere, afventende/godkendte/afviste tabs, søg/nulstil, tomtilstande og lokale datovisninger.
- [x] 135 tests bestået; lint 0 fejl/171 warnings; automatisk preview build OK. Manuelle typecheck/build ikke kørt (platformstyring).
- [x] Kontrollerede komponentfixtures DA/EN, light/dark, 360/390/768/1280 uden overflow; fokus og 44px-fixturekontroller verificeret.
- [x] CHANGELOG og arkitekturregel opdateret; ingen publicering/backend-/produktionsdataændringer; v1.4 dashboard/push urørt.
- [ ] Indlogget CRUD/E2E, fulde desktop-tabeller og komplet a11y-audit — ekstern unmanaged session/testkonto ikke tilgængelig; fixtures erstatter ikke disse checks.

## PolyPlan v1.4 (2026-10-25)
- [x] Endpoint-bound messaging-worker token, HTTP validation and transactional rotation with tests.
- [x] Authenticated subscription persistence, opt-out/account lifecycle and truthful push diagnostics.
- [x] Initial inbox fetch, account-scoped count/drawer state and realtime/refocus/reconnect catch-up tests.
- [x] Read-only trigger/pg_net/publication audit and secret-name presence check; no testpush/deploy.
- [x] Dashboard info/warning/success surfaces, accent borders, 16px gaps and four-width/two-theme fixture checks.
- [x] 125 tests; automatic preview build OK; operations checklist documented.
- [ ] Server preference-error handling, durable retry/idempotency and deployed gateway/VAPID verification — blocked by no-deploy constraint/external runtime access.
- [ ] Physical iOS/Android closed-app delivery and authenticated E2E — requires authorized devices/test account and approval.
- [x] Priority C module finish — completed in v1.4.1 (see above).

## PolyPlan v1.3 (2026-10-25)
- [x] Fælles uge-/konfliktberegning og validerede ISO-uge deep links.
- [x] Handlingsbar statusstrip og kombinerede filtre i alle fire planner views.
- [x] Denne uge, dag-navigation, aktive filtre/resultattal og tydeligt ingen-match.
- [x] Rollebetingede dashboard-links med samme uge/filter; personligt servicemedarbejder-dashboard bevaret.
- [x] Genbrug af ugekonflikter/medarbejdere i kort med standalone fallback.
- [x] 111 tests bestået, lint 0 fejl, automatisk preview typecheck/build OK.
- [x] Fixtures på 360/390/768/1280/1440 i begge temaer; ingen deploy eller backendændringer.
- [ ] Fuld indlogget E2E/visuel kontrol og komplet a11y-audit — ekstern unmanaged session giver ikke autentificeret testadgang.

## PolyPlan v1.2.1 (2026-10-25)
- [x] Expanded navigation, afdeling, arbejdsheader og bottom-nav.
- [x] Reelt omkomponeret velkomst, cockpit, KPI, tidslinje, ugeoversigt og aktivitetsrail.
- [x] Fælles button/card/input/tabs/badge-kontrakter harmoniseret uden backendændringer.
- [x] Målrettede handlingstests og fixture-kontrol på fire bredder i begge temaer.
- [ ] Autentificeret visuel og end-to-end gennemgang: blokeret af ekstern unmanaged Supabase-session.
- [x] Login og produktion urørt; ingen deploy.

## Eksisterende roller efter rolle-rettighedsændring (2026-10-22)

- [x] Udrul nødvendig EXECUTE-rettighed til authenticated for afdelingskontrollen; bevar roller og RLS.
- [x] Verificer live grants og regressionstest eksisterende rollers planlægningsadgang.
- Autentificeret UI-kontrol kan ikke udføres her med den eksterne Supabase-forbindelse.

## Responsiv modtagerliste til notifikationer (2026-09-23)

- [x] Kompakt foldbar overskriftsrække med antal og resumé af valgte personer
- [x] Touch-venlig ryd-knap og personrækker med mindst 44 px trykflade
- [x] Mobil- og tablettilpasset søgefelt, listehøjde og touch-scroll
- [x] Eksisterende modtagerlogik og live antal bevaret

## Gennemgang af beskeden før udsendelse (2026-09-23)

- [x] Bekræftelsesvindue med forhåndsvisning, målgruppe og antal modtagere
- [x] Antal modtagere vises live i formularen (`preview_recipients`)
- [x] "Lav om" og "Fortryd mine rettelser"
- [x] Tegntællere for overskrift og besked
- [x] Delt modtagerudvælgelse i edge function, så preview og send følges ad
- [x] DA/EN-tekster, typecheck og lint
- [x] Bekræft efter udgivelse: tjek at antallet passer for en afdeling og at bekræftelsen sender korrekt

## Genudsendelse til fejlede modtagere (2026-09-23)

- [x] Leveringsstatus per modtager på `notifications`
- [x] `recalc_broadcast_stats` og opdateret `get_broadcast_recipients`
- [x] `send-push` gemmer status og genberegner kampagnetal
- [x] `resend_failed`-tilstand i `broadcast-notification` med adgangskontrol
- [x] Knap, bekræftelsesdialog og statusmærker i Leveringsstatus
- [x] DA/EN-tekster, typecheck og lint
- [x] Bekræft efter udgivelse: send en besked, fremprovokér en fejlet levering og tryk "Send igen til fejlede"

## AI-besked til medarbejdere og personlige notifikationsvalg (2026-09-23)

- [x] Ny fane "Udsend besked" under Administration med fri tekst, afdeling, roller og link
- [x] AI-omskrivning via Lovable AI Gateway (`openai/gpt-6-astra`) til kort titel og besked
- [x] Redigerbar forhåndsvisning før udsendelse og bekræftelse med antal modtagere
- [x] Edge function med rolle- og afdelingskontrol (`broadcast-notification`)
- [x] Tabel `notification_preferences` med RLS og standard "alt slået til"
- [x] Knap "Notifikationer" under profilbilledet med til/fra pr. beskedtype
- [x] `send-push` respekterer brugerens valg
- [x] Bekræft på fysisk telefon efter udgivelse: send en testbesked og tjek at frameldte kategorier ikke kommer igennem

## Notifikationskort som én kompakt linje (2026-09-23)

- [x] Kortet er nu én række: ikon, titel + kort tekst, knapper til højre
- [x] Lang forklaring og diagnoselinje er fjernet som synlig tekst (ligger på hover)
- [x] Små knapper med ikon på telefon, tekst på større skærme, 44 px trykflade og `aria-label`
- [x] Typecheck og lint bekræftet uden fejl

## Installations-trin fjernet fra notifikationskortet (2026-09-23)

- [x] Nummereret trinliste fjernet fra `PushNotificationCard`
- [x] Kun kort forklaring + "Installer app nu" når browseren tilbyder det
- [x] Ubetydelig kode fjernet (`installSteps`, ubrugte ikoner og platform-variable)
- [x] Typecheck bekræftet uden fejl

## Notifikationer på Android og iPhone uanset browser (2026-09-23)

- [x] Rigtige app-ikoner i 192, 512 og 180 (apple-touch-icon)
- [x] Manifest udvidet med `id`, `display_override` og separate any/maskable-ikoner
- [x] Installation som forudsætning for notifikationer på alle platforme
- [x] Browserspecifik installationsvejledning (Edge, Chrome, Safari) i notifikationskortet
- [x] Automatisk gentilmelding ved app-start og ved `pushsubscriptionchange`
- [x] Edge function `push-resubscribe` til rotation af push-endpoint
- [x] Diagnoselinje: installeret / tilladelse / tilmeldt
- [x] Endelig bekræftelse på fysisk Android- og iPhone-enhed efter udgivelse ("Send test")

## Push-notifikationer på telefonen (2026-09-23)

- [x] Tabel `push_subscriptions` med GRANTs og RLS (kun egne enheder)
- [x] Intern konfigurationstabel med nøgle og URL til push-tjenesten
- [x] Trigger på `notifications` der sender push automatisk (demo springes over)
- [x] Edge function `send-push` med VAPID, oprydning af døde enheder og selvtest
- [x] Dedikeret service worker `public/push-sw.js` (push + klik åbner rigtig side)
- [x] Hook og kort på dashboardet: slå til/fra, send test, iOS-vejledning
- [x] End-to-end verificeret: notifikation i databasen → kald til push-tjenesten

## "Installer som app"-knap på login-siden (2026-09-23)


- [x] Hook der fanger browserens installationstilbud (Edge/Chrome) og genkender iOS/standalone
- [x] Knap nederst på login-siden med ét-kliks installation
- [x] Hjælpedialog med tre trin for iOS og browsere uden installationstilbud
- [x] Knappen skjules, når appen allerede er installeret

## Udløbne vikarer blokeres efter udløbsdato (2026-09-23)

- [x] Fælles udløbsregel mod opgavens dato
- [x] Vikarfelter med i ugeplanens datalag
- [x] Ikke-tildelte ressourcer viser udløbne vikarer som fraværende
- [x] Masse-tildeling og nærhedssøgning respekterer udløb
- [x] Databasetrigger som sikkerhedsnet

# Implementeringsfaser

## Løbende rettelser ✅

- [x] CLS-optimering af `/planner`: reserveret plads til ressourcesektion og fraværsrække, korrekt skeleton-højde, filterpanel som overlay, samt CLS-attribution i web vitals-målingen og admin-visningen (2026-09-23).

- [x] Sletning af underafdeling: bekræftelsesdialog med optælling af opgaver/brugere/biler m.m., referencer løsnes i stedet for at blokere (2026-09-23).

- [x] Vikarers udløbsdato vurderes nu mod opgavens dato i `EmployeeSelector` (`isExpiredOn`), så udløbne vikarer ikke kan bookes til fremtidige dage (2026-09-23).
- [x] RLS strammet: `cars`, `car_sub_departments` og `user_roles` havde `USING (true)` SELECT-politikker — nu afdelingsbegrænset via `get_user_department_ids()` med undtagelse for admin/super_admin (2026-09-23).

- [x] Vikaroprettelse fejlede med "Adgangskoden er for usikker": auto-genereret kode opfyldte ikke tegnkravene — erstattet med `generateStrongPassword()` i `admin-create-user`, og svag-kode-beskeden vises kun ved manuelt indtastet kode (2026-09-21).


- [x] Nærhedsvisningen positionsbestemmer alle dagens opgaveadresser og falder tilbage til den foregående opgave samme dag, så medarbejdere med flere opgaver med samme sluttid ikke vises uden adresse (2026-09-18).
- [x] Nærhedsvisningen positionsbestemmer eksisterende opgaveadresser uden `lat`/`lng`, bruger dagens seneste opgave som udgangspunkt og bruger kun hjemadressen på helt ubekræftede dage (2026-09-18).
- [x] Nærhedsrangeringen bruger dagens opgaveposition som autoritativ kilde, så en hjemadresse fra en anden ugedag ikke kan overhale en medarbejder på opgave i det søgte postnummer (2026-09-18).

- [x] Manglende hold på opgaverne rettet: `lat`/`lng` i `list_accessible_assignments_with_team` ændret fra `numeric` til `double precision` (42804-fejl), medarbejderhentning i portioner à 150 id'er og datovindue på reserveløsningen (2026-09-18).

- [x] Afdelingslækage i ugeplan/dashboard rettet: RPC tilbage til SECURITY DEFINER, reserveløsning og "enhanced"-hentning filtrerer nu på afdeling/underafdeling, ingen hentning før afdelingen er kendt, og cachen ryddes ved afdelingsskift (2026-09-18).


- [x] Fugtteknikere kan tildeles og bytte skadeledervagt — rollefilter udvidet i alle vælgere, databasetrigger og vagtbytte-validering (2026-09-17).


- [x] Syge medarbejdere er slået sammen med ferie/orlov i én samlet "Medarbejdere fraværende"-liste i "Ikke tildelte ressourcer" — ingen separat fraværsgruppe, og årsagen fremgår ikke (2026-09-15).

- [x] Sygdom fremstår som "Fraværende" alle steder uden for /employees (ugeplan, dagsrække, medarbejdervælger, dashboard) — ingen rød "Syg"-label kan ses af servicemedarbejdere (2026-09-15).

- [x] Sygemeldte tælles som fraværende på dashboardet og vises i ugeplanens dagsrække; årsagen vises kun for administratorer/skadeledere. Gamle sygedage ryddes nu af det natlige oprydningsjob (2026-09-15).



- [x] Syge medarbejdere vises som fraværende i "Ikke tildelte ressourcer" og kan ikke vælges i medarbejdervælgeren; låsetekst og badge afslører kun sygdom for administratorer og skadeledere (2026-09-15).


- [x] EmployeeSelector: afstand primær, servicemedarbejdere først inden for samme afstandsgruppe (2026-09-07).
- [x] Vikar-forlængelse: dedikeret forlæng-knap og validering mod forkortelse af udløbsdato (2026-09-07).
- [x] EmployeeSelector: popover forbliver i viewport på Windows (side/align/collisionPadding, lavere maks-højde), loading-skelet under datahentning og tydelig tomtilstand med ryd søgning (2026-09-07).
- [x] Vikarer kan forlænges direkte fra redigeringsformularen: datofelt + hurtigvalg (+1 uge til +3 måneder), validering af fremtidig dato og forhåndsvisning (2026-09-07).
- [x] Medarbejdervælgeren viser igen medarbejdere på Windows/desktop (virtualisering måles efter åbning, med fallback-liste), og popoveren tilpasser højden i stedet for altid at fylde 60 % af skærmen.
- [x] Fjernet vedvarende dashboard-fejl fra en gammel PWA-version: den tidligere Workbox-worker erstattes i én release af en afinstallerende kill-switch, installérbarhed bevares via et statisk manifest, og realtime-manageren beskytter nye abonnementer mod forsinket cleanup fra ældre React-effekter.
- [x] Fjernet dobbelte toasts og dobbelt "Slip for at opdatere" på mobil: nestede `PullToRefresh`-wrappers fjernet fra Dashboard og Biler (MainLayout håndterer det), toast-systemet ignorerer nu identiske toasts inden for 1,5 sek, og `updateAssignment` kan ikke køre dobbelt parallelt for samme opgave.
- [x] Kørevagter importeret uden `department_id` er backfilled til den korrekte afdeling ud fra medarbejderens hjemmeafdeling; den ene eksterne kørevagt uden medarbejder er placeret i Fredericia, så listen og kalenderen igen viser kørevagter i afdelingsscopet.
- [x] `/changelog` viser nu godkendte/afviste fri-events igen uden at afhænge af en skrøbelig embedded reviewer-relation i Supabase-queryen. Reviewer- og medarbejdernavne hentes separat, så feriehistorikken ikke bliver tom hvis relationen mangler.
- [x] `/changelog` viser nu både opgave-, ferie/fraværs- og medarbejderændringer for den valgte afdeling. Eksisterende medarbejderoprettelser vises via `profiles.created_at`, og fremtidige medarbejder-opret/redigér/slet logges eksplicit i `planner_change_log`.
- [x] Oversigtens ugentlige statusbar viser nu den konkrete periode bag hvert navn for ferie, kursus, skadeledervagt og kørevagt (fx "23.06–25.06"). Dækker fraværet/hele vagten hele ugen, vises "Hele ugen" i stedet for datoerne.
- [x] Dashboardets fraværende-metric matcher kursus mod hele den valgte ISO-uge (ikke kun ankerdato), så Henrik m.fl. på kursus vises i "Fraværende" med gul Kursus-label uanset hvilken dag i ugen man kigger på.
- [x] Dashboardets fraværende-metric viser nu altid medarbejdere på kursus med gul Kursus-label, og Ikke-tildelte Ressourcer har egen "Medarbejdere på Kursus"-sektion. "Medarbejdere på Ferie" omdøbt til "Medarbejdere fraværende".
- [x] Kursus-status er nu gennemført i dashboardets metrics-dialoger: kursusmedarbejdere fjernes fra tilgængelige og vises med gul Kursus-label under fravær.
- [x] `user_roles` SELECT-policy udvidet til alle authenticated brugere, så fugttekniker/servicemedarbejder ser korrekte kollega-roller i dashboard og dialoger (rod-årsag bag "ledige medarbejdere"-fejlen).
- [x] Rolle-redigering i Admin bruger nu `admin-user-role` edge function i stedet for direkte klient-write til `user_roles`, så multi-roller kan gemmes uden 403.
- [x] Bil-vælgerens konflikt-bekræftelse: bil-listen lukkes og unmountes nu før AlertDialog'en "Bil allerede i brug" åbnes, så dropdownen ikke kan overlappe dialogboksen eller skjule "Brug alligevel"-knappen.
- [x] Strikt underafdelings-isolation: opgaver, biler og medarbejdere uden tilknytning til den valgte underafdeling skjules nu i underafdelings-visningen (gælder alle roller). Medarbejder-redigering har nu et "Underafdeling"-felt der gemmer til `user_access.sub_department_id`.


## Fase 1: Sikkerhedsaudit ✅

Gennemført 2026-02-15.

- [x] Fuld RLS-audit af alle 24 tabeller — ingen kritiske policy-fejl
- [x] Auth-audit af alle 11 edge functions — korrekt JWT-verifikation og rolle-check
- [x] Fjernet JWT token-preview logging fra Admin PasswordChangeDialog
- [x] Fjernet hardcoded API-nøgle fra Admin PasswordChangeDialog
- [x] Fjernet password-metadata logging fra konsollen
- [x] Fjernet service-key prefix logging fra `admin-list-users` edge function
- [x] Wrapped 50+ debug console.log i AuthContext med `import.meta.env.DEV` guard
- [x] Wrapped e-mail og token logs i PasswordResetPage med `import.meta.env.DEV` guard
- [x] Dokumenteret `profiles` og `user_roles` som offentligt læsbare (nødvendigt for funktionalitet)

## Fase 2: Database-optimering ✅

Gennemført 2026-02-15.

- [x] Tilføjet 8 manglende indexes på `department_id` og `sub_department_id`
- [x] Fjernet 3 redundante indexes på `assignments`
- [x] Dokumenteret `cars.sub_department_id` som redundant (erstattet af junction-tabel)
- [x] Dokumenteret logs-tabel som 276 MB / 366k rækker med 63% støj
- [x] Dynamisk undertitel på login-side baseret på sidst valgte afdeling
- [x] Fjernet hardcoded afdelingsnavne fra `index.html` meta tags

## Fase 3: Performance ✅

Gennemført 2026-02-15.

- [x] Wrapped 100+ debug `console.log` i `import.meta.env.DEV` guard (9 filer)
- [x] Fjernet verbose per-assignment logging i `employeeAvailability.ts`
- [x] Fjernet `logSecurityEvent('vacation_realtime_change')` (stoppede 170MB+ logs-bloat)
- [x] Fjernet ubrugte imports i flere filer
- [x] Profilmenu viser jobtitel i stedet for teknisk rolle-ID

## Fase 7: TanStack Query Caching & Realtime-konsolidering ✅

Gennemført 2026-02-15.

- [x] Migreret `useOptimizedAssignments` fra `useState`/`useEffect` til `useQuery` med `staleTime: 5min`, `gcTime: 10min`
- [x] Tab-skift viser nu cached data øjeblikkeligt (stale-while-revalidate)
- [x] Realtime-kanal bruger `queryClient.invalidateQueries` i stedet for fuld refetch
- [x] Tilføjet `assignments_employees`-lytning i realtime-kanalen (fanger medarbejder-tildelinger)
- [x] Fjernet `assignments`-lytter fra `useUnifiedData.ts` (allerede dækket af useOptimizedAssignments)
- [x] DEV-guard på 50+ console.log i `optimizedAssignmentService.ts`, `realtimeManager.ts`, `usePlannerPage.ts`
- [x] Optimistisk UI bevaret via `localAssignments` state-override

## Fase 4: UI/Visuel konsistens ✅

Gennemført 2026-02-15.

- [x] Erstattet hardcoded `text-gray-*` farver med tema-variabler i 6+ komponenter
- [x] Standardiseret tomme tilstande med `py-12` spacing og tema-farver
- [x] Slettet ubrugt `Planner/EmptyState.tsx`
- [x] Fjernet debug-kode fra ResponsibleUserSelector og AssignmentFormFields
- [x] AssignmentCard: `hover:shadow-xl transition-all duration-200`
- [x] DaySection: Dark mode-korrekt hover og forbedret tom-tilstand med CalendarX2-ikon
- [x] PageHeader: `font-bold tracking-tight`, `rounded-2xl`, `shadow-md`
- [x] `super_admin` kan nu slette andres chat-beskeder
- [x] 20MB filstørrelses-validering på assignment fil-upload
- [x] Erstattet alle hardcoded `text-gray-*` / `border-gray-*` / `bg-gray-*` med tema-tokens i CarsTable og MobileCarCard (36 erstatninger)
- [x] Oprettet komplet docs-mappestruktur: timeline, features, user-personas, database-schema, design-system

## Fase 8: UI/UX Finpudsning & Responsivitet ✅

Gennemført 2026-02-15.

- [x] Erstattet hardcoded gray-farver med tema-tokens i PlannerPage, CarSelector, UserManagement, LoadingSpinner, TopNavbar, EnhancedVacationCard
- [x] DEV-guard på 4 console.log i AssignmentDetails.tsx
- [x] Tilføjet `overflow-x-auto` på CarsTable og WarehouseTable for mobil horisontal scroll
- [x] Verificeret gitter-visning (allerede fungerende med LayoutGrid-ikon og md:grid-cols-3)
- [x] Verificeret hover-effekter på opgavekort (allerede implementeret)
- [x] Verificeret tomme tilstande (allerede standardiseret med CalendarX2-ikon)
- [x] Opdateret component-library.md med gitter-visnings-regler

## Fase 5: Sikkerhedsrettelser (Runde 2) ✅

Gennemført 2026-02-15.

- [x] Verificeret `can_access_vacation()` RLS-funktion — skadeledere begrænset til egen afdeling via `user_access.department_id`
- [x] Verificeret PasswordChangeDialog.tsx — ingen følsom logging fundet
- [x] Fjernet følsom logging fra `admin-reset-password` edge function (IP, token-længde, key-presence, bruger-email, password-længde)
- [x] Tilføjet JWT-validerings-dokumentation som kommentarer i `admin-reset-password` edge function
- [x] Fjernet bruger-email fra security event logs i `admin-reset-password`
  - `databaseCleanup.ts` (6 stk cleanup-operationer)

## Fase 6: Database-optimering (Runde 2) ✅

Gennemført 2026-02-15.

- [x] Fjernet 13 redundante indexes på `notifications`, `profiles`, `assignments`, `logs`, `case_folder_mappings`, `vacations`
- [x] Fjernet ineffektivt `logs_message_idx` (btree på TEXT-kolonne med 95 distinct værdier)
- [x] Slettet 317k støj-rækker fra `logs` (vacation_realtime_change, enhanced_error_timeout, enhanced_error_database) — ~180 MB frigjort
- [x] Dokumenteret 6 redundante kolonner (assignments.onedrive_folder_id, route_distance_km, route_duration_min, attachment_files; cars.sub_department_id; logs.message index)
- [x] Verificeret `assignment_files`-tabel som korrekt normaliseret (ingen redundant fil-metadata)
- [x] Opdateret `docs/technical-specs/database-schema.md` med fjernede indexes og redundante kolonner

## Fase 9: End-to-End QA & Production Readiness ✅

Gennemført 2026-02-15.

- [x] Erstattet ~15 hardcoded gray-farver med tema-tokens i `NotFound.tsx`
- [x] Erstattet ~30 hardcoded gray-farver med tema-tokens i `PasswordResetPage.tsx`
- [x] Erstattet ~15 hardcoded gray-farver + oversat 6 engelske strenge til dansk i `Index.tsx`
- [x] Erstattet 2 hardcoded gray-farver med tema-tokens i `CarsPage.tsx`
- [x] Erstattet 3 hardcoded gray-farver med tema-tokens i `EmployeesPage.tsx`
- [x] Erstattet ~14 hardcoded gray-farver med tema-tokens i `MobileNavigation.tsx`
- [x] Erstattet 4 gray-farver + oversat "Technical details" til dansk i `EmployeeLoadingError.tsx`
- [x] Erstattet `bg-gray-50` med `bg-muted/50` i `CarMarkAvailableDialog.tsx`
- [x] Erstattet `border-gray-300 border-t-blue-600` med `border-muted-foreground/30 border-t-primary` i `spinner.tsx`
- [x] Erstattet 2 gray-farver med tema-tokens i `EmployeeFormDialog.tsx`
- [x] DEV-guard på 6 console.log i `EmployeeAvailabilityDialog/index.tsx`
- [x] DEV-guard på 4 console.log i `useEmployeeDialogData.ts`
- [x] DEV-guard på 3 console.log i `VacationFormDialog.tsx`
- [x] DEV-guard på 2 console.log i `assignmentDataConverter.ts`
- [x] DEV-guard på ~8 console.log i `PasswordResetPage.tsx`
- [x] Projekt markeret som **Production Ready**

## Fase 9b: Demo-bruger afdelingsadgang ✅

Gennemført 2026-02-15.

- [x] Tilføjet 3 `user_access`-rækker: demo-bruger → dept 02 - Storkøbenhavn med underafdelinger Fugt & Skimmel, Løsøre, Miljø & Brand
- [x] Verificeret at eksisterende data (opgaver, biler, lager) forbliver isoleret på dept 12 - Fredericia
- [x] Ingen kodeændringer nødvendige — filtreringslogik virker korrekt via `department_id`
- [x] Dokumenteret i CHANGELOG.md

## Fase 9c: Demo-data afdelingsisolering ✅

Gennemført 2026-02-15.

- [x] Oprettet `src/constants/demo.ts` med `DEMO_HOME_DEPARTMENT_ID` og `isDemoNonHomeDepartment()`
- [x] Tilføjet demo-afdelingsfiltrering i `useEmployeeData`, `useCarData`, `useWarehouseData`, `useVacationData`, `useDutyData`
- [x] Tilføjet demo-afdelingsfiltrering i `optimizedAssignmentService` (fetchAllAssignments, fetchAllPublishedAssignments)
- [x] Tilføjet demo-afdelingsfiltrering i `useUnifiedData`
- [x] Ingen database-ændringer — kun klient-side filtrering
- [x] Dokumenteret i CHANGELOG.md

## Fase 9d: Demo-data isolering via is_demo flag ✅

Gennemført 2026-02-15.

- [x] Tilføjet `is_demo` kolonne til 8 tabeller med partial indexes
- [x] Oprettet RESTRICTIVE RLS-politikker der skjuler demo-data for live-brugere
- [x] Oprettet `reset_demo_data()` RPC til manuel oprydning
- [x] Oprettet `cleanup_demo_data_ttl()` RPC til automatisk 15-min TTL
- [x] Opdateret alle create-hooks med `is_demo: true` for demo-mode
- [x] Tilføjet `.eq('is_demo', false)` til alle live-mode queries (defense in depth)
- [x] Opdateret `useDemoAutoCleanup` til at bruge RPC
- [x] Dokumenteret i CHANGELOG.md

## Fase 9e: Demo-RPC migrering + Afdelingsvælger redesign ✅

Gennemført 2026-02-15.

- [x] Migreret alle 6 demo-RPCs fra `demo.*` til `public.*` med `WHERE is_demo = true`
- [x] Rettet `get_demo_vacations` og `list_demo_assignments_with_team` return types (DROP + CREATE)
- [x] Realtime-subscription i `useDutyData` bruger nu altid `schema: 'public'`
- [x] Afdelingsvælger redesignet til side-by-side layout (to separate dropdowns)
- [x] DEV-guard på 12 console.log i `useDutyData`, `carSecurityService`, `useCarFormState`, `DepartmentContext`
- [x] Dokumenteret i CHANGELOG.md

## Fase 9f: Fix manglende opgaver + vagter (NULL department_id) ✅

Gennemført 2026-02-16.

- [x] Backfilled 10 assignments med `department_id = NULL` til afd. 12 - Fredericia
- [x] Opdateret RPC `list_accessible_assignments_with_team` med `OR a.department_id IS NULL` i begge grene
- [x] Backfilled 21 orphaned vagter med `department_id` fra opretterens profil
- [x] Tilføjet `department_id` og `sub_department_id` til duty-insert i `useDutyActions.ts`
- [x] Ændret `useDutyData.ts` query til defensiv `.or()` filter der inkluderer `NULL department_id`
- [x] Dokumenteret i CHANGELOG.md

## Fase 10: Sikkerhedspanel-oprydning ✅

Gennemført 2026-02-16.

- [x] Tilføjet `SET search_path = public` til 4 SECURITY DEFINER funktioner
- [x] Tilføjet CHECK constraints på `assignment_messages` (max 5000) og `assignment_files` kommentarer (max 2000)
- [x] Strammet storage bucket policy for `assignment-files` (kun tildelte/ansvarlige/admins)
- [x] Tilføjet `CRON_SECRET` validering til 3 cron edge functions
- [x] Wrappet 80+ uguardede console.log/warn/error i `import.meta.env.DEV` guard (14 filer)
- [x] Klient-side længdevalidering i useAssignmentMessages og useAssignmentFiles
- [x] Markeret acceptable findings som ignoreret med begrundelse
- [x] Dokumenteret i CHANGELOG.md

## Fase 10b: Resterende sikkerhedsfund ✅

Gennemført 2026-02-16.

- [x] DEV-guard på 3 console.error/warn i `supabase/client.ts`
- [x] DEV-guard på 1 console.warn i `SecurityHeaders.tsx`
- [x] DEV-guard på 2 console.warn/error i `useAssignmentFiles.ts`
- [x] Slettet `definer_no_search_path` finding (allerede rettet i migration)
- [x] Slettet `console_prod_logging` finding (rettet i kode)
- [x] Markeret `demo_pass_in_migrations` som ignoreret (RESTRICTIVE RLS + 15-min TTL)
- [x] Markeret `chart_dangerous_html` som ignoreret (shadcn/ui intern data)
- [x] Sikkerhedspanel: 0 errors, 0 warnings, 2 ignorerede infos
- [x] Dokumenteret i CHANGELOG.md

## Fase 5, Del 1: Geografisk Grundlag ✅

Gennemført 2026-02-16.

- [x] Tilføjet `home_postcode` (TEXT) kolonne til `profiles` med CHECK constraint `~ '^\d{4}$'`
- [x] Opdateret `Employee` TypeScript-type med `home_postcode?: string`
- [x] Opdateret `useEmployeeFormState` med `home_postcode` i alle form-funktioner
- [x] Opdateret `useEmployeeData` SELECT-query og transform med `home_postcode`
- [x] Opdateret `useEmployeeActions` updatePayload med `home_postcode`
- [x] Opdateret `useEmployeeCreation` insert/update payloads med `home_postcode`
- [x] Tilføjet postnummer-felt i `EmployeeFormDialog` (kun admin, med 4-cifret validering)
- [x] Tilføjet postnummer-kolonne i `EmployeesTable` og `EmployeeTableRow` (kun admin)
- [x] Tilføjet postnummer i `MobileEmployeeCard` (kun admin)
- [x] Tilføjet DA/EN oversættelser for homePostcode, postcode, postcodeInvalid
- [x] Opdateret `docs/technical-specs/database-schema.md`
- [x] Dokumenteret i CHANGELOG.md

## Fase 5, Del 2: Nærhedsbaseret Booking-forslag ✅

Gennemført 2026-02-16.

- [x] Tilføjet "Sagens postnummer"-felt i AssignmentFormFields med numerisk input (max 4 cifre)
- [x] Implementeret proximity-sortering i EmployeeSelector via `useMemo` (3 niveauer)
- [x] Tilføjet MapPin-ikon og grønne badges for direkte match og regional match
- [x] Tilføjet DA/EN oversættelser for casePostcode, proximityExact, proximityRegion
- [x] Opdateret docs/product-roadmap/features.md med "Geografisk Optimering"
- [x] Dokumenteret i CHANGELOG.md

## Fase 5, Del 4: 15 km Radius Optimering ✅

Gennemført 2026-02-16.

- [x] Oprettet `src/utils/haversine.ts` med Haversine-formel til GPS-afstandsberegning
- [x] Erstattet postnummer-baseret sortering med præcis GPS-afstandsberegning i EmployeeSelector
- [x] Medarbejdere inden for 15 km vises øverst med grøn badge og præcis afstand
- [x] Koordinater sendes direkte fra AssignmentFormFields til EmployeeSelector
- [x] Fallback til alfabetisk sortering hvis GPS-koordinater mangler
- [x] Dansk komma-formatering af afstand (8,4 km)
- [x] DA/EN oversættelser tilføjet (proximityNear, proximityDistance)
- [x] Dokumenteret i CHANGELOG.md

## Fase 10c: Lokationsisolering per afdeling ✅

Gennemført 2026-02-16.

- [x] Lokationer fuldt isoleret per afdeling (localStorage scoped per department)
- [x] Hardcodede default-lokationer fjernet — hver afdeling starter med tom liste
- [x] Manglende oversættelser for lokationsstyring tilføjet (da/en)

## Fase 11: 360-graders Gennemgang ✅

Gennemført 2026-02-17.

- [x] DEV-guard på ~50 uguardede console.log i 14 filer (MainLayout, useScreenDisplayData, MineOpgaver, AssignmentActionButtons, useEmployeeStatus, useVacationCleanup, VacationCleanupHandler, PasswordResetDebugger, SecurityErrorBoundary, useEmployeeData, ProfilePictureDialog, useAssignmentHelpers, useDemoTracking)
- [x] Erstattet ~30 hardcoded gray-farver med semantiske tema-tokens i 10 filer (EmployeesTable, VacationPage, VacationTable, password-input, secure-input, status-badge, SecurityErrorBoundary, PasswordResetDebugger, DemoRoleSwitcher, ImageCropper)
- [x] useEmployeeStatus: gray-100/gray-800 → muted/foreground
- [x] tasks.md opdateret med lokationsisolering og 360-graders gennemgang

## Fase 12: Total Master Audit + Session-timeout ✅

Gennemført 2026-02-17.

- [x] 180-minutters session-timeout med automatisk logout og cache-rydning (AuthContext.tsx)
- [x] Login-tekst rettet: "Velkommen til Ugeplan" (fjernet Polygon-branding og undertekst)
- [x] DEV-guard på uguardede console.log i 6 filer (useVacationRequestsStatus, useCarDataHandler, enhancedDataFetching, enhancedUnifiedDataService, supabaseIssuesAuditor, use-toast)
- [x] Realtime schema-fix i useVacationRequestsStatus (hardcoded 'public' i stedet for 'demo')
- [x] EmployeeSelector statuslabels oversat via t() (Expired, Terminated, Inactive)
- [x] Oversættelsesnøgler tilføjet: auth.sessionTimedOut, employees.statusExpired/statusTerminated/statusInactive
- [x] CHANGELOG.md og tasks.md opdateret

## Fase 13: Total 360-graders Audit ✅

Gennemført 2026-02-24.

- [x] Mobil UX verificeret: Selectors bruger Drawer (mobil) + modal Popover (desktop). Ingen overlap i opgavevisning.
- [x] Data-isolation verificeret: Alle 7 moduler filtrerer på department_id. Create-funktioner tagger automatisk.
- [x] RLS Policies verificeret: Alle tabeller har RLS. SECURITY DEFINER funktioner korrekte.
- [x] Cache/Session verificeret: Logout rydder queryClient, service-caches, sessionStorage, localStorage.
- [x] Haversine 15km radius verificeret med DAWA-koordinater.
- [x] Warehouse isolation verificeret (department_id + sub_department_id).
- [x] Duty/Vacation filtrering verificeret inkl. nye afdelingsfiltre på notifikationer.
- [x] Uguardede console.log/error wrappet i DEV guard (5 filer, 11 statements).
- [x] search_path på SECURITY DEFINER funktioner verificeret korrekt.
- [x] CHANGELOG.md og tasks.md opdateret

## Fase 14: Planner UX-forbedringer ✅

Gennemført 2026-04-04.

- [x] Serie-bevidst redigering/sletning med SeriesActionDialog (enkeltstående, serie, alle fremtidige)
- [x] Højreklik-kontekstmenu på booking-kort (Rediger, Dupliker, Slet, Publicer)
- [x] Undo-sletning med 5-sekunders fortrydelse via toast-notification
- [x] Audit Trail / Historik-fane i booking-redigering (planner_change_log)
- [x] Publicer-handling tilføjet til kontekstmenu
- [x] Auto-publicering ved dagsskifte (midnat 00:00) i stedet for kl. 16:00

## Fase 15: Global Audit & Oprydning ✅

Gennemført 2026-04-04.

- [x] DEV-guard på uguardet `console.error` i `useUnifiedData.ts`
- [x] Rettet interval-churn i `useAutoPublishAssignments` (ref-baseret tilgang)
- [x] Rettet forældet "16:00"-kommentar til "00:00"
- [x] tasks.md opdateret med manglende feature-poster (Fase 14 + 15)
- [x] Verificeret at alle øvrige 27 console-statements allerede var korrekt DEV-guarded
- [x] **2026-05-15:** Server-side auto-publicering genoprettet — `auto_publish_due_assignments()` + pg_cron hvert minut (Europe/Copenhagen). Erstatter den fjernede client-side hook.

## Fase 16: Ugeplan-udvidelser (rullende leverance, A–J) 🚧

Implementeres ét step ad gangen — jf. `.lovable/plan.md`.

- [x] Step 1 (A): `FilterChips` med URL-state (`mine`, `unpublished`, `conflicts`, `noResponsible`, `noLocation`)
- [x] Step 2 (B): Ferie/fravær-overlay i `DaySection` (`DayAbsenceRow`) + Polygon-blå farveharmonisering på medarbejder-pills og konflikt-stripe
- [x] ~~Step 3 (C): Daglig opsummering på `DaySection`-header~~ — fjernet efter brugerønske (DaySummary slettet)
- [x] Step 4 (D): Inline-publicering pr. dag fra header — "Publicér N kladder"-knap med AlertDialog-bekræftelse
- [x] Step 5 (E): Tom-dag-handling (CTA) — `EmptyDayCTA` med "+ Tilføj opgave" og "Kopiér fra i går" (springer over fravær)
- [x] Step 6 (F): Visuel "i dag"-markør i tidslinjen
- [x] Step 7 (G): Konflikt- og advarselscenter
- [x] Step 8 (H): "Hvad ændrede sig?" — daglig diff-stripe
- [x] Step 9 (I): Push-notifikationer ved tildeling
- [x] Step 10 (J): Ugentlig "Mandagsbriefing" (e-mail)

## Performance: liste-paginering (UI)

- [x] Tilføj client-side paginering i `EmployeesTable` (25 pr. side, desktop + mobile)
- [x] Tilføj client-side paginering i `CarsList` (25 pr. side, desktop + mobile)
- [x] Progressive disclosure i `PastAssignments` + `CompactPastAssignments` (14 datoer, "Vis flere" +14)
- [x] Genbrugelig `SimplePagination`-komponent i `src/components/shared/`

## Performance: memoization af uge-beregninger (UI)

- [x] Module-level cache i `getWeekDates(week, year)` — stabile objekt-referencer
- [x] Pre-formaterede `startStr`/`endStr` for billig YYYY-MM-DD string-compare
- [x] FIFO-cache `getISOWeekInfoForDate(dateStr)` (cap 1000)
- [x] `PlannerPage`: `weekDates` via `useMemo`, weekAssignments-filter via string-compare, `useCallback` på uge-navigation

## Performance: virtualisering af Weekly Planner (UI)

- [x] Tilføj `@tanstack/react-virtual` (window-virtualizer)
- [x] Ny `VirtualList` hjælpekomponent med threshold-fallback og dynamisk row-måling
- [x] Virtualisér `CurrentAndFutureDays`, `CompactCurrentAndFutureDays`, `PastAssignments`, `CompactPastAssignments` (kun aktiveres > 10 dage)

## Reliability: Error Boundaries i Planner

- [x] Ny `PlannerWidgetErrorBoundary` med lokaliseret fallback (da/en) og retry
- [x] Wrap topsektioner i `PlannerContent` (UnassignedResources, DutyWeek, Current/Future, Past) hver i egen boundary
- [x] Wrap hver dag i `CurrentAndFutureDays`, `PastAssignments` og deres compact-varianter, så fejl i ét dagskort ikke nedlægger hele ugeplanen

## Observability: Web Vitals

- [x] Tilføj `web-vitals` library + reporter (`src/utils/webVitals.ts`) med DEV console-log og batch-flush til Supabase ved page hide
- [x] Ny tabel `web_vitals_metrics` med RLS (insert: egen user_id; select: admin/skadeleder)
- [x] Admin-tab "Web Vitals" med periode/side-filter, p75 KPI'er pr. metric og top-10 langsomste sider

## Planner: cross-sub-department ledighed (Multi-tenant)

- [x] Ny RPC `list_cross_subdept_busy_resources` returnerer optagne medarbejdere/biler i andre sub-department-scopes i samme hoveddepartment
- [x] Hook `useCrossSubDeptBusy` henter ugens cross-busy sets
- [x] `UnassignedResourcesSection` filtrerer optagne medarbejdere og biler ud af "ledige"-listerne på tværs af underafdelinger

## Mobil: bilvalg i opgave-dialogen

- [x] **2026-09-06:** `MultipleCarSelector` listepunkter er nu `<button type="button">` med `onPointerUp`-håndtering, så tryk registreres på mobil (tidligere slugte opgave-dialogen klikket). Flervalg, værksted-toast og konflikt-AlertDialog uændret; desktop-popover uberørt.

## Planner: låseforklaring i medarbejdervælgeren

- [x] **2026-09-07:** Låste medarbejdere i `EmployeeSelector` viser nu årsagen (ferie, fraværende, kursus, fuldt booket m. timer, udløbet, opsagt/inaktiv) som inline-tekst under navnet og tooltip på desktop. `getEmployeeAvailabilityStatus` eksponerer `bookedMinutes`; nye da/en-oversættelser under `employees.lockedReason*`.

- [x] Core Web Vitals: CLS-optimering af /planner (skelet, reserveret højde, font-fallback) + retvisende måledata i Admin (2026-09-07)

- [x] Virtuel scrolling i `EmployeeSelector` for hurtig visning ved mange medarbejdere (2026-09-07)
- [x] **2026-09-07:** Tastaturnavigation i `EmployeeSelector` (pil op/ned + Enter med synlig markering og auto-scroll i den virtualiserede liste), fælles `disabledIdSet` for klik/tastatur, eksplicit `avoidCollisions` og autofokus på søgefeltet; mobil-drawer begrænset til 85dvh.

- [x] Admin brugerliste: søgning (navn/email), rolle- og statusfilter samt sidevisning 25/50/100 (2026-09-07)

## Optimering: database, dataopslag og visuel ensretning (2026-09-07)

- [x] `cleanup_log_retention()` + natlig cron (03:30): 90 dages `logs`, 30 dages `web_vitals_metrics`, 365 dages `planner_change_log`
- [x] Engangsoprydning: 284.469 logrækker og 24.123 hastighedsmålinger slettet
- [x] Indeks `idx_assignments_department_date` og `idx_web_vitals_created_at`
- [x] EXECUTE revoked for anon/authenticated på `cleanup_log_retention()`; anon revoked på `list_department_absent_user_ids()`
- [x] `ChangeLogContext`: kolonnevalg i stedet for `select('*')`, 300-rækkers loft, opslag kun på refererede opgave-id'er
- [x] `useVacationData`: Map-opslag og betinget medarbejderhentning
- [x] Semantiske soft-status-tokens i `index.css`/`tailwind.config.ts`; `status-badge` og `employeeAvailability` uden hårdkodede farver
- [x] `ListPageShell` bruger samme sidepolstring som Dashboard/Ugeplan/Vagt

## Notifikation ved sygemelding (2026-09-07)

- [x] Trigger `trg_notify_sick_day` + funktion `notify_sick_day()` (SECURITY DEFINER, `search_path = ''`, EXECUTE revoked fra PUBLIC/anon/authenticated)
- [x] Notifikation til administratorer, super admins og skadeledere i afdelingen; markøren selv springes over og dubletter pr. medarbejder/dato undgås
- [x] `sick_day`-ikon i `getNotificationIcon` samt da/en-oversættelser

## Fejlbesked ved oprettelse af medarbejder (2026-09-18)

- [x] `admin-create-user`: HTTP 422 udløser ikke længere "email findes allerede"; kun `email_exists`/beskedmatch tæller som dublet
- [x] Præcise danske svar for svag/lækket adgangskode, for kort adgangskode og ugyldig e-mail
- [x] `useEmployeeCreation` viser `employees.weakPassword` og overskriver ikke serverens danske beskeder

## Underafdelingsskift og filtre i Ugeplanen (2026-09-18)

- [x] `SubDepartmentQuickSwitcher` flyttet til `src/components/shared/` og vist øverst i /planner
- [x] `PlannerFilterBar` med medarbejderfilter (flere navne) og aktive chips; filtrering i alle visninger
- [x] `ProximityPanel` + `useProximitySearch`: postnummeropslag via DAWA, afstand fra hjem og ugens opgaver, ledighed og fravær pr. dag
- [x] Nye tekstnøgler `planner.filters.*` (da/en)

## Justeringer af postnummer-søgningen (2026-09-18)

- [x] Nærhedslisten tæller kun mandag–fredag — lørdag/søndag fjernet fra brikker, afstand og ledighed
- [x] I underafdelingen Fugt rangerer postnummer-søgningen kun fugtteknikere

## Ledig tid, rejsetid og bedre kontrol ved oprettelse (2026-09-18)

- [x] Ledig tid pr. dag ud fra 8-timers arbejdsdag; kandidater med mindst 1 time fremhæves og sorteres først
- [x] Estimeret rejsetid vist sammen med afstand (vejfaktor 1,3 ved 60 km/t, "ca."-tal)
- [x] Løbende adgangskodekrav inkl. kontrol mod kendte datalæk (HIBP k-anonymitet) i `PasswordInput`
- [x] Ny edge function `check-user-email` + statusvisning ved blur i `EmployeeFormDialog` (ledig/aktiv/inaktiv/kun login)

## Nærhed måles fra dagens sidste opgave (2026-09-18)

- [x] Afstand pr. dag måles fra dagens sidste opgave, med hjemadresse som fallback når medarbejderen ikke er booket
- [x] Rangering bruger bedste dag (først dage med mindst 1 time fri)
- [x] Afstand og estimeret køretid vist pr. dagsbrik samt kilde på hovedlinjen

## Korrekt opgaveafstand og enklere nærhedsvisning (2026-09-18)

- [x] Opgavekoordinater returneres af ugeplanens sikre datafunktion og føres gennem frontendens opgavemodel
- [x] Nærmeste sidste opgave prioriteres; hjemadresse bruges kun uden en brugbar opgaveposition
- [x] Kilometer og køretid vises kun i den blå markering, ikke i dagsmærkerne eller kildelinjen

## Datopræcist kursusfravær i nærhedsvisningen (2026-09-18)

- [x] Kursusperioder bevares pr. medarbejder i ugeopslaget
- [x] En fugttekniker markeres kun fraværende på de konkrete kursusdage
- [x] Ledighed og rangering for ugens øvrige dage påvirkes ikke af en enkelt kursusdag

## Medarbejdernavne manglede på opgaver (2026-09-18)

- [x] Navn fra datakilden prioriteres over medarbejderliste-opslag i `resolveEmployeeDisplayName`
- [x] Sikkerhedsnet: manglende profilnavne hentes samlet i `fetchAssignmentsForQuery`
- [x] DEV-diagnostik for hentevej, antal opgaver med hold og manglende navne
- [x] Typetjek kørt rent; afdelingsisolationen uændret

## Fase 1: Kritiske forbedringer (2026-09-19)

- [x] Fjernet dobbelt opgavehentning i ugeplanen; `PlannerContent` modtager opgaver som prop
- [x] Datovindue og cache-nøgle for `unifiedDataService.fetchAssignments`
- [x] Rute-baseret cache-invalidering i `MainLayout` med `refetchType: 'active'`
- [x] Ubeskyttet produktionslogning fjernet
- [x] Typetjek kørt rent

## Fase 2: Hurtige gevinster (2026-09-19)

- [x] 44 × 44 px trykflade på berøringsskærme via `.touch-target` (uændret visuel størrelse)
- [x] `aria-label` på ikon-kun-knapper i ugeplanen
- [x] Semantiske farvetokens på udgiv/slet/kopiér i stedet for faste farveklasser
- [x] `jszip` indlæses on demand
- [x] Testværktøjer flyttet til `devDependencies`
- [x] Typetjek og kodetjek kørt uden fejl

## Fase 3: Ensartede tilstande + performance i ugeplanen (2026-09-19)

- [x] Ny fælles `ErrorState` med genforsøg brugt på Biler, Lager og Vagtplan
- [x] `ListSkeleton` udvidet med kort-variant; dashboardets ugeoversigt viser skeleton under indlæsning
- [x] Hårdkodede engelske fejlbeskeder ved fjernelse af vagter oversat (DA/EN)
- [x] Gem-knapper i bil- og ferieformularer deaktiveres og viser "Gemmer" under handlingen
- [x] `React.memo` på `DaySection`, `CompactDaySection`, `CompactAssignmentRow` (data-sammenligning) og `CurrentAndFutureDays`
- [x] Stabiliserede handlere i `PlannerPage` (`useCallback`) så memoiseringen virker
- [x] Målrettet invalidering (`refetchType: 'active'`) på opgavedata fra ferie-, kursus- og bilhandlinger
- [x] Virtualisering gennemgået: allerede aktiv i dag-lister, medarbejdervælger og medarbejdertabel; øvrige lister er for korte til at have gavn
- [x] Typetjek og kodetjek kørt uden nye fejl

## Del 1: Visuel oprydning af ugeplanen (2026-09-19)

- [x] Opgavekort: sagsnummer/titel som primær linje, adresse sekundær, ansvarlig som diskret navnelinje uden ikonboble
- [x] Én statusmarkør (kladde/publiceret) i stedet for både prik og badge; badge bruger `success-soft`/`warning-soft`
- [x] Lagerbadge flyttet fra svævende hjørne til kortets bundlinje sammen med tid, bil og hold
- [x] Ensartet korthøjde (`h-full` + `mt-auto`) så gittervisningen står i lige rækker
- [x] Dagsoverskrift med fast struktur, "I dag"-markering og tabulær opgavetæller i Standard og Kompakt
- [x] Weekenddage dæmpes i Standard og Kompakt
- [x] Ensartet tom-tilstand med semantiske tokens i alle visninger
- [x] Handlingsknapper altid synlige på berøringsskærme (kort og kompakt række)
- [x] Opret/redigér-dialog og opgavedetaljer vises som bund-sheet på mobil
- [x] DEV-konsollogning fjernet i `AssignmentCard` og `DaySection`
- [x] Typetjek og kodetjek kørt uden nye fejl

## Del 2: "Min Dag" og PDF-dagsseddel (2026-09-19)

- [x] `MinDag.tsx` oprettet: dagens opgaver kronologisk med tidsrum, adresse, kollegaer, ansvarlig, bil og lagerinfo
- [x] "Kør dertil" (Google Maps) og "Ring" (tel-link, skjules uden telefonnummer) på hvert kort
- [x] "I gang nu"-markering samt tom-tilstand med førstkommende opgave i ugen
- [x] `MinDag` integreret øverst i `ServicemedarbejderDashboard.tsx`
- [x] Statistikkortene bruger semantiske tokens i stedet for faste blå/grønne farver
- [x] ~~PDF-dagsseddel~~ — fjernet igen 2026-09-19 efter ønske fra brugeren
- [x] Typetjek kørt uden fejl

## Del 1: Roligere og venligere brugerflade (2026-09-19)

- [x] Dagssedlen fjernet: `dayReportPdf.ts` og `PrintDayReportButton.tsx` slettet, knapper fjernet i `DaySection` og `CompactDaySection`
- [x] Vagtlisten: afrundede, roligere kort og dækningsindikator ("Dækket"/"Mangler vagt") med semantiske tokens
- [x] Feriekort og ferietabel bruger semantiske tokens i stedet for faste grøn/rød/gul-klasser
- [x] Biloversigt: ny linje "I dag: <navn>" / "Ikke booket i dag" via `useCarDailyDrivers` (ingen ekstra datakald)
- [x] Faste farveklasser på bilkort og biltabel erstattet af semantiske tokens
- [x] Mobil bundmenu: Min Dag, Ugeplan, Vagter, Mere — tydeligere aktiv fane og 44 px trykflade
- [x] Typetjek og kodetjek kørt



## "Mine Statistikker" fjernet fra servicemedarbejder-forsiden (2026-09-19)

- [x] Statistik-kortet ("I dag" / "Denne uge") fjernet fra `ServicemedarbejderDashboard.tsx`
- [x] Ubrugt kode fjernet: tælle-beregninger, `LastRefreshIndicator`/opdater-knap og tilhørende imports
- [x] Forsiden starter nu med "Min Dag", derefter vagtoversigt og "Mine Opgaver"
- [x] Typetjek og kodetjek kørt uden fejl

## Filterpanel dækkede planelisten (2026-09-23)

- [x] Filterpanelet kan altid lukkes med "Skjul", også mens filtre er aktive (`PlannerFilterBar.tsx`)
- [x] Panelet foldes automatisk ud én gang, når et filter aktiveres — aktive filtre vises som chips i bjælken
- [x] Overlay-placering bevaret (ingen layout-skift); typecheck ren; CHANGELOG opdateret

## Dagens vagter og nærhedssøgning på vagtplanen (2026-09-23)

- [x] Kort med dagens vagter øverst på `/duty` med navn, vagttype og klikbart telefonnummer
- [x] Tydelig visning af eksterne og ledige vagter
- [x] Postnummersøgning der rangerer vagtpersonale efter afstand fra hjemmeadresse
- [x] Kun medarbejdere der er eller har været på vagtplanen medtages
- [x] Km, estimeret køretid og "På vagt i dag"-badge i resultatlisten
- [x] DAWA-opslag som fallback når koordinater mangler på profilen
- [x] DA/EN-oversættelser, semantiske tokens og 44×44 px trykflader
- [x] Typecheck og lint uden nye fejl

## Leveringsstatus for udsendte beskeder (2026-09-23)

- [x] Tabel `broadcast_campaigns` med GRANTs, RLS og afdelingsafgrænset læseadgang for admins
- [x] `notifications.broadcast_id` kobler hver notifikation til sin udsendelse
- [x] `broadcast-notification` opretter kampagne og registrerer antal modtagere
- [x] `send-push` tæller leveret / fejlet / uden tilmelding / fravalgt op pr. modtager
- [x] Administrationsvisning med nøgletal pr. udsendt besked
- [x] Detaljedialog med modtagerliste og læst-status via sikker SECURITY DEFINER-funktion
- [x] DA/EN-oversættelser, semantiske tokens og 44×44 px trykflader
- [x] Typecheck, lint og deploy af edge functions uden fejl

## Fejl ved "Lav notifikation" (2026-09-23)

- [x] Årsag fundet: tungt streaming-bibliotek fik tjenesten til at lukke uden svar
- [x] Kald til sprogmodellen forenklet til ét direkte, ikke-streamende kald
- [x] Alle fejl returneres som JSON med CORS-headere i stedet for tabt forbindelse
- [x] Logning af start, fejl og succes i tjenesten
- [x] Forståelige fejlbeskeder i skærmbilledet (DA/EN)
- [x] Verificeret mod sprogmodellen og udrullet

## Minimerbare kort på vagtplanen (2026-09-23)

- [x] Klikbar overskrift med chevron på "Vagter i dag" og "Find nærmeste vagtperson"
- [x] Lukket tilstand viser kun én kompakt linje; "Vagter i dag" viser antal vagthavende
- [x] Valg gemmes i `localStorage` pr. kort og overlever genindlæsning
- [x] Rolig animation, `aria-expanded` og 44×44 px trykflade
- [x] DA/EN-oversættelser (`expand`, `collapse`, `onDutyCount`)
- [x] Typecheck uden fejl

## Dashboard uden test-notifikationer (2026-09-23)
- [x] Verificeret at "Send test" kun findes i Administration → "Udsend besked"
- [x] Verificeret at dashboardets beskedkort kun viser Slå til / Slå fra / Installer app
- [x] Ingen test-rester på dashboardet — dokumenteret i CHANGELOG.md

- [x] Nærmeste lige nu i opgaveformular (2026-09-27)
- [x] Vikar-udløbsadvarsel 3 dage før (2026-09-27)
- [x] Tilbagetræk af byttetilbud med bekræftelse og notifikation (2026-09-27)

## Dansk speak og undertekster til videoguides (2026-09-28)

- [x] Dansk speak til guiden om vagtbytte
- [x] Dansk speak til guiden om fridage, godkendelse og afvisning
- [x] Dansk speak til guiden om medarbejder, bil og vikar
- [x] Dansk speak til guiden om opgave og opgaveserie
- [x] Synkroniserede, indbrændte undertekster i alle fire Full HD-videoer
- [x] Kontrol af lydspor, undertekstplacering, billedformat og varighed

## Musik til onboardingvideo (2026-09-28)

- [x] Original rolig corporate-baggrundsmusik til den 55 sekunder lange onboardingvideo
- [x] Blød ind- og udtoning samt kontrolleret lydniveau
- [x] Ny version gemt uden at overskrive den oprindelige video
- [x] Kontrol af billedformat, lydspor og varighed

## 2026-09-29 — Fuld DA/EN-oversættelse af resterende hardkodede tekster
- [x] Vagtwidget, kalendervisning, masse-tildelingsdialoger, fraværsrække, vælgere og planlæggerens toasts oversat
- [x] Ferieoversigt, kursusdialog, opgavefiler/-beskeder, demo-nulstilling, push-test og hurtig login-dialog oversat
- [x] 179 nye nøgler tilføjet i `da/ui.ts` og `en/ui.ts`; fuld nøgleparitet mellem sprogene
- [x] Dublet-nøgle `fugtteknikerDesc` fjernet i `da/admin.ts`

## 2026-09-29 — Manglende oversættelser og sprogafhængige datoer
- [x] Hilsner på forsiden (godmorgen/formiddag/eftermiddag/aften) tilføjet i DA og EN
- [x] 22 manglende `t()`-nøgler tilføjet i begge sprog
- [x] Resterende hardkodede danske tekster oversat (forside, biler, opgavefiler, notifikationer, admin, kiosk)
- [x] `useDateLocale()` indført, så datoer og relative tider følger valgt sprog
- [x] Nøgleparitet bekræftet: 2188 nøgler i både DA og EN
- [x] Skift adressesøgning fra DAWA til Datafordeleren (2026-10-06)

## Audit-sprint (2026-10-14)
- [x] Fase 1: aria-labels, 44px touch-targets, min-h-dvh overalt, alt-tekster og overskriftsniveauer verificeret
- [x] Fase 2: Fjern `any` i safeRpc/realtimeChannels + Vitest test-script
- [x] Fase 3: Opdel AuthContext (permissions + impersonation) og UserManagement (filtre + adminUserService)
- [~] Fase 4: Database hardening [x] (2 reelle huller lukket, resten dokumenteret som nødvendige) + n8n webhooks [ ] (afventer n8n-URL)

## Sprint: Arkitektur & Stabilitet (2026-10-15)
- [x] P1: Udfas dobbeltcaching i Ugeplanen (kun TanStack Query)
- [~] P2: Split PlannerPage.tsx og EmployeeFormDialog.tsx — 13 nye delfiler (alle <150 l.). EmployeeFormDialog 820→~390 l., PlannerPage 985→703 l. Rest: formular-validering og serie-/dialoghåndtering i PlannerPage kan trækkes ud i næste runde.
- [~] P3: any reduceret fra 391 til 139 (100 filer gennemgået). Rest primært i services/hooks med løse Supabase-rækker; mål <50 næste runde.
- [ ] P4: Webhook-dispatcher til n8n (afventer n8n-URL)

- [x] Punkt 3: any under 50 (48)
- [x] Regressionstests: opret/ret/slet/fortryd i ugeplanen
- [ ] Punkt 4: Automatisering via Edge Functions + triggere (afventer hændelsesvalg, n8n droppet)

## PolyPlan v1.1 — Stabilitet, sikkerhed og datakorrekthed (2026-10-22)
- [x] 1. Push-resubscribe hærdet: resubscribe_token-kolonne + fail-closed edge function + SW/frontend-token via IndexedDB
- [x] 2. Serie-opgaver alt-eller-intet: RPC'erne update_assignment_series / delete_assignment_series (SECURITY INVOKER, search_path '')
- [x] 3. Fravær/datoer: Vacation user_id i EmployeesPage, lokal dato i PlannerHeader, lokal parsing i DutyPage + dateUtils-tests
- [x] 4. operationStates: én kontrakt ('publishing'|'deleting'|'updating'|null), konvertering i PlannerPage fjernet
- [x] 5. MobileBottomNav følger isDutyEnabled som desktop (mobileNavTabs.ts + tests)
- [x] 6. window.location.reload() fjernet fra realtime-banner og pull-to-refresh (scoped query-invalidering)
- [x] 7. QA-gate: npm typecheck-script, CI kører lint+typecheck+test+build, 21 gamle lint-fejl ryddet
- [x] 75/75 tests grønne, typecheck/lint/build OK. Ikke publiceret.

## Kalender/Outlook-visning: hele døgnet (2026-10-26)
- [x] Login Cult/Magic presentation (2026-11-07): dot pattern, spotlight/busy beam, module tiles, passkey and mobile installation; no backend changes.
- [x] Dagsgitteret i `PlannerCalendarView` dækker nu 00:00–23:59 i stedet for 06:00–19:00 (rene helpers i `src/utils/calendarTimeGrid.ts` + tests)
- [x] Automatisk scroll til "nu" når dagens dato åbnes, så et fuldt døgn stadig er læsbart. 157/157 tests grønne, ikke publiceret.

## Vagtrul-generator (2026-12-18)
- [x] "Opret vagtrul" på Vagter: periode, hverdagsskift hver anden uge, weekend-omgang, forhåndsvisning med rettelser, fraværsadvarsel og overspring af dage med eksisterende vagt
- [x] Ren `dutyRotation`-beregning + guide-tests (14). Ingen backendændring, ikke publiceret.
- [ ] Mulig udvidelse: gem rullet som skabelon til næste halvår
