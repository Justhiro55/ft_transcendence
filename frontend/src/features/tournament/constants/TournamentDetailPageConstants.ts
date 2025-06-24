export const TournamentDetailPageConstants = {
  cssClasses: {
    container: 'min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col',
    main: 'grow flex',
    loadingMain: 'grow flex items-center justify-center',
    rightContent: 'flex-1 flex flex-col px-8 pt-8 min-w-0 max-w-6xl mx-auto border-t border-b border-r border-white/20',
    gameLoading: 'flex-1 flex items-center justify-center',
    gameLoadingContent: 'text-center',
    gameLoadingTitle: 'text-xl mb-4',
    gameLoadingSubtitle: 'text-gray-400'
  },

  messages: {
    loading: 'Loading tournament...',
    tournamentNotFound: 'Tournament not found',
    gameStarting: '🎮 Starting Game...',
    gameLoadingSubtitle: 'Please wait while the game loads',
    buttonStarting: 'Starting...',
    buttonStartGame: 'Start Game',
    failedCreateGame: 'Failed to create game',
    failedStartGame: 'Failed to start game',
    gameEnded: 'Game ended! Returning to tournament...',
    cannotEndGame: 'Cannot end game'
  },

  timing: {
    gameStartDelay: 100
  },

  defaultValues: {
    tournamentId: 1
  }
} as const;
