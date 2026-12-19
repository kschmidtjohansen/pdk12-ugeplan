export const warehouse = {
  title: "Lager",
  description: "Oversigt over opbevarede effekter",
  addNew: "Tilføj til opbevaring",
  editItem: "Rediger opbevaring",
  deleteItem: "Slet opbevaring",
  searchPlaceholder: "Søg efter adresse, sagsnummer eller noter...",
  allLocations: "Alle lokationer",
  
  fields: {
    address: "Adresse",
    caseNumber: "Sagsnummer",
    isCleaned: "Er rengjort?",
    quantity: "Antal",
    hall: "Lokation",
    notes: "Noter",
    createdAt: "Oprettet",
    updatedAt: "Opdateret"
  },
  
  placeholders: {
    address: "Indtast adresse...",
    caseNumber: "Indtast sagsnummer...",
    quantity: "Indtast antal...",
    selectHall: "Vælg lokation...",
    notes: "Tilføj eventuelle noter..."
  },
  
  actions: {
    save: "Gem",
    cancel: "Annuller",
    edit: "Rediger",
    delete: "Slet",
    confirm: "Bekræft",
    markAsDelivered: "Marker som afleveret"
  },
  
  messages: {
    addSuccess: "Opbevaring tilføjet succesfuldt",
    updateSuccess: "Opbevaring opdateret succesfuldt",
    deleteSuccess: "Markeret som afleveret",
    addError: "Kunne ikke tilføje opbevaring",
    updateError: "Kunne ikke opdatere opbevaring",
    deleteError: "Kunne ikke markere som afleveret",
    loadError: "Kunne ikke indlæse lagerliste"
  },
  
  validation: {
    addressRequired: "Adresse er påkrævet",
    quantityRequired: "Antal er påkrævet",
    quantityMin: "Antal skal være minimum 0"
  },
  
  deleteConfirm: {
    title: "Marker som afleveret",
    message: "Indboet er afleveret til kunden, og opbevaringen fjernes fra lageret. Det kan ikke fortrydes.",
    confirm: "Ja, afleveret",
    cancel: "Annuller"
  },
  
  empty: {
    title: "Ingen opbevaringer på lageret",
    description: "Begynd ved at tilføje din første opbevaring"
  },

  noResults: {
    title: "Ingen resultater",
    description: "Prøv at ændre din søgning eller filtrering"
  },
  
  cleanedStatus: {
    ja: "Ja",
    nej: "Nej",
    ikke_noedvendigt: "Ikke nødvendigt",
    ikkeNoedvendigt: "Ikke nødvendigt"
  },
  
  halls: {
    hal1: "Hal 1",
    sortHal: "Sort Hal"
  },

  noLocations: "Ingen lokationer oprettet for denne afdeling. Opret dem under Administration → Lokationer."
};
