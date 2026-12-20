
# PolyPlan (PDK12 Ugeplan)

![GitHub repo size](https://img.shields.io/github/repo-size/kschmidtjohansen/pdk12-ugeplan?style=flat-square)
![Last commit](https://img.shields.io/github/last-commit/kschmidtjohansen/pdk12-ugeplan?style=flat-square)
![GitHub issues](https://img.shields.io/github/issues/kschmidtjohansen/pdk12-ugeplan?style=flat-square)
![GitHub license](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

> 🇩🇰 Dansk version først
> 🇬🇧 English version below

---

## 🇩🇰 Dansk version

### 📌 Om projektet

**PolyPlan** (repoet hedder stadig PDK12 Ugeplan) er Polygon Skadeservices digitale planlægningsværktøj på [polyplan.dk](https://polyplan.dk). Det samler ugens opgaver, medarbejdere, firmabiler, vagter, fridage, lager, skærmvisning og 3D-scanninger ét sted, med opdateringer i realtid på telefon, tablet og computer.

---

### ✨ Funktioner

**Planlægning**
- 📅 **Ugeplan** med fire visninger af samme uge: **Liste** (standard), **Kalender**, **Tavle** og **Kort**
- 🖱️ **Træk og slip i kalenderen** på computer og telefon, med fortryd og de samme tjek for adgang og ledighed
- 🧮 **Fuldt booket ud fra afdelingens normtid** pr. ugedag (standard 08–16 man–fre): fuldt booket, næsten fuld eller overarbejde
- ⚠️ **Konflikter** for dobbeltbookinger og fravær, og **ikke-tildelte ressourcer** øverst i dagen
- 🪜 **Ny opgave i trin** på telefonen
- 📌 **DAWA-adresseopslag** og **forslag til nærmeste medarbejdere** (de 3 nærmeste inden for 15 km)
- 📣 **Publicering** af ugen med automatisk publicering

**Felten og Dashboard**
- 📱 **Min Dag** til servicemedarbejdere: dagens opgaver som kort, navigation, noter, køretid fra forrige sag og offline-visning af det gemte
- 🎯 **Kræver handling** på Dashboard: dagens konflikter, fridage til godkendelse, vagtbytte og opgaver uden mandskab
- 🗺️ **Dagskort** med ruten og dagens tidslinje
- 👋 **Fraværende i dag** og vagter fra partnerafdelinger med kontaktoplysninger

**Medarbejdere, biler og vagter**
- 👥 **Medarbejder- og bilkort** med dagens status, telefon og e-mail på medarbejdere, bilnummer og nummerplade på biler; tabel som alternativ
- 🤝 **Medarbejderlån** mellem afdelinger, med godkendelse og automatisk udløb
- 🚨 **Vagter** med vagtbytte (godkend/afslå, udløb) og **vagtrul-generator**, der opretter vagter for en hel periode
- 🚗 **Bilhåndtering** med brændstofkort og trailere

**Fridage og lager**
- 🏖️ **Fridage** med obligatorisk fraværstype, deldage med klokkeslæt, godkendelse og samlet fraværsoverblik på en tidslinje
- 📦 **Lager** med sagsnummer, rengøringsstatus og "Marker som afleveret"

**Skærm og 3D**
- 🖥️ **Skærmvisning** til TV i værkstedet via hemmelige skærmlinks pr. afdeling (Admin → Skærme), med morgenoverblik 07–09 og skiftende visning resten af dagen
- 🧊 **3D-scanninger** inde i PolyPlan: 360°-rundvisninger og LiDAR-scanninger, mål på væg og gulv, billeder i Full HD/4K, video og delte links med Polygon-brand
- 📱 **Ny optagelse** med telefonen (AR i Chrome på Android, video på iPhone) til plantegning og 3D; plantegninger fra en optagelse er altid ikke målfaste (slås til med GPU-serveren)

**Platform**
- 🎨 **Facet-designet** (`docs/design/facet.md`): fælles farver, skrift, glas, lys og mørk tilstand, **Sollys** til udendørs brug
- ✨ **Animationer** efter Facets regler, med valget **"Færre animationer"** i brugermenuen og kort vibration på Android
- 🔔 **Notifikationer** i realtid, læst-status der huskes, og **push-beskeder**
- 📲 **Installerbar som app** (PWA) og **"Hvad er nyt"** med markering af nyheder siden sidste besøg
- 🔍 **Søgning og kommandolinje** (Ctrl/⌘ + K), med **"Lignende opgaver"** på betydning, når GPU-serveren kører
- 🎙️ **Indtal** noter som dansk tekst ved beskrivelse, beskeder, lager og biler (lyden gemmes ikke)
- 🏠 **Findes opgaven allerede?** Ny opgave advarer om opgaver på samme adresse, og opgavedetaljer viser **"Tidligere opgaver her"**
- 🔐 **Rollebaseret adgang**, RLS i databasen, audit-log og nulstilling af adgangskode
- 🎭 **Demo-tilstand** med rolleskift og automatisk oprydning
- 🌐 **Dansk og engelsk**

---

### 🏢 Afdelings- og underafdelingsstruktur

- **Afdelinger** (f.eks. 02 - Storkøbenhavn, 12 - Fredericia) er de overordnede enheder
- **Underafdelinger** (f.eks. Fugt & Skimmel, Løsøre) er specialiserede teams i en afdeling
- **Brugere** kan tilknyttes flere afdelinger og underafdelinger, og kan lånes ud midlertidigt
- **Biler** kan tilknyttes flere underafdelinger
- **Vagtdeling**: Afdelinger kan dele vagtplan (f.eks. 12 med 06 og 16)
- **Data-isolering**: Opgaver, biler, lager og fridage filtreres efter valgt afdeling
- **IT Support** (super admin) har adgang til alle afdelinger

### 🔐 Roller og adgang

| Rolle              | Funktioner                                                                     |
|--------------------|--------------------------------------------------------------------------------|
| IT Support         | Super admin: alle afdelinger og funktioner; opretter medarbejderlån direkte    |
| Administrator      | Fuld adgang i afdelingen inkl. brugere, skærme og godkendelse af lån           |
| Skadeleder         | Opretter og retter opgaver; godkendelse af fri kræver særskilt tilladelse      |
| Servicemedarbejder | Min Dag, egne opgaver, kollegaer i afdelingen og ansøgning om fri              |
| Vikar              | Midlertidig adgang med automatisk udløb                                        |

---

### 🛠️ Teknologi

- **Frontend**: React 18, TypeScript, Vite 5
- **Backend**: Supabase (Postgres med RLS, Auth, Realtime, Edge Functions)
- **Styling**: Tailwind CSS, shadcn/ui (Radix) og Facet-tokens
- **Data**: TanStack Query 5
- **Routing**: React Router 7
- **Træk og slip**: dnd-kit; **kort**: Leaflet
- **Formularer**: React Hook Form og Zod
- **Datoer**: date-fns
- **Test**: Vitest og Testing Library
- **Fejlrapportering**: Sentry
- **Udgivelse**: Lovable, med GitHub Actions-tjek (Node 22, Bun)
- **GPU-server** (`services/gpu-worker`): Python, FastAPI og PyTorch hos europæisk udbyder, med kommercielt tilladte modeller (EgoBlur, SAM 2.1, RT-DETRv2, MapAnything, Depth Anything 3, Røst, multilingual-e5)

---

### 🚀 Installation

Kræver Node 22.

```bash
# Klon repository
git clone https://github.com/kschmidtjohansen/pdk12-ugeplan.git
cd pdk12-ugeplan

# Installer (CI bruger bun.lock; package-lock.json er forældet)
bun install

# Kør development server
npm run dev

# Tjek som i CI
npm run lint:ci
npm run typecheck
npm test
npm run build
```

---

### 📁 Mappestruktur

```text
/src
  /components       → UI-komponenter efter område
    /Admin          → Brugere, roller, skærmlinks, lån, sikkerhed
    /Assignment     → Opgavedetaljer med filer og beskeder
    /Auth           → Login og adgangskode
    /Cars           → Biler (kort og tabel)
    /ChangeLog      → "Hvad er nyt"
    /Dashboard      → Dashboard, Min Dag, Kræver handling, dagskort
    /Demo           → Demo-tilstand
    /Duty           → Vagter, vagtbytte og vagtrul
    /Employees      → Medarbejdere (kort og tabel)
    /ErrorBoundary  → Fejlhåndtering
    /Layout         → Sidemenu, topbjælke, bundmenu, kommandolinje
    /Planner        → Ugeplan: Liste, Kalender, Tavle, Kort
    /Profile        → Profilbillede og adgangskode
    /Pwa            → Installér som app og push
    /ScreenDisplay  → Skærmvisning
    /Vacation       → Fridage og godkendelse
    /Warehouse      → Lager
    /branding       → PolyPlan-logo
    /shared         → Fælles komponenter (tomme sider, fejring, kopiér-knap m.m.)
    /ui             → shadcn-komponenter i Facet-udseende
  /context          → Auth, afdeling, oversættelse, notifikationer, ugeplan
  /hooks            → Hooks efter område (assignment, duty, planner, ui m.fl.)
  /lib              → Rene hjælpere (plannerBoard, workHours, dutyRotation, motion m.fl.)
  /security         → Adgangsregler, også brugt af edge functions
  /styles           → facet.css og skærm/3D-tilpasninger
  /integrations     → Supabase-klient
  /pages            → Sider (Dashboard, Ugeplan, 3D-scanninger m.fl.)
  /translations     → Dansk og engelsk
/public/3d          → 3D-scanningernes app (bygges uden for repoet)
/supabase
  /functions        → Edge functions
  /migrations       → Databasemigreringer
  /staged           → Serverændringer, der venter på gennemgang (deployes ikke automatisk)
/services/gpu-worker → GPU-server til plantegning, 3D, sløring, indtaling og søgning (Python)
/docs               → Design (Facet), drift, sikkerhed, beredskab og planer
```

---

### 🚀 Udgivelse og drift

Appen udgives via **Lovable** på [polyplan.dk](https://polyplan.dk) med **Supabase** som backend. `Live` er produktionsgrenen; Lovable arbejder på `Development`.

- **Nøgler**: Browseren bruger kun Supabases publishable key. Hemmelige nøgler findes aldrig i kode, `.env` eller SQL (se `docs/security/supabase-noegler.md`).
- **Drift og beredskab**: Se `docs/operations/`, bl.a. `it-handover-emergency-plan.md`, `3d-scanninger.md`, `gpu-worker.md` og `medarbejderlaan.md`.
- **Design**: Alle nye skærme følger `docs/design/facet.md`.

**Demo-adgang:**
- Email: test@polygongroup.com
- Adgangskode: [Kontakt administrator]

---

### 📋 Ændringslog

Se [CHANGELOG.md](./CHANGELOG.md). Den vises også i appen under "Hvad er nyt".

---

### 📄 Licens

Dette projekt er licenseret under [MIT-licensen](./LICENSE). Copyright © 2026 Kasper Schmidt Johansen.

---

## 🇬🇧 English version

### 📌 About the Project

**PolyPlan** (the repository is still called PDK12 Ugeplan) is Polygon Skadeservice's planning tool at [polyplan.dk](https://polyplan.dk). It brings the week's tasks, employees, company cars, on-call duties, time off, warehouse, screen display and 3D scans together, with real-time updates on phone, tablet and desktop.

---

### ✨ Features

**Planning**
- 📅 **Weekly plan** with four views of the same week: **List** (default), **Calendar**, **Board** and **Map**
- 🖱️ **Drag and drop in the calendar** on desktop and phone, with undo and the same access and availability checks
- 🧮 **Fully booked against the department's working hours** per weekday (default 08–16 Mon–Fri)
- ⚠️ **Conflicts** for double bookings and absence, and **unassigned resources** at the top of each day
- 🪜 **New task in steps** on the phone
- 📌 **DAWA address lookup** and **nearest-employee suggestions** (top 3 within 15 km)
- 📣 **Publishing** the week, including auto-publish

**Field and Dashboard**
- 📱 **My Day** for field staff: today's tasks as cards, navigation, notes, drive time from the previous job and offline view of saved data
- 🎯 **Needs action** on the Dashboard: today's conflicts, time off to approve, duty swaps and tasks without crew
- 🗺️ **Day map** with the route and today's timeline
- 👋 **Absent today** and duties from partner departments with contact details

**Employees, cars and duties**
- 👥 **Employee and car cards** with today's status, phone and email for employees, car number and number plate for cars; table view as an option
- 🤝 **Employee loans** between departments, with approval and automatic expiry
- 🚨 **On-call duties** with swaps (approve/decline, expiry) and a **rotation generator** that creates duties for a whole period
- 🚗 **Vehicle management** with fuel cards and trailers

**Time off and warehouse**
- 🏖️ **Time off** with a required absence type, part days with times, approval and a combined absence timeline
- 📦 **Warehouse** with case number, cleaning status and "Mark as delivered"

**Screens and 3D**
- 🖥️ **Screen display** for workshop TVs via secret per-department screen links (Admin → Screens), with a morning overview 07–09 and a rotating display the rest of the day
- 🧊 **3D scans** inside PolyPlan: 360° tours and LiDAR scans, wall and floor measurements, Full HD/4K images, video and branded shared links
- 📱 **New capture** with the phone (AR in Chrome on Android, video on iPhone) for floor plans and 3D; floor plans from a capture are always marked not to scale (enabled with the GPU server)

**Platform**
- 🎨 **Facet design** (`docs/design/facet.md`): shared colours, type, glass, light and dark mode, and **Sunlight** mode for outdoor use
- ✨ **Animations** following Facet's rules, with a **"Fewer animations"** option in the user menu and short vibration on Android
- 🔔 **Real-time notifications**, remembered read state and **push notifications**
- 📲 **Installable app** (PWA) and **"What's new"** marking news since the last visit
- 🔍 **Search and command bar** (Ctrl/⌘ + K), with **"Similar tasks"** by meaning when the GPU server runs
- 🎙️ **Dictate** notes as Danish text for descriptions, messages, warehouse and cars (audio is not stored)
- 🏠 **Already booked?** New tasks warn about tasks at the same address, and task details show **"Earlier tasks here"**
- 🔐 **Role-based access**, database RLS, audit log and password reset
- 🎭 **Demo mode** with role switching and automatic cleanup
- 🌐 **Danish and English**

---

### 🏢 Department & Sub-department Structure

- **Departments** (e.g., 02 - Greater Copenhagen, 12 - Fredericia) are the top-level units
- **Sub-departments** (e.g., Moisture & Mold, Movables) are specialised teams within a department
- **Users** can belong to several departments and sub-departments, and can be loaned out temporarily
- **Vehicles** can belong to several sub-departments
- **Shared duty**: Departments can share an on-call plan (e.g., 12 with 06 and 16)
- **Data isolation**: Tasks, vehicles, warehouse items and time off are filtered by the selected department
- **IT Support** (super admin) has access to all departments

### 🔐 Roles & Access

| Role             | Permissions                                                                    |
|------------------|--------------------------------------------------------------------------------|
| IT Support       | Super admin: all departments and features; creates employee loans directly     |
| Administrator    | Full access in the department incl. users, screens and loan approval           |
| Supervisor       | Creates and edits tasks; approving time off requires a separate grant          |
| Employee         | My Day, own tasks, colleagues in the department and time-off requests          |
| Temp             | Temporary access with automatic expiry                                         |

---

### 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite 5
- **Backend**: Supabase (Postgres with RLS, Auth, Realtime, Edge Functions)
- **Styling**: Tailwind CSS, shadcn/ui (Radix) and Facet tokens
- **Data**: TanStack Query 5
- **Routing**: React Router 7
- **Drag and drop**: dnd-kit; **maps**: Leaflet
- **Forms**: React Hook Form and Zod
- **Dates**: date-fns
- **Tests**: Vitest and Testing Library
- **Error reporting**: Sentry
- **Publishing**: Lovable, with GitHub Actions checks (Node 22, Bun)
- **GPU server** (`services/gpu-worker`): Python, FastAPI and PyTorch at a European provider, with commercially licensed models (EgoBlur, SAM 2.1, RT-DETRv2, MapAnything, Depth Anything 3, Røst, multilingual-e5)

---

### 🚀 Getting Started

Requires Node 22.

```bash
# Clone repository
git clone https://github.com/kschmidtjohansen/pdk12-ugeplan.git
cd pdk12-ugeplan

# Install (CI uses bun.lock; package-lock.json is outdated)
bun install

# Run development server
npm run dev

# Checks as in CI
npm run lint:ci
npm run typecheck
npm test
npm run build
```

---

### 📁 Folder Structure

```text
/src
  /components       → UI components by area
    /Admin          → Users, roles, screen links, loans, security
    /Assignment     → Task details with files and messages
    /Auth           → Login and password
    /Cars           → Cars (cards and table)
    /ChangeLog      → "What's new"
    /Dashboard      → Dashboard, My Day, Needs action, day map
    /Demo           → Demo mode
    /Duty           → Duties, swaps and rotation
    /Employees      → Employees (cards and table)
    /ErrorBoundary  → Error handling
    /Layout         → Sidebar, top bar, bottom nav, command bar
    /Planner        → Weekly plan: List, Calendar, Board, Map
    /Profile        → Profile picture and password
    /Pwa            → Install as app and push
    /ScreenDisplay  → Screen display
    /Vacation       → Time off and approval
    /Warehouse      → Warehouse
    /branding       → PolyPlan logo
    /shared         → Shared components (empty states, celebration, copy button etc.)
    /ui             → shadcn components styled with Facet
  /context          → Auth, department, translation, notifications, planner
  /hooks            → Hooks by area (assignment, duty, planner, ui etc.)
  /lib              → Pure helpers (plannerBoard, workHours, dutyRotation, motion etc.)
  /security         → Access rules, also used by edge functions
  /styles           → facet.css and screen/3D adjustments
  /integrations     → Supabase client
  /pages            → Pages (Dashboard, Planner, 3D scans etc.)
  /translations     → Danish and English
/public/3d          → The 3D scans app (built outside this repo)
/supabase
  /functions        → Edge functions
  /migrations       → Database migrations
  /staged           → Server changes awaiting review (never auto-deployed)
/services/gpu-worker → GPU server for floor plans, 3D, blurring, dictation and search (Python)
/docs               → Design (Facet), operations, security, emergency plan and roadmaps
```

---

### 🚀 Publishing and Operations

The app is published via **Lovable** at [polyplan.dk](https://polyplan.dk) with **Supabase** as backend. `Live` is the production branch; Lovable works on `Development`.

- **Keys**: The browser only uses Supabase's publishable key. Secret keys never appear in code, `.env` or SQL (see `docs/security/supabase-noegler.md`).
- **Operations and emergency plan**: See `docs/operations/`, e.g. `it-handover-emergency-plan.md`, `3d-scanninger.md`, `gpu-worker.md` and `medarbejderlaan.md`.
- **Design**: All new screens follow `docs/design/facet.md`.

**Demo Access:**
- Email: test@polygongroup.com
- Password: [Contact administrator]

---

### 📋 Changelog

See [CHANGELOG.md](./CHANGELOG.md). It is also shown in the app under "What's new".

---

### 📄 License

This project is licensed under the [MIT License](./LICENSE). Copyright © 2026 Kasper Schmidt Johansen.
