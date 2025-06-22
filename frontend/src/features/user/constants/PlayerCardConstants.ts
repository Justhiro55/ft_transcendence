export const PlayerCardText = {
  twoFaEnabled: '2FA Enabled',
  noTwoFa: 'No 2FA',
  playerIdPrefix: 'Player ID: ',
  viewButton: 'View',
  editButton: 'Edit',
  deleteButton: 'Delete',
  cancelButton: 'Cancel',
  saveButton: 'Save Changes',
};

export const PlayerCardClassnames = {
  card: 'bg-white rounded-lg shadow border border-gray-200 hover:shadow-md transition-shadow duration-200',
  content: 'p-5',
  header: 'flex justify-between items-center mb-4',
  title: 'text-xl font-bold text-gray-900',
  badgeEnabled: 'text-xs font-semibold px-2.5 py-0.5 rounded bg-green-100 text-green-800',
  badgeDisabled: 'text-xs font-semibold px-2.5 py-0.5 rounded bg-gray-100 text-gray-800',
  idText: 'text-sm text-gray-500 mb-3',
  buttonGroup: 'flex justify-between gap-2 mt-4',
  viewButton: 'px-3 py-1.5 text-xs font-medium text-center text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:ring-4 focus:outline-none focus:ring-blue-300',
  editButton: 'px-3 py-1.5 text-xs font-medium text-center text-white bg-green-600 rounded-lg hover:bg-green-700 focus:ring-4 focus:outline-none focus:ring-green-300',
  deleteButton: 'px-3 py-1.5 text-xs font-medium text-center text-white bg-red-600 rounded-lg hover:bg-red-700 focus:ring-4 focus:outline-none focus:ring-red-300',
};

export const DeleteModalText = {
  title: 'Delete Player',
  confirmMessage: 'Are you sure you want to delete',
  warningMessage: 'This action cannot be undone.',
  deleteButton: 'Delete',
  cancelButton: 'Cancel',
  errorDefault: 'Failed to delete player. Please try again.',
  errorGeneric: 'An error occurred while deleting the player.',
};

export const DeleteModalClassnames = {
  overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50',
  content: 'bg-white rounded-lg shadow-xl p-6 w-full max-w-md',
  header: 'flex justify-between items-center mb-4',
  title: 'text-xl font-bold',
  closeButton: 'text-gray-500 hover:text-gray-700',
  messageContainer: 'mb-6',
  warningIcon: 'mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4',
  message: 'text-center text-gray-700',
  buttonGroup: 'flex justify-center space-x-4',
  cancelButton: 'px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500',
  deleteButton: 'px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500',
};

export const EditModalText = {
  titlePrefix: 'Edit Player: ',
  aliasLabel: 'Player Alias',
  twoFaLabel: 'Enable Two-Factor Authentication',
  saveButton: 'Save Changes',
  cancelButton: 'Cancel',
  errorDefault: 'Failed to update player. Please try again.',
  errorGeneric: 'An error occurred while updating the player.',
};

export const EditModalClassnames = {
  overlay: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50',
  content: 'bg-white rounded-lg shadow-xl p-6 w-full max-w-md',
  header: 'flex justify-between items-center mb-4',
  title: 'text-xl font-bold',
  closeButton: 'text-gray-500 hover:text-gray-700',
  form: 'space-y-4',
  label: 'block text-sm font-medium text-gray-700 mb-1',
  input: 'w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 px-4 py-2 border',
  twoFaGroup: 'flex items-center space-x-2',
  checkbox: 'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded',
  buttonGroup: 'flex justify-end space-x-3 mt-6',
  cancelButton: 'px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500',
  saveButton: 'px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500',
};

export const PlayerCardConfig = {
  editInputId: 'edit-alias',
  editInputName: 'alias',
  twoFaInputId: 'edit-2fa',
  twoFaInputName: 'twoFactorEnabled',
  validationPattern: '[a-zA-Z0-9_-]{3,20}',
};

export const PlayerCardIcons = {
  close: '<svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd" fill-rule="evenodd"></path></svg>',
  warning: '<svg class="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>',
};
