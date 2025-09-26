export const ProfilePageText = {
  loading: 'Loading profile...',
  retry: 'Try Again',
  emailLabel: 'Email',
  twoFactorLabel: 'Enable Two-Factor Authentication',
  updateButton: 'Update Profile',
  cancelButton: 'Cancel',
  modalTitle: 'Confirm Profile Update',
  modalContent: 'Are you sure you want to update your profile?',
  modalConfirmButton: 'Update',
  modalCancelButton: 'Cancel',
  updateSuccess: 'Profile updated successfully!',
  profileTitle: 'Your Profile',
  errorTitle: 'Error Loading Profile',
  defaultError: 'Could not load profile data.',
  avatarGuide: (() => {
    const maxBytes = Number(import.meta.env.VITE_AVATAR_MAX_BYTES ?? 2000000);
    const maxMB = Math.round(maxBytes / 1000 / 1000);
    return `最大${maxMB}MB、png/jpg/jpeg/webp`;
  })(),
};

export const ProfilePageClassnames = {
  // Page Structure
  pageContainer: 'flex flex-col min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900',
  mainSection: 'grow flex items-center justify-center px-4 py-12',
  profileContainer: 'bg-[#232946] bg-opacity-90 p-8 rounded-xl shadow-2xl border border-white/20 w-full max-w-md mx-auto',
  title: 'text-3xl font-bold text-white text-center mb-8',

  // Loading
  loadingContainer: 'flex items-center justify-center p-8',
  loadingText: 'ml-3 text-xl text-white',
  loadingSpinner: 'h-12 w-12 border-b-2 border-white',

  // Error
  errorContainer: 'p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-white text-center',
  retryButton: 'mt-4 bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded',

  // Form
  form: 'space-y-6',
  emailLabel: 'block text-sm font-medium text-white mb-1',
  emailInput: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white',
  twoFactorGroup: 'flex items-center space-x-3',
  twoFactorCheckbox: 'h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded',
  twoFactorLabel: 'text-sm font-medium text-white',
  buttonGroup: 'flex gap-4 pt-4',
  updateButton: 'flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition duration-200',
  cancelButton: 'flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md transition duration-200',

  // Modal
  modalButtonGroup: 'flex justify-end gap-4 mt-4',
  modalConfirmButton: 'bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md',
  modalCancelButton: 'bg-gray-600 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-md',
  // Avatar & Display Name
  displayNameLabel: 'block text-sm font-medium text-white mb-1',
  displayNameInput: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white',
  avatarLabel: 'block text-sm font-medium text-white mb-0',
  avatarInput: 'w-full px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white mb-1 file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100',
  avatarPreview: 'flex justify-center mb-4',
};

export const ProfilePageConfig = {
  formInputs: {
    email: 'email',
    twoFactor: 'twoFactor',
  },
};

export const AvatarUploadConfig = {
  maxBytes: Number(import.meta.env.VITE_AVATAR_MAX_BYTES ?? 2000000),
  allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  allowedExtensions: ['png', 'jpg', 'jpeg', 'webp'],
};
