
const employees = {
  title: 'Medarbejdere',
  description: 'Administrer medarbejdere og deres roller',
  
  // Form fields
  name: 'Navn',
  email: 'Email',
  phone: 'Telefon',
  selected: 'valgte',
  jobTitle: 'Stilling',
  jobTitlePlaceholder: 'f.eks. Servicemedarbejder, Projektleder...',
  role: 'Rolle',
  statusLabel: 'Status',
  notes: 'Noter',
  contact: 'Kontakt',
  avatar: 'Profilbillede',
  onLeave: 'Fraværende',
  onLeaveSegment: 'Fraværende',
  activeSegment: 'Tilgængelige',
  
  // Status translations
  status: {
    available: 'Tilgængelig',
    onVacation: 'På ferie',
    unavailable: 'Ikke tilgængelig',
    onLeave: 'Fraværende',
    unknown: 'Ukendt',
    fullyBooked: 'Fuldt booket',
    nearlyFull: 'Næsten fuld ({time} ledig)',
    overtime: '+{time} overarbejde',
    freeTime: '{time} ledig',
    partiallyBooked: 'Delvis booket',
    partialVacation: 'Delvis ferie',
  },
  
  // Actions
  addEmployee: 'Tilføj medarbejder',
  addVikar: 'Tilføj vikar',
  editEmployee: 'Rediger medarbejder',
  deleteEmployee: 'Slet medarbejder',
  save: 'Gem medarbejder',
  cancel: 'Annuller',
  
  // Messages
  employeeCreated: 'Medarbejder oprettet',
  employeeCreatedMsg: 'Medarbejderen {name} er blevet oprettet',
  employeeUpdated: 'Medarbejder opdateret',
  employeeUpdatedMsg: 'Medarbejderen {name} er blevet opdateret',
  employeeDeleted: 'Medarbejder slettet',
  employeeDeletedMsg: 'Medarbejderen er blevet slettet',
  errorCreatingEmployee: 'Fejl ved oprettelse af medarbejder',
  errorUpdatingEmployee: 'Fejl ved opdatering af medarbejder',
  errorDeletingEmployee: 'Fejl ved sletning af medarbejder',
  
  // Status
  active: 'Aktiv',
  inactive: 'Inaktiv',
  availableAfter: 'Tilgængelig efter {time}',
  
  // Leave management
  markOnLeave: 'Marker som fraværende',
  markAvailable: 'Marker som tilgængelig',
  leaveMarked: 'Status opdateret',
  leaveMarkedMsg: 'Medarbejderens status er blevet opdateret',
  employeeOnLeave: 'Medarbejder fraværende',
  employeeAvailable: 'Medarbejder tilgængelig',
  employeeOnLeaveMsg: '{name} er nu markeret som fraværende',
  employeeAvailableMsg: '{name} er nu markeret som tilgængelig',
  onLeaveConfirmTitle: 'Markér som fraværende?',
  onLeaveConfirmDescription: 'Medarbejderen markeres som fraværende og kan ikke vælges til nye opgaver eller vagter. Eksisterende og fremtidige opgaver fjernes IKKE automatisk — brug fri-ønsker/fravær med konkrete datoer for at frigøre opgaver. Du kan fortryde ved at slå fravær fra igen.',
  onLeaveConfirmAction: 'Markér fraværende',
  
  // Validation
  nameRequired: 'Navn er påkrævet',
  emailRequired: 'Email er påkrævet',
  emailInvalid: 'Indtast venligst en gyldig email-adresse',
  phoneRequired: 'Telefonnummer er påkrævet',
  
  // Empty states
  noEmployees: 'Ingen medarbejdere fundet',
  noEmployeesDescription: 'Ingen medarbejderposter blev fundet i systemet.',
  generalErrorTitle: 'Indlæsningsfejl',
  generalErrorDescription: 'Der opstod en fejl under indlæsning af medarbejderdata.',
  
  // Table headers and actions
  viewNotes: 'Se noter',
  
  // Additional status translations
  terminated: 'Opsagt',
  employees: 'Medarbejdere',
  
  // Form dialog
  addNewEmployee: 'Tilføj ny medarbejder',
  updateInfo: 'Opdater information',
  createAccount: 'Opret konto',
  fullName: 'Fulde navn',
  passwordRequirements: 'Adgangskode skal være mindst 6 tegn',
  weakPassword: 'Adgangskoden er for usikker eller kendt fra datalæk — vælg en anden adgangskode',
  pwTitle: 'Adgangskoden skal indeholde:',
  pwLength: 'Mindst 8 tegn',
  pwUppercase: 'Et stort bogstav',
  pwLowercase: 'Et lille bogstav',
  pwNumber: 'Et tal',
  pwSpecial: 'Et specialtegn (anbefales)',
  pwRecommendedLength: '12 tegn eller mere (anbefales)',
  pwBreachHint: 'Kontrolleres automatisk mod kendte datalæk',
  pwBreachChecking: 'Kontrollerer mod kendte datalæk…',
  pwBreachSafe: 'Ikke fundet i kendte datalæk',
  pwBreachFound: 'Adgangskoden er kendt fra datalæk — vælg en anden',
  pwBreachUnavailable: 'Kunne ikke kontrollere mod datalæk lige nu',
  emailChecking: 'Kontrollerer e-mailadressen…',
  emailAvailable: 'E-mailadressen er ledig',
  emailTakenActive: '{name} er allerede oprettet med denne e-mail og er aktiv. Giv i stedet brugeren adgang til afdelingen under Brugere.',
  emailTakenInactive: '{name} findes allerede med denne e-mail (status: {status}). Genaktivér brugeren under Brugere i stedet for at oprette en ny.',
  emailAuthOnly: 'E-mailen hører til et login uden medarbejderprofil (rest efter en sletning). Ryd kontoen op under Brugere, før adressen bruges igen.',
  emailCheckFailed: 'Kunne ikke kontrollere e-mailadressen lige nu',
  emailStatusActive: 'aktiv',
  emailStatusInactive: 'inaktiv',
  emailStatusOnLeave: 'på orlov',
  emailStatusTerminated: 'fratrådt',


  unexpectedError: 'Uventet fejl opstod',
  creatingUserDescription: 'Opretter brugerkonto...',
  userCreatedSuccessfully: 'Bruger oprettet med succes',
  userCreatedFallback: 'Bruger oprettet, men email blev ikke sendt',
  userCreationFailed: 'Brugeroprettelse mislykkedes',
  notesPlaceholder: 'Tilføj noter om medarbejderen...',
  viewNotesOnly: 'Se noter (kun læsning)',
  
  // Delete dialog
  deleteConfirm: 'Bekræft sletning',
  deleteWarning: 'Er du sikker på, at du vil slette {name}? Denne handling kan ikke fortrydes.',
  
  // Leave management
  markAvailableTitle: 'Marker som tilgængelig',
  markAvailableDescription: 'Ønsker du at markere {name} som tilgængelig? Hvad skal der ske med den eksisterende note?',
  removeNote: 'Fjern note',
  keepNote: 'Behold note',
  markOnLeaveTitle: 'Marker som fraværende',
  markOnLeaveDescription: 'Marker {name} som fraværende. Tilføj venligst en note med årsagen.',
  
  // Roles
  super_admin: 'IT Support',
  administrator: 'Administrator',
  skadeleder: 'Skadeleder',
  servicemedarbejder: 'Servicemedarbejder',
  fugttekniker: 'Fugttekniker',
  vikar: 'Vikar',
  
  // Responsible users
  noResponsibleUsersFound: 'Ingen sagsansvarlige fundet',
  
  // Temporary users
  temporaryUser: 'Midlertidig bruger',
  isTemporary: 'Er vikar',
  expiresAt: 'Udløber',
  expirationDate: 'Udløbsdato',
  temporaryUserNote: 'Vikarer udløber automatisk og slettes efter udløbsdatoen',
  emailOptional: 'Email (valgfri for vikarer)',
  phoneOptional: 'Telefon (valgfri for vikarer)',
  vikarExpiresOn: 'Vikar udløber den {date}',
  vikarExpired: 'Vikar udløbet',
  
  // Creation method and error messages
  methodUsed: 'Metode anvendt',
  allMethodsFailed: 'Alle oprettelsesmetoder fejlede',
  directCreationFailed: 'Direkte oprettelse fejlede',
  edgeFunctionFailed: 'Edge function fejlede',
  createError: 'Fejl ved oprettelse',
  userAlreadyExists: 'Bruger eksisterer allerede',
  invalidEmail: 'Ugyldig email format',
  networkError: 'Netværksfejl',
  rateLimitError: 'For mange forsøg',
  vikarAutoRole: 'Vikarer får automatisk tildelt "Vikar" rollen',
  expirationMustBeFuture: 'Udløbsdato skal være i fremtiden',
  expirationFarFuture: 'Advarsel: Udløbsdatoen er mere end 6 måneder væk. Overvej en kortere periode for vikarer.',
  validEmailRequired: 'Gyldig email-adresse er påkrævet',
  autoRemovedUnavailable: 'Følgende medarbejdere blev automatisk fjernet, fordi de blev utilgængelige',
  
  // Certificates
  certificatesSection: 'Certifikater og Kørekort',
  hasAsbestosCertificate: 'Asbestbevis',
  hasPcbCertificate: 'PCB-bevis',
  hasTrailerLicense: 'Trailerkørekort',
  hasDriversLicense: 'Kørekort',
  hasForkliftLicense: 'Truckbevis',
  certificates: 'Certifikater',
  asbestosCertificate: 'Asbestbevis',
  pcbCertificate: 'PCB-bevis',
  trailerLicense: 'Trailerkørekort',
  driversLicense: 'Kørekort',
  forkliftLicense: 'Truckbevis',
  
  // Postcode
  homePostcode: 'Postnummer',
  postcode: 'Postnr.',
  postcodeInvalid: 'Postnummer skal være 4 cifre',
  homeAddress: 'Adresse',
  homeAddressPlaceholder: 'f.eks. Vestergade 12',
  
  // Vikar conversion
  convertToPermanent: 'Konverter til fast medarbejder',
  convertToPermanentNote: 'Dette fjerner udløbsdatoen og gør medarbejderen permanent',
  currentlyVikar: 'Denne medarbejder er registreret som vikar',
  vikarExpiresInfo: 'Udløber: {date}',
  extendVikarExpiry: 'Forlæng udløbsdato',
  newExpirationDate: 'Udløbsdato',
  newExpiryPreview: 'Ny udløbsdato: {date}',
  extend1Week: '+1 uge',
  extend2Weeks: '+2 uger',
  extend1Month: '+1 måned',
  extend3Months: '+3 måneder',
  extendEmployment: 'Forlæng ansættelse (+1 måned)',
  expiryBeforeCurrent: 'Den nye udløbsdato kan ikke ligge før den nuværende udløbsdato (d. {date})',
  noSearchResults: 'Ingen medarbejdere matcher din søgning',
  clearSearch: 'Ryd søgning',
  noEmployeesAvailable: 'Der er ingen medarbejdere at vælge i denne afdeling',
  
  // Badge status labels
  statusExpired: 'Udløbet',
  statusTerminated: 'Opsagt',
  statusInactive: 'Inaktiv',

  // Lock reasons in employee selector
  lockedReasonVacation: 'Har ferie denne dag',
  lockedReasonOnLeave: 'Markeret som fraværende',
  lockedReasonTraining: 'På kursus denne dag',
  lockedReasonAbsent: 'Fraværende denne dag',
  lockedReasonFullyBooked: 'Fuldt booket ({hours} t) – kan ikke vælges til flere opgaver denne dag',
  lockedReasonExpired: 'Midlertidig adgang er udløbet',
  lockedReasonTerminated: 'Medarbejderen er opsagt',
  lockedReasonInactive: 'Medarbejderen er inaktiv',

  // Skip department
  skipDepartment: 'Uden afdeling (IT-support)',
  skipDepartmentNote: 'Brugeren oprettes uden afdelingstilknytning. Vælg dette for IT-supportere og andre brugere, der ikke tilhører en driftsafdeling.',
  searchPlaceholder: 'Søg medarbejder...',
  noResults: 'Ingen medarbejdere fundet',
  showingAll: "Viser alle",
  fetchError: "Kunne ikke hente medarbejdere",
  updateError: "Kunne ikke opdatere medarbejderen",
  deleteError: "Kunne ikke slette medarbejderen",
};

export default employees;
