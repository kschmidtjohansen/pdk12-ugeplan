# Medarbejderlån

Administratorer kan låne medarbejdere fra, og udlåne til, andre afdelinger og underafdelinger. IT Support (super_admin) kan gøre det uden anmodning.

## Regler
- **Lån (anmodning):** admin vælger sin egen enhed som modtager, en anden enhed som afgiver og hvilke medarbejdere. Enhver administrator i den afgivende enhed kan godkende eller afvise.
- **Udlån (tilbud):** admin udlåner fra sin egen enhed. En administrator i den modtagende enhed skal acceptere.
- **IT Support:** lånet træder i kraft med det samme (eller på startdatoen) uden godkendelse.
- **Tidsfrist:** alle lån har start- og slutdato (til og med). Admins på begge sider kan forlænge eller afslutte direkte.
- **Synlighed:** i lånets periode vises medarbejderen i begge enheder (planlægger, medarbejderliste osv.) med mærket "Lånt fra …" / "Udlånt til …". Den lånende afdeling kan ikke redigere eller slette medarbejderen.
- **Ikke lånbare:** administratorer og IT Support (de ville ellers få admin-rettigheder i den anden afdeling).
- Notifikationer (type `loan`) går til admins på modparten, til den der anmodede, og til medarbejderen når lånet starter, forlænges eller slutter.

## Teknik
- `supabase/staged/sql/008_employee_loans.sql` (rollback: `008_employee_loans_rollback.sql`).
- Et aktivt lån = en ekstra `user_access`-række med `loan_id`. Alle eksisterende læsere ser derfor medarbejderen i den lånende enhed uden ændringer.
- Timejobbet `employee-loans-process` (minut 5) starter fremtidige lån og afslutter udløbne efter dansk dato.
- Test uden database: `npx -y -p @electric-sql/pglite node supabase/staged/tests/008_employee_loans.test.mjs` (51 scenarier).

## Udrulning
1. Merge frontend-PR'en. Knappen "Medarbejderlån" er skjult, indtil databasen har funktionerne.
2. Tag backup, og kør `008_employee_loans.sql` i Supabase SQL editor.
3. Knappen vises nu for administratorer under Medarbejdere.
