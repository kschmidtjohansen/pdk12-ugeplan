# Facet: PolyPlans designsprog

Facet erstatter "Nordic Operations" (`docs/ui-guidelines/design-system.md`). Planen og skitserne ligger i Claude:
plan https://claude.ai/artifact/MC9jgPozHWpAYbgx1aSY7n og skitser https://claude.ai/artifact/1a1FsznXu9s6bGNRHfHTi4.

Facet ændrer udtrykket, ikke funktionerne. Al booking, alle rettigheder, data og sider virker som før.

## Fire ideer

1. **Dybde.** Appen er bygget af lag. Kort har en lys kant foroven og en blød skygge; det, man rører, løfter sig.
2. **Rum og tid.** Arbejdet sker på adresser og klokkeslæt. Dagen vises som tidslinje, tavle og dagskort.
3. **Liv.** Nu-linjen glider, en kollegas ændring lyser kort op, og bevægelse forklarer, hvor noget kom fra.
4. **Felten først.** Telefonen er ikke en mindre computer. Store knapper, én hånd og læsbar i sollys.

## Farver

PolyPlans egne farver i `src/index.css` bevares. Brug altid tokens, aldrig farvekoder i komponenter.

| Token | Brug |
| --- | --- |
| `--primary` (Polygon-blå #00ACF0) | Primærknap, valgt punkt, nu-linje, fokus, glød |
| `--primary-foreground` (brand-ink #003652) | Tekst og ikoner **på** Polygon-blå. Aldrig hvid tekst på blå (2,6:1) |
| `--primary-strong` (#00668F) | Blå tekst på lyse flader: links, små etiketter, store tal | `text-primary` peger også hertil (Tailwind `textColor`), så blå tekst altid har nok kontrast |
| `--sidebar-accent` (#EBF9FF) | Valgt punkt i menuen, bløde markeringer, Dagslys |
| `--background`, `--card`, `--muted`, `--border` | Flader og linjer |
| `--success`, `--warning`, `--destructive`, `--info` + `-soft` | Status, altid med ord eller ikon |
| `--brand-deep` | Mørk tilstand og små mørke flader |

Opgavetyper (Vandskade, Brandskade, Skimmel, Andet) får **ingen** egne farver. Typen vises med ikon i en glasbrik og ord.
Opgaver har ingen status ud over publiceret eller ej; design ikke statusforløb.

## Skrift

| Rolle | Skrift | Tailwind |
| --- | --- | --- |
| Brødtekst | Inter | `font-sans` (standard) |
| Overskrifter, store tal | Schibsted Grotesk | `font-display` (h1–h3 får den automatisk) |
| Sagsnumre, bilnumre, klokkeslæt | Geist Mono | `font-mono` eller `.facet-mono` |

## Form og materialer

| Navn | Tailwind / klasse | Brug |
| --- | --- | --- |
| Hjørner | `rounded-control` 10, `rounded-card` 14, `rounded-panel` 20, `rounded-sheet` 28 | Knapper/felter, kort, paneler, ark på telefon |
| Flade | `shadow-flade` eller `.facet-card` | Kort og tabeller (`Card` har det som standard) |
| Løftet | `.facet-lift` eller `shadow-loeftet` | Det, man rører og trækker |
| Flydende | `shadow-flydende` | Menuer og popovers |
| Øverst | `shadow-oeverst` | Dialoger, kommandolinje, ark |
| Glas | `.facet-glass` | **Kun** toplaget: kommandolinje, menuer, bundmenu, panelhoveder |
| Glasbrik | `.facet-chip` | Ikon for opgavetype eller menu |
| Blødt lys | `.facet-glow` | Bag Dagslys, panelhoveder og login. Aldrig på lister |
| Dagslys | `.facet-dagslys` + `data-tid="morgen|dag|aften"` | Toppen af Dashboard |
| Nu-linje | `.facet-now-line` | Tidslinje og tavle |
| Glasfelt | `.facet-tile` | Statusbrikker oven på Dagslys |
| Nål | `.facet-map-pin` (+ `.is-now`, `.is-past`) | Nummer på dagskortet og i "Dagens forløb" |
| I dag | `.facet-today` + `.facet-today-badge` | Dagens sektion i Ugeplan |
| Dagskort | `DayMap` (Leaflet, OpenStreetMap) | Kun Dashboard, indlæses dovent. Grundkortet dæmpes med filter |
| Næste-banner | `.facet-next-banner` | Min Dag: hvad sker nu eller næste |
| Opgavekort (felt) | `.facet-task-card` + `.facet-task-hero` i `.facet-deck` | Min Dag, ét kort ad gangen med scroll-snap |
| Feltknap | `Button` + `.facet-field-btn` | Mindst 56 px høj, til én hånd |
| Bundmenu | `.facet-bottom-nav`, `.facet-tab-active`, `.facet-tab-pill` | Telefonens navigation |
| Sollys | `html.sollys` (`src/lib/sollys.ts`, `useSollys`) | Høj kontrast udendørs; slås til i brugermenuen eller via enhedens kontrastindstilling |
| Segment | `TabsList`, `SlidingSegments`, `ModuleListTools` + `.facet-tab-thumb` | Faner og filtre: rund pille med blød flade under det valgte |
| Skærm | `.facet-screen` (em-skala ud fra vw), `.facet-screen-card`, `-car`, `-avatar`, `-pill`, `-progress` | Storskærm: `ScreenOverview` 07–09, `ScreenSignage` efter 09 (`screenModel.ts`) |
| Skeleton | `.facet-skeleton` | Indlæsning i indholdets form |
| Primærknap | `Button` (default) | Polygon-blå, brand-ink tekst og `shadow-brand` |

Logoerne bruges uændrede: `public/favicon.svg` (PolyPlan) og `src/assets/polygon-mark.png` (Polygon). Ingen mønstre.

## Bevægelse

Én kurve, `ease-facet` (`cubic-bezier(0.2, 0, 0, 1)`), og tre varigheder: `duration-140` (hover, tryk), `duration-200`
(menuer, faner) og `duration-320` (paneler, sideskift). Alt respekterer "Reducer bevægelse" og appens egen "Færre animationer" (`reducedMotion()` i `src/lib/motion.ts`).

### Bevægelse, runde 2 (dec. 2026)

Egne udgaver af animerede komponenter, inspireret af InfiWeb CRAFT. Ingen kode er kopieret, og der er ikke kommet nye pakker
til. Alt slås fra ved "Reducer bevægelse", og det der flytter sig, står stille i Sollys.

| Navn | Klasse / komponent | Brug |
| --- | --- | --- |
| Indgang | `.facet-rise` (+ `--i` for forskydning), `.facet-flow` på en beholder | Nøgletal på Dashboard, login-felter, indhold i ark. Aldrig på lister |
| Pop | `.facet-pop` | Ikon der lige er valgt (bundmenu), flueben ved login |
| Vip | `.facet-tilt` (sættes af `spotlight.ts`, højst 4°) | Nøgletal, man kan trykke på. Kun med mus |
| Optælling | `NumberTicker countUpOnMount` | Tal på Dashboard, Lager og Admin tæller op første gang |
| Bundmenu-pille | `.facet-nav-thumb` | Én pille glider hen under det valgte punkt |
| Kortbunke | `.facet-deck > li` (scroll-drevet) | Min Dag: kortet i midten står frem, naboerne træder tilbage |
| Fold ud | `TaskNote`, `.facet-fold` | Lange beskrivelser på Min Dag-kort foldes ud på kortet |
| Feltmærke | `.facet-field-ok` | Flueben i e-mailfeltet, når adressen ser rigtig ud |
| Kollega-blink | `.facet-flash` via `useFlashingIds` (`src/lib/changeFlash.ts`) | Tavlens kort lyser op én gang, når man har hentet en kollegas ændring |
| Træk | `.facet-drag-overlay`, `.facet-drag-source`, `.facet-drop-target` | Kalenderen: kortet løfter sig, pladsen står stiplet, målet lyser svagt |
| Glidende markering | `.facet-list-thumb` + `useSlidingHighlight` | Søgning og kommandolinje |
| Fold ud fra felt | `.facet-unfold` | Søgeresultater under søgefeltet |
| Beskeder | `.facet-toast` (sonner), Facet-varianter i `toast.tsx` | Bløde statusfarver med læsbar tekst; over bundmenuen på telefonen |
| Tom side | `EmptyState` med `.facet-empty-icon` | Ikon i glasbrik, toner ind |
| Indlæsning | `ListSkeleton` med `.facet-skeleton` | Bølge i indholdets form |
| Træk for at opdatere | `PullToRefresh` med `.facet-ptr` | Glasring der fyldes, gummibånd-modstand |
| Ny opgave i trin | `StepProgress`, `StepSummary`, `.facet-step-fill` | Kun nye opgaver på telefonen: Hvad → Hvornår → Hvem og bil → Tjek |
| Swipe mellem uger | `usePageSwipe`, `useSlideOnChange` | Ugeplanen på telefon; ugen glider ind fra den side, den kom fra (også med pilene). Starter ikke på kort med eget swipe (`data-swipe-action`), kort eller rullefelter |
| Swipe på opgavekort | `useSwipeAction` | Handlingen vokser under træk og fjedrer, når man kan slippe |
| Belægningsring | `LoadRing`, `.facet-ring` | Medarbejderkort: andel af dagens normtid; gul over 100 % |
| Bilkort der vender | `.facet-flip`, `-inner`, `-face`, `-back` | Bagsiden viser dagens ture; den skjulte side er `inert` |
| Fejring | `Celebration` (`src/components/shared`), `.facet-confetti` | Når en dag eller hele ugen publiceres. Kun flueben ved "Reducer bevægelse" |
| Skærmens nedtælling | `.facet-screen-countdown`, `.facet-screen-stagger` | Ring til næste side; kortene på en ny side kommer ind ét ad gangen |
| Sideskift | `AppShell` (WAAPI på `main`) | Indholdet toner frem ved skift til en anden sektion (ikke ved /planner/:id) |
| Sidemenu | `ui/sidebar` med `ease-facet` og `duration-320` | Menuen folder sig ind og ud på Facets kurve |
| Temaskift | `applyColorSchemeAnimated`, `html.facet-theme-vt` | Det nye tema breder sig som en cirkel fra der, man trykkede (View Transitions) |
| Fane-indhold | `.facet-tab-panel` (i `TabsContent`) | Det nye faneindhold toner frem |
| Fridage | `.facet-grow-x`, `.facet-today-line` | Fraværet tegner sig op uge for uge; "I dag"-linje i tidslinjen |
| Vagt | `useSlideOnChange` i `DutyWeekBoard` | Ugen glider ind fra den rigtige side |
| Lager | `Celebration` | Fejring når indbo er markeret som afleveret |
| Dagskort | `.facet-map-pin.is-drop`, `.facet-map-route.is-in`, `.facet-map-pin.is-focus`, `focusId` | Nålene falder på plads, ruten tegner sig, og kortet flyver til den række, man peger på |
| Opgavedetaljer | `.facet-task-hero` + `.facet-flow` i `Dashboard/AssignmentDetailsDialog` | Toppen viser type, tid, titel og adresse med Naviger og Rediger; indholdet toner ind |
| Notifikationer | `.facet-bell`, `.facet-notice[data-leaving]` | Klokken ringer, når der kommer nye; en slettet notifikation folder sig væk |
| Kræver handling | `usePresence`, `.facet-action[data-done]` | Antal i overskriften; et klaret punkt viser "Klaret" og folder sig væk |
| Valg af flere | `BulkActionBar`, `.facet-bulk` | Glaslinje over bundmenuen med antal; ikonknapper med navn på telefon; glider væk når valget ryddes |
| Filter-chips | `.facet-chip-in` | Et filter der slås til, fjedrer ind |
| Medarbejderpanel | understregning der glider, `.facet-grow-y` | Fanerne har en glidende streg; ugens søjler vokser op |
| Hvad er nyt | `.facet-news-rail`, `-dot`, `.facet-new-badge`, `whatsNewSeen` | Tidslinje; "Nyt" siden sidste besøg (intet ved første besøg) |
| Forbindelse | `OfflineFallback`, `.facet-net-banner` | Banner øverst uden net, som ikke spærrer appen (Min Dag kan vise det gemte); "Forbindelsen er tilbage" et øjeblik |
| Sideindlæsning | `RouteLoadingFallback`, `.facet-route-progress` | Tynd linje i Polygon-blå over toppen; skelettet holder pladsen |
| 404 og fejl | `NotFound`, `ErrorState`, `.facet-search`, `.facet-shake` | Glaskort med nål der leder; fejlikonet ryster én gang |
| Søg om fri | `leaveSummary` | Levende opsummering: "5 hverdage (7 dage)" eller timer ved delvis fri |
| Installér som app | `PwaInstallButton`, `.facet-bob`, `.facet-steps` | Kort med pil der vipper; trin på en linje |
| Profilbillede | `.facet-spin`, `.facet-avatar-in` | Ring der drejer under upload; nyt billede toner ind med flueben |
| Dagslys | `.facet-sky-icon` | Lille sol (06–18) eller måne ved datoen; hilsenen toner ind |
| Ugenummer | `SlideNumber`, `.facet-num-up`/`-down` | Ugenummeret glider op eller ned ved skift; "Denne uge" lyser, når man er i en anden uge |
| Nu-linje | `.facet-now-line` (ånder), `.facet-now-dot` | Kalenderen bruger nu Facets blå nu-linje i stedet for rød |
| Login | `.facet-float`, `.facet-flow`, `.facet-rise` | Budskab og kort kommer ind i rækkefølge; glasformer svæver langsomt (computer) |
| Færre animationer | `lib/motion.ts` (`reducedMotion`, `setCalmMotion`), `html.facet-calm` | Valg i brugermenuen. Alle animationer i JS spørger `reducedMotion()`, der også følger telefonens indstilling |
| Vibration | `haptic()` | Kort vibration på Android ved fejring, swipe der vil handle, og ugeskift med swipe. Ikke på iPhone og ikke med "Færre animationer" |
| Ugeplan-listen | `DaySection` | Pilen drejer, dagens indhold toner ind, "Publiceret" ved dagen efter publicering; konfliktmærker pulserer tre gange, ikke uendeligt |
| Vagtbytte | `PendingSwapOffers`, `timeLeft`, `shareLeft` | Ring og tekst til udløb (gul de sidste to timer); "Vagten er din" ved godkendelse |
| Skærmens morgenoverblik | `.facet-screen-stagger`, `.facet-crew-list` | Kortene kommer ind ét ad gangen; en holdrække vender, når holdet skifter |
| Menuer og felter | `dropdown-menu`, `select`, `context-menu`, `popover`, `tooltip` | Facet-form (`rounded-card`, `shadow-flydende`), åbner på 200 ms med Facets kurve; popover følger mørk tilstand |
| Bekræft-dialog | `alert-dialog`, `.facet-overlay` | Samme glas-baggrund og bevægelse som almindelige dialoger; lukkeknap 40 px |
| Kontakter | `switch`, `checkbox`, `radio` | Kontakten bliver bredere, mens man trykker; fluebenet og prikken popper ind |
| Fridage at godkende | `PendingApprovals`, `usePresence` | Rækken siger "Anna har fået fri" eller "Afvist" og folder sig væk; tallet tæller ned |
| Kopiér-knap | `CopyButton` | Skifter til flueben og "Kopieret" i knap to sekunder; bruges ved skærmlinks. Et nyt skærmlink lyser op i listen |
| 3D-scanninger | `ScansPage` | Rolig pladsholder med svævende ikon, til rundvisningerne er klar |
| Glemt adgangskode | `PasswordResetPage` | Facet-kort, der kommer ind som på login |

## Værn

- WCAG 2.2 AA i lys og mørk tilstand. Tekst 4,5:1, ikoner og rammer 3:1.
- Glas kun i toplaget. Ingen glød, gradienter eller animationer på lister.
- Status, konflikt og type har altid ord eller ikon ud over farve.
- Første indhold under 1,5 s på en mellemklasse-telefon.

## Regler for Lovable og os

- Brug tokens og klasserne ovenfor. Ingen hex-koder, `rgb()` eller faste Tailwind-farver (`blue-500`) i komponenter.
- Ingen nye UI-kits (Magic UI, Cult UI, Aceternity m.fl.) og ingen effekter uden for listen.
- Behold props og varianter i `src/components/ui`; ændr udseendet via tokens.
- ESLint advarer om farvekoder i `src/components` og `src/pages`.

## Faser

1. Fundament (denne): tokens, skrifter, materialer, dette dokument, regler og lint.
2. Rammen: sidemenu, kommandopille, notifikationscenter, panel.
3. Kernesiderne: Dashboard med Dagslys og dagskort, Ugeplan.
4. Felten: Min Dag, bundmenu, ark, sollys.
5. Øvrige sider.
6. Skærmvisning og mørk tilstand.
