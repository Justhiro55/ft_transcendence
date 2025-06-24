export const EndGameModalConstants = {
  CSS_CLASSES: {
    OVERLAY: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50',
    CONTENT: 'bg-white rounded-lg p-6 max-w-md mx-4 text-center shadow-md border border-gray-200 text-gray-800',
    TITLE: 'text-xl font-bold mb-4 text-red-600',
    MESSAGE: 'text-gray-700 mb-6',
    BUTTON_CONTAINER: 'flex gap-4 justify-center',
    CANCEL_BUTTON: 'bg-gray-400 text-white font-bold py-2 px-3 rounded-md',
    CONFIRM_BUTTON: 'bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-3 rounded-md transition-colors'
  },

  TEXT: {
    TITLE: '⚠️ End Game Confirmation',
    CANCEL: 'Cancel',
    CONFIRM: 'End Game',
    MESSAGE_TEMPLATE: (leftScore: number, rightScore: number): string =>
      `Are you sure you want to end the current game?<br><br><strong>Current Score: ${leftScore} - ${rightScore}</strong><br><br>The current scores will be used as final results.`
  },

  KEYS: {
    ESCAPE: 'Escape'
  }
} as const;
