
const employees = {
  title: 'Employees',
  description: 'Manage employees and their roles',
  
  // Form fields
  name: 'Name',
  email: 'Email',
  phone: 'Phone',
  jobTitle: 'Job Title',
  jobTitlePlaceholder: 'e.g. Service Worker, Project Manager...',
  role: 'Role',
  statusLabel: 'Status',
  notes: 'Notes',
  contact: 'Contact',
  avatar: 'Avatar',
  onLeave: 'On Leave',
  onLeaveSegment: 'Absent',
  activeSegment: 'Available',
  
  // Status translations
  status: {
    available: 'Available',
    onVacation: 'On vacation',
    onLeave: 'On Leave',
    unknown: 'Unknown',
    fullyBooked: 'Fully Booked',
    nearlyFull: 'Nearly full ({time} free)',
    overtime: '+{time} overtime',
    freeTime: '{time} free',
    unavailable: 'Unavailable',
    partiallyBooked: 'Partially booked',
    partialVacation: 'Partial vacation',
  },
  
  // Actions
  addEmployee: 'Add Employee',
  addVikar: 'Add Substitute',
  editEmployee: 'Edit Employee',
  deleteEmployee: 'Delete Employee',
  save: 'Save Employee',
  cancel: 'Cancel',
  
  // Messages
  employeeCreated: 'Employee Created',
  employeeCreatedMsg: 'Employee {name} has been created',
  employeeUpdated: 'Employee Updated',
  employeeUpdatedMsg: 'Employee {name} has been updated',
  employeeDeleted: 'Employee Deleted',
  employeeDeletedMsg: 'Employee has been deleted',
  errorCreatingEmployee: 'Error creating employee',
  errorUpdatingEmployee: 'Error updating employee',
  errorDeletingEmployee: 'Error deleting employee',
  
  // Status
  active: 'Active',
  inactive: 'Inactive',
  availableAfter: 'Available after {time}',
  
  // Leave management
  markOnLeave: 'Mark as On Leave',
  markAvailable: 'Mark as Available',
  leaveMarked: 'Leave Status Updated',
  leaveMarkedMsg: 'Employee leave status has been updated',
  employeeOnLeave: 'Employee On Leave',
  employeeAvailable: 'Employee Available',
  employeeOnLeaveMsg: '{name} is now marked as on leave',
  employeeAvailableMsg: '{name} is now marked as available',
  onLeaveConfirmTitle: 'Mark as absent?',
  onLeaveConfirmDescription: 'The employee will be marked as absent and cannot be selected for new assignments or duties. Existing and future assignments are NOT removed automatically — use leave requests/absence with specific dates to free up assignments. You can undo this by turning the leave flag off again.',
  onLeaveConfirmAction: 'Mark as absent',
  
  // Validation
  nameRequired: 'Name is required',
  emailRequired: 'Email is required',
  emailInvalid: 'Please enter a valid email address',
  phoneRequired: 'Phone number is required',
  
  // Empty states
  noEmployees: 'No employees found',
  noEmployeesDescription: 'No employee records were found in the system.',
  generalErrorTitle: 'Loading Error',
  generalErrorDescription: 'An error occurred while loading employee data.',
  selected: 'selected',
  employees: 'Employees',
  
  // Table headers and actions
  viewNotes: 'View notes',
  
  // Additional status translations
  terminated: 'Terminated',
  
  // Form dialog
  addNewEmployee: 'Add New Employee',
  updateInfo: 'Update Information',
  createAccount: 'Create Account',
  fullName: 'Full Name',
  passwordRequirements: 'Password must be at least 6 characters',
  weakPassword: 'The password is too weak or known from data breaches — choose another password',
  pwTitle: 'Password must contain:',
  pwLength: 'At least 8 characters',
  pwUppercase: 'One uppercase letter',
  pwLowercase: 'One lowercase letter',
  pwNumber: 'One number',
  pwSpecial: 'One special character (recommended)',
  pwRecommendedLength: '12 characters or more (recommended)',
  pwBreachHint: 'Checked automatically against known data breaches',
  pwBreachChecking: 'Checking against known data breaches…',
  pwBreachSafe: 'Not found in known data breaches',
  pwBreachFound: 'This password is known from data breaches — choose another',
  pwBreachUnavailable: 'Could not check against data breaches right now',
  emailChecking: 'Checking the email address…',
  emailAvailable: 'The email address is available',
  emailTakenActive: '{name} already exists with this email and is active. Give the user access to the department under Users instead.',
  emailTakenInactive: '{name} already exists with this email (status: {status}). Reactivate the user under Users instead of creating a new one.',
  emailAuthOnly: 'The email belongs to a login without an employee profile (left over from a deletion). Clean up the account under Users before reusing the address.',
  emailCheckFailed: 'Could not check the email address right now',
  emailStatusActive: 'active',
  emailStatusInactive: 'inactive',
  emailStatusOnLeave: 'on leave',
  emailStatusTerminated: 'terminated',


  unexpectedError: 'An unexpected error occurred',
  creatingUserDescription: 'Creating user account...',
  userCreatedSuccessfully: 'User created successfully',
  userCreatedFallback: 'User created but email was not sent',
  userCreationFailed: 'User creation failed',
  notesPlaceholder: 'Add notes about the employee...',
  viewNotesOnly: 'View notes (read-only)',
  
  // Delete dialog
  deleteConfirm: 'Confirm Delete',
  deleteWarning: 'Are you sure you want to delete {name}? This action cannot be undone.',
  
  // Leave management
  markAvailableTitle: 'Mark as Available',
  markAvailableDescription: 'Do you want to mark {name} as available? What should happen to the existing note?',
  removeNote: 'Remove Note',
  keepNote: 'Keep Note',
  markOnLeaveTitle: 'Mark as On Leave',
  markOnLeaveDescription: 'Mark {name} as on leave. Please add a note with the reason.',
  
  // Roles
  super_admin: 'IT Support',
  administrator: 'Administrator',
  skadeleder: 'Case Manager',
  servicemedarbejder: 'Service Employee',
  fugttekniker: 'Moisture Technician',
  vikar: 'Substitute',
  
  // Responsible users
  noResponsibleUsersFound: 'No responsible users found',
  
  // Temporary users
  temporaryUser: 'Temporary User',
  isTemporary: 'Is Substitute',
  expiresAt: 'Expires',
  expirationDate: 'Expiration Date',
  temporaryUserNote: 'Substitutes expire automatically and are deleted after the expiration date',
  emailOptional: 'Email (optional for substitutes)',
  phoneOptional: 'Phone (optional for substitutes)',
  vikarExpiresOn: 'Substitute expires on {date}',
  vikarExpired: 'Substitute expired',
  
  // Creation method and error messages
  methodUsed: 'Method used',
  allMethodsFailed: 'All creation methods failed',
  directCreationFailed: 'Direct creation failed',
  edgeFunctionFailed: 'Edge function failed',
  createError: 'Creation error',
  userAlreadyExists: 'User already exists',
  invalidEmail: 'Invalid email format',
  networkError: 'Network error',
  rateLimitError: 'Too many attempts',
  vikarAutoRole: 'Substitutes are automatically assigned the "Substitute" role',
  expirationMustBeFuture: 'Expiration date must be in the future',
  expirationFarFuture: 'Warning: Expiration date is more than 6 months away. Consider a shorter period for temporary users.',
  validEmailRequired: 'Valid email address is required',
  autoRemovedUnavailable: 'The following employees were automatically removed because they became unavailable',
  
  // Certificates
  certificatesSection: 'Certificates and Licenses',
  hasAsbestosCertificate: 'Asbestos Certificate',
  hasPcbCertificate: 'PCB Certificate',
  hasTrailerLicense: 'Trailer License',
  hasDriversLicense: "Driver's License",
  hasForkliftLicense: 'Forklift License',
  certificates: 'Certificates',
  asbestosCertificate: 'Asbestos Cert.',
  pcbCertificate: 'PCB Cert.',
  trailerLicense: 'Trailer License',
  driversLicense: "Driver's License",
  forkliftLicense: 'Forklift License',
  
  // Postcode
  homePostcode: 'Postcode',
  postcode: 'Postcode',
  postcodeInvalid: 'Postcode must be 4 digits',
  homeAddress: 'Address',
  homeAddressPlaceholder: 'e.g. 12 Main Street',
  
  // Vikar conversion
  convertToPermanent: 'Convert to permanent employee',
  convertToPermanentNote: 'This will remove the expiration date and make the employee permanent',
  currentlyVikar: 'This employee is registered as a temporary worker',
  vikarExpiresInfo: 'Expires: {date}',
  extendVikarExpiry: 'Extend expiration date',
  newExpirationDate: 'Expiration date',
  newExpiryPreview: 'New expiration date: {date}',
  extend1Week: '+1 week',
  extend2Weeks: '+2 weeks',
  extend1Month: '+1 month',
  extend3Months: '+3 months',
  extendEmployment: 'Extend employment (+1 month)',
  expiryBeforeCurrent: 'The new expiry date cannot be before the current expiry date ({date})',
  noSearchResults: 'No employees match your search',
  clearSearch: 'Clear search',
  noEmployeesAvailable: 'There are no employees to select in this department',
  
  // Badge status labels
  statusExpired: 'Expired',
  statusTerminated: 'Terminated',
  statusInactive: 'Inactive',

  // Lock reasons in employee selector
  lockedReasonVacation: 'On vacation this day',
  lockedReasonOnLeave: 'Marked as absent',
  lockedReasonTraining: 'On training this day',
  lockedReasonAbsent: 'Absent this day',
  lockedReasonFullyBooked: 'Fully booked ({hours} h) – cannot be selected for more assignments this day',
  lockedReasonExpired: 'Temporary access has expired',
  lockedReasonTerminated: 'Employee is terminated',
  lockedReasonInactive: 'Employee is inactive',

  // Skip department
  skipDepartment: 'No department (IT support)',
  skipDepartmentNote: 'User will be created without department affiliation. Select this for IT support staff and other users not belonging to an operational department.',
  searchPlaceholder: 'Search employee...',
  noResults: 'No employees found',
  showingAll: "Showing all",
  fetchError: "Could not load employees",
  updateError: "Could not update the employee",
  deleteError: "Could not delete the employee",
};

export default employees;
