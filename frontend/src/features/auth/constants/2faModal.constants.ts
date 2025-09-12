export const twoFAModalConstants = {
  base: {
    className: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
  },

  prompt: {
    cssClasses: {
      title: 'text-xl mb-4 text-gray-800',
      input: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4',
      button_container: 'flex gap-4 justify-end',
      cancel_button: 'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors',
      confirm_button: 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
    },

    text: {
      title: "Enter one time code(TOTP)",
      cancel: 'Cancel',
      confirm: 'OK',
    },

    keys: {
      escape: 'Escape'
    }
  }
} as const;