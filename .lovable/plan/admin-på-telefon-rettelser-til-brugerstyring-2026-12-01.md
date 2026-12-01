# Admin på telefon – rettelser til Brugerstyring

## Hvad er galt (set på dit billede og i koden)
1. Værktøjslinjen i Brugerstyring (afdelingsvalg, opdater, sortér, "Tilføj bruger", "Tilføj vikar") står på én række uden ombrydning. Den stikker ud til højre, så hele siden bliver bredere end skærmen – derfor fylder topbjælken og kortene kun halvdelen af bredden.
2. Navnene på brugerne er usynlige i mørk tilstand, fordi rækkerne bruger faste grå/sorte farver. Kun e-mail og rolle ses svagt, og tabellens overskrift er hvid.
3. Beskrivelsen "Administrer systembrugere og deres tilladelser" bliver presset ned i en smal kolonne.

## Rettelser
- Overskrift og værktøjer stables på telefon: titel og beskrivelse øverst i fuld bredde, derunder afdelingsvalg i fuld bredde, og en række med opdater, sortér og knapperne "Tilføj bruger"/"Tilføj vikar", der ombrydes pænt. På computer er det uændret.
- Brugerrækkerne får appens egne farver, så navn, e-mail og rolle kan læses i både lys og mørk tilstand. Tabellens overskrift følger samme farver.
- Siden må aldrig blive bredere end skærmen.
- Kontrol i browser ved 375 px og 1280 px, lys og mørk tilstand.

## Technical details
- `src/components/Admin/UserManagement.tsx` CardHeader: `flex flex-col gap-3 md:flex-row md:items-center md:justify-between`; værktøjer `flex flex-wrap gap-2`; SelectTrigger `w-full md:w-[200px]`.
- `src/components/Admin/UserTableRow.tsx` og `UserTable.tsx`: erstat `text-gray-*`, `bg-gray-*`, `border-gray-*`, hvid header med semantiske tokens (`text-foreground`, `text-muted-foreground`, `border-border`, `hover:bg-muted/50`, `bg-muted`).
- Ingen ændringer i data, rettigheder eller handlinger. CHANGELOG opdateres.
