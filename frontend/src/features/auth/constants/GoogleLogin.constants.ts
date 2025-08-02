export const ConnectGoogleModalConstants = {
  base: {
    className: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
  },

  confirm: {
    cssClasses: {
      overlay: 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md',
      content: 'bg-white rounded-lg p-6 max-w-md mx-4 text-center shadow-md border border-gray-200 text-gray-800',
      title: 'text-xl mb-4 text-gray-800',
      messaage: 'text-gray-700 mb-6',
      button_container: 'flex gap-4 justify-center',
      cancel_button: 'bg-gray-400 text-white font-bold py-2 px-3 rounded-md',
      confirm_button: 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-3 rounded-md transition-colors'
    },

    text: {
      title: 'Connect ALREADY EXIST ACCOUNT with Google?',
      cancel: 'Cancel',
      confirm: 'Continue'
    },

    keys: {
      escape: 'Escape'
    }
  },

  prompt: {
    cssClasses: {
      overlay: 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md',
      content: 'bg-white rounded-lg p-6 max-w-md mx-4 shadow-md border border-gray-200 text-gray-800',
      title: 'text-xl mb-4 text-gray-800',
      input: 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4',
      button_container: 'flex gap-4 justify-end',
      cancel_button: 'bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-md transition-colors',
      confirm_button: 'bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md transition-colors',
    },

    text: {
      title: "Enter your already account's password",
      cancel: 'Cancel',
      confirm: 'Connect',
    },

    keys: {
      escape: 'Escape'
    }
  }
} as const;
