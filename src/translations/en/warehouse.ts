export const warehouse = {
  title: "Warehouse List",
  description: "Overview of stored items",
  addNew: "Add New Item",
  editItem: "Edit Item",
  deleteItem: "Delete Item",
  searchPlaceholder: "Search by address, case number or notes...",
  allLocations: "All locations",
  
  fields: {
    address: "Address",
    caseNumber: "Case Number",
    isCleaned: "Is Cleaned?",
    quantity: "Quantity",
    hall: "Location",
    notes: "Notes",
    createdAt: "Created",
    updatedAt: "Updated"
  },
  
  placeholders: {
    address: "Enter address...",
    caseNumber: "Enter case number...",
    quantity: "Enter quantity...",
    selectHall: "Select location...",
    notes: "Add any notes..."
  },
  
  actions: {
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    delete: "Delete",
    confirm: "Confirm",
    markAsDelivered: "Mark as delivered"
  },
  
  messages: {
    addSuccess: "Item added successfully",
    updateSuccess: "Item updated successfully",
    deleteSuccess: "Marked as delivered",
    addError: "Failed to add item",
    updateError: "Failed to update item",
    deleteError: "Could not mark as delivered",
    loadError: "Failed to load warehouse list"
  },
  
  validation: {
    addressRequired: "Address is required",
    quantityRequired: "Quantity is required",
    quantityMin: "Quantity must be at least 0"
  },
  
  deleteConfirm: {
    title: "Mark as delivered",
    message: "The contents have been delivered to the customer and the storage is removed from the warehouse. This cannot be undone.",
    confirm: "Yes, delivered",
    cancel: "Cancel"
  },
  
  empty: {
    title: "No items in warehouse",
    description: "Start by adding your first warehouse item"
  },

  noResults: {
    title: "No results",
    description: "Try adjusting your search or filters"
  },
  
  cleanedStatus: {
    ja: "Yes",
    nej: "No",
    ikke_noedvendigt: "Not necessary",
    ikkeNoedvendigt: "Not necessary"
  },
  
  halls: {
    hal1: "Hall 1",
    sortHal: "Black Hall"
  },

  noLocations: "No locations created for this department. Create them under Administration → Locations."
};
