# Mobilvenlig Admin og køretid i Min dag

## 1. Admin på telefon
- Menuen med faner (Brugere, Afdelinger, Underafdelinger, Moduler, Lokationer, Besked, Skærme, Drift, 3D-scanninger) bliver én vandret række, man kan swipe i, og den aktive fane holdes synlig. Ingen lange, ombrudte knapklumper.
- Brugerlisten vises som kort på telefon (navn, rolle, afdeling, status og handlinger i menuen "⋯"). På computer bliver tabellen som den er.
- Tabellerne for rolle-rettigheder og Web Vitals kan scrolles vandret, og første kolonne bliver stående.
- Dialoger (opret/ret bruger, rettigheder, skift adgangskode) fylder skærmen på telefon, overskriften står fast, og indholdet kan scrolles.
- Gennemgang af de øvrige faner (Afdelinger, Lokationer, Skærme, Besked, Drift, Vejr) ved 375 px bredde: knapper på mindst 44 px, intet vandret overløb og tekst der kortes af i stedet for at skubbe layoutet.

## 2. Køretid mellem sager i Min dag
Køretiden findes allerede delvist: Min dag viser den på "næste opgave", når to sager begge har en placering. Planen gør den synlig mellem alle sager:
- En lille tekstlinje mellem hver sag i dagens liste, f.eks. "↓ ca. 25 min i bil · 18 km". Den vises også for sager, der allerede er overstået.
- Ligger to sager samme sted, står der "Samme sted som forrige".
- Mangler en sag en placering, står der "Køretid ukendt – mangler adresse" i stedet for ingenting.
- Første sag på dagen får ingen linje.
- Kun tekst og intet kort, som du ønskede.

## Technical details
- Admin: `AdminPage.tsx` TabsList bliver `flex-nowrap overflow-x-auto snap-x` under lg, med scrollIntoView på aktiv trigger. `UserTable` får et kort-layout under md, der genbruger `UserTableRow`-handlinger og RowActions. `RolePermissionsManagement` og `WebVitalsOverview` får sticky første kolonne. Dialoger følger den eksisterende regel om fast header og scrollbar krop.
- Køretid: genbrug den eksisterende `get_my_day_drive_estimates` (findes i databasen, kun beregning: luftlinje × 1,3 med fartmodel) og `useDriveEstimates`/`formatDrive`. Ingen ændringer i backend. `MinDag.tsx` renderer en connector mellem listeelementer. En ny ren helper `driveGapLabel(prev, next, estimate)` håndterer "ukendt" (ingen række returneret for en sag, der ikke er dagens første) og "samme sted", og får tests.
- Fakta: af 1.144 sager fra de sidste 30 dage har 870 koordinater, så der vil være "ukendt"-linjer.
- Kontrol: Playwright ved 375 px og 1280 px på Admin-fixtures og Min dag-fixtures, desuden CHANGELOG og tasks.md.
