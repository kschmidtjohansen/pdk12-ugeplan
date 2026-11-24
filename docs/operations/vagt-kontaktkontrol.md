# Vagttekster og telefonnumre – 24. november 2026

## Regel
Vagttyper skal vises på brugerens valgte sprog, ikke som interne navne som `drive`. Kontaktoversigterne skal bruge de samme allerede tilgængelige telefonnumre for egen afdeling og vagtpartnere; intet nummer må opfindes. Almindelige bemandingstal beholder deres eksisterende afdelingsafgrænsning.

## Gennemlæste steder og resultat

| Sted | Kode læst | Resultat |
| --- | --- | --- |
| Dashboard → Vagter i dag → dagens vagtpanel og resten af ugen | `CommandBar.tsx`, `StatusPanels.tsx` | Rettet: oversatte DutyType-navne, fælles kontaktopslag; dagens opkald/SMS testet. Resten af ugen er fortsat en kort liste uden kontaktknapper. |
| Dashboardets anden vagtoversigt og foldbare uge | `TodayGuardsWidget.tsx`, `EmployeeContactActions.tsx` | Rettet: eksterne navne beholder medarbejderens nummer, selv når kontakt-RPC ikke finder noget; samme kildeprioritet som øvrige kontaktoversigter. |
| Vagt → Vagter i dag | `DutyPage.tsx`, `TodayDutyCard.tsx` | Rettet: allerede hentet profils nummer og eksisterende kontakt-RPC bruges som fallback, så et tomt medarbejderopslag ikke skjuler nummeret. |
| Vagt → postnummersøgning | `DutyProximitySearch.tsx`, kald fra `DutyPage.tsx` | Følger reglen: søgningens medarbejdere kommer fra den delte vagtliste; eksisterende numre vises og bruges til opkald. |
| Vagt → liste, ugetavle og månedskalender, inklusive mobil-popover | `DutyList.tsx`, `DutyWeekBoard.tsx`, `DutyMonthCalendar.tsx` | Følger navne-reglen: bruger oversatte vagttyper eller SL/KV med dansk fuldtekst. Disse er planlægningsvisninger uden eksisterende telefonknapper, ikke alternative telefonopslag. |
| Opret/rediger vagt og datovalg | `DutyAssignmentDialog.tsx`, `DutyEditDialog.tsx`, `DutyCalendar.tsx`, `DutyEmployeeSelector.tsx` | Følger reglen: oversatte kørevagt-/skadeledervalg; medarbejdervalg fra Vagt-sidens delte liste. Ingen kontaktopslag at ændre. |
| Vagtbytte: valg, tilbud, svar og appens tvungne tilbudsvindue | `DutySwapSelectDialog.tsx`, `DutySwapDialog.tsx`, `PendingSwapOffers.tsx`, `SwapOfferGate.tsx`, `ActionCenter.tsx`, `useDutyActions.ts` | Følger reglen: oversatte navne eller neutral “Bytte af vagt”; ingen telefonoversigt. |
| Data til vagtvisninger | `useDutyData.ts`, `useDutyEmployees.ts`, `types/duty.ts` | Eksisterende delte afdelingslæsere bevares; `phone` er nu beskrevet i den allerede returnerede medarbejdertype. |
| Kontaktfunktion | migration `20261003083014_7c7a7142-3c45-43bf-9090-8fd56ee9dd1a.sql`: `get_duty_contacts` | Følger reglen: returnerer navne/numre for valgt afdeling og vagtpartnere under eksisterende adgangskontrol. Nu genbrugt gennem `useDutyContacts`; SQL er urørt. |
| Nye tildelingsbeskeder | `hooks/notifications/dutyNotifications.ts` | Følger reglen: oversatte vagttyper i nye beskeder. |
| Automatiske påmindelser | `functions/send-duty-reminders/index.ts` | Følger reglen i læst kildekode: danske “Kørevagt”/“Skadeleder vagt”; beskeden linker til Vagt. Ikke kørt eller deployet. |
| Vagtbyttebeskeder i eksisterende og staged funktion | `functions/swap-duties/index.ts`, `staged/functions/swap-duties/index.ts` | Følger reglen i kildekoden: danske navne; ingen telefonoversigt. Ikke kørt eller deployet. |
| Databasens tilbuds-/statusbeskeder | `duty_type_label_da`, `notify_duty_swap_offer`, `notify_duty_swap_status` i migrationerne `20260925132216_...` og `20260927043948_...`; `swap_or_transfer_duty` i staged `001_backend_security.sql` | Dansk navnefunktion bruges til beskeder; staged byttefunktion returnerer dataværdier til den danske beskedformatter. Gennemlæst, men hosted definitioner er ikke kontrolleret. |

## Kontrol og afgrænsning
- 20 målrettede tests bestået: tre kontaktoversigter, delte medarbejdere, profildata, eksisterende RPC-fallback og eksterne navne.
- Hele testsuiten bestod: 405 tests i 70 filer.
- Prøvevisninger i browser ved 1737 × 960 og 390 × 844 viser Kørevagt og identiske opkaldsnumre i de tre kontaktoversigter. Det er testdata, ikke brugerens rigtige login.
- Preview bygger uden fejl.
- Rigtigt indlogget ende-til-ende-tjek er fortsat utilgængeligt med projektets eksternt administrerede Supabase-session.
- Ingen sendte beskeder, afgjorte vagtbytter, vagtregistreringer, eksempeldata, rettigheder eller indstillinger er ændret; ingen publicering eller deploy.